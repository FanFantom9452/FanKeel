'use strict';

// The gate's mockup page through the station (docs/90-agent/todo/phone-html-2.md):
// a paired phone gets the page and the stylesheet it links, an unpaired one is
// refused, and nothing else under the project is reachable. The tailnet is
// faked as in tests/station-mobile-route.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const remote = require('../lib/remote.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const NAME = 'ymlab-pc.tail1234.ts.net';
const ONE = 'ffffffff-8888-4888-8888-888888888881';

// One live session in one registry, `station.remote` on, a mockup page that
// links a stylesheet outside .fankeel/build/, and files that must stay private.
function fixture() {
    const base = tmp('fankeel-station-page-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(root);
    registry.writeSession(root, ONE, { task: 'mockup', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: '2026-11-08T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
    fs.writeFileSync(path.join(cfg, 'sessions', ONE + '.json'), JSON.stringify({ pid: process.pid, sessionId: ONE, cwd: root, startedAt: Date.now() }));
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: '2026-11-08T08:00:00.000Z' }) + '\n');
    assert.equal(profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok, true);
    const put = (file, text) => {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
    };
    put(path.join(root, '.fankeel', 'build', 'demo', 'mockup.html'), '<link rel="stylesheet" href="../../../assets/site.css"><link rel="stylesheet" href="../../../assets/theme.css"><p data-block="a">hi</p>');
    put(path.join(root, 'assets', 'site.css'), 'p{color:red}');
    put(path.join(root, 'assets', 'theme.css'), '@import "base.css";\nb{background:url(logo.png)}');
    put(path.join(root, 'assets', 'base.css'), 'i{color:blue}');
    put(path.join(root, 'assets', 'logo.png'), 'png');
    put(path.join(root, 'secret.txt'), 'private');
    put(path.join(root, '.git', 'config.css'), 'p{}');
    put(path.join(base, 'outside.css'), 'p{}');
    return { cfg, root };
}

// A fake tailscale CLI: Running with this machine's MagicDNS name.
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
        return { status: 1, stdout: '', stderr: 'unexpected: ' + a };
    };
}

const get = (port, pathname, headers) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'GET', headers: headers || {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

async function served(f) {
    const fx = fixture();
    const s = await serve({ configDir: fx.cfg, port: 0, idleMs: 60e3, open: false, tailscaleRun: fakeTailscale() });
    try {
        await f(Object.assign({ port: Number(new URL(s.url).port) }, fx));
    } finally {
        s.close();
    }
}

// A phone paired the way POST /station/remote/pair pairs one, as its cookie.
function phone(cfg) {
    const now = Date.now();
    const got = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
    assert.equal(got.ok, true);
    return { host: NAME, cookie: 'fk_device=' + got.token };
}

const PAGE = '/station/page/' + ONE + '/.fankeel/build/demo/mockup.html';
const SHEET = '/station/page/' + ONE + '/assets/site.css';

test('policy: the page route is a device route — nothing opens it without a paired phone', () => {
    assert.equal(remote.policy('GET', PAGE), 'device');
    assert.equal(remote.policy('GET', SHEET), 'device');
});

test('a paired phone gets the page with no script allowed, and the stylesheet it links', () => served(async (s) => {
    const p = phone(s.cfg);
    const page = await get(s.port, PAGE, p);
    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /^text\/html/);
    assert.equal(page.headers['content-security-policy'], "script-src 'none'");
    assert.ok(page.text.includes('data-block="a"'));
    const css = await get(s.port, SHEET, p);
    assert.equal(css.status, 200);
    assert.match(css.headers['content-type'], /^text\/css/);
    assert.equal(css.text, 'p{color:red}');
}));

test('every stylesheet the page links answers 200, and so does one a stylesheet @imports; a url() image outside .fankeel/build does not', () => served(async (s) => {
    const p = phone(s.cfg);
    const page = await get(s.port, PAGE, p);
    const base = 'http://x' + PAGE;
    const sheets = [...page.text.matchAll(/href="([^"]+\.css)"/g)].map((m) => new URL(m[1], base).pathname);
    assert.deepEqual(sheets, ['/station/page/' + ONE + '/assets/site.css', '/station/page/' + ONE + '/assets/theme.css']);
    for (const sheet of sheets) assert.equal((await get(s.port, sheet, p)).status, 200, sheet);
    const theme = await get(s.port, sheets[1], p);
    const imported = new URL(/@import "([^"]+)"/.exec(theme.text)[1], 'http://x' + sheets[1]).pathname;
    assert.equal((await get(s.port, imported, p)).status, 200, imported);
    const image = new URL(/url\(([^)]+)\)/.exec(theme.text)[1], 'http://x' + sheets[1]).pathname;
    assert.equal((await get(s.port, image, p)).status, 404, 'an image outside .fankeel/build is not served: ' + image);
}));

test('an unpaired phone is refused; this machine\'s own browser is not', () => served(async (s) => {
    assert.equal((await get(s.port, PAGE, { host: NAME })).status, 401);
    assert.equal((await get(s.port, SHEET, { host: NAME })).status, 401);
    assert.equal((await get(s.port, PAGE)).status, 200);
}));

test('a paired phone still gets nothing outside the gate page and its stylesheets', () => served(async (s) => {
    const p = phone(s.cfg);
    const seen = (rel) => get(s.port, '/station/page/' + ONE + '/' + rel, p).then((r) => r.status);
    assert.equal(await seen('secret.txt'), 404);
    assert.equal(await seen('.git/config.css'), 404);
    assert.equal(await seen('..%2foutside.css'), 404);
    assert.equal(await seen('assets/missing.css'), 404);
    assert.equal((await get(s.port, '/station/page/ffffffff-8888-4888-8888-888888888899/assets/site.css', p)).status, 404);
}));
