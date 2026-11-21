'use strict';
// station-111, through the server: a paired phone answering a gate on a session that runs on
// another computer posts to /station/peer/<machine>/answer, and this station passes it on with its
// own token for that computer (lib/peers.js FORWARD has '/answer'). The full report page
// /f/<id>/gate is not passed on: the phone shows no link to it for a peer session.
// `tailscaleRun` and `peerSend` are fakes: no test reaches the real tailscale or the network.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const profile = require('../lib/profile.js');
const remote = require('../lib/remote.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const NAME = 'me.t.ts.net';
const LAB = 'lab.t.ts.net';
const TOKEN = 'T'.repeat(43);
function fakeTailscale() {
    let config = {};
    return (args) => {
        if (args[0] === 'status') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
        if (args[0] === 'serve' && args[1] === 'status') return { status: 0, stdout: JSON.stringify(config), stderr: '' };
        if (args[0] === 'serve' && args[1] === '--bg') {
            config = { TCP: { 443: { HTTPS: true } }, Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: 'http://127.0.0.1:' + args[2] } } } } };
            return { status: 0, stdout: '', stderr: '' };
        }
        return { status: 1, stdout: '', stderr: 'unexpected: ' + args.join(' ') };
    };
}
function fixture() {
    const base = tmp('fankeel-peers-gate-');
    const cfg = path.join(base, 'cfg');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    assert.equal(profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok, true);
    fs.writeFileSync(path.join(cfg, 'fankeel', 'peers.json'), JSON.stringify({ peers: [{ dnsName: LAB, name: 'lab', token: TOKEN, paired: 1, seen: null, last: null }] }));
    const now = Date.now();
    const phone = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
    return { base, cfg, cookie: 'fk_device=' + phone.token };
}
const request = (port, p, o) => new Promise((resolve, reject) => {
    const opts = o || {};
    const req = http.request({ hostname: '127.0.0.1', port, path: p, method: opts.method || 'GET', headers: opts.headers || {} }, (res) => {
        let t = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { t += c; });
        res.on('end', () => resolve({ status: res.statusCode, text: t }));
    });
    req.on('error', reject);
    req.end(opts.body);
});
const tailnet = (f, post) => Object.assign({ host: NAME, cookie: f.cookie }, post ? { origin: 'https://' + NAME, 'content-type': 'application/x-www-form-urlencoded' } : {});
const was = process.cwd();
test.after(() => process.chdir(was));
async function booted(peerSend, fn) {
    const f = fixture();
    process.chdir(f.base);
    const s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false, tailscaleRun: fakeTailscale(), probeGet: async () => ({ status: 404 }), peerSend });
    try { await fn(Number(new URL(s.url).port), f); } finally { s.close(); }
}
const ANSWER = 'id=s9&root=F%3A%5Cymlab%5Clab&answers=%7B%22q%22%3A%22Go%22%7D';

test('peer route: a gate answer from the phone goes to that computer\'s /answer with this station\'s token, and its reply comes back', async () => {
    const calls = [];
    await booted(async (o) => { calls.push(o); return { status: 201, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: Buffer.from('answered\n') }; }, async (port, f) => {
        const r = await request(port, '/station/peer/lab/answer', { method: 'POST', headers: tailnet(f, true), body: ANSWER });
        assert.deepEqual([r.status, r.text], [201, 'answered\n']);
        assert.equal(calls.length, 1);
        assert.equal(calls[0].method, 'POST');
        assert.equal(calls[0].url, 'https://' + LAB + '/answer');
        assert.equal(calls[0].headers.cookie, 'fk_device=' + TOKEN, 'never the phone\'s own cookie');
        assert.equal(calls[0].headers.origin, 'https://' + LAB);
        assert.equal(String(calls[0].body), ANSWER);
    });
});

test('peer route: that computer refusing the answer hands its own status and reason back to the phone', async () => {
    await booted(async () => ({ status: 409, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: Buffer.from('that gate was already answered\n') }), async (port, f) => {
        const r = await request(port, '/station/peer/lab/answer', { method: 'POST', headers: tailnet(f, true), body: ANSWER });
        assert.deepEqual([r.status, r.text], [409, 'that gate was already answered\n']);
    });
});

test('peer route: the full report page /f/<id>/gate stays on that computer, and an answer without a paired phone is never passed on', async () => {
    const calls = [];
    await booted(async (o) => { calls.push(o); return { status: 200, headers: {}, body: Buffer.from('{}') }; }, async (port, f) => {
        const page = await request(port, '/station/peer/lab/f/s9/gate', { headers: tailnet(f) });
        assert.equal(page.status, 404);
        assert.match(page.text, /not passed on to another computer/);
        const bare = await request(port, '/station/peer/lab/answer', { method: 'POST', headers: { host: NAME, origin: 'https://' + NAME, 'content-type': 'application/x-www-form-urlencoded' }, body: ANSWER });
        assert.ok([401, 403].includes(bare.status), 'got ' + bare.status);
        assert.equal(calls.length, 0);
    });
});
