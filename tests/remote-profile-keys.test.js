'use strict';
// remote-1: a paired phone posts /profile through the tailnet with a device cookie, and may
// write only lib/remote.js PHONE_KEYS; every other key answers 403 and nothing is written.
// This machine's own page (loopback, nonce) is not limited. `tailscaleRun` is faked.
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

const NAME = 'station.example.invalid';
const SID = 'ffffffff-9999-4999-8999-000000000301';
const TAILNET = { host: NAME, origin: 'https://' + NAME };

function fixture() {
    const base = tmp('fankeel-remote-profile-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-21T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-21T08:00:00.000Z' }) + '\n');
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
        res.on('end', () => resolve({ status: res.statusCode, text, headers: res.headers }));
    });
    req.on('error', reject);
    if (post) req.write(opts.body);
    req.end();
});
// key/value pairs in order, as the page posts them: key=a&value=1&key=b&value=2.
const pairs = (extra, list) => {
    const p = new URLSearchParams(extra);
    for (const [k, v] of list) {
        p.append('key', k);
        p.append('value', v);
    }
    return p.toString();
};
const machine = (f) => JSON.parse(fs.readFileSync(profile.machineFile(f.cfg), 'utf8'));
const was = process.cwd();
test.after(() => process.chdir(was));
const start = (f, ts) => (process.chdir(path.dirname(f.cfg)), serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false, tailscaleRun: ts.run }));
const nonceOf = async (s) => /"nonce":"([^"]+)"/.exec((await request(s.url + 'station/station-data.js')).text)[1];

test('every key a paired phone may write is still a profile key', () => {
    assert.ok(remote.PHONE_KEYS.size > 0);
    for (const k of remote.PHONE_KEYS) assert.ok(Object.hasOwn(profile.KEYS, k), k + ' is not in lib/profile.js KEYS');
    assert.equal(remote.PHONE_KEYS.has('phone.hold'), true);
});

test('through the tailnet a paired phone gets 403 for a key off the list, and writes only phone.hold', async () => {
    const f = fixture();
    const s = await start(f, fakeTailscale());
    const as = Object.assign({ cookie: f.cookie }, TAILNET);
    try {
        const off = await request(s.url + 'profile', { headers: as, body: pairs({ scope: 'machine' }, [['ui.panels', 'changes:bottom']]) });
        assert.equal(off.status, 403);
        assert.match(off.text, /a paired phone may set only phone\.hold, gate\.station: ui\.panels/);
        assert.equal(Object.hasOwn(machine(f), 'ui.panels'), false, 'a refused key was not written');
        const mixed = await request(s.url + 'profile', { headers: as, body: pairs({ scope: 'machine' }, [['phone.hold', '600'], ['ui.lang', 'en']]) });
        assert.equal(mixed.status, 403);
        assert.equal(Object.hasOwn(machine(f), 'phone.hold'), false, 'one bad key leaves the good one unwritten too');
        assert.equal(Object.hasOwn(machine(f), 'ui.lang'), false);
        const ok = await request(s.url + 'profile', { headers: as, body: pairs({ scope: 'machine' }, [['phone.hold', '600']]) });
        assert.equal(ok.status, 303);
        assert.equal(String(machine(f)['phone.hold']), '600');
    } finally {
        s.close();
    }
});

test('this machine\'s own page still writes any profile key with the nonce', async () => {
    const f = fixture();
    const s = await start(f, fakeTailscale());
    try {
        const nonce = await nonceOf(s);
        const got = await request(s.url + 'profile', { body: pairs({ nonce, scope: 'machine' }, [['ui.panels', 'changes:bottom']]) });
        assert.equal(got.status, 303);
        assert.deepEqual(machine(f)['ui.panels'], { changes: 'bottom' });
    } finally {
        s.close();
    }
});
