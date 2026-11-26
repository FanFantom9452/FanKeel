'use strict';
// notify-3 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §5): lock-screen gate pings for
// /m as Web Push — VAPID (RFC 8292) and aes128gcm payloads (RFC 8291) on node:crypto alone. The
// user's pick at the 2026-11-26 survey: the payload is the gate's first question and nothing else,
// and the phone's own push service relays it (Apple's, for an iPhone), knowingly reversing the
// 2026-10-26 removal of the third-party sender for this one ping. The VAPID key pair, the
// subscriptions and the gates already pushed are this machine's, in <configDir>/fankeel/push.json,
// never in a repository. Nothing is sent unless the machine profile's notify.push is on.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');
const profile = require('./profile.js');
const { readObject } = require('./json.js');
const { writeAtomic } = require('./registry.js');

// RFC 8292 §2.1: a contact for the push service; no person's address goes out.
const SUBJECT = 'mailto:station@fankeel.invalid';
const TTL = 3600;
const RS = 4096;
const SENT_MAX = 200;
const SUBS_MAX = 10;
const TEXT_MAX = 1000;
// The push services browsers hand endpoints out on. A paired phone submits its endpoint, so any
// other host is refused: the station never posts to an address a device made up.
const PUSH_HOSTS = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/];
const OFF_TEXT = 'lock-screen push is off on this computer: task.js profile set notify.push on --default';

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const unb64u = (s) => Buffer.from(String(s || ''), 'base64url');
const storePath = (configDir) => path.join(String(configDir || ''), 'fankeel', 'push.json');

function load(configDir) {
    const o = readObject(storePath(configDir)) || {};
    const v = o.vapid;
    return {
        vapid: v && typeof v.x === 'string' && typeof v.y === 'string' && typeof v.d === 'string' ? v : null,
        subs: Array.isArray(o.subs) ? o.subs.filter((s) => s && typeof s.endpoint === 'string' && typeof s.p256dh === 'string' && typeof s.auth === 'string') : [],
        sent: Array.isArray(o.sent) ? o.sent.filter((k) => typeof k === 'string') : [],
    };
}

function save(configDir, store) {
    const file = storePath(configDir);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    writeAtomic(file, JSON.stringify(store, null, 2) + '\n');
    try {
        fs.chmodSync(file, 0o600);
    } catch (e) {
        // Windows has no mode bits; the file stays as the platform made it.
    }
}

// The VAPID key pair, made on first use and kept: a phone's subscription is bound to this key.
function vapid(configDir) {
    const store = load(configDir);
    if (store.vapid) return store.vapid;
    const jwk = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
    store.vapid = { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d };
    save(configDir, store);
    return store.vapid;
}
const rawPublic = (jwk) => Buffer.concat([Buffer.from([4]), unb64u(jwk.x), unb64u(jwk.y)]);
const publicKey = (configDir) => b64u(rawPublic(vapid(configDir)));

// RFC 8292 §2-§3: an ES256 JWT for the endpoint's origin, and the key it is signed with.
function vapidHeader(jwk, endpoint, now) {
    const part = (o) => b64u(Buffer.from(JSON.stringify(o)));
    const unsigned = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: SUBJECT });
    const key = crypto.createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d }, format: 'jwk' });
    const sig = crypto.sign('sha256', Buffer.from(unsigned), { key, dsaEncoding: 'ieee-p1363' });
    return 'vapid t=' + unsigned + '.' + b64u(sig) + ', k=' + b64u(rawPublic(jwk));
}

// RFC 8291 §3-§4: one aes128gcm record for the phone's P-256 key and auth secret. `seam` fixes the
// server's ephemeral key and the salt, for Appendix A's vector; nothing else passes it.
function encrypt(text, p256dh, auth, seam) {
    const uaPublic = unb64u(p256dh);
    const secret = unb64u(auth);
    if (uaPublic.length !== 65 || uaPublic[0] !== 4 || secret.length !== 16) throw new Error('p256dh is a 65-byte P-256 point and auth 16 bytes');
    const as = crypto.createECDH('prime256v1');
    if (seam && seam.asPrivate) as.setPrivateKey(seam.asPrivate);
    else as.generateKeys();
    const asPublic = as.getPublicKey();
    const salt = seam && seam.salt ? seam.salt : crypto.randomBytes(16);
    const info = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
    const ikm = Buffer.from(crypto.hkdfSync('sha256', as.computeSecret(uaPublic), secret, info, 32));
    const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
    const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
    const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
    const sealed = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(text, 'utf8'), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
    const head = Buffer.alloc(21);
    salt.copy(head, 0);
    head.writeUInt32BE(RS, 16);
    head[20] = asPublic.length;
    return Buffer.concat([head, asPublic, sealed]);
}

// The switch: the machine profile only (lib/profile.js machineOnly), `off` unless set.
function pushOn(configDir) {
    return profile.read(null, configDir).values['notify.push'] === 'on';
}
const wanted = (configDir) => pushOn(configDir) && load(configDir).subs.length > 0;

// A paired phone's PushSubscription, kept beside the keys: one per endpoint, the newest ten.
// `anyHost` is for tests posting to a fake service on loopback; the station never passes it.
function addSubscription(configDir, sub, opts) {
    const o = opts || {};
    const endpoint = String((sub && sub.endpoint) || '');
    let u = null;
    try { u = new URL(endpoint); } catch (e) { u = null; }
    if (!u || (o.anyHost !== true && (u.protocol !== 'https:' || !PUSH_HOSTS.some((re) => re.test(u.hostname))))) {
        return { ok: false, reason: 'endpoint is not a browser push service' };
    }
    const p256dh = String(sub.p256dh || '');
    const auth = String(sub.auth || '');
    if (unb64u(p256dh).length !== 65 || unb64u(auth).length !== 16) return { ok: false, reason: 'p256dh is a 65-byte P-256 point and auth 16 bytes, base64url' };
    const store = load(configDir);
    store.subs = store.subs.filter((s) => s.endpoint !== endpoint).concat([{ endpoint, p256dh, auth, device: o.device || null, at: Date.now() }]).slice(-SUBS_MAX);
    save(configDir, store);
    return { ok: true, count: store.subs.length };
}

function removeSubscription(configDir, endpoint) {
    const store = load(configDir);
    const left = store.subs.filter((s) => s.endpoint !== endpoint);
    if (left.length === store.subs.length) return false;
    store.subs = left;
    save(configDir, store);
    return true;
}

// lib/mobile.js mobileModel's gate rows: one key per held gate, and the only text it sends.
const gateKey = (g) => g.id + '@' + g.since;
function textOf(g) {
    const first = Array.isArray(g.questions) ? g.questions[0] : null;
    const q = first && typeof first.question === 'string' ? first.question.trim() : '';
    return [...(q || (g.stage || '—') + ' gate 在等你')].slice(0, TEXT_MAX).join('');
}

function post(endpoint, body, headers) {
    return new Promise((resolve) => {
        const u = new URL(endpoint);
        const req = (u.protocol === 'http:' ? http : https).request(u, { method: 'POST', headers: Object.assign({ 'content-length': body.length }, headers), timeout: 10e3 }, (res) => {
            res.resume();
            res.on('end', () => resolve({ status: res.statusCode }));
        });
        req.on('timeout', () => req.destroy(new Error('timed out')));
        req.on('error', (e) => resolve({ status: 0, error: e.message }));
        req.end(body);
    });
}

const headersFor = (jwk, endpoint, now) => ({
    'content-type': 'application/octet-stream', 'content-encoding': 'aes128gcm', ttl: String(TTL), urgency: 'high',
    authorization: vapidHeader(jwk, endpoint, now),
});

// Every held gate not yet pushed goes to every subscription once and is then remembered, arrived
// or not, so a failing service is never retried into a storm. 404 and 410 drop that subscription
// (RFC 8030 §7.3). `opts.send(endpoint, body, headers) → Promise<{ status }>` stands in for post.
async function tick(configDir, gates, opts) {
    const o = opts || {};
    if (!pushOn(configDir)) return { pushed: 0, dropped: 0 };
    const store = load(configDir);
    const seen = new Set(store.sent);
    const fresh = (Array.isArray(gates) ? gates : []).filter((g) => g && g.id && !seen.has(gateKey(g)));
    if (!store.subs.length || !fresh.length) return { pushed: 0, dropped: 0 };
    const jwk = vapid(configDir);
    const send = o.send || post;
    const log = o.log || ((line) => process.stderr.write(line + '\n'));
    const gone = new Set();
    let pushed = 0;
    for (const g of fresh) {
        const text = textOf(g);
        for (const s of store.subs) {
            if (gone.has(s.endpoint)) continue;
            let body;
            try { body = encrypt(text, s.p256dh, s.auth); } catch (e) { gone.add(s.endpoint); continue; }
            const r = await send(s.endpoint, body, headersFor(jwk, s.endpoint, o.now || Date.now()));
            if (r.status === 404 || r.status === 410) gone.add(s.endpoint);
            else if (r.status >= 200 && r.status < 300) pushed += 1;
            else log('station: push to ' + new URL(s.endpoint).host + ' answered ' + (r.status || r.error));
        }
        store.sent.push(gateKey(g));
    }
    // Read again, so a subscription added while this one waited on the network is kept.
    const latest = load(configDir);
    latest.sent = store.sent.slice(-SENT_MAX);
    latest.subs = latest.subs.filter((s) => !gone.has(s.endpoint));
    save(configDir, latest);
    return { pushed, dropped: gone.size };
}

// Appended to scripts/station.js's service worker at /sw.js: a push shows its text as the
// notification's body, and a tap focuses an open /m or opens one.
const SW_PUSH = `
self.addEventListener('push', function (e) {
    var text = e.data ? e.data.text() : '';
    e.waitUntil(self.registration.showNotification('fankeel', { body: text, data: { url: '/m' } }));
});

self.addEventListener('notificationclick', function (e) {
    e.notification.close();
    e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
        for (var i = 0; i < list.length; i++) {
            if (new URL(list[i].url).pathname === '/m' && 'focus' in list[i]) return list[i].focus();
        }
        return self.clients.openWindow('/m');
    }));
});
`;

module.exports = { tick, encrypt, vapid, vapidHeader, publicKey, addSubscription, removeSubscription, pushOn, wanted, load, storePath, SW_PUSH, OFF_TEXT };
