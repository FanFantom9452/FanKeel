'use strict';
// Station v3's routes (docs/90-agent/plans/2026-11-27-station-v3-design.md §2): every /station/v3/*
// answer is JSON with a weak ETag of its body, a matching If-None-Match gets 304 with nothing after
// the headers, and an id no registry has is 404 { error: 'no such session' }. One live session holds
// a gate for the station, one has ended. The /v3 page tests fake the tailnet as tests/station-mobile-route.test.js does.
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
    let s;
    process.chdir(path.dirname(fx.cfg));
    try {
        s = await serve(Object.assign({ configDir: fx.cfg, port: 0, idleMs: 60e3, memoMs: 60e3, open: false,
            clock: () => CLOCK, v3Assets: fx.v3 }, on ? { tailscaleRun: fakeTailscale() } : {}, extra || {}));
    } finally {
        process.chdir(back);
    }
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

test('a session waiting on a bare ask the station holds no question for: /gate is its gate, not null, and the card carries it', () => served(false, async (s) => {
    const ASK = 'abcdabcd-4444-4444-8444-444444444444';
    registry.writeSession(s.r1, ASK, { task: '', stage: 'ask', route: [], active: true, claims: [], configDir: s.cfg,
        started: new Date(CLOCK - 120e3).toISOString(), updated: new Date(CLOCK - 60e3).toISOString(), gateAt: CLOCK - 60e3 });
    const gate = await body(s.port, '/station/v3/s/' + ASK + '/gate');
    assert.notEqual(gate, null, 'waiting: gateAt on a live session');
    assert.deepEqual([gate.id, gate.stage, gate.question, gate.options, gate.askedAt], [ASK, 'ask', '', [], CLOCK - 60e3]);
    assert.deepEqual((await body(s.port, '/station/v3/s/' + ASK + '/card')).gate, gate);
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

const post = (port, pathname, fields) => new Promise((resolve, reject) => {
    const text = new URLSearchParams(fields).toString();
    const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded', 'content-length': Buffer.byteLength(text) } }, (res) => {
        let out = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { out += c; });
        res.on('end', () => resolve({ status: res.statusCode, text: out }));
    });
    req.on('error', reject);
    req.end(text);
});

test('/v3 is the built index.html with its files under /station-v3/; no other name under /station-v3/ is served', () => served(false, async (s) => {
    const page = await get(s.port, '/v3');
    assert.equal(page.status, 200);
    assert.equal(page.headers['content-type'], 'text/html; charset=utf-8');
    const files = [...page.text.matchAll(/(?:src|href)="\/(station-v3\/app\.(?:js|css))"/g)].map((m) => m[1]).sort();
    assert.deepEqual(files, ['station-v3/app.css', 'station-v3/app.js'], 'both relative references point at /station-v3/');
    const js = await get(s.port, '/station-v3/app.js');
    assert.equal(js.status, 200);
    assert.equal(js.headers['content-type'], 'text/javascript; charset=utf-8');
    assert.equal((await get(s.port, '/station-v3/app.css')).headers['content-type'], 'text/css; charset=utf-8');
    for (const n of ['package.json', 'app.js.map', 'editor.js']) fs.writeFileSync(path.join(s.v3, n), 'x');
    for (const p of ['/station-v3/package.json', '/station-v3/app.js.map', '/station-v3/editor.js']) assert.notEqual((await get(s.port, p)).status, 200, p);
    const v2 = await get(s.port, '/v2');
    assert.ok(!v2.text.includes('/station-v3/'), '/v2 is untouched');
}));

test('/v3 and its files say v3 is not built when the build directory is empty', () => served(false, async (s) => {
    const page = await get(s.port, '/v3');
    assert.equal(page.status, 404);
    assert.ok(page.text.includes('station v3 is not built'), page.text);
    assert.equal((await get(s.port, '/station-v3/app.js')).status, 404);
}, { v3Assets: tmp('fankeel-station-v3-unbuilt-') }));

test('/v3 fills fk-nonce with the server nonce, and that nonce answers the held gate', () => served(false, async (s) => {
    const page = await get(s.port, '/v3');
    assert.equal(page.status, 200);
    const m = /<meta name="fk-nonce" content="([0-9a-f]{32})">/.exec(page.text);
    assert.ok(m, 'the meta carries the 16-byte hex nonce: ' + page.text);
    assert.ok(!page.text.includes('content=""'), 'no empty nonce is left');
    const gate = await body(s.port, '/station/v3/s/' + HELD + '/gate');
    const answers = JSON.stringify({ [Q[0].question]: Q[0].options[0].label });
    const wrong = await post(s.port, '/answer', { nonce: '0'.repeat(32), root: gate.root, id: gate.id, answers });
    assert.equal(wrong.status, 403, 'a nonce the page was not given is refused');
    const sent = await post(s.port, '/answer', { nonce: m[1], root: gate.root, id: gate.id, answers });
    assert.equal(sent.status, 201, sent.text);
    const after = await body(s.port, '/station/v3/s/' + HELD + '/gate');
    assert.notEqual(after, null, 'an answered gate is still the last gate, not null');
    assert.equal(after.lastAnswer.text, Q[0].options[0].label);
}));

test('through the tailnet /v3 goes to /m unless a paired phone asks ?full=1, and /station/v3 needs a paired phone', () => served(true, async (s) => {
    const bare = await get(s.port, '/v3', TAILNET);
    assert.equal(bare.status, 303);
    assert.equal(bare.headers.location, '/m');
    const p = phone(s.cfg);
    const plain = await get(s.port, '/v3', p);
    assert.equal(plain.status, 303);
    assert.equal(plain.headers.location, '/m');
    const unpairedFull = await get(s.port, '/v3?full=1', TAILNET);
    assert.equal(unpairedFull.status, 303);
    const full = await get(s.port, '/v3?full=1', p);
    assert.equal(full.status, 200, 'the page — never the policy 401 or /m');
    assert.match(full.text, /<meta name="fk-nonce" content="[0-9a-f]{32}">/);
    assert.equal((await get(s.port, '/station-v3/app.js', TAILNET)).status, 401);
    assert.equal((await get(s.port, '/station/v3/now.json', TAILNET)).status, 401);
    assert.equal((await get(s.port, '/station/v3/now.json', p)).status, 200);
    const home = await get(s.port, '/v3');
    assert.equal(home.status, 200, 'this machine is not sent to /m');
}));

// onStale is only given by main(), so serve() in-process never restarts; this runs a real
// station from a copy of the plugin, as tests/station-stale.test.js does, and loads /v3 from it.
test('/v3 on a station whose code changed on disk answers the restart page, not the shell', async () => {
    const plugin = tmp('fankeel-v3-stale-plugin-');
    for (const name of ['lib', 'scripts', 'assets', 'hooks', 'skills', 'agents', '.claude-plugin']) {
        fs.cpSync(path.join(__dirname, '..', name), path.join(plugin, name), { recursive: true });
    }
    fs.copyFileSync(path.join(__dirname, '..', 'package.json'), path.join(plugin, 'package.json'));
    const cfg = tmp('fankeel-v3-stale-cfg-');
    const first = require('node:child_process').spawn(process.execPath,
        [path.join(plugin, 'scripts', 'station.js'), 'serve', '--port', '0', '--idle', '2'],
        { cwd: cfg, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }), stdio: 'ignore', windowsHide: true });
    const pids = [first.pid];
    const record = async (notPid) => {
        const until = Date.now() + 15000;
        for (;;) {
            const rec = require('../lib/serve.js').readServeRecord(cfg);
            if (rec && typeof rec.url === 'string' && rec.pid !== notPid) return rec;
            assert.ok(Date.now() < until, 'no serve.json');
            await new Promise((r) => { setTimeout(r, 50); });
        }
    };
    try {
        const one = await record(null);
        pids.push(one.pid);
        const port = Number(new URL(one.url).port);
        assert.doesNotMatch((await get(port, '/v3')).text, /data-fankeel-restart/, 'an unchanged station restarted');
        fs.appendFileSync(path.join(plugin, 'assets', 'station-v2', 'app.css'), '\n/* v3 stale */\n');
        const asked = await get(port, '/v3');
        assert.equal(asked.status, 200);
        assert.match(asked.text, /data-fankeel-restart/);
        pids.push((await record(one.pid)).pid);
    } finally {
        for (const pid of pids) {
            try { process.kill(pid); } catch (e) { /* already gone */ }
        }
    }
});
