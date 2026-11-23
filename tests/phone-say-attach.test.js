'use strict';
// mobile-station design §3: a reply from the phone attaches the session first, so /m has no
// 接上 step before it can say anything. lib/phone.js say() and the /phone/say route.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const remote = require('../lib/remote.js');
const phone = require('../lib/phone.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const SID = 'bbbbbbbb-1111-4111-8111-0000000000a1';
const IDLE = 'bbbbbbbb-1111-4111-8111-0000000000a2';
const NAME = 'station.example.invalid';
const TAILNET = { host: NAME, origin: 'https://' + NAME };
const attachOf = (root, sid) => JSON.parse(fs.readFileSync(path.join(phone.dirOf(root, sid), 'attach.json'), 'utf8'));

test('say on a session the phone has not attached attaches it and writes the message', () => {
    const root = tmp('fankeel-say-attach-');
    assert.equal(phone.isAttached(root, SID), false);
    assert.deepEqual(phone.say(root, SID, ' 跑吧 ', 5, 'S24'), { ok: true, attached: true });
    assert.equal(phone.isAttached(root, SID), true);
    assert.deepEqual(attachOf(root, SID), { at: 5, device: 'S24' });
    assert.deepEqual(phone.take(root, SID), { text: '跑吧', at: 5 });
});

test('say on an attached session leaves the attach alone and says it did not attach', () => {
    const root = tmp('fankeel-say-attach-');
    phone.attach(root, SID, 'my-pc', 1);
    assert.deepEqual(phone.say(root, SID, 'go', 2, 'S24'), { ok: true, attached: false });
    assert.deepEqual(attachOf(root, SID), { at: 1, device: 'my-pc' });
});

test('no device names the attach phone', () => {
    const root = tmp('fankeel-say-attach-');
    assert.deepEqual(phone.say(root, SID, 'go', 3), { ok: true, attached: true });
    assert.equal(attachOf(root, SID).device, 'phone');
});

test('a refused message attaches nothing; a second message is still refused', () => {
    const root = tmp('fankeel-say-attach-');
    assert.equal(phone.say(root, SID, '   ', 1, 'S24').code, 400);
    assert.equal(phone.say(root, SID, 'x'.repeat(phone.SAY_MAX + 1), 1, 'S24').code, 400);
    assert.equal(phone.isAttached(root, SID), false, 'an empty or long message attaches nothing');
    assert.equal(phone.say(root, '../x', 'hi', 1, 'S24').code, 404);
    assert.equal(phone.say(root, SID, 'one', 2, 'S24').ok, true);
    const again = phone.say(root, SID, 'two', 3, 'S24');
    assert.equal(again.code, 409);
    assert.equal(again.reason, 'a message is already waiting for this turn to end');
});

test('a message left from before a detach is not the new attach\'s first turn', () => {
    const root = tmp('fankeel-say-attach-');
    fs.mkdirSync(phone.dirOf(root, SID), { recursive: true });
    fs.writeFileSync(path.join(phone.dirOf(root, SID), 'inbox.json'), JSON.stringify({ text: 'stale', at: 0 }) + '\n');
    assert.deepEqual(phone.say(root, SID, 'fresh', 4, 'S24'), { ok: true, attached: true });
    assert.deepEqual(phone.take(root, SID), { text: 'fresh', at: 4 });
});

function fixture() {
    const base = tmp('fankeel-say-attach-http-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    const entry = { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-23T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg };
    registry.writeSession(r1, SID, entry);
    registry.writeSession(r1, IDLE, Object.assign({}, entry, { started: '2026-11-23T08:00:01.000Z' }));
    // Only SID has a running process: IDLE reads as not live.
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: SID, cwd: r1, startedAt: Date.now() }));
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-23T08:00:00.000Z' }) + '\n');
    fs.writeFileSync(profile.machineFile(cfg), JSON.stringify({ 'station.remote': true }) + '\n');
    const now = Date.now();
    const paired = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
    return { cfg, r1, cookie: 'fk_device=' + paired.token };
}

function fakeTailscale() {
    let config = {};
    const run = (args) => {
        if (args[0] === 'status') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
        if (args[0] === 'serve' && args[1] === 'status') return { status: 0, stdout: JSON.stringify(config), stderr: '' };
        if (args[0] === 'serve' && args[1] === '--bg') {
            config = { TCP: { 443: { HTTPS: true } }, Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: 'http://127.0.0.1:' + args[2] } } } } };
            return { status: 0, stdout: '', stderr: '' };
        }
        return { status: 1, stdout: '', stderr: 'unexpected: ' + args.join(' ') };
    };
    return { run };
}

const request = (url, o) => new Promise((resolve, reject) => {
    const opts = o || {};
    const post = opts.body !== undefined;
    const headers = Object.assign(post ? { 'content-type': 'application/x-www-form-urlencoded' } : {}, opts.headers);
    const req = http.request(url, { method: post ? 'POST' : 'GET', headers }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    if (post) req.write(opts.body);
    req.end();
});
const was = process.cwd();
test.after(() => process.chdir(was));
const start = (f, ts) => (process.chdir(path.dirname(f.cfg)), serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false, tailscaleRun: ts.run }));

test('/phone/say from a paired phone attaches the running session under the phone\'s name', async () => {
    const f = fixture();
    const s = await start(f, fakeTailscale());
    const as = Object.assign({ cookie: f.cookie }, TAILNET);
    const say = (id, text) => request(s.url + 'phone/say', { headers: as, body: new URLSearchParams({ root: f.r1, id, text }).toString() });
    try {
        const first = await say(SID, '跑吧');
        assert.equal(first.status, 201);
        assert.equal(first.text, 'attached; waiting for the turn to end\n');
        assert.equal(phone.isAttached(f.r1, SID), true);
        assert.equal(attachOf(f.r1, SID).device, 'S24');
        assert.equal(JSON.parse(fs.readFileSync(path.join(phone.dirOf(f.r1, SID), 'inbox.json'), 'utf8')).text, '跑吧');
        assert.equal((await say(SID, 'more')).status, 409, 'one message waits at a time');
        phone.take(f.r1, SID);
        const next = await say(SID, '再一句');
        assert.equal(next.status, 201);
        assert.equal(next.text, 'waiting for the turn to end\n');
        const m = JSON.parse((await request(s.url + 'station/mobile.json', { headers: as })).text);
        assert.equal(m.tasks.some((x) => x.id === IDLE), false, 'the fixture\'s second session is not running');
        const idle = await say(IDLE, 'hi');
        assert.equal(idle.status, 409);
        assert.match(idle.text, /no live session to send the reply to/);
        assert.equal(phone.isAttached(f.r1, IDLE), false);
    } finally {
        s.close();
    }
});
