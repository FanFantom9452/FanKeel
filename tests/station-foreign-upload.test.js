'use strict';
// station-112: /phone/upload and /station/remote/pair read their own body, so formOf's
// cross-site check never ran on them. Both now ask refuseForeign() (scripts/station.js) first.
// Through the real HTTP entry; `tailscaleRun` is faked: no test runs the real tailscale.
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

const NAME = 'station.example.invalid';
const SID = 'ffffffff-9999-4999-8999-000000000112';
const TAILNET = { host: NAME, origin: 'https://' + NAME };
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const FORM = { 'content-type': 'application/x-www-form-urlencoded' };

function fixture() {
    const base = tmp('fankeel-station-foreign-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-21T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: SID, cwd: r1, startedAt: Date.now() }));
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-21T08:00:00.000Z' }) + '\n');
    fs.writeFileSync(profile.machineFile(cfg), JSON.stringify({ 'station.remote': true }) + '\n');
    return { cfg, r1 };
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

// Bytes, not text: one of the bodies is a picture.
const request = (url, o) => new Promise((resolve, reject) => {
    const opts = o || {};
    const post = opts.body !== undefined;
    const req = http.request(url, { method: post ? 'POST' : 'GET', headers: opts.headers || {} }, (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks), headers: res.headers }));
    });
    req.on('error', reject);
    if (post) req.write(opts.body);
    req.end();
});
const was = process.cwd();
test.after(() => process.chdir(was));
const start = (f, ts) => (process.chdir(path.dirname(f.cfg)), serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false, tailscaleRun: ts.run }));
const nonceOf = async (s) => /"nonce":"([^"]+)"/.exec((await request(s.url + 'station/station-data.js')).body.toString())[1];
const uploads = (f) => {
    const dir = path.join(phone.dirOf(f.r1, SID), 'uploads');
    return fs.existsSync(dir) ? fs.readdirSync(dir) : [];
};

test('/phone/upload refuses a cross-site post that carries the right nonce, and saves nothing', async () => {
    const f = fixture();
    const s = await start(f, fakeTailscale());
    try {
        const nonce = await nonceOf(s);
        const at = s.url + 'phone/upload?root=' + encodeURIComponent(f.r1) + '&id=' + SID + '&ext=png&nonce=' + encodeURIComponent(nonce);
        const png = { 'content-type': 'image/png' };
        const evil = await request(at, { headers: Object.assign({ origin: 'https://evil.example' }, png), body: PNG });
        assert.equal(evil.status, 403, 'another origin');
        assert.match(evil.body.toString(), /cross-site post refused/);
        const fetched = await request(at, { headers: Object.assign({ 'sec-fetch-site': 'cross-site' }, png), body: PNG });
        assert.equal(fetched.status, 403, 'sec-fetch-site: cross-site');
        assert.deepEqual(uploads(f), [], 'a refused upload saved no file');
        const own = await request(at, { headers: Object.assign({ origin: new URL(s.url).origin }, png), body: PNG });
        assert.equal(own.status, 201, 'the page this server printed still uploads');
        assert.equal(uploads(f).length, 1);
    } finally {
        s.close();
    }
});

test('/station/remote/pair refuses a cross-site post through the tailnet, and the code stays live', async () => {
    const f = fixture();
    const s = await start(f, fakeTailscale());
    try {
        const code = remote.liveCode(f.cfg, Date.now()).value;
        const body = Buffer.from(new URLSearchParams({ code, name: 'S24' }).toString());
        const refused = await request(s.url + 'station/remote/pair', { headers: Object.assign({ 'sec-fetch-site': 'cross-site' }, FORM, TAILNET), body });
        assert.equal(refused.status, 403);
        assert.match(refused.body.toString(), /cross-site post refused/);
        assert.deepEqual(remote.devicesOf(f.cfg), [], 'a refused pair made no device');
        const paired = await request(s.url + 'station/remote/pair', { headers: Object.assign({}, FORM, TAILNET), body });
        assert.equal(paired.status, 201, 'the same code still pairs: the refusal never read it');
        assert.equal(remote.devicesOf(f.cfg).length, 1);
    } finally {
        s.close();
    }
});
