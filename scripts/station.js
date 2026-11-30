#!/usr/bin/env node
'use strict';
// The station: every fankeel session on this machine, on one page.
//
//   node scripts/station.js [--root <dir>]... [--scan <dir>]... [--open]
//   node scripts/station.js serve [--port <n>] [--idle <minutes>] [--detach] [--root <dir>]... [--open]
//
// The first form writes `<configDir>/fankeel/index.html` and prints the path;
// `hooks/leave.js` runs the same write at every session end, so the file is
// current whenever it is opened. The second form is a server on 127.0.0.1 that
// renders on every request and takes a POST from the page's clear buttons.
// `--port` defaults to the fixed `28888` and falls back to an ephemeral one only
// when that is taken; `--idle` defaults to never exiting — give it a number of
// minutes to bring back the old idle-exit behaviour. A second `serve` against
// the same config directory joins the first, printing its URL, rather than
// binding a second port: `<configDir>/fankeel/serve.json` is what it reads to
// know. `--detach` runs the server as a background process and returns once
// that file appears, so closing the terminal does not take the station with
// it. `hooks/inject.js` starts one the same way on a `/fankeel` prompt when
// none answers (`ensureServe` in lib/serve.js); no session holds a port of its own.
// `--scan` walks a directory for registries once; what it finds is remembered
// in `<configDir>/fankeel/roots.json`, so it is run once per drive. With no
// roots.json at all — this config dir's first-ever run — every drive is
// scanned that way automatically, under a wall-clock budget rather than
// waiting for `--scan` to be typed; `--forget <dir>` is the other direction,
// dropping one remembered root now that a gone one is kept for good.
//
// Zero dependencies, as everywhere in this repository: `node:http` and a form.
// The per-run nonce is what stops a page on some other origin from posting to
// this port. The address is loopback, and with `station.remote` off every Host
// but loopback's is refused with 421; on, `tailscale serve` is the one way in
// from off this machine, and what it may reach is `policy` in lib/remote.js.
const fs = require('node:fs');
const path = require('node:path');
const { readObject } = require('../lib/json.js');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');
const { parseArgsOrExit } = require('../lib/cli.js');
const station = require('../lib/station.js');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { serveRecordPath, readServeRecord, probe, health, diskFingerprint } = require('../lib/serve.js');
const { readBody } = require('../lib/body.js');
const { clearEntry } = require('../lib/clear.js');
const profile = require('../lib/profile.js');
const handoff = require('../lib/handoff.js');
const board = require('../lib/board.js');
const boardEdit = require('../lib/board-edit.js');
const { CATEGORIES } = require('../lib/board-look.js');
const docsearch = require('../lib/docsearch.js');
const detail = require('../lib/detail.js');
const compare = require('../lib/compare.js');
const spendrange = require('../lib/spendrange.js');
const conversation = require('../lib/conversation.js');
const { entriesOf, summarise } = require('../lib/usage.js');
const todoCheck = require('./todo-check.js');
const todoFiles = require('../lib/todo.js');
const remote = require('../lib/remote.js');
const gatepage = require('../lib/gatepage.js');
const peers = require('../lib/peers.js');
const rcseen = require('../lib/rcseen.js');
const tailscale = require('../lib/tailscale.js');
const qr = require('../lib/qr.js');
const os = require('node:os');
const mobile = require('../lib/mobile.js');
const phone = require('../lib/phone.js');
const contextLib = require('../lib/context.js');
const jussay = require('../lib/jussay.js');

// One TODO line, an entry's description or a TODO.md bullet, in the shape todo-check reads: the text,
// then the link it points at. `POST /todo` writes it. Moved here verbatim from the old page's
// assets/station/dispatch-table.js when that page went (docs/03-decisions/2026-11-17-station-react-cutover.md).
function todoEntry(text, link) {
    const l = String(link || '').trim();
    const label = l ? (l.split('#')[0].split('/').pop() || l) : '';
    return String(text || '').replace(/\s+/g, ' ').trim() + (l ? ' — [' + label + '](' + l + ')' : '');
}

const PLUGIN = path.resolve(__dirname, '..');
const ASSETS = path.join(PLUGIN, 'assets', 'station');

// The files `serve` still answers from ASSETS, by name, now that the old page is gone
// (docs/03-decisions/2026-11-17-station-react-cutover.md): the QR decoder the phone's scanner loads,
// and the flow diagrams scripts/flows.js generates (flows.json, todo-batch index 共用介面). A list, so
// nothing else under the plugin directory is reachable by url.
const SERVED = ['vendor/jsqr.js', 'flows.json'];
const STATIC = new RegExp('^/station/(' + SERVED.map((n) => n.replace(/\./g, '\\.')).join('|') + ')$');
const TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8' };
// Station v2 (docs/99-archive/2026-11-12-station-v2-design.md §4): the files
// `npm --prefix station-ui run build` writes into assets/station-v2/, by name, the same closed-list
// rule as STATIC, so nothing else under the plugin directory is reachable through /station-v2/.
// editor.js and review.js are the 檔案 and 回顧 pages' deferred bundles, editor.css and review.css
// their styles when the build splits them out (station redesign design §8); like app.js they need
// a paired device through the tailnet, and the unpaired /m never loads them.
const V2_ASSETS = path.join(PLUGIN, 'assets', 'station-v2');
const STATIC_V2 = /^\/station-v2\/(index\.html|app\.js|app\.css|editor\.js|review\.js|editor\.css|review\.css)$/;
// The v2 page as `/`, `/v2` and `/m` answer it. `v2Shell` points index.html's two relative references
// at /station-v2/. `v2Phone` inlines them instead: through the tailnet /m is open (lib/remote.js OPEN_GET)
// and /station-v2/* needs a paired device, yet a phone that has not paired still has to draw the pairing
// screen. A `</script` inside the bundle is escaped so it cannot close the inline tag early.
const v2File = (name) => fs.readFileSync(path.join(V2_ASSETS, name), 'utf8');
function v2Shell() {
    return v2File('index.html').replace(/(src|href)="app\./g, '$1="/station-v2/app.');
}
function v2Phone() {
    const css = v2File('app.css');
    const js = v2File('app.js').replace(/<\/script/gi, '<\\/script');
    return v2File('index.html')
        .replace('<link rel="stylesheet" href="app.css">', () => '<link rel="manifest" href="/m/manifest.webmanifest">\n'
            + '<link rel="icon" href="/m/icon.svg" type="image/svg+xml">\n<style>' + css + '</style>')
        .replace('<script src="app.js"></script>', () => '<script>' + js + '</script>\n'
            + '<script>if (\'serviceWorker\' in navigator) navigator.serviceWorker.register(\'/sw.js\');</script>');
}
const V2_MISSING = 'no such asset: station v2 is not built (npm --prefix station-ui run build)';
// Station v3 (docs/99-archive/2026-11-27-station-v3-design.md §2, §3): the second front end
// `npm --prefix station-ui run build` writes into assets/station-v3/, served by name the same closed-list
// way as STATIC_V2. `/v3` is its index.html with the relative references pointed at /station-v3/ and
// the empty `fk-nonce` meta filled with this run's nonce, which station-ui/src/v3/api.ts postForm reads
// for every POST. `dir` is `opts.v3Assets` in tests. There is no phone copy: /m stays v2's (design, Cut).
const V3_ASSETS = path.join(PLUGIN, 'assets', 'station-v3');
const STATIC_V3 = /^\/station-v3\/(index\.html|app\.js|app\.css)$/;
const v3File = (dir, name) => fs.readFileSync(path.join(dir, name), 'utf8');
function v3Shell(dir, nonce) {
    return v3File(dir, 'index.html')
        .replace(/(src|href)="(?:\.\/)?app\./g, '$1="/station-v3/app.')
        .replace('<meta name="fk-nonce" content="">', () => '<meta name="fk-nonce" content="' + nonce + '">');
}
const V3_MISSING = 'no such asset: station v3 is not built (npm --prefix station-ui run build)';

// The phone's service worker, served at /sw.js so its scope can be the whole origin
// (docs/90-agent/plans/2026-10-21-station-remote-design.md §4). It caches the shell only: /m, which
// carries its script and stylesheet inline, plus the manifest and the icon. It serves those network
// first and falls back to the cached copy. fankeel-m-2, because fankeel-m-1 held the old page's files.
const SW = `'use strict';
var CACHE = 'fankeel-m-2';
var FILES = ['/m', '/m/manifest.webmanifest', '/m/icon.svg'];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf('fankeel-m-') === 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var u = new URL(req.url);
    if (u.origin !== self.location.origin || FILES.indexOf(u.pathname) < 0) return;
    e.respondWith(fetch(req).then(function (res) {
        if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { return c.put(u.pathname, copy); });
        }
        return res;
    }).catch(function () {
        return caches.match(u.pathname).then(function (hit) { return hit || Response.error(); });
    }));
});
`;
const CHARTROOM = /^\/chartroom\/([^/?#]+)(.*)$/;
const SVG_CSP = { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" };

// `--root`/`--scan` are `multiple: true`: `values.root`/`values.scan` come
// back as an array of every occurrence, in order, rather than a hand-rolled
// `.push()` per token. `strict: true` is what refuses an unrecognised flag;
// the shapes it throws for — an unknown option, or a declared flag given no
// value — are caught in lib/cli.js and turned into the same
// `station: unknown argument <flag>` message and exit code this file has
// always used, so a script piping this CLI's stderr sees no difference.
// `serve` is the one positional this file reads; any other bare word is the
// same unknown-argument refusal.
const OPTIONS = {
    open: { type: 'boolean' },
    root: { type: 'string', multiple: true },
    scan: { type: 'string', multiple: true },
    forget: { type: 'string' },
    port: { type: 'string' },
    idle: { type: 'string' },
    detach: { type: 'boolean' },
    json: { type: 'boolean' },
};

function parseArgs(argv) {
    const { values, positionals } = parseArgsOrExit('station', argv, OPTIONS);
    const extra = positionals.filter((p) => p !== 'serve');
    if (extra.length) {
        process.stderr.write('station: unknown argument ' + extra[0] + '\n');
        process.exit(2);
    }
    return {
        verb: positionals.includes('serve') ? 'serve' : null,
        roots: values.root || [],
        scan: values.scan || [],
        open: Boolean(values.open),
        port: values.port !== undefined ? (Number(values.port) || 0) : 28888,
        portWasExplicit: values.port !== undefined,
        idleMs: values.idle !== undefined ? (Number(values.idle) || 10) * 60e3 : 0,
        forget: values.forget !== undefined ? values.forget : null,
        json: Boolean(values.json),
        detach: Boolean(values.detach),
    };
}

// Undoes what Task 6 made permanent: a root that has gone stays remembered
// forever, on purpose, so putting one down needs a name rather than a wait.
// Writes the same way `rememberRoots` does — a sibling, then a rename — since
// `hooks/leave.js` can rewrite this same file at any moment. Reads the file
// itself rather than through `station.readRoots` — that reader drops any
// value that is not an ISO-date string, which is exactly the shape of the
// `scannedAt` record, so building "before" from it would erase that record
// on every `--forget` call regardless of which root was named.
function forget(configDir, dir) {
    const target = path.resolve(dir);
    const file = station.rootsPath(configDir);
    const before = readObject(file) || {};
    const known = Object.prototype.hasOwnProperty.call(before, target);
    const after = Object.assign({}, before);
    delete after[target];
    fs.mkdirSync(path.dirname(file), { recursive: true });
    registry.writeAtomic(file, JSON.stringify(after, null, 2) + '\n');
    // Reported count is roots only, the same predicate `readRoots` filters
    // by — `scannedAt` is kept in the file above but is not one to list here.
    const left = Object.keys(after)
        .filter((k) => typeof after[k] === 'string' && Number.isFinite(Date.parse(after[k])))
        .sort();
    process.stdout.write((known ? 'forgot ' + target : target + ' was not remembered') + '\n'
        + (left.length ? left.length + ' remembered: ' + left.join(', ') : '0 remembered') + '\n');
}

// Ends a session's process (design F2 停止 session). On Windows taskkill /T
// ends what it started too — the CLI's Bash calls and agents — as
// lib/suite.js:755 does for a suite task; elsewhere SIGTERM goes to that one
// pid only.
function killTree(pid) {
    if (process.platform === 'win32') {
        const r = spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
        return r.status === 0;
    }
    try {
        process.kill(pid, 'SIGTERM');
        return true;
    } catch (e) {
        return false;
    }
}

// Five seconds is what a person will wait for a command they typed; anything
// the budget cuts short is still reachable by naming it with `--scan`. This
// runs only from `main()` below, never from `station.write()` — `hooks/inject.js`
// calls `write()` on every `/fankeel` prompt, and a walk measured at 10.7
// seconds for one drive would stall the prompt that triggered it.
const AUTO_BUDGET_MS = 5000;

// A directory the user named is not a directory nobody asked about, so `--scan`
// gets its own, longer budget: it is the escape hatch for whatever the
// automatic walk above could not reach, and a minute is what someone who typed
// a path will sit through. It is still a bound — before this, `--scan` ran with
// `deadline: Infinity`, so the walk had nothing but depth stopping it and the
// page's `the scan ran out of time` line could not be reached from here.
const SCAN_BUDGET_MS = 60000;

// One place the budget is turned into a deadline, because it is applied at two
// call sites — `main()` for a `--scan` typed on the command line, `serve()` once
// per request for a `--scan` it was started with — and two copies of
// `Date.now() + SCAN_BUDGET_MS` is how one of them quietly loses its bound. A
// run with nothing to scan gets no deadline: the walk it is not doing needs no
// clock, and `discover` reads an absent one as `Infinity` for the rest.
function scanDeadline(scan) {
    return scan && scan.length ? Date.now() + SCAN_BUDGET_MS : undefined;
}

// Every drive this machine has, each checked for existence rather than listed
// by any OS call — Node carries no dependency-free API for that, and an
// existence check on a drive letter is instant where walking one is not.
function driveRoots() {
    if (process.platform !== 'win32') return ['/'];
    const out = [];
    for (let c = 65; c <= 90; c++) {
        const root = String.fromCharCode(c) + ':' + path.sep;
        try {
            if (fs.existsSync(root)) out.push(root);
        } catch (e) { /* not a drive */ }
    }
    return out.length ? out : ['/'];
}

// One shared deadline across every drive, so a slow first drive leaves nothing
// for the rest rather than each getting its own five seconds.
function autoScan() {
    const started = Date.now();
    const deadline = started + AUTO_BUDGET_MS;
    const roots = [];
    let depthCuts = 0;
    let timedOut = false;
    for (const drive of driveRoots()) {
        const found = station.scanRoots(drive, undefined, { deadline });
        roots.push(...found.roots);
        depthCuts += found.depthCuts;
        if (found.timedOut) timedOut = true;
    }
    return { roots, depthCuts, timedOut, ms: Date.now() - started };
}

// The record of the first-run walk, written beside the roots so a reader can
// see when the machine was last swept and what stopped the sweep.
//
// It is not what stops a second walk. `main()` decides that on whether
// `roots.json` exists at all, and every `station.write()` — the `/fankeel`
// prompt's included — creates it. So the guard is the file, and this key is
// the record of what the file's creation replaced. `lib/station.js`'s
// `rememberRoots` carries every non-root key across, which is what keeps this
// one alive past the next hook; before it did, this record survived exactly
// until the first prompt after the scan.
function writeScanRecord(configDir, record) {
    const file = station.rootsPath(configDir);
    const data = readObject(file) || {};
    data.scannedAt = record;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    registry.writeAtomic(file, JSON.stringify(data, null, 2) + '\n');
}

// station-55: what a page load gets from a station whose code changed on disk
// after it started. The station is closing behind it; this polls the health
// route on the same origin until another pid answers, then reloads, so the
// tab lands on the fresh station without anyone pressing anything.
function restartPage(pid) {
    return '<!doctype html>\n<html lang="zh-Hant" data-fankeel-restart><head><meta charset="utf-8"><title>fankeel station</title></head><body>\n'
        + '<p>監控站的程式在磁碟上改了，正在重新啟動… / The station\'s code changed on disk; restarting…</p>\n'
        + '<script>(function poll(){fetch("/station/health",{cache:"no-store"}).then(function(r){return r.json();})'
        + '.then(function(b){if(b.pid!==' + Number(pid) + ')location.reload();else setTimeout(poll,300);},function(){setTimeout(poll,300);});})();</script>\n'
        + '</body></html>\n';
}

// station-55: the arguments a station hands its successor — its own, less
// `serve`, `--detach`, `--open` and any `--port`, plus the port it held, so
// the tab that asked reloads onto the same address and no second browser opens.
function successorArgs(argv, port) {
    const out = [];
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === 'serve' || a === '--detach' || a === '--open' || a.startsWith('--port=')) continue;
        if (a === '--port') { i++; continue; }
        out.push(a);
    }
    return out.concat(['--port', String(port)]);
}

function openInBrowser(target) {
    const [cmd, args] = process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', target]]
        : process.platform === 'darwin' ? ['open', [target]] : ['xdg-open', [target]];
    try {
        spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    } catch (e) {
        process.stderr.write('station: could not open a browser; open ' + target + ' yourself\n');
    }
}

// The one write behind 記成 TODO. The entry goes under `## Needs a decision` in
// the project's TODO.md, and only once `scripts/todo-check.js`'s own `check()`
// has passed it: the line is put into a copy of the file, written beside the
// file so its link resolves from the same directory against the same
// `docs.json`, and any problem the copy has that the file had not is the
// refusal, named. todo-check exports only the whole-file check, and that is
// the point: the rules stay in one place.
function addTodo(file, entry) {
    if (!entry.trim()) return { status: 400, text: 'empty entry — nothing to write' };
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return { status: 404, text: 'no TODO.md at ' + file };
    }
    const lines = text.split('\n');
    const at = lines.findIndex((l) => /^##\s+Needs a decision\s*$/.test(l));
    if (at < 0) return { status: 409, text: 'no "## Needs a decision" heading in ' + file };
    let put = at + 1;
    while (put < lines.length && !/^#{1,6}\s/.test(lines[put])) put++;
    while (put > at + 1 && !lines[put - 1].trim()) put--;
    const next = lines.slice(0, put).concat(['- ' + entry], lines.slice(put)).join('\n');
    const copy = path.join(path.dirname(file), '.TODO.station-' + process.pid + '.md');
    const key = (p) => p.kind + '\n' + p.detail;
    try {
        fs.writeFileSync(copy, next);
        const had = new Map();
        for (const p of todoCheck.check(file).problems) had.set(key(p), (had.get(key(p)) || 0) + 1);
        const seen = new Map();
        for (const p of todoCheck.check(copy).problems) {
            seen.set(key(p), (seen.get(key(p)) || 0) + 1);
            if (seen.get(key(p)) > (had.get(key(p)) || 0)) return { status: 400, text: p.kind + ' — ' + p.detail };
        }
    } finally {
        try { fs.unlinkSync(copy); } catch (e) { /* already gone */ }
    }
    registry.writeAtomic(file, next);
    return { status: 201, text: '- ' + entry };
}

// 記成 TODO where the project keeps entry files: the entry is written through
// `lib/todo.js`'s `add`, the one writer, with the body the form sent, and the
// same before-and-after `check()` on the project directory decides — a
// problem the folder has now that it did not have before (a dead link; a `thin body` is only a warning now) is the refusal, and the file comes out again.
// todo-acceptance §2: the body passes the entry lint `todo.js new` runs
// (lib/todolint.js, as a decision entry with no --from) before anything is
// written, and the entry carries the accept: hash of its three sections —
// without it todo-check's `no accept` is a new problem and refuses it below.
function addTodoFile(dir, text, link, body) {
    if (!String(text || '').trim()) return { status: 400, text: 'empty entry — nothing to write' };
    const { lint, acceptHash } = require('../lib/todolint.js');
    const key = (p) => p.kind + '\n' + p.detail;
    const had = new Map();
    for (const p of todoCheck.check(dir).problems) had.set(key(p), (had.get(key(p)) || 0) + 1);
    const filed = String(body || '').trim();
    let made;
    try {
        const fields = todoFiles.fromLine(text, link, 'decision');
        const said = lint(filed, { state: fields.state, froms: [], root: dir, plugin: path.join(__dirname, '..') });
        if (said.length) return { status: 400, text: 'entry lint — ' + said.join('\n') };
        made = todoFiles.add(dir, Object.assign(fields, { body: filed, accept: acceptHash(filed) }));
    } catch (e) {
        return { status: 400, text: e.message };
    }
    const seen = new Map();
    for (const p of todoCheck.check(dir).problems) {
        seen.set(key(p), (seen.get(key(p)) || 0) + 1);
        if (seen.get(key(p)) > (had.get(key(p)) || 0)) {
            fs.unlinkSync(made.path);
            return { status: 400, text: p.kind + ' — ' + p.detail };
        }
    }
    return { status: 201, text: made.id };
}

async function serve(opts) {
    const configDir = opts.configDir || live.liveConfigDir();
    const gatherOpts = { configDir, roots: opts.roots || [], scan: opts.scan || [], cwd: process.cwd() };
    // The leads this call was given — its own `cwd`, `--root`, `--scan` —
    // written to `roots.json` however this call ends, joining an existing
    // station or binding a fresh one. `discover` re-reads that file on every
    // render, so on a join this is the whole point: the running server's next
    // render sees what only this call was told. `gather` is read-only;
    // `rememberRoots` is the one write, and its own failure is only
    // housekeeping — the join or the bind above it already succeeded.
    const rememberLeads = () => {
        try {
            const model = station.gather(Object.assign({}, gatherOpts, { deadline: scanDeadline(gatherOpts.scan) }));
            station.rememberRoots(configDir, model.registries, Date.now());
        } catch (e) { /* housekeeping; the join or bind above already succeeded */ }
    };
    // A second `serve` against the same configDir joins the first rather than
    // binding a second port, and a busy one counts as there: `health` answers
    // `answered` for a station naming the recorded pid, `busy` for that pid
    // running while its health route times out mid-`gather()`, and `dead`
    // otherwise — a recycled pid, or a port some other process now holds.
    const existing = readServeRecord(configDir);
    if (existing && (await health(existing, 500)).state !== 'dead') {
        if (opts.open) openInBrowser(existing.url);
        rememberLeads();
        return { url: existing.url, close() {}, joined: true };
    }
    if (existing) {
        // A record naming a dead pid, or a live pid whose port answers as
        // something other than this station, must not outlive this check — a
        // second call reading it before this one rebinds would see the same
        // stale answer.
        try { fs.unlinkSync(serveRecordPath(configDir)); } catch (e) { /* already gone */ }
    }
    const nonce = crypto.randomBytes(16).toString('hex');
    // docs/90-agent/plans/2026-10-21-station-remote-design.md §1-§2: the
    // tailnet address `tailscale serve` gives this port while the machine
    // profile's `station.remote` is on and Tailscale agreed. `dnsName` null is
    // remote off, and then every Host but loopback's is refused. `boundPort` is
    // the first port bound — the fixed-port retry leaves the proxy where it
    // is — and `recordData` the last record written, rewritten when this moves.
    let tailnet = { on: false, dnsName: null, url: null, warning: null };
    let boundPort = null;
    // Whether this run's `ensureServe` made the proxy (`already: false`). Only
    // then does the station take it down: one found already there was put up
    // by someone else, or by a run that will not come back for it.
    let madeServe = false;
    let recordData = null;
    // One timestamp for this run, reused by `/station/health` and every write
    // of `serve.json` below — a record rewritten once the fixed-port retry
    // succeeds names the same start time as its first write, not the moment
    // the retry happened to land.
    const started = new Date().toISOString();
    // Computed once, not per request — the same reasoning as `started`
    // above. A `lib/station.js` or `assets/station/station.js` edited after
    // this process started serving is invisible to it either way: the
    // require cache holds what was on disk at `:37` and `:44`. Recomputing
    // this on every `/station/health` request would answer a question the
    // files on disk can no longer help this process answer honestly.
    const fingerprint = diskFingerprint(PLUGIN);
    // station-118: this serve()'s name in /station/v3/now.json. A /v3 tab polls only the JSON, so a
    // tab that remembers one boot and reads another knows the station restarted under it. The pid
    // alone repeats when one process serves twice (the tests), so six random bytes go after it.
    const boot = process.pid + '-' + crypto.randomBytes(6).toString('hex');
    // station-55: `/fankeel` is not the only one who asks whether this process
    // is running old code — a page load from this machine asks too, below in
    // the handler, when `opts.onStale` is given (only `main()` gives it; the
    // tests that call `serve()` in-process do not). `restart` answers nothing
    // itself: the request that found the change has its page already, and
    // this closes every listener and `serve.json`, waits for the port to be
    // free, and hands it to `onStale`, which starts the successor on it.
    let closeAll = null;
    let restarting = false;
    const stale = () => diskFingerprint(PLUGIN) !== fingerprint;
    const restart = () => {
        if (restarting || !closeAll) return;
        restarting = true;
        const port = recordData ? recordData.port : boundPort;
        const open = [server, fixedServer].filter((s) => s && s.listening);
        const closed = open.map((s) => new Promise((r) => { s.once('close', r); }));
        closeAll();
        // Node 22 closes idle keep-alive sockets on close(); one still busy
        // gets two seconds to finish before it is cut.
        const force = setTimeout(() => { for (const s of open) s.closeAllConnections(); }, 2000);
        force.unref();
        Promise.all(closed).then(() => {
            clearTimeout(force);
            opts.onStale(port);
        });
    };
    // What this server remembers between requests: every session's detail,
    // held while `keyOf` says nothing under it moved (`detailOf` in
    // lib/detail.js). The page re-reads the list every three seconds and the
    // detail it shows while its session is live; without this each re-read
    // parsed every cached detail on the machine again.
    const memo = new Map();
    // The focus page's payloads (lib/station.js `focusOf`), held per session
    // while the files they were read from keep their mtimes, and the registry
    // root each session id was last found under. Neither runs gather().
    const focusMemo = new Map();
    const focusRoots = new Map();
    const focusRoot = (id) => {
        const known = focusRoots.get(id);
        const there = (r) => { const f = registry.sessionPath(r, id); return Boolean(f) && fs.existsSync(f); };
        if (known && there(known)) return known;
        // `--scan` walks are left out: a root they found is in roots.json already.
        const root = station.discover(Object.assign({}, gatherOpts, { scan: [] })).roots.find(there) || null;
        if (root) focusRoots.set(id, root);
        return root;
    };
    // The one conversation last asked for, read once and held while `keyOf`
    // says its transcript has not moved: turning a page must not parse a
    // 20 MB transcript again.
    let talked = null;
    // Every session row the 花費 page's range report has read, by transcript,
    // held while `keyOf` says its files have not moved (lib/spendrange.js).
    const spendMemo = new Map();
    // Every Chartroom handler this run has built, one per registry root,
    // each on that root's first `/chartroom/<name>/` request; `close()`
    // below closes them all.
    const boards = new Map();
    // Held across gathers by lib/station.js: each inactive session's row while
    // its entry file and transcript stat the same, and each build directory's
    // file count for a minute (`rowMemo`, `buildMemo` in `gather()`).
    const rowMemo = new Map();
    const buildMemo = new Map();
    // A deadline is an absolute moment, so it is taken per request rather than
    // once at listen: a `--scan` here is re-walked on every render, and one
    // timestamp fixed at startup would leave every later request walking with a
    // deadline already spent. The transcript budget is `write()`'s: past it a
    // request answers from what is cached and the next one carries on, so a
    // cache from an older VERSION is read again a few sessions at a time rather
    // than all in one request the page gives up on.
    const modelNow = (extra) => station.gather(Object.assign({}, gatherOpts,
        { deadline: scanDeadline(gatherOpts.scan), memo, rowMemo, buildMemo, detailBudgetMs: station.DETAIL_BUDGET_MS }, extra));
    // What `/station/station-data.js`, `/station/search` and an ended
    // session's `/station/detail/<id>.js` answer from: one gather() for every
    // request inside `memoMs`, dropped sooner when any registry's sessions/
    // directory moves — every entry write renames a file into it. The window
    // stays: a live session's transcript and agents move without the registry
    // moving. gather() is synchronous, so requests arriving together are served
    // one after another and all but the first read this. A POST drops it.
    const memoMs = Number.isFinite(opts.memoMs) ? opts.memoMs : 2000;
    let shared = null;
    // The roots the last gather found: the stamp is taken before the next
    // gather runs, when only these are known.
    let known = [];
    const stampOf = (roots) => roots.map((root) => {
        try {
            return fs.statSync(path.join(registry.stateDir(root), 'sessions')).mtimeMs;
        } catch (e) {
            return 0;
        }
    }).join(',');
    const sharedModel = () => {
        if (shared && Date.now() - shared.at < memoMs && stampOf(known) === shared.stamp) return shared.model;
        // Stamped before the gather, so an entry written while it runs reads
        // as moved on the next request instead of as already seen. A first
        // gather, or one that found other roots, can only be stamped after.
        const before = stampOf(known);
        const model = modelNow();
        const roots = model.registries.map((r) => r.root);
        const same = roots.length === known.length && roots.every((r, i) => r === known[i]);
        known = roots;
        shared = { at: Date.now(), model, stamp: same ? before : stampOf(roots) };
        return model;
    };
    let timer = null;
    let server;
    let fixedServer = null;
    const touch = () => {
        if (timer) { clearTimeout(timer); timer = null; }
        if (!(opts.idleMs > 0)) return;
        timer = setTimeout(() => {
            teardownRemote();
            server.close();
            // Off by default: `serve()` is also called in-process by tests
            // (station-cli, station-detail, station-todo), and an idle exit
            // there would end that whole test file's own process rather than
            // a station's — silently, with exit code 0, so `node --test`
            // reports no failure and the file's remaining tests simply never
            // ran. Only `main()`'s own `serve` verb — the real `--idle`
            // flag — opts in.
            if (opts.exitOnIdle === true) process.exit(0);
        }, opts.idleMs);
    };
    // Named rather than inline, so a second `http.createServer` — the
    // fixed-port retry below — answers with the same routes rather than a
    // stub that only occupies the port.
    const handler = async (req, res) => {
        touch();
        const url = new URL(req.url, 'http://127.0.0.1');
        // One way to answer: status, an optional content type, the body, and
        // any further headers. A 303 passes `null` for the type and no body.
        const send = (code, type, body, headers) => {
            res.writeHead(code, Object.assign(type ? { 'content-type': type } : {}, headers));
            res.end(body);
        };
        const fail = (code, msg) => send(code, 'text/plain', msg + '\n');
        const noStore = { 'cache-control': 'no-store' };
        const redirect = (to) => send(303, null, undefined, { location: to });
        // The v2 pages post with `Accept: application/json` and read the answer (index 共用介面
        // 「JSON 端點」); a plain form post keeps its redirect.
        const wantsJson = /application\/json/.test(String(req.headers.accept || ''));
        const json = (code, value) => send(code, 'application/json; charset=utf-8', JSON.stringify(value));
        // docs/90-agent/plans/2026-10-21-station-remote-design.md §1, §3: who
        // is asking. Off, only loopback is answered — a DNS-rebinding page's
        // Host is refused here too. Through the tailnet, `remote.policy`
        // decides: the phone page and pairing are open, the card's own routes
        // are this machine's, and the rest needs a paired device's cookie; every
        // POST from there also needs the tailnet Origin.
        const kind = remote.hostKind(req.headers, tailnet.on ? tailnet.dnsName : null);
        if (!kind) return fail(421, 'this station answers on 127.0.0.1 only');
        // `/v3` through the tailnet follows `/v2`'s rule: a paired phone asking `?full=1` gets the page,
        // anything else goes to /m. It is asked here, ahead of the policy, because /v3 is not in
        // lib/remote.js OPEN_GET, and an unpaired phone would otherwise meet the policy's 401 rather than /m.
        if (kind === 'tailnet' && req.method === 'GET' && url.pathname === '/v3'
            && !(url.searchParams.get('full') === '1' && remote.deviceFor(configDir, remote.tokenOf(req.headers.cookie), Date.now()))) return redirect('/m');
        let device = null;
        if (kind === 'tailnet') {
            const rule = remote.policy(req.method, url.pathname);
            // The policy reads the normalised pathname, the Chartroom hand-off
            // below the raw url: `/chartroom/p/../../station/x` is `device` to
            // one and Chartroom's to the other, so either refuses it here.
            if (rule === 'local' || CHARTROOM.test(req.url) || CHARTROOM.test(url.pathname)) return fail(403, 'this route answers on this machine only');
            if (req.method === 'POST' && !remote.sameOrigin(req.headers, tailnet.dnsName)) return fail(403, 'wrong origin');
            if (rule === 'device') {
                device = remote.deviceFor(configDir, remote.tokenOf(req.headers.cookie), Date.now());
                if (!device) return fail(401, 'pair this phone first: scan the QR on the station\'s 手機遠端 card');
            }
        }
        if (req.method === 'POST') shared = null;
        // `/chartroom/<name>/…` is a registry root's architecture board, drawn
        // read-only by the vendored render code (lib/board.js `boardPage`) —
        // no Chartroom install, no profile key (station-chartroom-vendored-1).
        // It answers before the nonce check on purpose: only loopback gets
        // here — any other Host, the tailnet's included, was refused above —
        // and the page takes no write, a POST being its own 405. `<name>` is
        // the root's folder name; no trailing slash is sent on to the slash,
        // so the page's relative `board.svg` stays under its own prefix.
        const chartroomHit = CHARTROOM.exec(req.url);
        if (chartroomHit) {
            let name;
            try { name = decodeURIComponent(chartroomHit[1]); } catch (e) { name = chartroomHit[1]; }
            const roots = sharedModel().registries.filter((r) => !r.gone && path.basename(r.root) === name).map((r) => r.root);
            if (roots.length === 0) return fail(404, 'no registered project is named ' + name);
            if (roots.length > 1) return fail(409, 'two registered projects are named ' + name + ': ' + roots.join(', '));
            const rest = chartroomHit[2];
            if (!rest.startsWith('/')) return redirect('/chartroom/' + chartroomHit[1] + '/' + rest);
            let page = boards.get(roots[0]);
            if (!page) {
                const file = station.boardPath(roots[0]);
                if (!fs.existsSync(file)) return fail(404, 'no architecture board here: put one at ' + file);
                page = board.boardPage(file, name);
                boards.set(roots[0], page);
            }
            req.url = rest.startsWith('/') ? rest : '/' + rest;
            return page(req, res);
        }
        // Every POST carries the nonce this server printed, or — through the
        // tailnet, where the nonce is no key — a paired device's cookie, checked
        // above. One with neither is refused before its form is read further;
        // null tells the route to stop. With no `max` the body is cut at readBody's 64 KB, which
        // every form but a file save fits in. A route that passes `max` gets the body whole or
        // none of it: past `max` it answers the save's refusal, because a kept prefix posted to
        // /station/files/write once overwrote a file with its first 64 KB and answered ok.
        // On loopback the nonce alone is no proof of this page: /station/station-data.js hands it
        // to any website that loads it as a <script>, and a no-cors form then carries it. The
        // browser's own word on where a post came from is refused when it names another origin;
        // a client that sends neither header (curl, node) is no browser page. The tailnet has its
        // own Origin check above.
        const foreign = () => {
            if (req.headers['sec-fetch-site'] === 'cross-site') return true;
            if (kind !== 'loopback') return false;
            if (req.headers.origin === undefined) return false;
            try {
                return new URL(req.headers.origin).host !== String(req.headers.host || '').toLowerCase();
            } catch (e) {
                return true;
            }
        };
        // station-112: every POST that reads a body asks this first — formOf below, /phone/upload
        // and /station/remote/pair, which read their own. True when the 403 has been answered.
        // `sec-fetch-site: cross-site` is refused from any Host: on the tailnet the Origin check
        // above already stops a foreign Origin, and this is the browser's own word besides it.
        const refuseForeign = () => {
            if (!foreign()) return false;
            fail(403, 'cross-site post refused: open the page this server printed and try again');
            return true;
        };
        const formOf = async (max) => {
            if (refuseForeign()) return null;
            const raw = await readBody(req, max === undefined ? undefined : { max: max + 1 });
            if (max !== undefined && raw.length > max) {
                send(200, 'application/json; charset=utf-8', JSON.stringify({ ok: false, reason: 'refused' }), noStore);
                return null;
            }
            const form = new URLSearchParams(raw);
            if (device || form.get('nonce') === nonce) return form;
            fail(403, 'wrong nonce: open the page this server printed and try again');
            return null;
        };
        // The routes that act on one registry of the page read the form and find
        // that registry the same way. Null when the nonce refused it, which has
        // already answered; `reg` is undefined when no registry matched, and
        // each route says that in its own 404.
        const formAndRegistry = async () => {
            const form = await formOf();
            if (!form) return null;
            const reg = modelNow().registries.find((r) => r.root === path.resolve(form.get('root') || ''));
            return { form, reg };
        };
        // Through the tailnet `/` is the phone's page (design §4); this
        // machine's own browser keeps the desktop page there.
        // `?full=1` is the phone's way to the settings page, for a paired phone only.
        if (kind === 'tailnet' && req.method === 'GET' && url.pathname === '/'
            && !(url.searchParams.get('full') === '1' && remote.deviceFor(configDir, remote.tokenOf(req.headers.cookie), Date.now()))) return redirect('/m');
        // station-55, station-97: a page load from this machine is where a station finds
        // out its code moved under it — `/`, `/v2`, `/v3` and a focus page, which a browser may
        // be the only one to have open. Through the tailnet `/`, `/v2` and `/v3` are the phone's
        // and the health route is closed, so only loopback asks.
        if (req.method === 'GET' && kind === 'loopback' && typeof opts.onStale === 'function' && closeAll
            && (url.pathname === '/' || url.pathname === '/v2' || url.pathname === '/v3' || url.pathname.startsWith('/f/')) && (restarting || stale())) {
            res.on('finish', restart);
            return send(200, 'text/html; charset=utf-8', restartPage(process.pid), noStore);
        }
        // Station v2 at the root (docs/03-decisions/2026-11-17-station-react-cutover.md): `/` and `/v2` are
        // index.html with its two relative references pointed at /station-v2/, so the one file opens from
        // file:// and from here. /station-v2/ answers the built files by name. Through the tailnet `/`
        // went to /m above unless a paired phone asked `?full=1`; `/v2` follows the same rule here, and the
        // assets need a device.
        if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/v2' || STATIC_V2.test(url.pathname))) {
            if (kind === 'tailnet' && url.pathname === '/v2'
                && !(url.searchParams.get('full') === '1' && remote.deviceFor(configDir, remote.tokenOf(req.headers.cookie), Date.now()))) return redirect('/m');
            const page = url.pathname === '/' || url.pathname === '/v2';
            let body;
            try {
                body = page ? v2Shell() : v2File(STATIC_V2.exec(url.pathname)[1]);
            } catch (e) {
                return fail(404, V2_MISSING);
            }
            return send(200, page ? TYPES['.html'] : TYPES[path.extname(url.pathname)], body, noStore);
        }
        // Station v3 beside v2: `/v3` is index.html pointed at /station-v3/ with the nonce filled, and
        // /station-v3/ answers the three built files by name. The tailnet rule for `/v3` ran above the
        // policy; the assets need a device there.
        if (req.method === 'GET' && (url.pathname === '/v3' || STATIC_V3.test(url.pathname))) {
            const dir = typeof opts.v3Assets === 'string' ? opts.v3Assets : V3_ASSETS;
            const page = url.pathname === '/v3';
            let body;
            try {
                body = page ? v3Shell(dir, nonce) : v3File(dir, STATIC_V3.exec(url.pathname)[1]);
            } catch (e) {
                return fail(404, V3_MISSING);
            }
            return send(200, page ? TYPES['.html'] : TYPES[path.extname(url.pathname)], body, noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/station-data.js') {
            // Per request, which is what keeps the header's promise that a
            // served page re-reads the registries on every load. `?cleared=N`
            // is what `/clear-stale` redirects with, and the only thing this
            // server takes from a query string: digits only, because anything
            // else is somebody's typing and the page says nothing rather than
            // echoing it into a script.
            const said = url.searchParams.get('cleared');
            const cleared = said !== null && /^\d+$/.test(said) ? Number(said) : undefined;
            const body = station.serialize(sharedModel(), { serve: true, nonce, plugin: PLUGIN, cleared });
            const type = 'text/javascript; charset=utf-8';
            // The answer runs to 11 MB, which a phone through Tailscale never finished reading
            // before the next poll began (docs/90-agent/plans/2026-11-22-todo-patrol-4-index.md,
            // 「讀取中」). A browser that says gzip gets it gzipped: async and at the fastest
            // level, so a 3 s poll does not hold the event loop; a failed zip answers plain.
            // With no gzip asked the answer is what it always was.
            if (/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) {
                const zlib = require('node:zlib');
                try {
                    const zipped = await new Promise((resolve, reject) => zlib.gzip(body, { level: zlib.constants.Z_BEST_SPEED }, (e, out) => (e ? reject(e) : resolve(out))));
                    return send(200, type, zipped, Object.assign({ 'content-encoding': 'gzip', vary: 'accept-encoding' }, noStore));
                } catch (e) {
                    return send(200, type, body, noStore);
                }
            }
            return send(200, type, body, noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/search') {
            // The 文件 page's full-text box. The page bodies stay on disk; the
            // answer is at most 20 hits with a snippet each (lib/docsearch.js).
            const out = docsearch.search(docsearch.searchDirs(sharedModel()), url.searchParams.get('q') || '');
            return send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/docs-health') {
            // station-38: the 文件 page's health matrix. A sweep per project is
            // seconds, so scripts/docs-health.js keeps the answer ten minutes;
            // the page's 重新檢查 asks with ?fresh=1.
            const out = require('./docs-health.js').cached(docsearch.searchDirs(sharedModel()), Date.now(), url.searchParams.get('fresh') === '1');
            return send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/doc') {
            // The reader's text: a tracked .md of a project on this page, or 404.
            const text = require('./docs-health.js').readDoc(docsearch.searchDirs(sharedModel()), url.searchParams.get('pkey') || '', url.searchParams.get('path') || '');
            if (text === null) return fail(404, 'no such document on this page');
            return send(200, 'text/markdown; charset=utf-8', text, noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/review.json') {
            // 回顧 (station redesign design §5): one row per task across every registry root
            // (lib/review.js). Asked once a visit, never in the three-second station-data poll.
            const roots = sharedModel().registries.filter((r) => !r.gone).map((r) => r.root);
            return send(200, 'application/json; charset=utf-8', JSON.stringify(require('../lib/review.js').reviewData(roots)), noStore);
        }
        // 檔案 (station redesign design §4): one project of this page — `project` is its pkey, as
        // `/station/doc` takes it — one request at a time and never in station-data. lib/files.js
        // holds the rules. `write` is in lib/remote.js LOCAL, so through the tailnet it was refused
        // with a 403 above; here it still needs the nonce like every POST.
        const filesHit = /^\/station\/files\/(tree|read|diff|download|search|write)$/.exec(url.pathname);
        if (filesHit) {
            const files = require('../lib/files.js');
            const op = filesHit[1];
            if (req.method !== (op === 'write' ? 'POST' : 'GET')) return fail(405, op === 'write' ? 'POST only' : 'GET only');
            // urlencoding writes a byte as up to three characters; 64 KB more is the other fields.
            const q = op === 'write' ? await formOf(3 * files.FILE_MAX + 65536) : url.searchParams;
            if (!q) return;
            const model = sharedModel();
            const proj = docsearch.searchDirs(model).find((x) => x.pkey === (q.get('project') || ''));
            if (!proj) return fail(404, 'no such project on this page');
            const claims = files.claimList(model);
            const rel = q.get('path') || '';
            const answer = (out) => send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
            if (op === 'tree' || op === 'diff') {
                const scope = files.parseScope(q.get('scope') || 'worktree', model);
                if (!scope) return fail(400, 'scope is worktree, session:<id> or commit:<sha>');
                // Both are null for a commit git cannot show, refused rather than read as an empty one.
                if (op === 'tree') {
                    const out = files.tree(proj.dir, { mode: q.get('mode') || 'tree', scope, path: rel, claims });
                    return out ? answer(out) : fail(400, 'mode is changes, flat, path or tree, path is posix with no .., and a commit is one git knows');
                }
                const out = files.diffOf(proj.dir, rel, scope);
                return out ? answer(out) : fail(404, 'no such file on this page');
            }
            if (op === 'read') {
                const out = files.readFile(proj.dir, rel, claims);
                return out ? answer(out) : fail(404, 'no such file on this page');
            }
            if (op === 'download') {
                const buf = files.readRaw(proj.dir, rel);
                if (!buf) return fail(404, 'no such file on this page, or over ' + files.FILE_MAX + ' bytes');
                return send(200, 'application/octet-stream', buf, Object.assign({ 'content-disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(path.posix.basename(rel)) }, noStore));
            }
            if (op === 'search') return answer(files.search(proj.dir, q.get('q') || '', q.get('kind') === 'text' ? 'text' : 'name'));
            let saved;
            try {
                saved = files.saveFile(proj.dir, rel, q.get('text') ?? '', { claims, force: q.get('force') === '1' });
            } catch (e) {
                // writeAtomic throws once its rename retries run out (EPERM/EBUSY: a file another
                // program holds open on Windows); the page reads the shape it expects, not a dropped request.
                process.stderr.write('station: /station/files/write could not save ' + rel + ' — ' + (e && e.message || e) + '\n');
                saved = { ok: false, reason: 'refused' };
            }
            return answer(saved);
        }
        if (req.method === 'GET' && url.pathname === '/station/suggest') {
            // station-39: the quick setup's preselected answers, for a project
            // this page already lists — the same known-directory check POST /profile makes.
            const want = path.resolve(url.searchParams.get('project') || '');
            const reg = modelNow().registries.find((r) => Object.keys(r.profiles || {}).some((p) => path.resolve(p) === want));
            if (!reg) return fail(404, 'no such project on this page');
            const out = require('../lib/settingsuggest.js').suggestFor(want, reg.root, configDir, Date.now());
            return send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/prose') {
            // The custom prose editor: .fankeel/prose.md of a project this page
            // lists, its length against lib/prose.js's limits, and the rules it offers.
            const want = path.resolve(url.searchParams.get('project') || '');
            const known = modelNow().registries.some((r) => Object.keys(r.profiles || {}).some((p) => path.resolve(p) === want));
            if (!known) return fail(404, 'no such project on this page');
            const prose = require('../lib/prose.js');
            const text = prose.readCustom(want).trim();
            const out = { text, length: prose.length(text), suggested: prose.SUGGESTED, max: prose.MAX, rules: prose.RULES };
            return send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/spend') {
            // The 花費 page's range report (lib/spendrange.js): every
            // transcript under this server's config dir, chosen by
            // lib/compare.js's rule, so its total is the one
            // scripts/usage-compare.js prints for the same range. The first
            // request reads every transcript; `spendMemo` makes the next ones
            // read only what moved.
            let range;
            try {
                range = compare.parseRange(String(url.searchParams.get('from')) + '..' + String(url.searchParams.get('to')));
            } catch (e) {
                return fail(400, e.message);
            }
            const n = Number(url.searchParams.get('top'));
            let out;
            try {
                out = spendrange.report(gatherOpts.configDir, range, { memo: spendMemo, top: Number.isInteger(n) && n > 0 && n <= 50 ? n : 10 });
            } catch (e) {
                return fail(500, e.message);
            }
            return send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
        }
        // Station v3 (docs/99-archive/2026-11-27-station-v3-design.md §2): the small JSON answers the
        // /v3 pages poll instead of station-data.js, built by lib/station-v3.js, lib/station-v3-spend.js,
        // lib/station-v3-card.js and lib/station-v3-tasks.js. Each 200 carries a weak ETag of its body, and a request whose
        // If-None-Match names it gets 304 with nothing after the headers. `nowMs` is floored to V3_TICK and
        // handed to nowOf, sessionsOf, spendOf, cardOf and tabOf alike, so polls inside one tick with nothing moved build the same body. The `tasks`, `threads`, `thread` and `report` branches take no `nowMs`: their bodies do not depend on the clock. `opts.clock` is the tests' clock.
        // An error answer (400, 404, 405, 500) carries no ETag.
        const v3Hit = /^\/station\/v3\/(now\.json|sessions|spend|tasks|threads|s\/([0-9A-Za-z-]+)\/(card|gate|thread|report|tab\/([a-z]+)))$/.exec(url.pathname);
        if (v3Hit) {
            const v3 = (code, value) => {
                const text = JSON.stringify(value);
                if (code !== 200) return send(code, 'application/json; charset=utf-8', text, noStore);
                const etag = 'W/"' + crypto.createHash('sha1').update(text).digest('hex') + '"';
                const head = Object.assign({ etag }, noStore);
                if (req.headers['if-none-match'] === etag) return send(304, null, undefined, head);
                return send(200, 'application/json; charset=utf-8', text, head);
            };
            if (req.method !== 'GET') return v3(405, { error: 'GET only' });
            const V3_TICK = 15000;
            const V3_STATES = ['all', 'live', 'stale', 'down'];
            const V3_BY = ['task', 'kind', 'model', 'session', 'stage', 'agent'];
            const V3_TABS = ['files', 'diff', 'chat', 'dispatch', 'spend'];
            const clock = typeof opts.clock === 'function' ? opts.clock : Date.now;
            const nowMs = Math.floor(clock() / V3_TICK) * V3_TICK;
            const q = url.searchParams;
            try {
                // station-118: `boot` and `stale` ride on now.json only, the one route every /v3 tab
                // polls; `stale` asks the disk (diskFingerprint) per poll, the same question a page
                // load asks above, so the banner and the restart page agree.
                if (v3Hit[1] === 'now.json') return v3(200, Object.assign({ boot, stale: restarting || stale() },
                    require('../lib/station-v3.js').nowOf(sharedModel(), nowMs)));
                if (v3Hit[1] === 'sessions') {
                    const state = q.get('state') || 'all';
                    if (!V3_STATES.includes(state)) return v3(400, { error: 'state is all, live, stale or down' });
                    const limit = q.get('limit') ? Number(q.get('limit')) : 50;
                    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return v3(400, { error: 'limit is a whole number from 1 to 100' });
                    return v3(200, require('../lib/station-v3.js').sessionsOf(sharedModel(),
                        { cursor: q.get('cursor') || undefined, limit, q: q.get('q') || '', state }, nowMs));
                }
                if (v3Hit[1] === 'spend') {
                    const days = q.get('days') ? Number(q.get('days')) : 30;
                    if (![7, 30, 90].includes(days)) return v3(400, { error: 'days is 7, 30 or 90' });
                    const by = q.get('by') || 'task';
                    if (!V3_BY.includes(by)) return v3(400, { error: 'by is ' + V3_BY.join(', ') });
                    return v3(200, require('../lib/station-v3-spend.js').spendOf(sharedModel(),
                        { days, by, account: q.get('account') || undefined, row: q.get('row') || undefined }, nowMs));
                }
                // PM station R19 (docs/90-agent/plans/2026-11-28-pm-station-design.md): one row per task, 100 a page.
                if (v3Hit[1] === 'tasks') {
                    const limit = q.get('limit') ? Number(q.get('limit')) : 100;
                    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return v3(400, { error: 'limit is a whole number from 1 to 100' });
                    return v3(200, require('../lib/station-v3-tasks.js').tasksOf(sharedModel(), { cursor: q.get('cursor') || undefined, limit }, { memo: focusMemo }));
                }
                // PM station R21: every task's R, commit or evidence rows, 100 a page, newest task first.
                if (v3Hit[1] === 'threads') {
                    const kind = q.get('kind') || 'req';
                    if (!['req', 'commit', 'evidence'].includes(kind)) return v3(400, { error: 'kind is req, commit or evidence' });
                    const limit = q.get('limit') ? Number(q.get('limit')) : 100;
                    if (!Number.isInteger(limit) || limit < 1 || limit > 100) return v3(400, { error: 'limit is a whole number from 1 to 100' });
                    return v3(200, require('../lib/station-v3-tasks.js').threadsOf(sharedModel(),
                        { kind, cursor: q.get('cursor') || undefined, limit, project: q.get('project') || '' }, { memo: focusMemo }));
                }
                const id = v3Hit[2];
                const tab = v3Hit[4];
                if (tab !== undefined && !V3_TABS.includes(tab)) return v3(400, { error: 'tab is ' + V3_TABS.join(', ') });
                const root = focusRoot(id);
                if (!root) return v3(404, { error: 'no such session' });
                const card = require('../lib/station-v3-card.js');
                // gateOf's last gate, waiting or answered (its lastAnswer then set); null only when the
                // session has no gate report and no gate out. No gate is an answer, not a miss: 200 with null.
                if (v3Hit[3] === 'gate') return v3(200, card.gateOf(root, id, { memo: focusMemo }));
                // PM station R20, R13: one task's thread, its stages' plain lines, the gate still out and its spend by stage.
                if (v3Hit[3] === 'thread') {
                    const out = require('../lib/station-v3-tasks.js').threadPayloadOf(root, id, { memo: focusMemo, model: sharedModel() });
                    return out ? v3(200, out) : v3(404, { error: 'no such session' });
                }
                // PM station R22: one stage's report, by stage name off the session's own route.
                if (v3Hit[3] === 'report') {
                    const out = require('../lib/station-v3-tasks.js').reportOf(root, id, q.get('stage') || '');
                    return out ? v3(out.code, out.body) : v3(404, { error: 'no such session' });
                }
                const with3 = { model: sharedModel(), memo: focusMemo, nowMs };
                const out = tab === undefined ? card.cardOf(root, id, with3) : card.tabOf(root, id, tab, with3);
                return out ? v3(200, out) : v3(404, { error: 'no such session' });
            } catch (e) {
                process.stderr.write('station: ' + url.pathname + ' — ' + (e && e.stack || e) + '\n');
                return v3(500, { error: String(e && e.message || e) });
            }
        }
        if (req.method === 'GET' && url.pathname === '/station/weekly') {
            // The 週報 page's list (lib/weekly-store.js): every report archived
            // under <configDir>/fankeel/weekly/, newest end date first. The
            // station writes no report — it has no model; the one thing it
            // writes into one is a reply, below.
            const weekly = require('../lib/weekly-store.js');
            return send(200, 'application/json; charset=utf-8', JSON.stringify({ reports: weekly.list(configDir) }), noStore);
        }
        const wk = /^\/station\/weekly\/(\d{4}-\d{2}-\d{2})\.html$/.exec(url.pathname);
        if (req.method === 'GET' && wk) {
            // One archived report, exactly as it is on disk: the v2 週報 page draws the list, the neighbours
            // and the reply box around it in an iframe (index 共用介面 「JSON 端點與 `/`、`/m`」), so this
            // answer carries neither the weekly-nav bar nor the reply editor. The policy lets the report's
            // own inline script run, by hash.
            const weekly = require('../lib/weekly-store.js');
            const replies = require('../lib/weekly-reply.js');
            const file = weekly.htmlPath(configDir, wk[1]);
            if (!file) return fail(404, 'no weekly report ends on ' + wk[1]);
            // The questions block is dropped: the v2 page's questions rail already shows them.
            const html = replies.withoutQuestions(fs.readFileSync(file, 'utf8'));
            return send(200, 'text/html; charset=utf-8', html, Object.assign({}, replies.cspFor(html), noStore));
        }
        const wkReply = /^\/station\/weekly\/(\d{4}-\d{2}-\d{2})\/reply$/.exec(url.pathname);
        if (req.method === 'POST' && wkReply) {
            // A reply to one of that report's questions (design §3): the nonce
            // or, through the tailnet, a paired phone, like every other POST.
            const form = await formOf();
            if (!form) return;
            const out = require('../lib/weekly-reply.js').setReply(configDir, wkReply[1], form.get('id') || '', form.get('reply') || '', Date.now());
            if (out.error) return fail(out.code, out.error);
            return send(200, 'application/json; charset=utf-8', JSON.stringify({ ok: true, id: out.question.id, repliedAt: out.question.repliedAt || null }), noStore);
        }
        const talk = /^\/station\/talk\/([0-9A-Za-z-]+)(?:\/(agents)|\/agent\/([0-9a-f]+))?$/.exec(url.pathname);
        if (req.method === 'GET' && talk) {
            // The 對話 tab: one page of a session's turns (lib/conversation.js)
            // and the counts of the whole conversation, read from the config
            // dir that session recorded. Not part of any written copy: the
            // full text stays on this machine and is read per request.
            // `/agents` is every dispatch's live state, `/agent/<agentId>`
            // one sub-agent's own transcript (lib/talkacts.js).
            const talkacts = require('../lib/talkacts.js');
            const { runningAgents, sessionDirOf, agentFiles } = require('../lib/usage.js');
            const row = sharedModel().registries.flatMap((r) => r.sessions).find((s) => s.sessionId === talk[1]);
            const file = detail.transcriptOf(row && row.configDir ? row.configDir : gatherOpts.configDir, talk[1]);
            if (!file) {
                return fail(404, 'no transcript for that session');
            }
            const dir = sessionDirOf(file);
            if (talk[3]) {
                const own = agentFiles(dir).find((f) => path.basename(f) === 'agent-' + talk[3] + '.jsonl');
                if (!own) return fail(404, 'no transcript for that agent');
                const lines = entriesOf(own);
                if (!lines) return fail(500, 'cannot read that agent transcript');
                const meta = readObject(path.join(path.dirname(own), 'agent-' + talk[3] + '.meta.json')) || {};
                const view = talkacts.agentView(conversation.turnsOf(lines, { tools: true, sidechain: true }), {
                    id: talk[3], agentType: meta.agentType, description: meta.description, model: meta.model,
                    running: runningAgents(dir, Date.now()).some((a) => a.id === talk[3]),
                });
                return send(200, 'application/json; charset=utf-8', JSON.stringify(view), noStore);
            }
            const key = detail.keyOf(file);
            if (!talked || talked.id !== talk[1] || talked.key !== key) {
                const stats = { unparsed: 0 };
                const entries = entriesOf(file, stats);
                if (!entries) {
                    return fail(500, 'cannot read that transcript');
                }
                const read = conversation.turnsOf(entries, { acts: true });
                read.skipped.unparsed = stats.unparsed;
                // What each compaction and each cache rewrite after an hour
                // away cost (lib/conversation.js `spendOf`), read once with
                // the turns and held with them.
                read.spend = conversation.spendOf(entries, summarise(file, { series: true }));
                talked = { id: talk[1], key, read };
            }
            const running = runningAgents(dir, Date.now());
            if (talk[2]) {
                // Linked on a copy: linkAgents only moves running to finished,
                // so linking the cached turns would keep a woken agent finished.
                const acts = structuredClone(talked.read.turns.filter((t) => t.kind === 'act'));
                talkacts.linkAgents(acts, dir, running);
                const agents = acts.flatMap((t) => t.agents)
                    .map((a) => ({ id: a.id, agentId: a.agentId, state: a.state }));
                return send(200, 'application/json; charset=utf-8', JSON.stringify({ agents }), noStore);
            }
            const from = Number(url.searchParams.get('from'));
            const page = conversation.pageOf(talked.read, from, conversation.PAGE);
            page.turns = structuredClone(page.turns);
            talkacts.linkAgents(page.turns, dir, running);
            return send(200, 'application/json; charset=utf-8', JSON.stringify(page), noStore);
        }
        // The focus page went with the old station (docs/03-decisions/2026-11-17-station-react-cutover.md):
        // every `/f/<id>/<tab>` a hook or an old link printed opens that tab of the v2 session page.
        // `/station/focus/<id>.js` below still answers the one session's data.
        const focusPage = /^\/f\/([0-9A-Za-z-]+)\/([a-z]+)\/?$/.exec(url.pathname);
        if (req.method === 'GET' && focusPage) return redirect('/#/s/' + focusPage[1] + '/' + focusPage[2]);
        const focusData = /^\/station\/focus\/([0-9A-Za-z-]+)\.js$/.exec(url.pathname);
        if (req.method === 'GET' && focusData) {
            const root = focusRoot(focusData[1]);
            const got = root ? station.focusOf(root, focusData[1], { memo: focusMemo }) : null;
            if (!got) return fail(404, 'no session ' + focusData[1]);
            return send(200, 'text/javascript; charset=utf-8', station.serializeFocus(root, got, { serve: true, nonce, plugin: PLUGIN, configDir }), noStore);
        }
        // pane-20: what this session's fankeel Pane draws, as hooks/pane.ts writePane left it
        // (lib/panestate.js). The session page's Pane card reads it at most every three seconds, on a redraw.
        const paneOf = /^\/station\/pane\/([0-9A-Za-z-]+)\.json$/.exec(url.pathname);
        if (req.method === 'GET' && paneOf) {
            const root = focusRoot(paneOf[1]);
            const got = root ? require('../lib/panestate.js').readPane(root, paneOf[1]) : { ok: false, reason: 'no session' };
            return send(got.ok ? 200 : 404, 'application/json; charset=utf-8', JSON.stringify(got.ok ? got.pane : { error: got.reason }), noStore);
        }
        const wanted = /^\/station\/detail\/([0-9A-Za-z-]+)\.js$/.exec(url.pathname);
        if (req.method === 'GET' && wanted) {
            // One session's detail, the script `write()` leaves beside the
            // data file, rendered from a model rather than read off disk. An
            // ended session's comes from the shared model — nothing under it
            // moves. An active one's is gathered for this request, because its
            // transcript and agents move inside the shared window; `rowMemo`
            // holds every inactive row, so that gather costs the live ones.
            const find = (model) => model.registries.flatMap((r) => r.sessions).find((s) => s.sessionId === wanted[1]);
            let hit = find(sharedModel());
            if (!hit || hit.state !== 'down' || !hit.detail) hit = find(modelNow({ details: wanted[1] }));
            if (!hit || !hit.detail) {
                // A session at its first gate may have no transcript yet, which `detailOf` needs: answer from the
                // same focus data /station/focus/<id>.js uses, so the gate page still draws its report.
                const root = focusRoot(wanted[1]);
                const got = root ? station.focusOf(root, wanted[1], { memo: focusMemo }) : null;
                if (!got) return fail(404, 'no detail for that session');
                const d = got.detail;
                return send(200, 'text/javascript; charset=utf-8', station.serializeDetail({ sessionId: wanted[1], detail: {}, tasks: d.tasks, states: d.states, since: d.since, gate: d.gate, shells: d.shells, history: d.history }), noStore);
            }
            return send(200, 'text/javascript; charset=utf-8', station.serializeDetail(hit), noStore);
        }
        const shotOf = /^\/station\/shot\/([0-9A-Za-z-]+)\.png$/.exec(url.pathname);
        if (req.method === 'GET' && shotOf) {
            // The design gate's mockup screenshot for the 關卡 tab: a file://
            // image does not load in a page served over http. The path is the
            // one lib/gatereport.js put on the gate, never the request's, and it
            // has to resolve to a .png under that root's .fankeel/build/.
            const reg = modelNow({ details: shotOf[1] }).registries.find((r) => r.sessions.some((x) => x.sessionId === shotOf[1]));
            const hit = reg ? reg.sessions.find((x) => x.sessionId === shotOf[1]) : null;
            const mockup = hit && hit.gate && hit.gate.parts ? hit.gate.parts.mockup : null;
            const rel = mockup && mockup.shot ? mockup.shot.path : null;
            const build = reg ? path.resolve(reg.root, '.fankeel', 'build') + path.sep : '';
            const file = rel ? path.resolve(reg.root, rel) : '';
            if (!file || !file.startsWith(build) || path.extname(file) !== '.png') return fail(404, 'no mockup shot for that session');
            let body;
            try {
                body = fs.readFileSync(file);
            } catch (e) {
                return fail(404, 'no mockup shot for that session');
            }
            return send(200, 'image/png', body, noStore);
        }
        // The gate's mockup page and the stylesheets it links, for a paired phone
        // (docs/90-agent/todo/phone-html-2.md). `remote.policy` has no row for
        // this route, so through the tailnet it is `device`, answered above. The
        // file is picked by lib/gatepage.js from the session's own project root,
        // never from the request alone; no script runs in it (gatepage.CSP).
        const pageOf = gatepage.parseRoute(url.pathname);
        if (req.method === 'GET' && pageOf) {
            const reg = sharedModel().registries.find((r) => r.sessions.some((x) => x.sessionId === pageOf.id));
            const hit = reg ? gatepage.pageFile(reg.root, pageOf.rel) : null;
            if (!hit) return fail(404, 'no such page for that session');
            let body;
            try {
                body = fs.readFileSync(hit.file);
            } catch (e) {
                return fail(404, 'no such page for that session');
            }
            return send(200, hit.type, body, Object.assign({ 'content-security-policy': gatepage.CSP, 'x-content-type-options': 'nosniff' }, noStore));
        }
        const boardOf =/^\/station\/board\/([0-9A-Za-z-]+)\/([^/]+)\.svg$/.exec(url.pathname);
        if (req.method === 'GET' && boardOf) {
            // A task's .board drawn to SVG for its session card (lib/board.js).
            // No nonce, like the shot above: a GET that writes nothing. The
            // name has to pass board.NAME and resolve directly inside that
            // session's own build directory; a board that does not parse is
            // 422 with the parser's message. The CSP is for the full SVG opened
            // in its own tab, where an SVG could otherwise run script.
            const hit = modelNow({ details: false }).registries.flatMap((r) => r.sessions).find((x) => x.sessionId === boardOf[1]);
            const file = hit ? board.boardFile(hit.boardDir, boardOf[2]) : null;
            if (!file) return fail(404, 'no such board for that session');
            let text;
            try {
                text = fs.readFileSync(file, 'utf8');
            } catch (e) {
                return fail(404, 'no such board for that session');
            }
            let svg;
            try {
                svg = await board.renderBoard(text);
            } catch (e) {
                if (!e || e.name !== 'ParseError') return fail(500, 'cannot draw that board: ' + (e && e.message));
                return send(422, 'text/plain; charset=utf-8', board.checkText(await board.checkBoard(text)) + '\n');
            }
            return send(200, 'image/svg+xml', svg, Object.assign({}, SVG_CSP, noStore));
        }
        // The gate page's board (docs/99-archive/2026-10-27-board-upgrade-design.md §3):
        // GET <name>.json is what the page draws inline — the svg, its check, its
        // changes and whether it may be edited; POST <name> edits, marks or drops
        // a change, only while the session waits at a gate, when its agent is
        // not writing. A batch that adds a reference problem is 422 and writes nothing.
        const boardJson = /^\/station\/board\/([0-9A-Za-z-]+)\/([^/.]+(?:\.[^/.]+)*?)(\.json)?$/.exec(url.pathname);
        if (boardJson && ((req.method === 'GET' && boardJson[3]) || (req.method === 'POST' && !boardJson[3]))) {
            const hit = modelNow({ details: false }).registries.flatMap((r) => r.sessions).find((x) => x.sessionId === boardJson[1]);
            const file = hit ? board.boardFile(hit.boardDir, boardJson[2]) : null;
            if (!file) return fail(404, 'no such board for that session');
            const editable = Boolean(hit.gateAt || (hit.pending && Array.isArray(hit.pending.questions) && hit.pending.questions.length));
            const state = async (svg) => {
                const text = fs.readFileSync(file, 'utf8');
                const check = await board.checkBoard(text);
                let drawn = svg || null;
                if (!drawn && check.ok) drawn = await board.renderBoard(text);
                let root = null;
                let dir = 'LR';
                try { const m = await board.load(); const d = m.parse(text); root = m.rootOf(d); dir = board.viewDir(d, root); } catch (e) { /* the check reports it */ }
                const categories = Object.entries(CATEGORIES).map(([id, c]) => ({ id, name: c.name }));
                // Every view, for the pane's breadcrumbs, jump menu and legend
                // (lib/board.js renderViews); only a board that passes its check.
                let views = null;
                let viewsError = null;
                if (check.ok) {
                    try { views = (await board.renderViews(text)).views; } catch (e) { views = null; viewsError = String(e && e.message || e); }
                }
                return { svg: drawn, check, changes: boardEdit.readChanges(file), editable, root, dir, categories, views, viewsError };
            };
            const json = (code, body) => send(code, 'application/json; charset=utf-8', JSON.stringify(body), noStore);
            if (req.method === 'GET') return json(200, await state());
            const form = await formOf();
            if (!form) return;
            if (!editable) return fail(409, 'the session is not at a gate: the board is read-only now');
            try {
                const op = form.get('op');
                if (op === 'edit') {
                    const r = await boardEdit.editBoard(file, JSON.parse(form.get('batch') || 'null'), form.get('text') || '');
                    return json(200, await state(r.svg));
                }
                if (op === 'mark') {
                    boardEdit.markBoard(file, form.get('target') || '', form.get('note') || '');
                    return json(200, await state());
                }
                if (op === 'drop') {
                    const c = await boardEdit.dropChange(file, Number(form.get('at')));
                    // state() draws only a board that passes its check, and the
                    // page keeps its last drawing on svg null: an undone edit on
                    // a failing board would leave the edited drawing up.
                    return json(200, await state(c.kind === 'edit' ? await board.renderBoard(fs.readFileSync(file, 'utf8')) : null));
                }
                return fail(400, 'op must be edit, mark or drop');
            } catch (e) {
                if (e && e.name === 'BatchError') return json(422, { errors: e.errors });
                if (e && e.name === 'ParseError') return send(422, 'text/plain; charset=utf-8', board.checkText(await board.checkBoard(fs.readFileSync(file, 'utf8'))) + '\n');
                if (e && (e.name === 'NoChange' || e instanceof SyntaxError)) return fail(400, e.message);
                return fail(500, 'cannot edit that board: ' + (e && e.message));
            }
        }
        // The 手機遠端 card on #/settings (docs/90-agent/plans/2026-10-21-station-remote-design.md
        // §3). These four answer loopback only — `remote.policy` refuses them
        // through the tailnet above. The code shown is the live one, minted
        // when none is; the QR is the pairing url that code makes.
        if (req.method === 'GET' && url.pathname === '/station/remote') {
            const v = profile.read(null, configDir).values;
            const code = tailnet.on ? remote.liveCode(configDir, Date.now()) : null;
            return send(200, 'application/json; charset=utf-8', JSON.stringify({
                on: v['station.remote'] === true,
                active: tailnet.on,
                url: tailnet.url,
                dnsName: tailnet.dnsName,
                warning: tailnet.warning,
                code: code ? code.value : null,
                until: code ? code.until : null,
                pairUrl: code ? tailnet.url + 'm#/pair/' + code.value : null,
                devices: remote.devicesOf(configDir),
            }), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/remote/qr.svg') {
            if (!tailnet.on) return fail(409, 'remote is off: nothing to pair with');
            const code = remote.liveCode(configDir, Date.now());
            const svg = qr.qrSvg(tailnet.url + 'm#/pair/' + code.value);
            if (!svg) return fail(500, 'the pairing url is too long for a QR');
            return send(200, 'image/svg+xml', svg, Object.assign({}, SVG_CSP, noStore));
        }
        if (req.method === 'POST' && url.pathname === '/station/remote/code') {
            if (!await formOf()) return;
            if (!tailnet.on) return fail(409, 'remote is off: nothing to pair with');
            const code = remote.newCode(configDir, Date.now());
            return send(201, 'application/json; charset=utf-8', JSON.stringify({ code: code.value, until: code.until }), noStore);
        }
        if (req.method === 'POST' && url.pathname === '/station/remote/revoke') {
            const form = await formOf();
            if (!form) return;
            return remote.revoke(configDir, form.get('id') || '') ? send(200, 'text/plain; charset=utf-8', 'revoked\n') : fail(404, 'no such device');
        }
        // The phone's side: a live code for a device token, set as a cookie for
        // a year. Only through the tailnet (its Origin was checked above); it
        // reads its own form, since it has neither a nonce nor a cookie yet.
        if (req.method === 'POST' && url.pathname === '/station/remote/pair') {
            if (kind !== 'tailnet') return fail(403, 'pair from the phone, through the tailnet address');
            if (refuseForeign()) return;
            const form = new URLSearchParams(await readBody(req));
            const got = remote.pair(configDir, form.get('code') || '', form.get('name') || '', Date.now());
            if (!got.ok) return fail(403, got.reason);
            return send(201, 'application/json; charset=utf-8', JSON.stringify({ device: got.device }), Object.assign({ 'set-cookie': remote.cookieFor(got.token) }, noStore));
        }
        // This station pairing with another one (decision (a) in
        // docs/99-archive/2026-10-29-mobile-sources.md): the code shown on
        // that computer's 手機遠端 card, typed into the phone's 測站 sheet and
        // redeemed there by this server as a device named for this machine.
        // Only a computer the tailnet lists as a station, or one already
        // paired, is asked — never a name the form makes up.
        if (req.method === 'POST' && url.pathname === '/station/peers/pair') {
            const form = await formOf();
            if (!form) return;
            if (!tailnet.on) return fail(409, 'remote is off: this station reads no other computer');
            const dns = String(form.get('dnsName') || '').trim().toLowerCase();
            if (!machinesNow().some((x) => x.dnsName === dns)) return fail(404, 'no station named ' + dns + ' on this tailnet');
            const got = await peers.pairWith(configDir, dns, form.get('code') || '', hostName(), opts.peerSend, Date.now());
            if (!got.ok) return fail(got.status === 403 ? 403 : 502, got.reason);
            poll.kick(dns);
            return send(201, 'application/json; charset=utf-8', JSON.stringify({ name: got.name }), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/health') {
            // Read-only and identifies the process, nothing else — no nonce,
            // so `probe` above (and a `--detach` poll) can tell a live station
            // from a recycled pid or a foreign listener without fetching one.
            // `fingerprint` is what lets `ensureServe` tell a live station
            // from a live station running old code — the same pid, a
            // different answer to "what is on disk right now."
            return send(200, 'application/json', JSON.stringify({ station: true, pid: process.pid, started, fingerprint }));
        }
        // The phone station: /m is station v2 with its assets inlined (v2Phone above), and `App` draws
        // `Mobile` on this path. The manifest and the icon are built, not files; the service worker is SW
        // above, served from the root so its scope can be the whole origin.
        if (req.method === 'GET' && url.pathname === '/m') {
            let body;
            try {
                body = v2Phone();
            } catch (e) {
                return fail(404, V2_MISSING);
            }
            return send(200, 'text/html; charset=utf-8', body, noStore);
        }
        // mobile-station design §1: one project's open TODO entries (lib/phonetodos.js), for /m's
        // TODO tab and the session page's TODO tab; `task` keeps that session's, read from the dir
        // it works in. A root is one a registry here lists — its own root or a project dir it
        // walked — and nothing else is read.
        if (req.method === 'GET' && url.pathname === '/station/todos.json') {
            const asked = url.searchParams.get('root') || '';
            const want = asked ? path.resolve(asked) : '';
            const reg = want ? sharedModel().registries.find((r) => !r.gone
                && (path.resolve(r.root) === want || Object.keys(r.profiles || {}).some((p) => path.resolve(p) === want))) : null;
            if (!reg) return fail(404, 'no such project on this station');
            let body;
            try {
                body = require('../lib/phonetodos.js').todosOf(want, reg.root, url.searchParams.get('task') || null);
            } catch (e) {
                return fail(500, 'cannot read the TODO entries: ' + ((e && e.message) || e));
            }
            return send(200, 'application/json', JSON.stringify(body), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/m/manifest.webmanifest') {
            return send(200, 'application/manifest+json', mobile.manifest(), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/m/icon.svg') {
            return send(200, 'image/svg+xml', mobile.icon(), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/sw.js') {
            return send(200, 'text/javascript; charset=utf-8', SW + require('../lib/webpush.js').SW_PUSH, Object.assign({ 'service-worker-allowed': '/' }, noStore));
        }
        // notify-3 (2026-11-26 patrol design §5): /m's lock-screen control. The key route says
        // whether this computer pushes at all and hands over the VAPID public key; the two posts
        // keep or drop one phone's PushSubscription. Through the tailnet all three need a paired
        // device (lib/remote.js policy), and the posts the tailnet Origin besides.
        if (req.method === 'GET' && url.pathname === '/station/push/key') {
            const wp = require('../lib/webpush.js');
            const on = wp.pushOn(configDir);
            return send(200, 'application/json; charset=utf-8', JSON.stringify({ on, key: on ? wp.publicKey(configDir) : null }), noStore);
        }
        if (req.method === 'POST' && (url.pathname === '/station/push/subscribe' || url.pathname === '/station/push/unsubscribe')) {
            const form = await formOf();
            if (!form) return;
            const wp = require('../lib/webpush.js');
            if (url.pathname === '/station/push/unsubscribe') {
                return send(200, 'application/json; charset=utf-8', JSON.stringify({ ok: wp.removeSubscription(configDir, form.get('endpoint') || '') }), noStore);
            }
            if (!wp.pushOn(configDir)) return fail(409, wp.OFF_TEXT);
            const got = wp.addSubscription(configDir, { endpoint: form.get('endpoint'), p256dh: form.get('p256dh'), auth: form.get('auth') }, { device: device ? device.name : null });
            if (!got.ok) return fail(400, got.reason);
            return send(201, 'application/json; charset=utf-8', JSON.stringify({ ok: true, count: got.count }), noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/mobile.json') {
            // A few kilobytes the phone reads every 5 s — never station-data.js.
            // `?own=1` is another station asking (lib/peers.js poller): this
            // machine's rows only, so two stations reading each other never
            // nest, and no reading of other computers starts for it.
            const model = sharedModel();
            const host = hostName();
            const hidden = station.hiddenPkeys(model);
            const now = Date.now();
            const own = url.searchParams.get('own') === '1';
            const rcEnded = rcseen.note(configDir, mobile.rcLive(model, hidden, host), now);
            const body = mobile.mobileModel(model, now, host, hidden, phone.snapshot, device, own ? [] : othersNow(), { peers: own ? [] : machinesNow(), rcEnded });
            // ☰ › 語音 JUSSAY says 已裝 or 還沒裝 for this computer (design §13).
            body.jussay = jussay.installed();
            return send(200, 'application/json', JSON.stringify(body), noStore);
        }
        // (b) in docs/99-archive/2026-10-29-mobile-sources.md: an unregistered
        // session's read-only screen. Its transcript is found by session id in this
        // config dir's projects/ index (lib/detail.js transcriptOf) — the lookup the
        // 對話 tab already makes for a session no registry lists — never from its cwd.
        // One lib/rcseen.js remembers but no process runs still reads, as ended.
        if (req.method === 'GET' && url.pathname === '/station/unreg.json') {
            const model = sharedModel();
            const id = url.searchParams.get('id') || '';
            const host = hostName();
            const live = mobile.unregOf(model, station.hiddenPkeys(model), host).find((u) => u.id === id) || null;
            const u = live || rcseen.find(configDir, id);
            if (!u) return fail(404, 'no such session on this station');
            // station-accounts: a session from another config dir (station.configDirs) keeps its transcript there.
            const file = (Array.isArray(model.configDirs) && model.configDirs.length ? model.configDirs : [configDir])
                .map((d) => detail.transcriptOf(d, id)).find(Boolean) || null;
            const got = mobile.unregModel(u, file ? (entriesOf(file) || []) : [], Date.now(), host, Boolean(live));
            if (file) got.context = mobile.contextOf(contextLib.inspect(file), null);
            return send(200, 'application/json', JSON.stringify(got), noStore);
        }
        // A session on another computer (Task 3): the phone's request passed on with
        // this station's token for that computer (lib/peers.js forward). Only a paired
        // phone, which only the tailnet brings; a body is read whole, at most 11 MB.
        const peerHit = /^\/station\/peer\/([a-z0-9-]+)(\/[A-Za-z0-9/._-]+)$/.exec(url.pathname);
        if (peerHit) {
            if (!device) return fail(403, 'only a paired phone reads another computer through this station');
            let body = null;
            if (req.method === 'POST') {
                const chunks = [];
                let n = 0;
                let over = false;
                try {
                    for await (const c of req) {
                        n += c.length;
                        if (n > 11 * 1024 * 1024) over = true;
                        else chunks.push(c);
                        if (n > 64 * 1024 * 1024) req.destroy();
                    }
                } catch (e) {
                    // The phone dropped mid-body: the socket is gone, nothing to answer, and a
                    // throw here is an unhandled rejection that ends the station.
                    if (!over) return;
                }
                if (over) return send(413, 'text/plain', 'body over 11 MB\n', { connection: 'close' });
                body = Buffer.concat(chunks);
            }
            const got = await peers.forward(configDir, peerHit[1], req.method, peerHit[2] + url.search, req.headers, body, opts.peerSend);
            return send(got.status, got.type, got.body, noStore);
        }
        if (req.method === 'GET' && url.pathname === '/station/phone.json') {
            // One session's conversation, read every 2 s while its screen is open.
            const model = sharedModel();
            const got = mobile.phoneModel(model, url.searchParams.get('id') || '', Date.now(), station.hiddenPkeys(model), phone.snapshot);
            if (!got) return fail(404, 'no such session on this station');
            // The TokenBar: this session's last usage against its profile's compact.at, and the
            // newest 5h / 7d row hooks/pane.ts wrote for it. quota.js's limitsText reads every
            // session's file in the root, so only this one's tail is read here.
            // station-accounts: read the transcript from the session's recorded config dir, as the talk route does.
            const phoneRow = sharedModel().registries.flatMap((r) => r.sessions).find((s) => s.sessionId === got.id);
            got.context = mobile.contextOf(contextLib.inspect(detail.transcriptOf(phoneRow && phoneRow.configDir ? phoneRow.configDir : configDir, got.id)), profile.read(got.root, configDir).values['compact.at']);
            got.limits = mobile.limitsOf(contextLib.readTail(path.join(got.root, '.fankeel', 'build', 'limits', got.id + '.jsonl'), 16 * 1024));
            // design §13: the phone greys its mic when this computer has no JUSSAY (lib/jussay.js).
            got.jussay = jussay.installed();
            return send(200, 'application/json', JSON.stringify(got), noStore);
        }
        // The photo a phone message carried, back to the bubble that shows it (station-67). The name
        // is only the shape /phone/upload saves under, and the directory is the session's own, so
        // nothing outside <phone dir>/uploads can be asked for.
        if (req.method === 'GET' && url.pathname === '/phone/img') {
            const reg = modelNow().registries.find((r) => r.root === path.resolve(url.searchParams.get('root') || ''));
            const id = url.searchParams.get('id') || '';
            const name = url.searchParams.get('name') || '';
            const dir = reg && reg.sessions.find((x) => x.sessionId === id) ? phone.dirOf(reg.root, id) : null;
            const kind = /^\d+-[0-9a-f]{6}\.(png|jpeg|gif|webp)$/.exec(name);
            if (!dir || !kind) return fail(404, 'no such photo on this station');
            let bytes;
            try {
                bytes = fs.readFileSync(path.join(dir, 'uploads', name));
            } catch (e) {
                return e.code === 'ENOENT' ? fail(404, 'no such photo on this station') : fail(500, 'the photo could not be read');
            }
            return send(200, 'image/' + kind[1], bytes, { 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' });
        }
        // A photo from the phone's answer box: the raw body, saved under the
        // session's phone directory, answered with its path — the box puts
        // that path in its text, and the session reads the file.
        if (req.method === 'POST' && url.pathname === '/phone/upload') {
            if (refuseForeign()) return;
            if (!device && url.searchParams.get('nonce') !== nonce) return fail(403, 'wrong nonce: open the page this server printed and try again');
            if (!/^image\//.test(String(req.headers['content-type'] || ''))) return fail(415, 'an image only');
            const reg = modelNow().registries.find((r) => r.root === path.resolve(url.searchParams.get('root') || ''));
            const id = url.searchParams.get('id') || '';
            if (!reg || !reg.sessions.find((x) => x.sessionId === id)) return fail(404, 'no such session on this station');
            const dir = phone.dirOf(reg.root, id);
            if (!dir) return fail(404, 'no such session on this station');
            const want = { jpg: 'jpeg' }[url.searchParams.get('ext') || 'png'] || url.searchParams.get('ext') || 'png';
            const MAGIC = { png: (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), jpeg: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
                gif: (b) => /^GIF8[79]a/.test(b.subarray(0, 6).toString('latin1')), webp: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' };
            if (!Object.hasOwn(MAGIC, want)) return fail(415, 'png, jpeg, webp or gif only');
            const chunks = [];
            let n = 0;
            let over = false;
            try {
                for await (const c of req) {
                    n += c.length;
                    if (n > 10 * 1024 * 1024) over = true;
                    else chunks.push(c);
                    // Keep reading what is left (and drop it) so the 413 reaches a client still sending; a body far past the cap is cut off.
                    if (n > 64 * 1024 * 1024) req.destroy();
                }
            } catch (e) {
                // destroy() makes the iterator throw ERR_STREAM_PREMATURE_CLOSE; uncaught it ends the whole station process.
                if (!over) throw e;
            }
            if (over) return send(413, 'text/plain', 'image over 10 MB\n', { connection: 'close' });
            const bytes = Buffer.concat(chunks);
            if (!MAGIC[want](bytes)) return fail(415, 'the bytes are not a ' + want);
            const file = path.join(dir, 'uploads', Date.now() + '-' + crypto.randomBytes(3).toString('hex') + '.' + want);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, bytes, { flag: 'wx' });
            return send(201, 'text/plain; charset=utf-8', file + '\n');
        }
        // The phone's two actions on a session (2026-10-22-mobile-session-design.md §4), under the
        // same device policy as /answer; say attaches the session itself, so there is no attach (station-116).
        const PHONE_ACT = /^\/phone\/(detach|say)$/.exec(url.pathname);
        if (req.method === 'POST' && PHONE_ACT) {
            const got = await formAndRegistry();
            if (!got) return;
            const { form, reg } = got;
            const id = form.get('id') || '';
            const row = reg && reg.sessions.find((s) => s.sessionId === id);
            if (!row) return fail(404, 'no such session on this station');
            if (PHONE_ACT[1] === 'detach') {
                phone.detach(reg.root, id);
                return send(200, 'text/plain; charset=utf-8', 'detached\n');
            }
            // mobile-station design §3: a reply attaches the session first, so only a running one takes it.
            if (!phone.isAttached(reg.root, id) && row.state !== 'live') return fail(409, 'no live session to send the reply to');
            const said = phone.say(reg.root, id, form.get('text'), Date.now(), device ? device.name : 'this machine');
            if (!said.ok) return fail(said.code, said.reason);
            return send(201, 'text/plain; charset=utf-8', (said.attached ? 'attached; ' : '') + 'waiting for the turn to end\n');
        }
        const file = req.method === 'GET' ? STATIC.exec(url.pathname) : null;
        if (file) {
            let body;
            try {
                // opts.assets: where these are read from, the plugin's own
                // unless a test hands it a scratch copy (tests/station-flows-json.test.js).
                body = fs.readFileSync(path.join(opts.assets || ASSETS, file[1]), 'utf8');
            } catch (e) {
                return fail(404, 'no such asset');
            }
            return send(200, TYPES[path.extname(file[1])], body, noStore);
        }
        // 停止 session (design F2; mockup-session.html session-stop). Form
        // fields `session` and `nonce`. The pid is the one Claude Code's own
        // sessions/ file names for the session, else the registry's `pid`; the
        // entry goes inactive with `stopped` set, so the page reads it as down.
        if (req.method === 'POST' && url.pathname === '/station/stop') {
            const form = await formOf();
            if (!form) return;
            const id = form.get('session') || '';
            const reg = modelNow().registries.find((r) => r.sessions.some((s) => s.sessionId === id));
            const row = reg ? reg.sessions.find((s) => s.sessionId === id) : null;
            if (!row) return json(409, { ok: false, reason: 'no such session on this page' });
            if (row.state !== 'live') return json(409, { ok: false, reason: 'that session is not running: its entry is ' + row.state });
            const data = registry.readSession(reg.root, id) || {};
            const seen = (live.runningSessions(data.configDir || configDir) || []).find((r) => r.sessionId === id);
            const pid = seen ? seen.pid : Number(data.pid);
            if (!live.running(pid)) return json(409, { ok: false, reason: 'that session is not running: no live process' });
            if (pid === process.pid) return json(409, { ok: false, reason: 'that process is the station itself' });
            // opts.killTree: tests stand in for the kill (tests/station-stop.test.js).
            if (!(opts.killTree || killTree)(pid)) return json(409, { ok: false, reason: 'could not end process ' + pid });
            const marked = registry.update(reg.root, id, (d) => {
                d.active = false;
                d.stopped = new Date().toISOString();
            });
            // The process is already ended; an entry left active would show it live.
            if (!marked) return json(500, { ok: false, reason: 'process ' + pid + ' ended but its entry could not be marked stopped' });
            return json(200, { ok: true });
        }
        if (req.method === 'POST' && url.pathname === '/clear') {
            const got = await formAndRegistry();
            if (!got) return;
            const { form, reg } = got;
            const id = form.get('id') || '';
            // The server has just measured liveness for the page; a row that is
            // live is not one the button is for, whatever the age rule says.
            const row = reg && reg.sessions.find((s) => s.sessionId === id);
            if (!row) {
                return fail(404, 'no such session on this page');
            }
            if (row.state === 'live') {
                const why = 'that session is running; nothing to clear';
                return wantsJson ? json(409, { ok: false, why }) : fail(409, why);
            }
            const out = clearEntry(reg.root, id, { force: form.get('force') === '1' });
            if (!out.ok && out.reason !== 'inactive') {
                const why = 'not cleared: ' + out.reason + (out.age ? ' (last seen ' + out.age + ' ago; tick force)' : '');
                return wantsJson ? json(409, { ok: false, why }) : fail(409, why);
            }
            return wantsJson ? json(200, { ok: true }) : redirect('/');
        }
        if (req.method === 'POST' && url.pathname === '/clear-stale') {
            const got = await formAndRegistry();
            if (!got) return;
            const { form, reg } = got;
            if (!reg) {
                return fail(404, 'no such registry on this page');
            }
            const force = form.get('force') === '1';
            let cleared = 0;
            const refused = [];
            for (const s of reg.sessions) {
                if (s.state !== 'stale') continue;
                const out = clearEntry(reg.root, s.sessionId, { force });
                if (out.ok) cleared += 1;
                else if (out.reason !== 'inactive') refused.push(s.sessionId + ': ' + out.reason);
            }
            if (wantsJson) return json(refused.length ? 409 : 200, { cleared, refused });
            if (refused.length) {
                return fail(409, 'cleared ' + cleared + '; refused ' + refused.length + '\n' + refused.join('\n'));
            }
            // Redirect-after-POST, so a refresh does not clear twice — and the
            // count travels in the query rather than in a body this response
            // does not have. `render` prints it above the control bar.
            return redirect('/?cleared=' + cleared);
        }
        if (req.method === 'POST' && url.pathname === '/todo') {
            const got = await formAndRegistry();
            if (!got) return;
            const { form, reg } = got;
            const row = reg && reg.sessions.find((s) => s.sessionId === form.get('id'));
            if (!row) {
                return fail(404, 'no such session on this page');
            }
            // The session's own project when it keeps a todo folder or a
            // TODO.md, and the registry's root otherwise.
            const own = path.join(reg.root, row.project || '');
            const dir = todoFiles.folderOf(own) || fs.existsSync(path.join(own, 'TODO.md')) ? own : reg.root;
            const out = todoFiles.folderOf(dir)
                ? addTodoFile(dir, form.get('text') || '', form.get('link') || '', form.get('body') || '')
                : addTodo(path.join(dir, 'TODO.md'), todoEntry(form.get('text') || '', form.get('link') || ''));
            return send(out.status, 'text/plain; charset=utf-8', out.text + '\n');
        }
        // A gate hooks/gate.js is holding (`gate.station`): the answer goes to
        // the file the hook is reading, in the shape hooks/resume.js writes.
        if (req.method === 'POST' && url.pathname === '/answer') {
            const got = await formAndRegistry();
            if (!got) return;
            const { form, reg } = got;
            const mine = reg ? registry.readSession(reg.root, form.get('id') || '') : null;
            if (!mine) {
                return fail(404, 'no such session on this page');
            }
            const pending = handoff.readPending(reg.root, mine);
            if (!pending) {
                return fail(409, 'no gate is waiting on the station for this session');
            }
            // 「交給終端／手機」: not an answer. The hook stops waiting and the
            // question goes to the terminal, where Remote Control carries it.
            const hand = form.get('handoff');
            if (hand !== null) {
                if (hand !== 'terminal') {
                    return fail(400, 'handoff is terminal');
                }
                handoff.writeAnswer(handoff.answerPath(reg.root, mine, mine.stage), JSON.stringify({ handoff: 'terminal' }) + '\n');
                return send(201, 'text/plain; charset=utf-8', 'handed to the terminal\n');
            }
            let answers = null;
            try { answers = JSON.parse(form.get('answers') || ''); } catch (e) { answers = null; }
            const asked = new Set(pending.questions.map((q) => q && q.question));
            const keys = answers && typeof answers === 'object' && !Array.isArray(answers) ? Object.keys(answers) : [];
            if (!keys.length || keys.some((k) => !asked.has(k) || typeof answers[k] !== 'string' || !answers[k].trim())) {
                return fail(400, 'answers maps each question asked to a non-empty answer');
            }
            // Every question asked, not some: a partial answer used to reach the
            // file, and the hook sent the gate out answered with the rest blank.
            if (keys.length !== asked.size) {
                return fail(400, 'answers every question asked — ' + asked.size + ' asked, ' + keys.length + ' answered');
            }
            handoff.writeAnswer(handoff.answerPath(reg.root, mine, mine.stage), JSON.stringify({ answers }, null, 2) + '\n');
            return send(201, 'text/plain; charset=utf-8', 'answered ' + keys.length + ' question' + (keys.length === 1 ? '' : 's') + '\n');
        }
        if (req.method === 'POST' && url.pathname === '/prose') {
            // Intentionally open to a paired phone: it writes .fankeel/prose.md, not a profile.json key, so PHONE_KEYS does not apply.
            // Writes .fankeel/prose.md; `prose.style custom` stays POST /profile's.
            const form = await formOf();
            if (!form) return;
            const want = path.resolve(form.get('project') || '');
            const known = modelNow().registries.some((r) => Object.keys(r.profiles || {}).some((p) => path.resolve(p) === want));
            if (!known) return fail(404, 'no such project on this page');
            const out = require('../lib/prose.js').writeCustom(want, form.get('text') || '');
            if (!out.ok) return fail(400, out.reason);
            return send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
        }
        if (req.method === 'POST' && url.pathname === '/profile') {
            const form = await formOf();
            if (!form) return;
            const agentfile = require('../lib/agentfile.js');
            const scope = form.get('scope');
            let file;
            let want = null;
            if (scope === 'machine') file = profile.machineFile(configDir);
            else if (scope === 'project') {
                want = path.resolve(form.get('project') || '');
                const model = modelNow();
                const known = model.registries.some((r) => Object.keys(r.profiles || {}).some((p) => path.resolve(p) === want));
                if (!known) {
                    return fail(404, 'no such project on this page');
                }
                file = profile.projectFile(want);
            } else {
                return fail(400, 'scope is project or machine');
            }
            const keys = form.getAll('key');
            const values = form.getAll('value');
            if (!keys.length || keys.length !== values.length) {
                return fail(400, 'key and value come in pairs');
            }
            // remote-1: `device` is set only through the tailnet, for a paired phone; it writes
            // remote.PHONE_KEYS and nothing else. Asked before any pair is validated or written, so a
            // post mixing one listed key with one unlisted writes neither.
            if (device) {
                const off = keys.find((k) => !remote.PHONE_KEYS.has(k));
                if (off !== undefined) return fail(403, 'a paired phone may set only ' + [...remote.PHONE_KEYS].join(', ') + ': ' + off + ' is set on this machine');
            }
            // Validate every pair before writing any, so a bad second key
            // does not leave the first one applied. An empty value clears the key.
            for (let i = 0; i < keys.length; i++) {
                const named = Object.prototype.hasOwnProperty.call(profile.KEYS, keys[i]) || Boolean(agentfile.agentKey(keys[i]));
                if (!named || (values[i] !== '' && profile.parseValue(keys[i], values[i]).error)) {
                    return fail(400, 'not a profile key/value: ' + keys[i] + '=' + values[i]);
                }
            }
            for (let i = 0; i < keys.length; i++) {
                const out = values[i] === '' ? profile.unset(file, keys[i]) : profile.write(file, keys[i], values[i]);
                if (!out.ok) {
                    return fail(409, out.reason);
                }
            }
            // station-39: the detailed page's agents table writes
            // agent.<name>.model|effort; the override file follows at once,
            // the way `task.js profile set` does it (scripts/task.js), once per agent.
            const synced = new Set();
            const unsynced = [];
            for (const k of keys) {
                const agent = agentfile.agentKey(k);
                if (!agent || synced.has(agent.name)) continue;
                synced.add(agent.name);
                const result = agentfile.syncAgent({
                    pluginRoot: PLUGIN, profileFile: file, name: agent.name, version: require('../package.json').version,
                    agentsDir: scope === 'machine' ? path.join(configDir, 'agents') : path.join(want, '.claude', 'agents'),
                });
                if (result.state === 'unmarked' || result.state === 'no-source') unsynced.push(agentfile.syncLine(result));
            }
            if (unsynced.length) return fail(409, 'profile saved, but ' + unsynced.join('\n'));
            // §2: a `station.remote` write asks Tailscale again now, and its
            // answer is in force from the next request — off included, which
            // takes down a proxy this run made.
            if (scope === 'machine' && keys.includes('station.remote')) refreshRemote();
            // The wizard posts from #/settings and wants to land there again;
            // anything but a bare page hash is ignored rather than followed.
            const back = String(form.get('back') || '');
            return redirect('/' + (/^#\/[a-z]*$/.test(back) ? back : ''));
        }
        fail(404, 'not here');
    };
    server = http.createServer(handler);
    // notify-3: every `pushMs` (5 s) while this computer pushes and a phone has subscribed, the
    // gates /station/mobile.json shows for this machine go to lib/webpush.js tick, which pushes
    // each new one once. One tick at a time; unref'd like the timers below; it clears itself once
    // the server has closed. hostName is defined below and read only when the timer fires.
    const pushMs = opts.pushMs === undefined ? 5e3 : opts.pushMs;
    let pushing = false;
    const pushTimer = pushMs > 0 ? setInterval(() => {
        if (!server.listening) {
            if (closeAll) clearInterval(pushTimer);
            return;
        }
        const wp = require('../lib/webpush.js');
        if (pushing || !wp.wanted(configDir)) return;
        pushing = true;
        Promise.resolve().then(() => {
            const model = sharedModel();
            const gates = mobile.mobileModel(model, Date.now(), hostName(), station.hiddenPkeys(model), null, null, [], {}).gates;
            return wp.tick(configDir, gates, { send: opts.pushSend });
        }).catch((e) => process.stderr.write('station: push failed — ' + ((e && e.message) || e) + '\n'))
            .then(() => { pushing = false; });
    }, pushMs) : null;
    if (pushTimer) pushTimer.unref();
    // Factored so the first bind and the fixed-port retry below write the
    // exact same shape, rather than one drifting from the other. `url` is the
    // loopback address in every state — hooks/pane.ts accepts nothing else —
    // and the tailnet address, while there is one, sits beside it as `remote.url`,
    // or `remote.warning` when enabling it failed.
    const writeRecord = (data) => {
        recordData = data;
        const record = serveRecordPath(configDir);
        fs.mkdirSync(path.dirname(record), { recursive: true });
        const remote = tailnet.on ? { remote: { url: tailnet.url } } : (tailnet.warning ? { remote: { warning: tailnet.warning } } : {});
        fs.writeFileSync(record, JSON.stringify(Object.assign({}, data, remote), null, 2) + '\n');
        return record;
    };
    // Other stations on the tailnet for the phone's switcher: the cached list, refreshed in
    // the background at most every minute, never awaited by the request.
    let others = { at: 0, list: [], busy: false };
    const othersNow = () => {
        if (!tailnet.on) return [];
        const cur = others;
        if (!cur.busy && Date.now() - cur.at >= 60e3) {
            cur.busy = true;
            cur.at = Date.now();
            const self = tailnet.dnsName;
            tailscale.peers(opts.tailscaleRun).then((all) => tailscale.probeStations(all.filter((p) => p.dnsName !== self), opts.probeGet))
                .then((list) => { if (others === cur) cur.list = list; }, (e) => { process.stderr.write('station: other computers not probed — ' + (e && e.message || e) + '\n'); })
                .then(() => { cur.busy = false; });
        }
        return cur.list;
    };
    // The computers this station reads for the phone (docs/99-archive/2026-10-29-mobile-sources.md
    // Task 2, decision (a)): the paired ones polled in the background by lib/peers.js, the
    // tailnet's other stations with no token here listed as unpaired. Never awaited by a request.
    const poll = peers.poller(configDir, opts.peerSend);
    const machinesNow = () => (tailnet.on ? poll.machines(othersNow(), Date.now()) : []);
    // This machine's name on the phone: its tailnet name's first label while the tailnet is on.
    const hostName = () => (tailnet.on && tailnet.dnsName ? tailnet.dnsName.split('.')[0] : '') || os.hostname();
    // The proxy this station made comes down with it (station-remote-1): when
    // `station.remote` is written off, when `close()` runs, and on the idle
    // exit. Never fatal — a failure is one stderr line and shutdown goes on.
    const teardownRemote = () => {
        if (!madeServe) return;
        madeServe = false;
        const off = tailscale.disable(opts.tailscaleRun);
        if (!off.ok) process.stderr.write('station: tailscale serve left on — ' + off.warning + '\n');
    };
    // Asks Tailscale again: at listen, and whenever `station.remote` is
    // written from the page. Never fatal — a warning on stderr and on the
    // card, and loopback keeps serving. Off takes down a proxy this run made.
    const refreshRemote = () => {
        others = { at: 0, list: [], busy: false };
        const want = profile.read(null, configDir).values['station.remote'] === true;
        if (want && boundPort) {
            const got = tailscale.enable(boundPort, opts.tailscaleRun);
            tailnet = got.ok
                ? { on: true, dnsName: got.dnsName, url: got.url, warning: null }
                : { on: false, dnsName: null, url: null, warning: got.warning };
            if (got.ok && got.already === false) madeServe = true;
            if (!got.ok) {
                process.stderr.write('station: remote stays off — ' + got.warning + '\n');
                // station-remote-3 (b): a proxy this run made earlier must not
                // outlive the enable that just failed; a no-op when none was made.
                teardownRemote();
            }
        } else {
            tailnet = { on: false, dnsName: null, url: null, warning: null };
            teardownRemote();
        }
        if (recordData) writeRecord(recordData);
    };
    const result = await new Promise((resolve, reject) => {
        let usedFallback = false;
        server.on('error', (err) => {
            // The fixed default port can be held by another process — an
            // ordinary port conflict, not a station-related one. `serve.json`
            // joining above is what catches an actual second station; this is
            // only reached when no live one is recorded, so failing outright
            // would turn "something else is on 28888" into "the station cannot
            // start" rather than a station on a different port. A caller who
            // named the port with `--port` gets the real error instead: they
            // asked for that port specifically.
            if (err && err.code === 'EADDRINUSE' && !opts.portWasExplicit) {
                usedFallback = true;
                return server.listen(0, '127.0.0.1');
            }
            reject(err);
        });
        server.listen(opts.port || 0, '127.0.0.1', () => {
            const url = 'http://127.0.0.1:' + server.address().port + '/';
            // The proxy goes to the port bound first, and the fixed-port retry
            // below leaves it there: that listener stays open. Asked before
            // serve.json is first written — five seconds a call at most — so
            // the record `ensureServe` reads as `started` already carries
            // `remote`; refreshRemote writes nothing while recordData is unset.
            boundPort = server.address().port;
            refreshRemote();
            const record = writeRecord({ pid: process.pid, port: server.address().port, url, started });
            touch();
            if (opts.open) openInBrowser(url);
            // docs/90-agent/plans/2026-11-14-browser-recorder-design.md §4:
            // one background-browser sample a minute, in a child process so
            // the PowerShell listing never holds a request up, one at a time,
            // and the timer is `.unref()`'d for the same reason as the retry
            // timer below (the child is not: only one runs, and it ends alone).
            let sampling = false;
            const sampleBrowsers = () => {
                if (sampling) return;
                sampling = true;
                const child = spawn(process.execPath, [path.join(__dirname, 'browsers.js'), 'record'],
                    { windowsHide: true, stdio: 'ignore', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: configDir }) });
                child.on('error', (e) => { sampling = false; process.stderr.write('station: browser sampler failed — ' + e.message + '\n'); });
                child.on('exit', (code) => {
                    sampling = false;
                    if (code) process.stderr.write('station: browser sampler exited ' + code + '\n');
                });
            };
            const browsersMs = opts.browsersMs === undefined ? 60e3 : opts.browsersMs;
            const browsersTimer = browsersMs > 0 ? setInterval(sampleBrowsers, browsersMs) : null;
            if (browsersTimer) browsersTimer.unref();
            let retryTimer = null;
            if (usedFallback) {
                // The fixed port was somebody else's a moment ago; it may free
                // up before this run ends. A timer is what turns "busy at
                // startup" into "rebinds once it frees" instead of a station
                // stuck on the ephemeral port for its whole run — `.unref()`
                // is what keeps `--idle` still exiting on time, since a bare
                // interval would hold the process open by itself.
                const tryFixed = () => {
                    const attempt = http.createServer(handler);
                    attempt.on('error', () => { attempt.close(); });
                    attempt.listen(opts.port, '127.0.0.1', () => {
                        clearInterval(retryTimer);
                        retryTimer = null;
                        fixedServer = attempt;
                        const fixedUrl = 'http://127.0.0.1:' + attempt.address().port + '/';
                        // The ephemeral listener above is left open on purpose:
                        // a browser tab already on its url must keep working
                        // even once the fixed port is the one `serve.json`
                        // names.
                        writeRecord({ pid: process.pid, port: attempt.address().port, url: fixedUrl, started });
                    });
                };
                retryTimer = setInterval(tryFixed, opts.retryMs || 30e3);
                retryTimer.unref();
            }
            resolve({
                url,
                close() {
                    if (timer) clearTimeout(timer);
                    if (retryTimer) clearInterval(retryTimer);
                    if (browsersTimer) clearInterval(browsersTimer);
                    teardownRemote();
                    // Before the server: a board's open event streams would
                    // otherwise hold server.close() until they end.
                    for (const board of boards.values()) {
                        try { board.close(); } catch (e) { /* closing anyway */ }
                    }
                    boards.clear();
                    server.close();
                    if (fixedServer) fixedServer.close();
                    try { fs.unlinkSync(record); } catch (e) { /* already gone */ }
                },
            });
        });
    });
    closeAll = result.close;
    rememberLeads();
    return result;
}

// Ctrl+C runs close(), so the proxy this station made and serve.json go with
// it. A hard kill runs nothing; the reference page says how to take the proxy
// down by hand then. `proc` and `exit` are the seam tests/station-signal.test.js
// drives: on Windows a child cannot be sent a real SIGINT.
function closeOnSignals(s, proc = process, exit = (code) => process.exit(code)) {
    for (const sig of ['SIGINT', 'SIGTERM']) {
        proc.once(sig, () => { s.close(); exit(0); });
    }
}

function main() {
    // suite-12 goal 3: main's red count per root, parsed and printed in lib/mainred.js.
    if (process.argv[2] === 'main-red') return require('../lib/mainred.js').mainRedCli(process.argv.slice(3));
    const args = parseArgs(process.argv.slice(2));
    const configDir = live.liveConfigDir();
    // The rows, for a session that wants to read them rather than a page. It
    // walks nothing and writes nothing: `gather` builds the same model
    // `write` renders, from the same sources, and the first-run scan below
    // is the default form's — a five-second walk behind a flag a script
    // calls would be a surprise, not a service.
    if (args.json) {
        if (args.verb || args.forget) {
            process.stderr.write('station: --json prints the rows and takes no verb\n');
            process.exit(2);
        }
        const model = station.gather({
            configDir, roots: args.roots, scan: args.scan, cwd: process.cwd(),
            deadline: scanDeadline(args.scan),
            root: registry.findStateRoot(process.cwd()),
            // The rows, not the panel: a session's detail is a file of its own.
            details: false,
        });
        const hidden = station.hiddenPkeys(model);
        for (const r of model.registries) {
            r.sessions = r.sessions.filter((s) => !hidden.has(station.pkeyOf(r, s)));
            const keep = {};
            for (const dir of Object.keys(r.profiles || {})) {
                const values = r.profiles[dir] && r.profiles[dir].values;
                if (!values || values['station.hide'] !== true) keep[dir] = r.profiles[dir];
            }
            r.profiles = keep;
        }
        process.stdout.write(JSON.stringify(model) + '\n');
        return;
    }
    if (args.forget) {
        forget(configDir, args.forget);
        return;
    }
    if (args.verb === 'serve' && args.detach) {
        // A station killed rather than closed leaves `serve.json` behind — a
        // hard kill never runs `close()` — so the poll below would read that
        // stale record on its very first tick, before a freshly spawned child
        // has replaced it. Probing first turns that into "nothing running,
        // spawn one" rather than a false positive the poll would otherwise
        // hand back before it ever ran.
        const record = readServeRecord(configDir);
        (record ? health(record, 500).then((h) => h.state !== 'dead') : Promise.resolve(false)).then((alive) => {
            if (alive) {
                process.stdout.write('fankeel station — ' + record.url + '\n');
                if (args.open) openInBrowser(record.url);
                return;
            }
            if (record) { try { fs.unlinkSync(serveRecordPath(configDir)); } catch (e) { /* already gone */ } }
            // Re-run this same script as a background process, with `--detach`
            // stripped so the child does not try to detach again. `serve` was
            // renamed off `verb` down to just what follows it, so the child sees
            // the same `serve` token this process did.
            let sawVerb = false;
            const rest = process.argv.slice(2).filter((a) => {
                if (a === '--detach') return false;
                if (a === 'serve' && !sawVerb) { sawVerb = true; return false; }
                return true;
            });
            spawn(process.execPath, [__filename, 'serve'].concat(rest), { windowsHide: true, detached: true, stdio: 'ignore' }).unref();
            const deadline = Date.now() + 5000;
            const poll = () => {
                const data = readServeRecord(configDir);
                if (data && data.url) {
                    process.stdout.write('fankeel station — ' + data.url + '\n');
                    if (args.open) openInBrowser(data.url);
                    return;
                }
                if (Date.now() >= deadline) {
                    process.stderr.write('station: did not start\n');
                    process.exit(1);
                }
                setTimeout(poll, 50);
            };
            poll();
        });
        return;
    }
    if (args.verb === 'serve') {
        serve({ configDir, roots: args.roots, scan: args.scan, port: args.port, idleMs: args.idleMs, open: args.open, portWasExplicit: args.portWasExplicit, exitOnIdle: true,
            onStale: (port) => {
                spawn(process.execPath, [__filename, 'serve'].concat(successorArgs(process.argv.slice(2), port)),
                    { detached: true, stdio: 'ignore', windowsHide: true }).unref();
                process.exit(0);
            } }).then((s) => {
            process.stdout.write('fankeel station — ' + s.url
                + (args.idleMs > 0 ? '  (exits after ' + Math.round(args.idleMs / 60e3) + ' idle minutes, or Ctrl+C)' : '  (Ctrl+C to exit)') + '\n');
            closeOnSignals(s);
        }, (e) => {
            process.stderr.write('station: could not listen: ' + (e && e.message) + '\n');
            process.exit(1);
        });
        return;
    }
    // "No roots.json at all" is what marks this configDir's first-ever run —
    // `rememberRoots` writes the file on every `write()`, hook-triggered ones
    // included, so once anything has run even once this stays false for good.
    const firstRun = !fs.existsSync(station.rootsPath(configDir));
    const scan = firstRun ? autoScan() : null;
    const out = station.write({
        configDir, roots: args.roots.concat(scan ? scan.roots : []), scan: args.scan, cwd: process.cwd(),
        // What `autoScan` just measured, handed to the page rather than only
        // printed below: `discover` never saw that walk, so without this the
        // header's two scan-cut lines are unreachable on a first run. A
        // `--scan` walk is `discover`'s own, and it is bounded here.
        scanStats: scan ? { depthCuts: scan.depthCuts, timedOut: scan.timedOut } : undefined,
        deadline: scanDeadline(args.scan),
        root: registry.findStateRoot(process.cwd()), plugin: PLUGIN,
        // Typed by a person, so every changed session is read, however long.
        detailBudgetMs: Infinity,
    });
    if (scan) {
        writeScanRecord(configDir, {
            at: new Date().toISOString(),
            roots: scan.roots.length,
            depthCuts: scan.depthCuts,
            timedOut: scan.timedOut,
            ms: scan.ms,
        });
        process.stdout.write('station: first run — scanned this machine\'s drives, found '
            + scan.roots.length + ' registr' + (scan.roots.length === 1 ? 'y' : 'ies')
            + (scan.timedOut ? ' (ran out of time)' : scan.depthCuts ? ' (depth cut it ' + scan.depthCuts + ' places)' : '')
            + '\n');
    }
    process.stdout.write('fankeel station — ' + out.file + '\n'
        + '  ' + out.registries + ' registries · ' + out.live + ' live, ' + out.stale + ' stale, ' + out.down + ' down'
        + (out.copy ? '  ·  copy at ' + out.copy : '') + '\n'
        + (out.hidden ? '  ' + out.hidden + ' project' + (out.hidden === 1 ? '' : 's') + ' hidden by station.hide\n' : ''));
    if (args.open) openInBrowser(out.file);
}

if (require.main === module) main();

module.exports = { serve, scanDeadline, parseArgs, probe, closeOnSignals, STATIC };
