'use strict';
// station-v2 design §4/§6: serve answers GET /v2 with assets/station-v2/index.html, its two relative
// references pointed at /station-v2/, and the three built files by name; nothing else under
// /station-v2/ is reachable, and /, /m answer as before. Fixture and request() copied from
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

test('/ and /m answer as before and name nothing of v2', () => served(async (get) => {
    const home = await get('');
    assert.equal(home.status, 200);
    assert.doesNotMatch(home.text, /station-v2/);
    assert.equal((await get('m')).status, 200);
}));

test('through the tailnet /v2 is on the open list as / is, and its assets need a paired device', () => {
    assert.equal(remote.policy('GET', '/v2'), 'open');
    assert.equal(remote.policy('GET', '/station-v2/app.js'), 'device');
    assert.equal(remote.policy('GET', '/'), 'open');
});
