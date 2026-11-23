'use strict';
// mobile-station design §3: a paired phone may turn answering from the phone on — gate.station
// joins lib/remote.js PHONE_KEYS — and through the tailnet writes it on a project, validated as
// any profile value; a key off the list is still 403. `tailscaleRun` is faked.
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
const SID = 'ffffffff-9999-4999-8999-000000000401';
const TAILNET = { host: NAME, origin: 'https://' + NAME };

function fixture() {
    const base = tmp('fankeel-remote-phone-keys-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-23T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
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
const pairs = (extra, list) => {
    const p = new URLSearchParams(extra);
    for (const [k, v] of list) {
        p.append('key', k);
        p.append('value', v);
    }
    return p.toString();
};
const project = (f) => {
    try {
        return JSON.parse(fs.readFileSync(profile.projectFile(f.r1), 'utf8'));
    } catch (e) {
        return {};
    }
};
const was = process.cwd();
test.after(() => process.chdir(was));
const start = (f, ts) => (process.chdir(path.dirname(f.cfg)), serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false, tailscaleRun: ts.run }));

test('gate.station is a key a paired phone may write, and still a profile key', () => {
    assert.deepEqual([...remote.PHONE_KEYS], ['phone.hold', 'gate.station']);
    assert.ok(Object.hasOwn(profile.KEYS, 'gate.station'));
});

test('through the tailnet a paired phone turns gate.station on and off on a project', async () => {
    const f = fixture();
    const s = await start(f, fakeTailscale());
    const as = Object.assign({ cookie: f.cookie }, TAILNET);
    const post = (list) => request(s.url + 'profile', { headers: as, body: pairs({ scope: 'project', project: f.r1 }, list) });
    try {
        const on = await post([['gate.station', '120']]);
        assert.equal(on.status, 303, on.text);
        assert.equal(String(project(f)['gate.station']), '120');
        const off = await post([['gate.station', 'off']]);
        assert.equal(off.status, 303, off.text);
        assert.equal(project(f)['gate.station'], 'off');
    } finally {
        s.close();
    }
});

test('a value out of range is 400 and nothing written; a key off the list is 403 naming both keys', async () => {
    const f = fixture();
    const s = await start(f, fakeTailscale());
    const as = Object.assign({ cookie: f.cookie }, TAILNET);
    const post = (list) => request(s.url + 'profile', { headers: as, body: pairs({ scope: 'project', project: f.r1 }, list) });
    try {
        const bad = await post([['gate.station', '999']]);
        assert.equal(bad.status, 400);
        assert.equal(Object.hasOwn(project(f), 'gate.station'), false);
        const refused = await post([['gate.station', '60'], ['gate.away', 'ask']]);
        assert.equal(refused.status, 403);
        assert.match(refused.text, /a paired phone may set only phone\.hold, gate\.station: gate\.away/);
        assert.equal(Object.hasOwn(project(f), 'gate.station'), false, 'one bad key leaves the good one unwritten too');
    } finally {
        s.close();
    }
});
