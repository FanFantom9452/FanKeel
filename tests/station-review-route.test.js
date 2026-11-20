'use strict';
// serve's 回顧 and 檔案 routes (docs/90-agent/plans/2026-11-19-station-redesign-design.md §4, §5):
// GET /station/review.json is lib/review.js reviewData over every registry root, asked once a visit;
// /station/files/* answer one project of the page by its pkey, as /station/doc does.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const remote = require('../lib/remote.js');
const { FILE_MAX } = require('../lib/files.js');
const station = require('../lib/station.js');
const docsearch = require('../lib/docsearch.js');
const { reviewData } = require('../lib/review.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

function fixture() {
    const base = tmp('fankeel-files-route-');
    const cfg = path.join(base, 'cfg');
    const dir = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd: dir, stdio: 'ignore' });
    g('init', '-q');
    fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\ntwo\n');
    fs.writeFileSync(path.join(dir, 'src', 'b.js'), 'bee\n');
    g('add', '-A');
    g('commit', '-q', '-m', 'first');
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
    registry.ensureLayout(dir);
    fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\nTWO\n');
    return { cfg, dir, sha };
}
const req = (method, url, body, headers) => new Promise((resolve, reject) => {
    const r = http.request(url, { method, headers: Object.assign(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}, headers) }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => { const buf = Buffer.concat(chunks); resolve({ status: res.statusCode, headers: res.headers, buf, text: buf.toString('utf8') }); });
    });
    r.on('error', reject);
    // A route that throws leaves the request unanswered; fail it rather than hang the file.
    r.setTimeout(10e3, () => r.destroy(new Error('no answer from ' + url)));
    r.end(body ? new URLSearchParams(body).toString() : undefined);
});
// A fake tailscale CLI, as tests/station-mobile-route.test.js has it: Running as NAME, the proxy
// whatever `serve --bg <port>` asked for.
const NAME = 'ymlab-pc.tail1234.ts.net';
function fakeTailscale() {
    let proxy = null;
    return (args) => {
        const a = args.join(' ');
        if (a === 'status --json') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
        if (a === 'serve status --json') return { status: 0, stdout: proxy ? JSON.stringify({ Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: proxy } } } } }) : '{}', stderr: '' };
        const bg = /^serve --bg (\d+)$/.exec(a);
        if (bg) {
            proxy = 'http://127.0.0.1:' + bg[1];
            return { status: 0, stdout: '', stderr: '' };
        }
        if (a === 'serve --https=443 --set-path=/ off') {
            proxy = null;
            return { status: 0, stdout: '', stderr: '' };
        }
        return { status: 1, stdout: '', stderr: 'unexpected: ' + a };
    };
}
async function served(fn, tailnet) {
    const f = fixture();
    if (tailnet) assert.equal(profile.write(profile.machineFile(f.cfg), 'station.remote', 'true').ok, true);
    // serve() gathers from process.cwd(); left at the repo root each request walks the whole
    // checkout, and under the full suite station-data.js outran the 10 s request timeout.
    const prev = process.cwd();
    process.chdir(f.dir);
    let s = null;
    try {
        s = await serve({ configDir: f.cfg, roots: [f.dir], port: 0, idleMs: 60e3, open: false, tailscaleRun: tailnet ? fakeTailscale() : undefined });
        const model = station.gather({ configDir: f.cfg, roots: [f.dir], scan: [], cwd: f.dir });
        const pkey = (docsearch.searchDirs(model)[0] || {}).pkey;
        const roots = model.registries.filter((r) => !r.gone).map((r) => r.root);
        const data = await req('GET', s.url + 'station/station-data.js');
        const nonce = (/"nonce":"([0-9a-f]+)"/.exec(data.text) || [])[1];
        const q = (o) => new URLSearchParams(Object.assign({ project: pkey }, o)).toString();
        await fn({ s, f, pkey, roots, nonce, q });
    } finally {
        if (s) s.close();
        process.chdir(prev);
    }
}

test('the deferred bundles and their css are on the closed /station-v2/ list: built they are served, unbuilt they are V2_MISSING', () => served(async ({ s }) => {
    const missing = 'no such asset: station v2 is not built (npm --prefix station-ui run build)\n';
    for (const name of ['editor.js', 'review.js', 'editor.css', 'review.css']) {
        const res = await req('GET', s.url + 'station-v2/' + name);
        if (res.status === 200) assert.match(res.headers['content-type'], name.endsWith('.css') ? /text\/css/ : /text\/javascript/, name);
        else assert.deepEqual([res.status, res.text], [404, missing], name);
    }
    const other = await req('GET', s.url + 'station-v2/other.js');
    assert.notEqual(other.text, missing, 'a name off the list never reaches the v2 asset route');
}));

test('review.json is reviewData over every registry root, no-store', () => served(async ({ s, roots }) => {
    const res = await req('GET', s.url + 'station/review.json');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /application\/json/);
    assert.equal(res.headers['cache-control'], 'no-store');
    const body = JSON.parse(res.text);
    for (const k of ['tasks', 'versions', 'metrics', 'missing']) assert.ok(Array.isArray(body[k]), k);
    assert.deepEqual(body.tasks, JSON.parse(JSON.stringify(reviewData(roots).tasks)));
}));

test('tree, read, diff and search answer the project by its pkey', () => served(async ({ s, f, pkey, q }) => {
    assert.ok(pkey, 'the fixture root is on the page');
    const tree = JSON.parse((await req('GET', s.url + 'station/files/tree?' + q({ mode: 'changes', scope: 'worktree' }))).text);
    const a = tree.entries.find((e) => e.path === 'src/a.js');
    assert.equal(a.status, 'M');
    assert.equal(a.add, 1);
    const read = await req('GET', s.url + 'station/files/read?' + q({ path: 'src/a.js' }));
    assert.equal(read.headers['cache-control'], 'no-store');
    assert.equal(JSON.parse(read.text).text, 'one\nTWO\n');
    const diff = JSON.parse((await req('GET', s.url + 'station/files/diff?' + q({ path: 'src/a.js', scope: 'worktree' }))).text);
    assert.deepEqual(diff.hunks[0].lines, [' one', '-two', '+TWO']);
    const hits = JSON.parse((await req('GET', s.url + 'station/files/search?' + q({ q: 'bee', kind: 'text' }))).text).hits;
    assert.deepEqual(hits, [{ path: 'src/b.js', line: 1, text: 'bee' }]);
    const first = await req('GET', s.url + 'station/files/tree?' + q({ mode: 'changes', scope: 'commit:' + f.sha }));
    assert.equal(first.status, 200, 'a commit git knows is answered');
    assert.deepEqual(JSON.parse(first.text).entries.map((e) => e.path), ['src/a.js', 'src/b.js']);
}));

test('refusals: unknown project 404, .. 404, bad mode or scope 400, unknown commit 4xx, wrong method 405', () => served(async ({ s, f, q }) => {
    assert.equal((await req('GET', s.url + 'station/files/read?' + q({ project: 'nope', path: 'src/a.js' }))).status, 404);
    // A real directory that is not a pkey of the page: the route never takes a raw directory.
    assert.equal((await req('GET', s.url + 'station/files/read?' + q({ project: path.join(f.dir, 'src'), path: 'a.js' }))).status, 404);
    assert.equal((await req('GET', s.url + 'station/files/read?' + q({ path: '../x' }))).status, 404);
    assert.equal((await req('GET', s.url + 'station/files/download?' + q({ path: '../x' }))).status, 404);
    assert.equal((await req('GET', s.url + 'station/files/tree?' + q({ mode: 'all' }))).status, 400);
    assert.equal((await req('GET', s.url + 'station/files/tree?' + q({ mode: 'changes', scope: 'head' }))).status, 400);
    assert.equal((await req('GET', s.url + 'station/files/tree?' + q({ mode: 'changes', scope: 'commit:deadbeef' }))).status, 400, 'an unknown commit is refused, not an empty list');
    assert.equal((await req('GET', s.url + 'station/files/diff?' + q({ path: 'src/a.js', scope: 'commit:deadbeef' }))).status, 404, 'an unknown commit is refused, not an empty diff');
    assert.equal((await req('GET', s.url + 'station/files/write?' + q({ path: 'src/a.js' }))).status, 405);
    assert.equal((await req('POST', s.url + 'station/files/read', { path: 'src/a.js' })).status, 405);
}));

test('download is the raw bytes as an attachment', () => served(async ({ s, q }) => {
    const res = await req('GET', s.url + 'station/files/download?' + q({ path: 'src/b.js' }));
    assert.equal(res.status, 200);
    assert.match(res.headers['content-disposition'], /^attachment; filename\*=UTF-8''b\.js$/);
    assert.deepEqual(res.buf, Buffer.from('bee\n'));
}));

test('write: needs the nonce, saves, and warns on a live session claim until forced', () => served(async ({ s, f, pkey, nonce }) => {
    assert.ok(nonce, 'station-data carries the nonce');
    const url = s.url + 'station/files/write';
    assert.equal((await req('POST', url, { project: pkey, path: 'src/b.js', text: 'x\n' })).status, 403);
    assert.equal((await req('POST', url, { nonce: nonce + '0', project: pkey, path: 'src/b.js', text: 'x\n' })).status, 403, 'a near nonce is no nonce');
    assert.equal((await req('POST', url, { nonce, project: 'nope', path: 'src/b.js', text: 'x\n' })).status, 404);
    assert.equal(fs.readFileSync(path.join(f.dir, 'src', 'b.js'), 'utf8'), 'bee\n', 'a refused post wrote nothing');
    const ok = JSON.parse((await req('POST', url, { nonce, project: pkey, path: 'src/b.js', text: 'bee2\n' })).text);
    assert.equal(ok.ok, true);
    assert.ok(Number.isFinite(ok.savedAt));
    assert.equal(fs.readFileSync(path.join(f.dir, 'src', 'b.js'), 'utf8'), 'bee2\n');
    const iso = new Date().toISOString();
    registry.writeSession(f.dir, 'c1a1e000', { active: true, task: '改 a', stage: 'build', route: ['build'], claims: ['src/a.js'], started: iso, updated: iso, configDir: f.cfg });
    const held = await req('POST', url, { nonce, project: pkey, path: 'src/a.js', text: 'y\n' });
    assert.equal(held.status, 200);
    assert.deepEqual(JSON.parse(held.text), { ok: false, reason: 'claimed', by: 'c1a1e000' });
    const forced = JSON.parse((await req('POST', url, { nonce, project: pkey, path: 'src/a.js', text: 'y\n', force: '1' })).text);
    assert.equal(forced.ok, true);
    assert.deepEqual(JSON.parse((await req('POST', url, { nonce, project: pkey, path: '../x', text: 'y' })).text), { ok: false, reason: 'refused' });
}));

// /station/station-data.js hands the nonce to any page that loads it as a <script>, so a
// cross-site no-cors form could carry a good nonce and overwrite a file.
test('write: a cross-site post with the right nonce is refused; same-origin and header-less still save', () => served(async ({ s, f, pkey, nonce }) => {
    const url = s.url + 'station/files/write';
    const own = new URL(s.url);
    const file = path.join(f.dir, 'src', 'b.js');
    const post = (text, headers) => req('POST', url, { nonce, project: pkey, path: 'src/b.js', text }, headers);
    assert.equal((await post('x1\n', { 'sec-fetch-site': 'cross-site' })).status, 403);
    assert.equal((await post('x2\n', { origin: 'https://evil.example' })).status, 403);
    assert.equal((await post('x3\n', { origin: 'null' })).status, 403, 'a sandboxed or file:// page');
    assert.equal((await post('x4\n', { origin: 'http://' + own.hostname + ':1' })).status, 403, 'another port is another origin');
    assert.equal(fs.readFileSync(file, 'utf8'), 'bee\n', 'a refused post wrote nothing');
    assert.equal(JSON.parse((await post('ok1\n', { origin: own.origin, 'sec-fetch-site': 'same-origin' })).text).ok, true);
    assert.equal(fs.readFileSync(file, 'utf8'), 'ok1\n');
    assert.equal(JSON.parse((await post('ok2\n')).text).ok, true);
    assert.equal(fs.readFileSync(file, 'utf8'), 'ok2\n');
}));

test('write: a save that throws is refused with a 200, and the server keeps answering', () => served(async ({ s, f, pkey, nonce }) => {
    // lib/registry.js writeAtomic writes `<file>.<pid>.tmp` first; a folder there makes that write
    // throw, as a file an editor holds open does on Windows. serve runs in this process.
    fs.mkdirSync(path.join(f.dir, 'src', 'b.js.' + process.pid + '.tmp'));
    const said = [];
    const write = process.stderr.write;
    process.stderr.write = (chunk, ...rest) => { said.push(String(chunk)); return true; };
    let res;
    try {
        res = await req('POST', s.url + 'station/files/write', { nonce, project: pkey, path: 'src/b.js', text: 'secret-body\n' });
    } finally {
        process.stderr.write = write;
    }
    assert.equal(res.status, 200);
    assert.deepEqual(JSON.parse(res.text), { ok: false, reason: 'refused' });
    const logged = said.filter((l) => l.includes('/station/files/write'));
    assert.equal(logged.length, 1, 'the disk refusal is logged once, with the route');
    assert.doesNotMatch(logged[0], /secret-body/, 'the log carries the error, never the file content');
    assert.equal(fs.readFileSync(path.join(f.dir, 'src', 'b.js'), 'utf8'), 'bee\n');
    assert.equal((await req('GET', s.url + 'station/review.json')).status, 200);
}));

test('write: a 1.5 MB ASCII text and a 600 KB multi-byte text save byte for byte', () => served(async ({ s, f, pkey, nonce }) => {
    const url = s.url + 'station/files/write';
    const ascii = ('abcdefghij'.repeat(9) + '\n').repeat(Math.ceil(1.5e6 / 91));
    const wide = '中😀\n'.repeat(75000);
    assert.ok(Buffer.byteLength(wide) >= 600e3 && wide.length < Buffer.byteLength(wide));
    for (const text of [ascii, wide]) {
        const res = await req('POST', url, { nonce, project: pkey, path: 'src/b.js', text });
        assert.deepEqual([res.status, JSON.parse(res.text).ok], [200, true]);
        assert.ok(fs.readFileSync(path.join(f.dir, 'src', 'b.js')).equals(Buffer.from(text, 'utf8')), 'read back byte for byte');
    }
}));

test('write: a body over 3 x FILE_MAX plus 64 KB is refused whole and the file is untouched', () => served(async ({ s, f, pkey, nonce }) => {
    const url = s.url + 'station/files/write';
    const over = 3 * FILE_MAX + 65536 + 1;
    // The text last, as the page posts it, and a small text with the excess after it: a kept
    // prefix of either would be a save the user never made.
    for (const body of [{ nonce, project: pkey, path: 'src/b.js', text: 'x'.repeat(over) }, { nonce, project: pkey, path: 'src/b.js', text: 'small\n', pad: 'x'.repeat(over) }]) {
        const res = await req('POST', url, body);
        assert.equal(res.status, 200);
        assert.deepEqual(JSON.parse(res.text), { ok: false, reason: 'refused' });
        assert.equal(fs.readFileSync(path.join(f.dir, 'src', 'b.js'), 'utf8'), 'bee\n');
    }
}));

test('through the tailnet a paired phone with the nonce and the right origin gets 403 from write and 200 from read', () => served(async ({ s, f, pkey, nonce, q }) => {
    const now = Date.now();
    const got = remote.pair(f.cfg, remote.newCode(f.cfg, now).value, 'S24', now);
    assert.equal(got.ok, true);
    const phone = { host: NAME, origin: 'https://' + NAME, cookie: 'fk_device=' + got.token, 'x-forwarded-for': '100.64.0.7', 'tailscale-user-login': 'me@example.com' };
    const res = await req('POST', s.url + 'station/files/write', { nonce, project: pkey, path: 'src/b.js', text: 'phone\n' }, phone);
    assert.equal(res.status, 403);
    assert.equal(fs.readFileSync(path.join(f.dir, 'src', 'b.js'), 'utf8'), 'bee\n');
    const read = await req('GET', s.url + 'station/files/read?' + q({ path: 'src/b.js' }), undefined, phone);
    assert.equal(read.status, 200);
    assert.equal(JSON.parse(read.text).text, 'bee\n');
}, true));

test('download keeps a binary file\'s every byte, as an octet-stream attachment', () => served(async ({ s, f, q }) => {
    const bytes = Buffer.from([...Array(256).keys(), 0xff, 0xfe, 0x00, 0xc3, 0x28, 0x0d, 0x0a]);
    fs.writeFileSync(path.join(f.dir, 'src', 'blob.bin'), bytes);
    const res = await req('GET', s.url + 'station/files/download?' + q({ path: 'src/blob.bin' }));
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'application/octet-stream');
    assert.equal(res.headers['content-disposition'], "attachment; filename*=UTF-8''blob.bin");
    assert.ok(res.buf.equals(bytes), 'the same bytes, not a utf8 round trip');
}));
