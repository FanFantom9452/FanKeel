'use strict';
// notify-3 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §5): lib/webpush.js — RFC 8291
// aes128gcm against Appendix A's vector and against an independent decrypt, the RFC 8292 JWT,
// subscriptions kept beside the keys, and tick() pushing each held gate once with its question only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const profile = require('../lib/profile.js');
const webpush = require('../lib/webpush.js');
const tmp = require('./tmp.js');

const u = (s) => Buffer.from(s, 'base64url');

// RFC 5869 by hand with HMAC, so the check does not share crypto.hkdfSync with the code it checks.
function hkdf(salt, ikm, info, len) {
    const prk = crypto.createHmac('sha256', salt).update(ikm).digest();
    return crypto.createHmac('sha256', prk).update(Buffer.concat([info, Buffer.from([1])])).digest().subarray(0, len);
}

// The phone's side of RFC 8291 §3-§4.
function decrypt(body, ua, auth) {
    const salt = body.subarray(0, 16);
    const asPublic = body.subarray(21, 21 + body[20]);
    const sealed = body.subarray(21 + body[20]);
    const info = Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]);
    const ikm = hkdf(auth, ua.computeSecret(asPublic), info, 32);
    const cek = hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
    const nonce = hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);
    const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
    d.setAuthTag(sealed.subarray(sealed.length - 16));
    const plain = Buffer.concat([d.update(sealed.subarray(0, sealed.length - 16)), d.final()]);
    return plain.subarray(0, plain.lastIndexOf(2)).toString('utf8');
}

function phone() {
    const ua = crypto.createECDH('prime256v1');
    ua.generateKeys();
    const auth = crypto.randomBytes(16);
    return { ua, auth, sub: { endpoint: 'https://web.push.apple.com/QGuQyavXutnMH8', p256dh: ua.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } };
}

function machine(on) {
    const cfg = tmp('fankeel-webpush-');
    if (on) assert.equal(profile.write(profile.machineFile(cfg), 'notify.push', 'on').ok, true);
    return cfg;
}

const Q = (text) => [{ question: text, header: 'gate', multiSelect: false, options: [{ label: 'a', description: 'a' }] }];
const gate = (id, since, text) => ({ id, stage: 'plan', questions: text === null ? [] : Q(text), since, until: since + 300e3 });

test('RFC 8291 Appendix A: the same keys and salt give the same body', () => {
    const body = webpush.encrypt(u('V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24').toString('utf8'),
        'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg',
        { asPrivate: u('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'), salt: u('DGv6ra1nlYgDCS1FRnbzlw') });
    assert.equal(body.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('a random phone decrypts what encrypt sealed, CJK and all, and a wrong auth secret fails', () => {
    const p = phone();
    const body = webpush.encrypt('核准這份 plan？', p.sub.p256dh, p.sub.auth);
    assert.equal(body.readUInt32BE(16), 4096);
    assert.equal(decrypt(body, p.ua, p.auth), '核准這份 plan？');
    assert.throws(() => decrypt(body, p.ua, crypto.randomBytes(16)));
    assert.throws(() => webpush.encrypt('x', 'AAAA', p.sub.auth), /65-byte/);
});

test('the VAPID pair is made once under <configDir>/fankeel/push.json, and the JWT verifies with it', () => {
    const cfg = machine(false);
    const k = webpush.publicKey(cfg);
    assert.equal(webpush.publicKey(cfg), k, 'kept, not remade');
    assert.equal(u(k).length, 65);
    assert.equal(u(k)[0], 4);
    assert.equal(webpush.storePath(cfg), path.join(cfg, 'fankeel', 'push.json'));
    assert.ok(fs.existsSync(webpush.storePath(cfg)));
    const now = Date.UTC(2026, 10, 26, 9);
    const head = webpush.vapidHeader(webpush.vapid(cfg), 'https://web.push.apple.com/abc', now);
    const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(head);
    assert.ok(m, head);
    assert.equal(m[4], k);
    assert.deepEqual(JSON.parse(u(m[1]).toString()), { typ: 'JWT', alg: 'ES256' });
    const claims = JSON.parse(u(m[2]).toString());
    assert.equal(claims.aud, 'https://web.push.apple.com');
    assert.ok(claims.exp > now / 1000 && claims.exp <= now / 1000 + 24 * 3600, 'exp within 24 hours (RFC 8292 §2)');
    assert.match(claims.sub, /^mailto:/);
    const pub = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: webpush.vapid(cfg).x, y: webpush.vapid(cfg).y }, format: 'jwk' });
    assert.ok(crypto.verify('sha256', Buffer.from(m[1] + '.' + m[2]), { key: pub, dsaEncoding: 'ieee-p1363' }, u(m[3])));
});

test('a subscription is kept only for a browser push service, once per endpoint', () => {
    const cfg = machine(false);
    const p = phone();
    assert.equal(webpush.addSubscription(cfg, Object.assign({}, p.sub, { endpoint: 'http://web.push.apple.com/x' })).ok, false, 'http');
    assert.equal(webpush.addSubscription(cfg, Object.assign({}, p.sub, { endpoint: 'https://evil.example/x' })).ok, false, 'not a push service');
    assert.equal(webpush.addSubscription(cfg, Object.assign({}, p.sub, { auth: 'AAAA' })).ok, false, 'short auth');
    assert.deepEqual(webpush.addSubscription(cfg, p.sub, { device: 'iPhone' }), { ok: true, count: 1 });
    assert.deepEqual(webpush.addSubscription(cfg, p.sub), { ok: true, count: 1 }, 'the same endpoint replaces itself');
    assert.equal(webpush.addSubscription(cfg, Object.assign({}, p.sub, { endpoint: 'http://127.0.0.1:9/x' }), { anyHost: true }).ok, true);
    assert.equal(webpush.wanted(cfg), false, 'kept, but notify.push is not a key until Task 2');
    assert.equal(webpush.removeSubscription(cfg, p.sub.endpoint), true);
    assert.equal(webpush.removeSubscription(cfg, p.sub.endpoint), false);
});

test('the service worker part shows the push text and opens /m', () => {
    assert.match(webpush.SW_PUSH, /addEventListener\('push'/);
    assert.match(webpush.SW_PUSH, /showNotification\('fankeel', \{ body: text/);
    assert.match(webpush.SW_PUSH, /openWindow\('\/m'\)/);
});

test('tick: off sends nothing; on sends each new gate once per phone, the question alone', async () => {
    const off = machine(false);
    const p = phone();
    assert.equal(webpush.addSubscription(off, p.sub).ok, true);
    const sent = [];
    const send = async (endpoint, body, headers) => { sent.push({ endpoint, body, headers }); return { status: 201 }; };
    assert.deepEqual(await webpush.tick(off, [gate('s1', 1, '核准？')], { send }), { pushed: 0, dropped: 0 });
    assert.equal(sent.length, 0, 'notify.push off');

    const cfg = machine(true);
    const two = phone();
    assert.equal(webpush.addSubscription(cfg, p.sub).ok, true);
    assert.equal(webpush.addSubscription(cfg, Object.assign({}, two.sub, { endpoint: 'https://fcm.googleapis.com/fcm/send/x' })).ok, true);
    assert.equal(webpush.wanted(cfg), true);
    const gates = [gate('s1', 1000, '核准這份 design？'), gate('s2', 2000, null)];
    assert.deepEqual(await webpush.tick(cfg, gates, { send }), { pushed: 4, dropped: 0 });
    assert.equal(sent.length, 4);
    assert.equal(decrypt(sent[0].body, p.ua, p.auth), '核准這份 design？');
    assert.equal(decrypt(sent[2].body, p.ua, p.auth), 'plan gate 在等你', 'no question: the stage line');
    assert.equal(sent[0].headers['content-encoding'], 'aes128gcm');
    assert.match(sent[0].headers.authorization, /^vapid t=/);
    assert.deepEqual(await webpush.tick(cfg, gates, { send }), { pushed: 0, dropped: 0 }, 'already pushed');
    assert.equal(sent.length, 4);
    assert.deepEqual(await webpush.tick(cfg, [gate('s1', 3000, '核准這份 plan？')], { send }), { pushed: 2, dropped: 0 }, 'the same session at a new gate');
});

test('tick drops a subscription the service says is gone, and logs any other refusal once', async () => {
    const cfg = machine(true);
    const p = phone();
    const q = phone();
    assert.equal(webpush.addSubscription(cfg, p.sub).ok, true);
    assert.equal(webpush.addSubscription(cfg, Object.assign({}, q.sub, { endpoint: 'https://fcm.googleapis.com/fcm/send/y' })).ok, true);
    const lines = [];
    const send = async (endpoint) => ({ status: endpoint.includes('apple') ? 410 : 403 });
    assert.deepEqual(await webpush.tick(cfg, [gate('s1', 1, 'x')], { send, log: (l) => lines.push(l) }), { pushed: 0, dropped: 1 });
    assert.deepEqual(webpush.load(cfg).subs.map((s) => s.endpoint), ['https://fcm.googleapis.com/fcm/send/y']);
    assert.deepEqual(lines, ['station: push to fcm.googleapis.com answered 403']);
});

test('the stored push.json parses and keeps the VAPID private key from group and other', { skip: process.platform === 'win32' }, () => {
    const cfg = machine(true);
    webpush.vapid(cfg);
    const file = path.join(cfg, 'fankeel', 'push.json');
    assert.equal(typeof JSON.parse(fs.readFileSync(file, 'utf8')).vapid.d, 'string');
    assert.equal(fs.statSync(file).mode & 0o077, 0);
});

test('the VAPID private key file is created 0600, not tightened afterwards', { skip: process.platform === 'win32' }, () => {
    const cfg = machine(true);
    const real = fs.chmodSync;
    fs.chmodSync = () => {};
    try {
        webpush.vapid(cfg);
    } finally {
        fs.chmodSync = real;
    }
    assert.equal(fs.statSync(path.join(cfg, 'fankeel', 'push.json')).mode & 0o077, 0);
});

module.exports = { decrypt };
