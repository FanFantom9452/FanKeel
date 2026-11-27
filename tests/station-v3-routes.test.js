'use strict';
// Station v3's routes (docs/90-agent/plans/2026-11-27-station-v3-design.md §2): every /station/v3/*
// answer is JSON with a weak ETag of its body, a matching If-None-Match gets 304 with nothing after
// the headers, and an id no registry has is 404 { error: 'no such session' }. One live session holds
// a gate for the station, one has ended. The tailnet is faked as tests/station-mobile-route.test.js does.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const remote = require('../lib/remote.js');
const { pendingPath } = require('../lib/handoff.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const NAME = 'ymlab-pc.tail1234.ts.net';
const HELD = 'abababab-1111-4111-8111-111111111111';
const DONE = 'cdcdcdcd-2222-4222-8222-222222222222';
const NOBODY = 'efefefef-3333-4333-8333-333333333333';
const Q = [{ question: '核准這份 design？', header: 'design', multiSelect: false,
    options: [{ label: '核准，進 plan (Recommended)', description: 'a' }, { label: '暫停', description: 'b' }] }];
// One clock for the whole file, so every request lands in the same V3_TICK.
const CLOCK = Date.now();
const TICK = Math.floor(CLOCK / 15000) * 15000;

// A built v3 front end as group M's build writes it: index.html with the empty nonce meta and
// relative references, and the two files it names.
function built() {
    const dir = tmp('fankeel-station-v3-built-');
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html><head><meta charset="utf-8">'
        + '<meta name="fk-nonce" content=""><link rel="stylesheet" href="./app.css"></head>'
        + '<body><div id="root"></div><script type="module" src="./app.js"></script></body></html>\n');
    fs.writeFileSync(path.join(dir, 'app.js'), 'console.log("v3");\n');
    fs.writeFileSync(path.join(dir, 'app.css'), 'body{margin:0}\n');
    return dir;
}

function fixture(on) {
    const base = tmp('fankeel-station-v3-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    // `gateAt` is what hooks/gate.js stamps while it waits; gather copies it (lib/station.js:787)
    // and group A's isWaiting reads it, so the held gate is in now.waiting.
    const held = { task: 'v3 測站 design', stage: 'design', route: ['survey', 'design', 'plan'], active: true, claims: [],
        started: new Date(CLOCK - 600e3).toISOString(), updated: new Date(CLOCK - 60e3).toISOString(), configDir: cfg,
        gateAt: CLOCK - 60e3 };
    registry.writeSession(r1, HELD, held);
    const file = pendingPath(r1, held, 'design');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ questions: Q, at: CLOCK - 60e3, until: Date.now() + 300e3 }));
    fs.writeFileSync(path.join(cfg, 'sessions', HELD + '.json'), JSON.stringify({ pid: process.pid, sessionId: HELD, cwd: r1, startedAt: CLOCK - 600e3 }));
    registry.writeSession(r1, DONE, { task: 'v3 已結束', stage: 'build', route: ['survey', 'build'], active: false, claims: [],
        started: new Date(CLOCK - 7200e3).toISOString(), updated: new Date(CLOCK - 3600e3).toISOString(), configDir: cfg,
        ended: { at: new Date(CLOCK - 3600e3).toISOString(), reason: 'exit' } });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: new Date(CLOCK - 7200e3).toISOString() }) + '\n');
    if (on) assert.equal(profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok, true);
    return { cfg, r1, v3: built() };
}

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

const get = (port, pathname, headers, method) => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: method || 'GET', headers: headers || {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});

// `memoMs: 60e3` holds one gather for the whole test, so a body cannot move between two requests
// because the model was gathered again (scripts/station.js:554, sharedModel).
async function served(on, f, extra) {
    const fx = fixture(on);
    // serve() adds the registry above process.cwd() to its roots; the checkout's own would put its
    // real sessions into now.waiting.
    const back = process.cwd();
    process.chdir(path.dirname(fx.cfg));
    const s = await serve(Object.assign({ configDir: fx.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false,
        clock: () => CLOCK, v3Assets: fx.v3 }, on ? { tailscaleRun: fakeTailscale() } : {}, extra || {}));
    process.chdir(back);
    try {
        await f(Object.assign({ port: Number(new URL(s.url).port) }, fx));
    } finally {
        s.close();
    }
}
const TAILNET = { host: NAME };
function phone(cfg) {
    const now = Date.now();
    const got = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
    assert.equal(got.ok, true);
    return { host: NAME, cookie: 'fk_device=' + got.token };
}
const sha = (text) => 'W/"' + crypto.createHash('sha1').update(text).digest('hex') + '"';
const body = async (port, p) => {
    const got = await get(port, p);
    assert.equal(got.status, 200, p + ' — ' + got.text);
    return JSON.parse(got.text);
};
void TAILNET; void phone;

const ROUTES = [
    '/station/v3/now.json',
    '/station/v3/sessions',
    '/station/v3/sessions?state=live&limit=10&q=' + encodeURIComponent('測站'),
    '/station/v3/spend',
    '/station/v3/spend?days=7&by=model',
    '/station/v3/s/' + HELD + '/card',
    '/station/v3/s/' + HELD + '/gate',
    '/station/v3/s/' + HELD + '/tab/files',
    '/station/v3/s/' + DONE + '/card',
    '/station/v3/s/' + DONE + '/gate',
];

test('every /station/v3 route answers JSON with a weak sha1 ETag of its body, and 304 with an empty body when If-None-Match matches', () => served(false, async (s) => {
    for (const p of ROUTES) {
        const first = await get(s.port, p);
        assert.equal(first.status, 200, p + ' — ' + first.text);
        assert.equal(first.headers['content-type'], 'application/json; charset=utf-8', p);
        assert.equal(first.headers.etag, sha(first.text), p);
        JSON.parse(first.text);
        const again = await get(s.port, p, { 'if-none-match': first.headers.etag });
        assert.equal(again.status, 304, p + ': nothing moved inside one tick, so the body is the same');
        assert.equal(again.text, '', p);
        assert.equal(again.headers.etag, first.headers.etag, p);
        const other = await get(s.port, p, { 'if-none-match': 'W/"0"' });
        assert.equal(other.status, 200, p);
        assert.equal(other.text, first.text, p);
    }
}));

test('the payloads carry the fixture: the held gate waits on the home with its root, both sessions page, the gate is the one asked', () => served(false, async (s) => {
    const root = path.resolve(s.r1);
    const now = await body(s.port, '/station/v3/now.json');
    assert.equal(now.at, TICK, 'nowOf gets the clock floored to 15 s');
    assert.deepEqual(now.waiting.map((g) => g.id), [HELD]);
    assert.equal(now.waiting[0].root, root, 'GateSummary.root, what postAnswer posts');
    assert.equal(now.counts.all, 2);
    const page = await body(s.port, '/station/v3/sessions');
    assert.deepEqual(page.rows.map((r) => r.id).sort(), [HELD, DONE].sort());
    assert.equal(page.total, 2);
    assert.equal(page.rows.find((r) => r.id === HELD).root, root);
    const live = await body(s.port, '/station/v3/sessions?state=live&q=' + encodeURIComponent('測站'));
    assert.deepEqual(live.rows.map((r) => r.id), [HELD]);
    const gate = await body(s.port, '/station/v3/s/' + HELD + '/gate');
    assert.notEqual(gate, null, 'the held gate is waiting');
    assert.equal(gate.id, HELD);
    assert.equal(gate.root, root);
    assert.equal(gate.question, Q[0].question);
    assert.deepEqual(gate.options.map((o) => o.recommended), [true, false]);
    assert.equal(await body(s.port, '/station/v3/s/' + DONE + '/gate'), null, 'no gate report: 200 with null, not 404');
    const card = await body(s.port, '/station/v3/s/' + HELD + '/card');
    assert.equal(card.row.id, HELD);
    assert.deepEqual(Object.keys(card.counts).sort(), ['chat', 'diffLines', 'dispatch', 'files']);
    assert.equal((await body(s.port, '/station/v3/s/' + HELD + '/tab/files')).tab, 'files');
    const spend = await body(s.port, '/station/v3/spend?days=7&by=model');
    assert.deepEqual([spend.days, spend.by, spend.account], [7, 'model', null]);
    assert.equal((await body(s.port, '/station/v3/s/' + HELD + '/tab/spend')).spend.by, 'session');
}));

test('an id no registry has is 404 { error: no such session }; a bad tab or query is 400; a POST is 405; none has an ETag', () => served(false, async (s) => {
    for (const p of ['/card', '/gate', '/tab/files']) {
        const got = await get(s.port, '/station/v3/s/' + NOBODY + p);
        assert.equal(got.status, 404, p);
        assert.equal(got.headers['content-type'], 'application/json; charset=utf-8', p);
        assert.deepEqual(JSON.parse(got.text), { error: 'no such session' }, p);
        assert.equal(got.headers.etag, undefined, p);
    }
    for (const p of ['/station/v3/s/' + HELD + '/tab/bogus', '/station/v3/sessions?state=gone', '/station/v3/sessions?limit=0',
        '/station/v3/sessions?limit=101', '/station/v3/sessions?limit=2.5', '/station/v3/spend?days=14', '/station/v3/spend?by=colour']) {
        const got = await get(s.port, p);
        assert.equal(got.status, 400, p);
        assert.equal(typeof JSON.parse(got.text).error, 'string', p);
        assert.equal(got.headers.etag, undefined, p);
    }
    const post = await get(s.port, '/station/v3/now.json', {}, 'POST');
    assert.equal(post.status, 405);
    assert.equal(post.headers.etag, undefined);
}));

test('a builder that throws is 500 with no ETag', () => served(false, async (s) => {
    const card = require('../lib/station-v3-card.js');
    const real = card.cardOf;
    card.cardOf = () => { throw new Error('boom'); };
    try {
        const got = await get(s.port, '/station/v3/s/' + HELD + '/card');
        assert.equal(got.status, 500);
        assert.deepEqual(JSON.parse(got.text), { error: 'boom' });
        assert.equal(got.headers.etag, undefined);
    } finally {
        card.cardOf = real;
    }
}));
