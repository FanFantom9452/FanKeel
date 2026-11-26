#!/usr/bin/env node
'use strict';
// scripts/tune.js: tune a static page one `data-block` at a time.
//
//   node scripts/tune.js serve <dir> [--port 7819]   serve <dir> with the overlay injected
//   node scripts/tune.js serve <dir> --src <file,...> --rebuild "<cmd>"   live mode: the page is built from --src
//   node scripts/tune.js serve --proxy <url> --src <file,...> [--rebuild "<cmd>"]   the real server's pages, overlay spliced into its HTML
//   node scripts/tune.js wait [--timeout 3600]         block until the next request; print it as JSON, with its items and their marks
//   node scripts/tune.js done <id> [<id>...]           check the edit stayed in the union of their blocks; tell the page
//   node scripts/tune.js drop <id>                     settle a request nobody will finish; the page is not touched
//
// State lives in `.fankeel/build/tune/` under the cwd: `queue.jsonl`, a
// `<id>.before.html` snapshot taken when a request is waited for, a
// `<id>.diff.txt` when one is rejected, and `serve.json` naming the port a
// running server listens on. `serve` never writes into <dir>; `done` writes
// there only to put a rejected edit back. In live mode `wait` snapshots every
// file that differs from git HEAD instead of the page, and `done` puts them
// all back and refuses when anything outside --src changed, then runs --rebuild.
// Proxy mode forwards WebSocket upgrades too, so a dev server's HMR keeps
// working through the proxy; only `/__live/*` stays tune's own.
const fs = require('node:fs');
const path = require('node:path');
const { readObject } = require('../lib/json.js');
const { running } = require('../lib/live.js');
const http = require('node:http');
const net = require('node:net');
const crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const { inject, outside, diffLines, queueState, changedPaths, rankSources, statusOf, pageKey } = require('../lib/tune.js');
const { readBody } = require('../lib/body.js');
const { ownRows } = require('../lib/tunenote.js');
const { relPath } = require('../lib/guard.js');

// How long `wait` blocks when --timeout is not given: one hour, so a user who
// steps away from the mockup does not come back to a wait that has ended.
const WAIT_TIMEOUT_SEC = 3600;

const STATE = path.resolve('.fankeel', 'build', 'tune');
const QUEUE = path.join(STATE, 'queue.jsonl');
const SERVE = path.join(STATE, 'serve.json');
const STATE_REL = path.relative(process.cwd(), STATE).replace(/\\/g, '/');
const OVERLAY = path.join(__dirname, '..', 'assets', 'tune', 'overlay.js');
const TYPES = {
    '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
};

function die(msg, code) {
    process.stderr.write('tune: ' + msg + '\n');
    process.exit(code || 2);
}

function append(row) {
    fs.mkdirSync(STATE, { recursive: true });
    fs.appendFileSync(QUEUE, JSON.stringify(Object.assign({ at: new Date().toISOString() }, row)) + '\n');
}

function requests() {
    try {
        return queueState(fs.readFileSync(QUEUE, 'utf8'));
    } catch (e) {
        return [];
    }
}

// <root>/<rel>, with `/` and a trailing `/` meaning index.html; null when
// rel climbs out of root.
function resolveInside(root, rel) {
    let r = String(rel).replace(/^\/+/, '');
    if (r === '' || r.endsWith('/')) r += 'index.html';
    const file = path.resolve(root, r);
    return file.startsWith(root + path.sep) ? file : null;
}

// Proxy mode: the request goes to the real server as it came. An HTML answer
// comes back with the overlay spliced in; anything else is streamed through
// byte for byte, so a script, a poll or an event stream arrives as it would
// have. `accept-encoding` is dropped so an HTML body arrives uncompressed.
function forward(req, res, upstream) {
    const target = new URL(req.url, upstream);
    const headers = Object.assign({}, req.headers, { host: target.host });
    delete headers['accept-encoding'];
    const out = http.request(target, { method: req.method, headers }, (up) => {
        if (!/^text\/html/i.test(String(up.headers['content-type'] || ''))) {
            res.writeHead(up.statusCode, up.headers);
            up.pipe(res);
            return;
        }
        const chunks = [];
        up.on('data', (c) => chunks.push(c));
        up.on('end', () => {
            const body = Buffer.from(inject(Buffer.concat(chunks).toString('utf8')), 'utf8');
            const h = Object.assign({}, up.headers, { 'content-length': String(body.length) });
            delete h['transfer-encoding'];
            res.writeHead(up.statusCode, h);
            res.end(body);
        });
    });
    out.on('error', (e) => send(res, 502, TYPES['.txt'], 'tune: the proxied server did not answer: ' + e.message));
    req.pipe(out);
}

// Proxy mode's upgrade: a dev server's HMR client opens its WebSocket on the
// page's own host:port, which is tune's. The request line and headers go to
// the upstream as they came, Host rewritten as forward() does, then the two
// sockets are piped together. Either side failing or closing destroys both.
function forwardUpgrade(req, socket, head, upstream) {
    const port = Number(upstream.port) || 80;
    const up = net.connect(port, upstream.hostname.replace(/^\[|\]$/g, ''));
    const close = () => {
        socket.destroy();
        up.destroy();
    };
    socket.on('error', close);
    socket.on('close', close);
    up.on('error', close);
    up.on('close', close);
    up.on('connect', () => {
        const lines = [req.method + ' ' + req.url + ' HTTP/' + req.httpVersion];
        for (let i = 0; i < req.rawHeaders.length; i += 2) {
            const name = req.rawHeaders[i];
            lines.push(name + ': ' + (name.toLowerCase() === 'host' ? upstream.host : req.rawHeaders[i + 1]));
        }
        up.write(lines.join('\r\n') + '\r\n\r\n');
        if (head && head.length) up.write(head);
        socket.pipe(up);
        up.pipe(socket);
    });
}

function send(res, status, type, body) {
    res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
    res.end(body);
}

// What a request item's `marks` may hold: up to 100 marks of the seven kinds
// the overlay draws, each with up to 500 `[x, y]` points in page
// coordinates, rounded to whole pixels; a text keeps up to 500 characters and
// a step its number. Anything else is dropped rather than refused: a mark is
// a hint beside the note, never the request itself.
const MARK_TYPES = ['pen', 'line', 'arrow', 'rect', 'ellipse', 'step', 'text'];
function marksOf(v) {
    if (!Array.isArray(v)) return [];
    const whole = (x) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : null);
    const out = [];
    for (const m of v.slice(0, 100)) {
        if (!m || typeof m !== 'object' || !MARK_TYPES.includes(m.type)) continue;
        const points = (Array.isArray(m.points) ? m.points.slice(0, 500) : [])
            .map((p) => (Array.isArray(p) ? [whole(p[0]), whole(p[1])] : [null, null]))
            .filter((p) => p[0] !== null && p[1] !== null);
        if (!points.length) continue;
        const one = { type: m.type, points };
        if (m.type === 'text') {
            const text = typeof m.text === 'string' ? m.text.trim().slice(0, 500) : '';
            if (!text) continue;
            one.text = text;
        }
        if (m.type === 'step' && whole(m.n) > 0) one.n = whole(m.n);
        out.push(one);
    }
    return out;
}

// An item's `scroll` or `viewport`: two finite numbers, rounded; null otherwise.
function pairOf(v) {
    return Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number' && Number.isFinite(x)) ? [Math.round(v[0]), Math.round(v[1])] : null;
}

function serve(dir, port, live, upstream) {
    const root = upstream ? null : path.resolve(dir);
    if (!upstream && (!fs.existsSync(root) || !fs.statSync(root).isDirectory())) die('not a directory: ' + root);
    // One server per directory: agents start serve in the background and never
    // stop it, so a second start used to leave two, and serve.json named only
    // the later one (docs/90-agent/judgements/2026-11-10-agent-shell-residue.md).
    if (!upstream) {
        const prev = readObject(SERVE);
        if (prev && prev.dir === root && !prev.proxy && prev.pid !== process.pid && running(prev.pid)) {
            process.stderr.write('tune: already serving ' + root + ' (pid ' + prev.pid + ')\n');
            process.stdout.write('http://127.0.0.1:' + prev.port + '/\n');
            return;
        }
    }
    const clients = new Set();
    // Idle: no request and no live-reload client for FANKEEL_TUNE_IDLE seconds
    // (two hours unless set) and the server ends itself.
    const idleSec = Number(process.env.FANKEEL_TUNE_IDLE) > 0 ? Number(process.env.FANKEEL_TUNE_IDLE) : 7200;
    let last = Date.now();
    setInterval(() => {
        if (!clients.size && Date.now() - last >= idleSec * 1000) process.exit(0);
    }, Math.min(60000, idleSec * 1000)).unref();
    const broadcast = (event) => {
        for (const c of clients) c.write('data: ' + JSON.stringify(event) + '\n\n');
    };
    const server = http.createServer((req, res) => {
        last = Date.now();
        const url = new URL(req.url, 'http://127.0.0.1');
        let pathname;
        try {
            pathname = decodeURIComponent(url.pathname);
        } catch (e) {
            return send(res, 400, TYPES['.txt'], 'bad path');
        }
        if (pathname === '/__live/overlay.js') {
            if (!fs.existsSync(OVERLAY)) return send(res, 404, TYPES['.txt'], 'no overlay');
            return send(res, 200, TYPES['.js'], fs.readFileSync(OVERLAY));
        }
        if (pathname === '/__live/events') {
            res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
            res.write(': live\n\n');
            clients.add(res);
            req.on('close', () => clients.delete(res));
            return undefined;
        }
        if (pathname === '/__live/queue') {
            // A taken request nobody settled for 24 hours is `expired` here
            // and counts as neither pending nor editing (lib/tune.js statusOf).
            const now = Date.now();
            const rows = requests().map((r) => Object.assign({}, r, { status: statusOf(r, now) }));
            const pending = rows.filter((r) => r.status === 'queued' || r.status === 'taken').length;
            // What `wait` has handed out and `done` has not settled, with how
            // many times that block has been asked for so far — the round.
            // The overlay's fetch carries its page as the Referer: a ring is
            // drawn for a request made on that page only. No referer, or a
            // request recorded without a page, keeps the ring (tune-7).
            let here = null;
            try {
                here = pageKey(new URL(req.headers.referer).pathname);
            } catch (e) {
                here = null;
            }
            const editing = rows.filter((r) => r.status === 'taken' && (!here || !r.page || pageKey(r.page) === here))
                .map((r) => Object.assign({ id: r.id, block: r.block, round: rows.filter((x) => x.block === r.block && parseInt(x.id.slice(2), 10) <= parseInt(r.id.slice(2), 10)).length }, r.blocks ? { blocks: r.blocks } : {}));
            return send(res, 200, TYPES['.json'], JSON.stringify({ pending, editing }));
        }
        const diff = /^\/__live\/diff\/(r-\d+)$/.exec(pathname);
        if (diff) {
            const f = path.join(STATE, diff[1] + '.diff.txt');
            return fs.existsSync(f) ? send(res, 200, TYPES['.txt'], fs.readFileSync(f)) : send(res, 404, TYPES['.txt'], 'no diff');
        }
        if (req.method === 'POST' && (pathname === '/__live/request' || pathname === '/__live/result')) {
            readBody(req, { max: 262144, destroyOnOverflow: true }).then((body) => {
                let data;
                try {
                    data = JSON.parse(body);
                } catch (e) {
                    return send(res, 400, TYPES['.txt'], 'not JSON');
                }
                if (pathname === '/__live/result') {
                    broadcast(data);
                    return send(res, 204, TYPES['.txt'], '');
                }
                const page = String(data.page || '');
                const file = upstream ? null : resolveInside(root, page);
                const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
                const strs = (v, n) => (Array.isArray(v) ? v.map((x) => str(x, n)).filter(Boolean).slice(0, 20) : []);
                // One change: a note for one element, or for several — then
                // `blocks` and `selectors` name every one of them. `block`
                // falls back to the first of `blocks`, for an item whose first
                // element sat in no block.
                const itemOf = (d) => {
                    const blocks = strs(d.blocks, 200);
                    const selectors = strs(d.selectors, 500);
                    const one = { note: str(d.note, 4000), block: str(d.block, 200) || blocks[0] || '', selector: str(d.selector, 500), classes: Array.isArray(d.classes) ? d.classes.filter((c) => typeof c === 'string').slice(0, 20) : [], text: str(d.text, 80) };
                    const op = str(d.opener, 500);
                    if (op) one.opener = op;
                    if (blocks.length > 1) one.blocks = blocks;
                    if (selectors.length > 1) one.selectors = selectors;
                    const marks = marksOf(d.marks);
                    if (marks.length) {
                        one.marks = marks;
                        const scroll = pairOf(d.scroll);
                        const viewport = pairOf(d.viewport);
                        if (scroll) one.scroll = scroll;
                        if (viewport) one.viewport = viewport;
                    }
                    return one;
                };
                const many = Array.isArray(data.items);
                if (many && (data.items.length < 1 || data.items.length > 20)) return send(res, 400, TYPES['.txt'], 'items takes 1 to 20 changes');
                const items = many ? data.items.map((d) => itemOf(d && typeof d === 'object' ? d : {})) : [itemOf(data)];
                const bad = items.findIndex((it) => !it.note || (!it.block && !it.selector));
                if (bad >= 0) return send(res, 400, TYPES['.txt'], (many ? 'item ' + (bad + 1) + ': ' : '') + 'a note, and a block or a selector, are required');
                if (!upstream && (!file || !/\.html?$/i.test(file) || !fs.existsSync(file))) {
                    return send(res, 400, TYPES['.txt'], 'a static page takes a data-block element on an html file under the served directory');
                }
                // A static page is edited by block name, so every item needs
                // one. The refusal names the item and the element it pointed
                // at — its tag off the selector's last step, and its classes —
                // and the overlay reads `item <n>: ` off the front to mark it.
                const loose = upstream ? -1 : items.findIndex((it) => !it.block);
                if (loose >= 0) {
                    const it = items[loose];
                    const name = it.selector.split(' > ').pop().replace(/:nth-of-type\(\d+\)$/, '') + it.classes.map((c) => '.' + c).join('');
                    return send(res, 400, TYPES['.txt'], (many ? 'item ' + (loose + 1) + ': ' : '') + name + ' 不在任何 data-block 內；按這一則的編號重新圈選，往外或往內一層');
                }
                // Every block the request names, once each: what `done` holds
                // the edit to. The first item's fields stay on the row, so a
                // reader that knows one block still finds it, and with more
                // than one item the note numbers every item's note.
                const union = [];
                for (const it of items) for (const b of it.blocks || [it.block]) if (b && !union.includes(b)) union.push(b);
                const first = items[0];
                const note = items.length > 1 ? items.map((it, i) => (i + 1) + '. ' + it.note).join('\n') : first.note;
                // One past the highest number seen in the queue or among the
                // files kept in STATE, so a deleted queue never reuses a
                // number whose snapshot is still on disk.
                let top = 0;
                let kept = [];
                try { kept = fs.readdirSync(STATE); } catch (e) { kept = []; }
                for (const n of [...requests().map((r) => r.id), ...kept]) {
                    const m = /^r-(\d+)(\.|$)/.exec(n);
                    if (m) top = Math.max(top, parseInt(m[1], 10));
                }
                const id = 'r-' + String(top + 1).padStart(4, '0');
                append(Object.assign({ id, status: 'queued', page: upstream ? page : relPath(root, file), file, block: first.block, selector: first.selector, classes: first.classes, text: first.text, note, ...(first.opener ? { opener: first.opener } : {}) }, union.length > 1 || (union.length === 1 && union[0] !== first.block) ? { blocks: union } : {}, many ? { items } : {}));
                send(res, 200, TYPES['.json'], JSON.stringify({ id }));
                return broadcast({ type: 'queued', id, block: first.block, selector: first.selector });
            });
            return undefined;
        }
        if (upstream) return forward(req, res, upstream);
        const file = resolveInside(root, pathname);
        if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, TYPES['.txt'], 'not found');
        const ext = path.extname(file).toLowerCase();
        const bytes = fs.readFileSync(file);
        return send(res, 200, TYPES[ext] || 'application/octet-stream', ext === '.html' || ext === '.htm' ? inject(bytes.toString('utf8')) : bytes);
    });
    if (upstream) {
        server.on('upgrade', (req, socket, head) => {
            let pathname = '/__live/';
            try {
                pathname = new URL(req.url, 'http://127.0.0.1').pathname;
            } catch (e) {
                // An unparseable url is refused like tune's own paths.
            }
            if (pathname.startsWith('/__live/')) {
                socket.on('error', () => {});
                return socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
            }
            return forwardUpgrade(req, socket, head, upstream);
        });
    }
    server.listen(port, '127.0.0.1', () => {
        const actual = server.address().port;
        fs.mkdirSync(STATE, { recursive: true });
        fs.writeFileSync(SERVE, JSON.stringify(Object.assign({ port: actual, dir: root, proxy: upstream ? upstream.href : null, pid: process.pid }, live || {})) + '\n');
        if (upstream) process.stderr.write('tune: cookie 只看主機名稱、不看 port；請用與 --proxy 相同的主機名稱 (' + upstream.hostname + ') 開頁面，不要用 127.0.0.1。存在 localStorage 的登入不會跟過來，要重新登入\n');
        process.stdout.write('http://127.0.0.1:' + actual + '/\n');
    });
}

// The before-snapshot is taken here, when the request is picked up, not when
// it was queued: an earlier request on the same file may have landed since.
function wait(timeoutSec) {
    const until = Date.now() + timeoutSec * 1000;
    const tick = () => {
        const next = ownRows(requests(), readObject(SERVE), process.cwd()).find((r) => r.status === 'queued');
        if (next) {
            const live = liveOf();
            if (live) takeSnapshot(next.id, live.src);
            else fs.copyFileSync(next.file, path.join(STATE, next.id + '.before.html'));
            append({ id: next.id, status: 'taken' });
            const job = { id: next.id, page: next.page, file: next.file, block: next.block, selector: next.selector || '', classes: next.classes || [], text: next.text || '', note: next.note };
            if (next.blocks) job.blocks = next.blocks;
            if (next.opener) job.opener = next.opener;
            const texts = live ? live.src.map((f) => ({ file: f, text: fs.readFileSync(f, 'utf8') })) : null;
            if (live) job.sources = rankSources(texts, { block: next.block, classes: next.classes || [] });
            if (next.items) job.items = next.items.map((it) => (live ? Object.assign({}, it, { sources: rankSources(texts, { block: it.block, classes: it.classes || [] }) }) : it));
            process.stdout.write(JSON.stringify(job) + '\n');
            return;
        }
        if (Date.now() >= until) die('no request in ' + timeoutSec + 's', 3);
        setTimeout(tick, 500);
    };
    tick();
}

// Live mode's settings, off the record `serve` wrote: the --src files as
// paths relative to the cwd, and the --rebuild command. Null for a static
// serve, whose record carries neither — so a static serve started later
// turns live mode off again.
function liveOf() {
    const rec = readObject(SERVE);
    return rec && Array.isArray(rec.src) && rec.src.length ? { src: rec.src, rebuild: typeof rec.rebuild === 'string' ? rec.rebuild : null } : null;
}

function rel(p) {
    return path.relative(process.cwd(), path.resolve(p)).replace(/\\/g, '/');
}

function bytesOf(p) {
    try {
        return fs.readFileSync(p);
    } catch (e) {
        return null;
    }
}

function hashOf(bytes) {
    return bytes === null ? 'gone' : crypto.createHash('sha1').update(bytes).digest('hex');
}

// What HEAD holds at `p`, or null when HEAD has no such path.
function headBytes(p) {
    try {
        return execFileSync('git', ['show', 'HEAD:./' + p], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 * 1024 * 1024 });
    } catch (e) {
        return null;
    }
}

// Every path git says differs from HEAD — modified, deleted, or untracked and
// not ignored — plus the --src files, minus this script's own state.
function dirtyPaths(src) {
    const out = execFileSync('git', ['ls-files', '-m', '-o', '--exclude-standard', '-z'], { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
    const all = new Set(out.split('\0').filter(Boolean).map((p) => p.replace(/\\/g, '/')));
    for (const f of src) all.add(f);
    return [...all].filter((p) => p !== STATE_REL && !p.startsWith(STATE_REL + '/')).sort();
}

// At `wait`: the hash of every path that differs from HEAD, and a copy of each
// one that exists, so `done` can put any of them back.
function takeSnapshot(id, src) {
    const dir = path.join(STATE, id + '.snap');
    fs.mkdirSync(dir, { recursive: true });
    const hashes = {};
    const copies = {};
    dirtyPaths(src).forEach((p, i) => {
        const bytes = bytesOf(p);
        hashes[p] = hashOf(bytes);
        if (bytes !== null) {
            copies[p] = String(i);
            fs.writeFileSync(path.join(dir, String(i)), bytes);
        }
    });
    fs.writeFileSync(path.join(STATE, id + '.snap.json'), JSON.stringify({ hashes, copies }) + '\n');
}

// The paths that moved since the snapshot. One the snapshot does not name was
// equal to HEAD at `wait`, so its before-hash is HEAD's — which also keeps a
// file git lists only because its stat changed from counting as an edit.
function compare(snap, src) {
    const paths = new Set([...Object.keys(snap.hashes), ...dirtyPaths(src)]);
    const before = {};
    const after = {};
    for (const p of paths) {
        before[p] = Object.prototype.hasOwnProperty.call(snap.hashes, p) ? snap.hashes[p] : hashOf(headBytes(p));
        after[p] = hashOf(bytesOf(p));
    }
    return changedPaths(before, after);
}

// Puts every path in `paths` back to what it held at `wait`: the snapshot's
// copy, HEAD's bytes for one that was clean then, and for one that did not
// exist then, moved aside into `<id>.stray/` rather than deleted.
function restore(id, snap, paths) {
    for (const p of paths) {
        if (Object.prototype.hasOwnProperty.call(snap.copies, p)) {
            fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true });
            fs.writeFileSync(p, fs.readFileSync(path.join(STATE, id + '.snap', snap.copies[p])));
            continue;
        }
        const head = Object.prototype.hasOwnProperty.call(snap.hashes, p) ? null : headBytes(p);
        if (head !== null) {
            fs.mkdirSync(path.dirname(path.resolve(p)), { recursive: true });
            fs.writeFileSync(p, head);
        } else if (fs.existsSync(p)) {
            const aside = path.join(STATE, id + '.stray', p.replace(/[\\/]/g, '__'));
            fs.mkdirSync(path.dirname(aside), { recursive: true });
            fs.renameSync(p, aside);
        }
    }
}

function notify(event, then) {
    const rec = readObject(SERVE);
    if (!rec) return then();
    const port = rec.port;
    fetch('http://127.0.0.1:' + port + '/__live/result', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(event) }).then(() => then(), () => then());
}

// The one ending both modes share: the queue line, the page's event, and the
// line on stdout or stderr. With `then`, it runs once the line is out and the
// caller decides the exit; without, a rejection exits 1.
function settle(r, ok, touched, message, then) {
    const type = ok ? 'done' : 'rejected';
    append({ id: r.id, status: type, touched });
    const event = ok ? { type, id: r.id, block: r.block, selector: r.selector || '' } : { type, id: r.id, block: r.block, touched, selector: r.selector || '' };
    if (r.blocks) event.blocks = r.blocks;
    notify(event, () => {
        if (ok) process.stdout.write('tune: ' + r.id + ' done — ' + message + '\n');
        else process.stderr.write('tune: ' + r.id + ' rejected — ' + message + '\n');
        if (then) return then();
        if (!ok) process.exit(1);
    });
}

// Every request of one `done`, in the order given, each with its own line and
// event; the last one decides the exit.
function settleAll(rs, ok, touched, message) {
    const step = (i) => settle(rs[i], ok, touched, message, i + 1 < rs.length ? () => step(i + 1) : undefined);
    step(0);
}

// Every [start, end) of an element carrying data-block="<name>", in document
// order, null for one that never closes — lib/tune.js's blockRanges, which it
// does not export.
function rangesOf(html, name) {
    const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('data-block\\s*=\\s*["\']' + esc + '["\']', 'g');
    return [...html.matchAll(re)].map((m) => closeOf(html, m.index));
}

// From the `<` before `at` to just past its matching close tag, counting
// nested tags of the same name: lib/tune.js:45-59 (rangeAt) as it is.
function closeOf(html, at) {
    const start = html.lastIndexOf('<', at);
    const tag = /^<([A-Za-z][\w-]*)/.exec(html.slice(start));
    if (!tag) return null;
    const re = new RegExp('<(/?)' + tag[1] + '\\b[^>]*>', 'gi');
    re.lastIndex = start;
    let depth = 0;
    let m;
    while ((m = re.exec(html))) {
        if (!m[1] && m[0].endsWith('/>')) continue;
        depth += m[1] ? -1 : 1;
        if (depth === 0) return [start, re.lastIndex];
    }
    return null;
}

// tune-11: `before` with each allowed block's text taken from `after`, copy
// for copy, so the edit inside the blocks stands and everything else is put
// back. A block nested in another allowed one goes with its outer block.
// null when a block is missing or unclosed, or has a different number of
// copies on the two sides — the caller puts the whole page back then.
function keepBlocks(before, after, names) {
    const pairs = new Map();
    for (const n of names) {
        const a = rangesOf(before, n);
        const b = rangesOf(after, n);
        if (!a.length || a.length !== b.length || a.some((r) => !r) || b.some((r) => !r)) return null;
        a.forEach((r, i) => pairs.set(r[0] + ':' + r[1], { at: r, text: after.slice(b[i][0], b[i][1]) }));
    }
    const all = [...pairs.values()];
    const inside = (p, q) => q !== p && q.at[0] <= p.at[0] && p.at[1] <= q.at[1];
    const top = all.filter((p) => !all.some((q) => inside(p, q))).sort((x, y) => y.at[0] - x.at[0]);
    let out = before;
    for (const p of top) out = out.slice(0, p.at[0]) + p.text + out.slice(p.at[1]);
    return outside(before, out, names).ok ? out : null;
}

// tune-11: one or more taken requests on one page, checked together against
// the oldest of their snapshots. The allowed blocks are theirs plus those of
// any request on the page settled done since the first of them was taken —
// that edit was checked already. A failing check is refused, nothing
// settled, while another request on the page is still taken; otherwise only
// what lies outside the allowed blocks is put back. A page unchanged since
// the snapshot settles nothing either: there is no edit to call done.
function done(ids) {
    const all = requests();
    const rs = [...new Set(ids)].map((id) => {
        const r = all.find((x) => x.id === id);
        if (!r) die('no request ' + id);
        if (r.status !== 'taken') die(id + ' is ' + r.status + ', not taken — run `tune.js wait` first');
        return r;
    });
    const live = liveOf();
    if (live) {
        if (rs.length > 1) die('live mode settles one request at a time, not ' + rs.map((r) => r.id).join(' '));
        return doneLive(rs[0], live);
    }
    const file = rs[0].file;
    const onPage = (x) => Boolean(x.file) && path.resolve(x.file) === path.resolve(file);
    const odd = rs.filter((r) => !onPage(r));
    if (odd.length) die(odd.map((r) => r.id).join(', ') + (odd.length === 1 ? ' edits' : ' edit') + ' another page than ' + rs[0].id + ' — settle each page with its own done');
    const snaps = rs.map((r) => path.join(STATE, r.id + '.before.html'));
    const first = snaps.reduce((a, b) => (fs.statSync(b).mtimeMs < fs.statSync(a).mtimeMs ? b : a));
    const before = fs.readFileSync(first, 'utf8');
    const after = fs.readFileSync(file, 'utf8');
    if (before === after) die('nothing changed on ' + file + ' since ' + rs.map((r) => r.id).join(', ') + ' was taken — edit the page, or `tune.js drop` the request', 1);
    const since = Math.min(...rs.map((r) => Date.parse(r.at)).filter(Number.isFinite));
    const checked = all.filter((x) => !rs.includes(x) && x.status === 'done' && onPage(x) && Date.parse(x.at) >= since);
    const own = [...new Set(rs.flatMap((r) => r.blocks || [r.block]))];
    const blocks = [...new Set(own.concat(checked.flatMap((x) => x.blocks || [x.block])))];
    const verdict = outside(before, after, blocks);
    if (verdict.ok) return settleAll(rs, true, [], 'only ' + blocks.join(', ') + ' changed');
    const open = all.filter((x) => !rs.includes(x) && statusOf(x, Date.now()) === 'taken' && onPage(x));
    if (open.length) {
        die(rs.map((r) => r.id).join(' ') + ' not settled — the edit reaches ' + verdict.touched.join(', ') + ', and ' + open.map((x) => x.id).join(', ')
            + ' on ' + file + ' is still taken; run `tune.js done ' + rs.concat(open).map((x) => x.id).join(' ') + '` to check them together', 1);
    }
    for (const r of rs) fs.writeFileSync(path.join(STATE, r.id + '.diff.txt'), diffLines(before, after));
    const kept = keepBlocks(before, after, blocks);
    fs.writeFileSync(file, kept === null ? before : kept);
    const back = kept === null || kept === before ? file + ' is back as it was' : 'only that is back as it was; the edit inside ' + own.join(', ') + ' stands';
    return settleAll(rs, false, verdict.touched, 'the edit changed ' + verdict.touched.join(', ') + '; ' + back);
}

// Settles a request nobody will finish — a `taken` one whose session ended, a
// `queued` one the user no longer wants — without reading its snapshot or
// touching the page. `done` stays the only path that checks an edit.
function drop(id) {
    const r = requests().find((x) => x.id === id);
    if (!r) die('no request ' + id);
    if (r.status !== 'queued' && r.status !== 'taken') die(id + ' is ' + r.status + ', nothing to drop');
    append({ id: r.id, status: 'dropped' });
    process.stdout.write('tune: ' + r.id + ' dropped\n');
}

// Live mode: nothing outside --src may have moved since `wait`, and the page
// has to rebuild from what did. A tracked file changed outside --src puts
// every changed file back; a stray new file outside --src is moved aside
// instead, and the --src edit stands.
function doneLive(r, live) {
    const snapFile = path.join(STATE, r.id + '.snap.json');
    if (!fs.existsSync(snapFile)) die(r.id + ' has no snapshot: a static `wait` took it; run `tune.js wait` again');
    const snap = JSON.parse(fs.readFileSync(snapFile, 'utf8'));
    const changed = compare(snap, live.src);
    const stray = changed.filter((p) => !live.src.includes(p));
    // A stray path with no snapshot entry and no HEAD content is something the
    // edit's own tooling created outside --src — a screenshot the page drops
    // beside itself, say — rather than a file the edit touched. Every one of
    // them has to be new, or one tracked file among them is still evidence the
    // edit reached outside --src, and the old all-or-nothing restore applies.
    const isNew = (p) => !Object.prototype.hasOwnProperty.call(snap.hashes, p) && headBytes(p) === null;
    if (stray.length && stray.every(isNew)) {
        for (const p of stray) {
            const aside = path.join(STATE, r.id + '.stray', p.replace(/[\\/]/g, '__'));
            fs.mkdirSync(path.dirname(aside), { recursive: true });
            fs.renameSync(p, aside);
        }
        return settle(r, true, [], stray.length + ' new file' + (stray.length === 1 ? '' : 's')
            + ' outside --src moved to ' + path.join(STATE, r.id + '.stray') + '; the --src edit stands');
    }
    if (stray.length) {
        restore(r.id, snap, changed);
        fs.writeFileSync(path.join(STATE, r.id + '.diff.txt'), stray.map((p) => '! ' + p + '\n').join(''));
        return settle(r, false, stray, 'the edit changed ' + stray.join(', ') + ' outside --src; every file it touched is back as it was');
    }
    if (!live.rebuild) return settle(r, true, [], 'nothing outside --src changed; no --rebuild, the proxied server reads --src as it is');
    const built = spawnSync(live.rebuild, { windowsHide: true, shell: true, encoding: 'utf8' });
    if (built.status !== 0) {
        restore(r.id, snap, changed);
        spawnSync(live.rebuild, { windowsHide: true, shell: true, encoding: 'utf8' });
        fs.writeFileSync(path.join(STATE, r.id + '.diff.txt'), String(built.stdout || '') + String(built.stderr || ''));
        return settle(r, false, ['(rebuild)'], '--rebuild `' + live.rebuild + '` exited ' + built.status + '; --src is back as it was and rebuilt');
    }
    return settle(r, true, [], 'rebuilt with `' + live.rebuild + '`');
}

// `--src` names the files an edit may touch. With a directory it comes with
// `--rebuild`, which regenerates the page from them; with `--proxy` it is
// required and `--rebuild` is optional, because a server that reads --src on
// every request needs nothing rebuilt.
function liveArgs(values, proxied) {
    if (values.src === undefined && values.rebuild === undefined && !proxied) return null;
    if (proxied && !values.src) die('--proxy needs --src: the files an edit may touch');
    if (!proxied && (!values.src || !values.rebuild)) die('--src and --rebuild go together: the files an edit may touch, and the command that rebuilds the page from them');
    const src = values.src.split(',').map((s) => s.trim()).filter(Boolean).map(rel);
    for (const f of src) if (!fs.existsSync(f)) die('no such --src file: ' + f);
    try {
        execFileSync('git', ['rev-parse', '--verify', 'HEAD'], { windowsHide: true, stdio: 'ignore' });
    } catch (e) {
        die('live mode compares the tree against git HEAD, and there is no HEAD here');
    }
    return { src, rebuild: values.rebuild || null };
}

function serveArgs(dir, values) {
    const port = values.port === undefined ? 7819 : Number(values.port);
    if (values.proxy === undefined) return serve(dir, port, liveArgs(values, false), null);
    if (dir) die('--proxy or a directory, not both: a proxied page comes from the server, a directory from disk');
    let upstream;
    try {
        upstream = new URL(values.proxy);
    } catch (e) {
        die('--proxy is not a url: ' + values.proxy);
    }
    if (upstream.protocol !== 'http:') die('--proxy takes an http:// url');
    return serve(null, port, liveArgs(values, true), upstream);
}

function main() {
    let parsed;
    try {
        parsed = parseArgs({ args: process.argv.slice(2), options: { port: { type: 'string' }, timeout: { type: 'string' }, src: { type: 'string' }, rebuild: { type: 'string' }, proxy: { type: 'string' } }, allowPositionals: true, strict: true });
    } catch (e) {
        die(e.message);
    }
    const { values, positionals } = parsed;
    const [cmd, arg] = positionals;
    if (cmd === 'serve' && (arg || values.proxy !== undefined)) return serveArgs(arg, values);
    if (cmd === 'wait') return wait(values.timeout === undefined ? WAIT_TIMEOUT_SEC : Number(values.timeout));
    if (cmd === 'done' && arg) return done(positionals.slice(1));
    if (cmd === 'drop' && arg) return drop(arg);
    return die('usage: tune.js serve <dir> [--port N] [--src <file,...> --rebuild "<cmd>"] | serve --proxy <url> --src <file,...> [--rebuild "<cmd>"] [--port N] | wait [--timeout S] | done <id> [<id>...] | drop <id>');
}

if (require.main === module) main();

module.exports = { WAIT_TIMEOUT_SEC, marksOf, pairOf };
