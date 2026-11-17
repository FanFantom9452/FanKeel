'use strict';
// station-v2 design §4/§6: serve answers GET /v2 with assets/station-v2/index.html, its two relative
// references pointed at /station-v2/, and the three built files by name; nothing else under
// /station-v2/ is reachable, and / answers what /v2 answers. Fixture and request() copied from
// tests/station-serve-docs-settings.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const remote = require('../lib/remote.js');
const tmp = require('./tmp.js');

const ID = 'aaaaaaaa-5555-4555-8555-555555555555';
const BUILT = path.join(__dirname, '..', 'assets', 'station-v2');

function fixture() {
    const base = tmp('fankeel-station-v2-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(ws);
    const at = new Date().toISOString();
    registry.writeSession(ws, ID, { task: 'v2', stage: 'build', route: ['survey', 'build'], active: true, claims: [], started: at, updated: at, configDir: cfg });
    // Seeded so the server never runs its once-only auto-scan of this machine's drives.
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: at }, null, 2) + '\n');
    return { cfg, ws };
}

const request = (url) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', agent: false }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

async function served(fn) {
    const f = fixture();
    const { serve } = require('../scripts/station.js');
    const prev = process.cwd();
    let s = null;
    try {
        process.chdir(f.ws);
        s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
        await fn((p) => request(s.url + p));
    } finally {
        if (s) s.close();
        process.chdir(prev);
    }
}

test('GET /v2 answers index.html with app.css and app.js under /station-v2/, app.js a classic script', () => served(async (get) => {
    const r = await get('v2');
    assert.equal(r.status, 200);
    assert.match(r.headers['content-type'], /^text\/html/);
    assert.match(r.text, /<link rel="stylesheet" href="\/station-v2\/app\.css">/);
    assert.match(r.text, /<script src="\/station-v2\/app\.js"><\/script>/);
    assert.doesNotMatch(r.text, /type="module"/);
}));

test('GET /station-v2/app.js and app.css answer the built files with their types', () => served(async (get) => {
    const js = await get('station-v2/app.js');
    assert.equal(js.status, 200);
    assert.match(js.headers['content-type'], /^text\/javascript/);
    assert.equal(js.text, fs.readFileSync(path.join(BUILT, 'app.js'), 'utf8'));
    const css = await get('station-v2/app.css');
    assert.equal(css.status, 200);
    assert.match(css.headers['content-type'], /^text\/css/);
    const html = await get('station-v2/index.html');
    assert.equal(html.status, 200);
    assert.match(html.text, /<script src="app\.js"><\/script>/, 'the file itself keeps its relative references');
}));

test('a name under /station-v2/ other than the three is a 404', () => served(async (get) => {
    for (const p of ['station-v2/vite.config.ts', 'station-v2/app.js.map', 'station-v2/', 'station-v2/index.htm']) {
        assert.equal((await get(p)).status, 404, p);
    }
}));

// V2_ASSETS is a constant, so a missing build is stood in for by swapping `fs.readFileSync` for
// reads under it, the way tests/station-serve.test.js swaps `station.render` for a missing assets/station/.
test('with assets/station-v2/ unreadable, /v2 and its assets are a 404 that says to run the build', () => {
    const real = fs.readFileSync;
    fs.readFileSync = function (p, ...rest) {
        if (typeof p === 'string' && path.resolve(p).startsWith(BUILT + path.sep)) {
            throw Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' });
        }
        return real.call(this, p, ...rest);
    };
    return served(async (get) => {
        for (const p of ['', 'v2', 'm', 'station-v2/app.js']) {
            const r = await get(p);
            assert.equal(r.status, 404, p);
            assert.match(r.text, /not built/, p);
        }
    }).finally(() => { fs.readFileSync = real; });
});

test('/ answers what /v2 answers, and /m is v2 too', () => served(async (get) => {
    const home = await get('');
    assert.equal(home.status, 200);
    assert.equal(home.text, (await get('v2')).text);
    const m = await get('m');
    assert.equal(m.status, 200);
    assert.ok(m.text.includes('<div id="root"></div>'));
}));

test('through the tailnet /v2 is on the open list as / is, and its assets need a paired device', () => {
    assert.equal(remote.policy('GET', '/v2'), 'open');
    assert.equal(remote.policy('GET', '/station-v2/app.js'), 'device');
    assert.equal(remote.policy('GET', '/'), 'open');
});

// Through the tailnet, by a real serve: a fake `tailscale` run, a Host of the tailnet name and a
// phone paired straight through lib/remote.js, as tests/station-mobile-route.test.js does.
const profile = require('../lib/profile.js');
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
        return { status: 1, stdout: '', stderr: 'unexpected: ' + a };
    };
}

const requestWith = (url, headers) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', agent: false, headers }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

async function tailnet(fn) {
    const f = fixture();
    assert.equal(profile.write(profile.machineFile(f.cfg), 'station.remote', 'true').ok, true);
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false, tailscaleRun: fakeTailscale() });
    try {
        const now = Date.now();
        const got = remote.pair(f.cfg, remote.newCode(f.cfg, now).value, 'S24', now);
        assert.equal(got.ok, true);
        const paired = { host: NAME, cookie: 'fk_device=' + got.token };
        await fn((p, headers) => requestWith(s.url + p, headers), { host: NAME }, paired);
    } finally {
        s.close();
    }
}

test('through the tailnet /v2 with no paired device goes to /m', () => tailnet(async (get, bare) => {
    const r = await get('v2', bare);
    assert.equal(r.status, 303);
    assert.equal(r.headers.location, '/m');
}));

test('through the tailnet /v2?full=1 with no paired device goes to /m', () => tailnet(async (get, bare) => {
    const r = await get('v2?full=1', bare);
    assert.equal(r.status, 303);
    assert.equal(r.headers.location, '/m');
}));

test('through the tailnet /v2 from a paired phone without full=1 goes to /m', () => tailnet(async (get, bare, paired) => {
    const r = await get('v2', paired);
    assert.equal(r.status, 303);
    assert.equal(r.headers.location, '/m');
}));

test('through the tailnet /v2?full=1 from a paired phone is the v2 page', () => tailnet(async (get, bare, paired) => {
    const r = await get('v2?full=1', paired);
    assert.equal(r.status, 200);
    assert.match(r.text, /\/station-v2\/app\.js/);
}));

test('through the tailnet /station-v2/app.js with no paired device is a 401', () => tailnet(async (get, bare) => {
    assert.equal((await get('station-v2/app.js', bare)).status, 401);
}));
