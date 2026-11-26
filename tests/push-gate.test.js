'use strict';
// notify-3 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §5, flow F1): a station with
// notify.push on and one subscribed phone sends exactly one encrypted push for a held gate, whose
// plaintext is the gate's first question and nothing else, and not again after a restart; off, it
// sends none. /station/push/key hands /m the VAPID key, and /sw.js shows what arrives. The push
// service is a fake on loopback; the fixture is tests/station-mobile-route.test.js's, one gate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const webpush = require('../lib/webpush.js');
const { pendingPath } = require('../lib/handoff.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');

const ID = 'eeeeeeee-7777-4777-8777-777777777771';
const Q = [{ question: '核准這份 plan，進 build？', header: 'plan', multiSelect: false,
    options: [{ label: '核准 (Recommended)', description: 'a' }, { label: '暫停', description: 'b' }] }];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function fixture() {
    const base = tmp('fankeel-push-gate-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(root);
    const data = { task: '鎖屏推播', stage: 'plan', route: ['design', 'plan', 'build'], active: true, claims: [],
        started: '2026-11-26T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg };
    registry.writeSession(root, ID, data);
    const file = pendingPath(root, data, 'plan');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ questions: Q, at: Date.now() - 5e3, until: Date.now() + 300e3 }));
    fs.writeFileSync(path.join(cfg, 'sessions', ID + '.json'), JSON.stringify({ pid: process.pid, sessionId: ID, cwd: root, startedAt: Date.now() }));
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: '2026-11-26T08:00:00.000Z' }) + '\n');
    return { cfg, root };
}

// RFC 5869 and RFC 8291 §3-§4 from the phone's side, written out so this file stands alone.
function hkdf(salt, ikm, info, len) {
    const prk = crypto.createHmac('sha256', salt).update(ikm).digest();
    return crypto.createHmac('sha256', prk).update(Buffer.concat([info, Buffer.from([1])])).digest().subarray(0, len);
}
function decrypt(body, ua, auth) {
    const asPublic = body.subarray(21, 21 + body[20]);
    const sealed = body.subarray(21 + body[20]);
    const ikm = hkdf(auth, ua.computeSecret(asPublic), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]), 32);
    const salt = body.subarray(0, 16);
    const d = crypto.createDecipheriv('aes-128-gcm', hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12));
    d.setAuthTag(sealed.subarray(sealed.length - 16));
    const plain = Buffer.concat([d.update(sealed.subarray(0, sealed.length - 16)), d.final()]);
    return plain.subarray(0, plain.lastIndexOf(2)).toString('utf8');
}

// A push service on loopback that records every POST and answers 201.
function fakePushService() {
    const got = [];
    const server = http.createServer((req, res) => {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => { got.push({ headers: req.headers, body: Buffer.concat(chunks) }); res.writeHead(201); res.end(); });
    });
    return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ got, url: 'http://127.0.0.1:' + server.address().port + '/push/phone-1', close: () => server.close() })));
}

function phoneOn(cfg, endpoint) {
    const ua = crypto.createECDH('prime256v1');
    ua.generateKeys();
    const auth = crypto.randomBytes(16);
    assert.equal(webpush.addSubscription(cfg, { endpoint, p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') }, { anyHost: true }).ok, true);
    return { ua, auth };
}

const get = (url) => new Promise((resolve, reject) => {
    http.get(url, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    }).on('error', reject);
});

const station = (cfg) => serve({ configDir: cfg, port: 0, idleMs: 0, open: false, browsersMs: 0, pushMs: 40 });

test('a held gate sends one push to the subscribed phone, the question alone, and not again after a restart', async () => {
    const f = fixture();
    assert.equal(profile.write(profile.machineFile(f.cfg), 'notify.push', 'on').ok, true);
    const service = await fakePushService();
    const p = phoneOn(f.cfg, service.url);
    try {
        const s = await station(f.cfg);
        try {
            const until = Date.now() + 20e3;
            while (service.got.length === 0 && Date.now() < until) await wait(50);
            await wait(400);
        } finally {
            s.close();
        }
        assert.equal(service.got.length, 1, 'one gate, one phone: one push');
        const hit = service.got[0];
        assert.equal(hit.headers['content-encoding'], 'aes128gcm');
        assert.equal(hit.headers.ttl, '3600');
        assert.match(hit.headers.authorization, /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/);
        assert.equal(decrypt(hit.body, p.ua, p.auth), Q[0].question);
        const again = await station(f.cfg);
        try {
            await wait(600);
        } finally {
            again.close();
        }
        assert.equal(service.got.length, 1, 'a gate already pushed is not pushed twice');
    } finally {
        service.close();
    }
});

test('with notify.push unset nothing is pushed, and the key route says off', async () => {
    const f = fixture();
    const service = await fakePushService();
    phoneOn(f.cfg, service.url);
    try {
        const s = await station(f.cfg);
        try {
            await wait(600);
            const key = await get(s.url + 'station/push/key');
            assert.equal(key.status, 200);
            assert.deepEqual(JSON.parse(key.text), { on: false, key: null });
        } finally {
            s.close();
        }
        assert.equal(service.got.length, 0);
    } finally {
        service.close();
    }
});

test('on, the key route hands over the VAPID public key and /sw.js carries the push handler', async () => {
    const f = fixture();
    assert.equal(profile.write(profile.machineFile(f.cfg), 'notify.push', 'on').ok, true);
    const s = await station(f.cfg);
    try {
        const key = JSON.parse((await get(s.url + 'station/push/key')).text);
        assert.equal(key.on, true);
        assert.equal(key.key, webpush.publicKey(f.cfg));
        assert.equal(Buffer.from(key.key, 'base64url').length, 65);
        const sw = await get(s.url + 'sw.js');
        assert.match(sw.text, /var CACHE = 'fankeel-m-2'/);
        assert.match(sw.text, /addEventListener\('push'/);
        assert.match(sw.text, /showNotification\('fankeel'/);
    } finally {
        s.close();
    }
});
