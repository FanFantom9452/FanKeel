---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — E1 push-lib Implementation Plan

**Goal:** the library half of notify-3: `lib/webpush.js` holds the VAPID key pair, the subscriptions, RFC 8291 `aes128gcm` encryption, the sender and `tick()`, which pushes each held gate once with its first question only, behind the machine-only profile key `notify.push` (`off` by default). Group E2 wires it into the station and /m.
**Architecture:** one new module, `lib/webpush.js`, holds everything that is Web Push — the VAPID key pair and the subscriptions in `<configDir>/fankeel/push.json`, the RFC 8292 JWT, the RFC 8291 `aes128gcm` encryption on `node:crypto`, the sender, `tick()` and the service worker part `SW_PUSH`. `lib/profile.js` gains `notify.push`, and the two profile docs pages gain its row and paragraph. Task 1 writes the module and the tests that do not need the key; Task 2 adds the key and the tests that turn it on.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), `node:crypto` (`createECDH('prime256v1')`, `hkdfSync`, `aes-128-gcm`, `sign` with `dsaEncoding: 'ieee-p1363'`), `node:http`/`node:https`.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md) — §5; index [2026-11-26-todo-patrol-index.md](2026-11-26-todo-patrol-index.md), row E1.
**Planned at:** eb7009bb5

## Global Constraints

- No new dependency: "Zero dependencies, as everywhere in this repository" (`scripts/station.js:28`).
- CommonJS, `'use strict'`, 4-space indent in `lib/`, `scripts/`, `tests/`; 2-space in `station-ui/src`.
- Tests are `node:test` with `node:assert/strict`; scratch directories only from `tests/tmp.js`. An implementer runs only its own test files (`node --test tests/<file>.test.js`); the parent runs `node scripts/suite.js --fast` before committing the group.
- `lib/profile.js`: a key added after the `KEYS` literal stays off the station wizard, and `tests/profile.test.js:532` (not this group's file) pins the exact list of post-literal keys that offer `values` — so `notify.push` is written with `values: []`, a `free` text and its own parser, like `station.remote` (`lib/profile.js:68`), which keeps that test green unchanged.
- Every `KEYS` entry needs one row in `docs/90-agent/reference/profile-keys.md` whose cited file names the key in quotes (`tests/hook-reads-profile.test.js:43-62`), and `docs/01-guide/profile.md`'s table must equal `node scripts/profile-table.js`'s output (`tests/profile-table.test.js:13-17`).
- Machine only: `machineOnly` (`lib/profile.js:623-625`) gets `notify.push`; `write` then refuses a project file (`lib/profile.js:751-753`).
- `scripts/station.js` and `lib/mobile.js` hold no `notify.`, `subscribeOf` or `ntfy`, comments included (`tests/notify-gone-station.test.js:16-20`, kept); no `.js`/`.ts` under `lib/`, `scripts/`, `hooks/` names `ntfy` or `lib/notify.js` (`tests/notify-gone-lib.test.js:16-26`, kept). The key's name lives in `lib/webpush.js`, never in `scripts/station.js`.
- `tests/notify-gone-settings.test.js` is a neighbour session's untracked file: Read only, and it must stay green (nothing under `assets/station/` changes).
- No version bump in this group; land bumps.
- `scripts/station.js`, `station-ui/` and `assets/station-v2/` are group E2's; this group writes none of them.

## Risks

- `aes128gcm` derivation wrong in a way a self round-trip cannot see (a wrong `info` string on both sides) — Task 1 — the RFC 8291 Appendix A vector is the first test; its strings were checked against this exact derivation on node 22 at plan time (scratch `rfc8291.js`: as_public, body and ua_public all equal).
- `lib/profile.js` `write` refuses a key that is not in `KEYS` (`lib/profile.js:882`) and `read` reads only `KEYS`, so `notify.push` cannot be turned on before Task 2 — Task 1 — Task 1's tests never turn it on (the subscription test asserts `wanted` is false); the two `tick` tests that need it on go into `tests/webpush.test.js` in Task 2, beside the key.
- `docs/90-agent/reference/profile-keys.md` cites `lib/webpush.js:98`, the `pushOn` line as Task 1 writes it — Task 2 — Task 2 step 4 checks the line before citing it; `tests/hook-reads-profile.test.js` fails a cite whose file does not name the key.

## Task 1: Web Push library

**Files:**
- Modify: `lib/webpush.js` — new: VAPID keys, subscriptions, RFC 8291 encryption, sender, `tick`, `SW_PUSH`
- Read: `lib/json.js` — `readObject(file)`
- Read: `lib/profile.js` — `read(projectRoot, configDir)`, `write`, `machineFile`
- Test: `tests/webpush.test.js`

**Interfaces:**
- Consumes: `profile.read(projectRoot, configDir) → { values, sources, unreadable }` (`lib/profile.js:709`); `readObject(file) → object | null` (`lib/json.js:13`)
- Produces: `lib/webpush.js` exporting `tick(configDir, gates, opts?) → Promise<{ pushed: number, dropped: number }>` (`opts.send(endpoint, body: Buffer, headers) → Promise<{ status: number, error?: string }>`, `opts.now`, `opts.log(line)`); `encrypt(text, p256dh, auth, seam?) → Buffer`; `vapid(configDir) → { kty, crv, x, y, d }`; `vapidHeader(jwk, endpoint, now) → string`; `publicKey(configDir) → string` (base64url, 65 bytes); `addSubscription(configDir, { endpoint, p256dh, auth }, { device?, anyHost? }) → { ok: true, count } | { ok: false, reason }`; `removeSubscription(configDir, endpoint) → boolean`; `pushOn(configDir) → boolean`; `wanted(configDir) → boolean`; `gateKey(gate) → string`; `textOf(gate) → string`; `post(endpoint, body, headers)`; `load(configDir)`; `storePath(configDir)`; `SW_PUSH: string`; `OFF_TEXT: string`; `PUSH_HOSTS: RegExp[]`. `gate` is one entry of `lib/mobile.js` `mobileModel(...).gates`: `{ id, stage, questions, since, until, ... }` (index 共用介面 `lib/webpush.js`, read by E2).

**Dispatch:** implementer, opus — RFC 8291's key schedule and the RFC 8292 JWT have to be reasoned about against the vector, not transcribed; a wrong byte passes a self round-trip.

1. Write the failing test. Create `tests/webpush.test.js`; the `tick` tests that need `notify.push` on come in Task 2:

In `tests/webpush.test.js`, the whole file:

```js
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

module.exports = { decrypt };
```

2. Run it and watch it fail:

```
node --test tests/webpush.test.js
```

Expected: `Cannot find module '../lib/webpush.js'`.

3. Write `lib/webpush.js`.

In `lib/webpush.js`, the whole new file:

```js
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
    const part = file + '.' + process.pid + '.tmp';
    fs.writeFileSync(part, JSON.stringify(store, null, 2) + '\n', { mode: 0o600 });
    fs.renameSync(part, file);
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

module.exports = { tick, encrypt, vapid, vapidHeader, publicKey, addSubscription, removeSubscription, pushOn, wanted, gateKey, textOf, post, load, storePath, SW_PUSH, OFF_TEXT, PUSH_HOSTS };
```

4. Run it and watch it pass:

```
node --test tests/webpush.test.js
```

Expected: 5 of 5 pass, Appendix A byte for byte.

5. Commit:

```
git add lib/webpush.js tests/webpush.test.js
git commit -m "feat(notify): lib/webpush.js, Web Push keys, encryption and tick (notify-3)"
```

## Task 2: the `notify.push` key, its docs and the notify-gone tests

**Files:**
- Modify: `lib/profile.js:620-1013` — `notify.push` in `machineOnly`, `parseOnOff`, a `parseValue` branch, the `KEYS['notify.push']` entry after `foreign.via`
- Modify: `docs/01-guide/profile.md` — table regenerated; the `station.remote` paragraph names the five gone keys; one `notify.push` paragraph
- Modify: `docs/90-agent/reference/profile-keys.md` — one `notify.push` row
- Read: `lib/webpush.js` — Task 1's `pushOn` line, cited by the reference row
- Read: `scripts/profile-table.js` — run, not edited
- Read: `tests/hook-reads-profile.test.js` — the row and cite format
- Read: `tests/profile.test.js` — `:532`, why `values` stays empty
- Read: `tests/notify-gone-settings.test.js` — a neighbour's untracked file, run read-only in step 6
- Test: `tests/webpush.test.js`
- Test: `tests/notify-gone-profile.test.js`
- Test: `tests/notify-gone-guide.test.js`
- Test: `tests/notify-gone-lib.test.js`
- Test: `tests/notify-gone-reference.test.js`

**Interfaces:**
- Consumes: `pushOn(configDir) → boolean`, `wanted(configDir) → boolean`, `tick(configDir, gates, opts?)`, `addSubscription(...)`, `load(configDir)` from Task 1's `lib/webpush.js`
- Produces: profile key `notify.push`: `off` | `on`, builtin `off`, machine only, off the station wizard; every other key unchanged (index 共用介面 `lib/profile.js`, read by G)

**Dispatch:** implementer, sonnet — the plan carries every edit; the table is one command.

1. Write the failing tests. Add the two `tick` tests to `tests/webpush.test.js`, and update the four notify-gone tests to the new design.

In `tests/webpush.test.js`, directly above `module.exports = { decrypt };`:

```js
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

```

In `tests/notify-gone-profile.test.js`, replace the header comment (lines 1-5) and append one test at the end of the file:

```js
'use strict';
// notify-1 and station-chartroom-vendored-1: the five notify.* keys and
// station.chartroom are gone from the profile, and a machine profile that
// still holds them loads as if they were not there (lib/profile.js reads only
// KEYS), keeping them on the next write. notify-3 (2026-11-26 patrol §5): the one
// notify key there is, notify.push, is the lock-screen Web Push switch — machine only, off.
```

In `tests/notify-gone-profile.test.js`, at the end of the file:

```js
test('notify.push is the one notify key: off or on, builtin off, machine only', () => {
    assert.deepEqual(Object.keys(profile.KEYS).filter((k) => k.startsWith('notify.')), ['notify.push']);
    assert.deepEqual(profile.parseValue('notify.push', ' ON '), { value: 'on' });
    assert.deepEqual(profile.parseValue('notify.push', 'off'), { value: 'off' });
    assert.match(profile.parseValue('notify.push', 'true').error, /^notify\.push is off or on$/);
    const cfg = tmp('fankeel-notify-push-');
    assert.equal(profile.read(null, cfg).values['notify.push'], 'off');
    assert.equal(profile.read(null, cfg).sources['notify.push'], 'builtin');
    assert.match(profile.write(profile.projectFile(cfg), 'notify.push', 'on').reason, /machine-wide/);
    assert.equal(profile.write(profile.machineFile(cfg), 'notify.push', 'on').ok, true);
    assert.equal(profile.read(null, cfg).values['notify.push'], 'on');
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'notify.push'), false, 'off the station wizard');
});
```

In `tests/notify-gone-guide.test.js`, the whole file:

```js
'use strict';
// notify-1: the user guide no longer tells anyone to set up ntfy. notify-3 (2026-11-26
// patrol §5): profile.md says what notify.push sends, through whom, and where its keys live.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (page) => fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', page), 'utf8');

for (const page of ['station.md', 'tailscale-setup.md', 'what-runs.md']) {
    test('docs/01-guide/' + page + ' names no ntfy and no notify.* key', () => {
        assert.doesNotMatch(read(page), /ntfy|notify\.(server|topic|gate|stage|end)/i);
    });
}

test('docs/01-guide/profile.md explains notify.push and no longer calls every notify.* key gone', () => {
    const text = read('profile.md');
    assert.ok(text.includes('| `notify.push` |'), 'no table row');
    assert.match(text, /`notify\.push` 是 2026-11-26/);
    assert.match(text, /只有那一題的題目/);
    assert.match(text, /Apple/);
    assert.match(text, /RFC 8291/);
    assert.match(text, /`fankeel\/push\.json`/);
    assert.match(text, /profile set notify\.push on --default/);
    assert.doesNotMatch(text, /舊的 `notify\.\*` 鍵/);
});
```

In `tests/notify-gone-lib.test.js`, replace the header comment (lines 1-3) and append one test at the end:

```js
'use strict';
// notify-1: the ntfy sender is gone — its module, its detached child — and
// nothing under lib/, scripts/ or hooks/ still names it. notify-3 (2026-11-26 patrol §5):
// the one sender there is, lib/webpush.js, posts only to a subscription's own endpoint.
```

In `tests/notify-gone-lib.test.js`, at the end of the file:

```js
test('lib/webpush.js is the only push sender, and it names no server of its own', () => {
    const senders = [];
    for (const dir of ['lib', 'scripts', 'hooks']) {
        for (const f of fs.readdirSync(path.join(ROOT, dir))) {
            if (!/\.(js|ts)$/.test(f)) continue;
            if (/aes128gcm|vapid t=/.test(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'))) senders.push(dir + '/' + f);
        }
    }
    assert.deepEqual(senders, ['lib/webpush.js']);
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'lib', 'webpush.js'), 'utf8'), /https?:\/\//, 'every request goes to a stored endpoint');
});
```

In `tests/notify-gone-reference.test.js`, replace the header comment (lines 1-4) and append one test at the end:

```js
'use strict';
// notify-1 and station-chartroom-vendored-1: the station reference names
// neither the ntfy sender nor an external Chartroom install, and the 10-21
// decision says it was superseded. notify-3 (2026-11-26 patrol §5): the profile key
// reference reads notify.push from lib/webpush.js, machine only.
```

In `tests/notify-gone-reference.test.js`, at the end of the file:

```js
test('reference/profile-keys.md has a notify.push row read from lib/webpush.js', () => {
    const row = read('docs/90-agent/reference/profile-keys.md').split(/\r?\n/).find((l) => l.startsWith('| `notify.push` |'));
    assert.ok(row, 'no notify.push row');
    assert.match(row, /`lib\/webpush\.js:\d+`/);
    assert.match(row, /只讀機器層/);
});
```

2. Run them and watch them fail:

```
node --test tests/webpush.test.js tests/notify-gone-profile.test.js tests/notify-gone-guide.test.js tests/notify-gone-lib.test.js tests/notify-gone-reference.test.js
```

Expected: `unknown key: notify.push` in the two `tick` tests and in notify-gone-profile; the guide and reference tests fail on the missing row and paragraph; notify-gone-lib passes already (Task 1 wrote the only sender).

3. Add the key to `lib/profile.js`.

In `lib/profile.js`, `machineOnly` (`:623-625`) becomes:

```js
function machineOnly(key) {
    return key === 'pane.lang' || key === 'local.dir' || key === 'notify.push' || key.startsWith('ui.') || key.startsWith('foreign.');
}
```

In `lib/profile.js`, directly above `function parseValue(key, raw) {` (`:665`), add:

```js
// `notify.push`: the lock-screen Web Push switch (lib/webpush.js). `values` is empty so the key
// stays off the station wizard (tests/profile.test.js:532), and this is its check.
function parseOnOff(key, raw) {
    const s = String(raw === null || raw === undefined ? '' : raw).trim().toLowerCase();
    return s === 'on' || s === 'off' ? { value: s } : { error: key + ' is off or on' };
}
```

In `lib/profile.js` `parseValue`, directly below `if (key === 'station.remote') return parseFlag(key, raw);`, add:

```js
    if (key === 'notify.push') return parseOnOff(key, raw);
```

In `lib/profile.js`, directly below the `KEYS['foreign.via'] = …` line (`:1010`), add:

```js

// docs/90-agent/plans/2026-11-26-todo-patrol-design.md §5 (notify-3): lock-screen gate pings
// through Web Push, lib/webpush.js. Machine only (machineOnly): the subscriptions are this
// machine's phones. After the literal and with no `values`, so off the station wizard; set with
// `task.js profile set notify.push on --default`.
KEYS['notify.push'] = { values: [], builtin: 'off', free: '`off` 或 `on`', desc: '鎖屏通知：on 時 gate 一開出，監控站經 Web Push 對每支在 /m 訂閱過的手機推一則只帶第一題題目的通知（iPhone 經 Apple 的推播服務轉送），同一個 gate 不推第二次；只讀機器層' };
```

4. Regenerate the table, then edit the prose in `docs/01-guide/profile.md`:

```
node scripts/profile-table.js
```

In `docs/01-guide/profile.md`, the `station.remote` paragraph (`:100`) becomes, and the new paragraph goes directly below it:

```md
`station.remote` 只讀機器層 profile：專案的 `.fankeel/profile.json` 設了也不算數，所以 clone 下來的 repo 沒辦法替你打開手機遠端。2026-10-26 起 fankeel 不再用 ntfy 推播（[判決](../90-agent/judgements/2026-10-26-remove-ntfy.md)），舊的 `notify.server`、`notify.topic`、`notify.gate`、`notify.stage`、`notify.end` 與 `station.chartroom` 留在機器 profile 裡不會被讀，想清掉可以手動刪。

`notify.push` 是 2026-11-26 加回來的鎖屏通知（TODO notify-3），也只讀機器層，內建 `off`。打開後，gate 一開出，監控站就對每支訂閱過的手機推一則通知，內容只有那一題的題目（沒有題目時是「<站> gate 在等你」），同一個 gate 不推第二次。送法是 Web Push：手機的瀏覽器給一個推播位址，監控站用這台機器自己的 VAPID 金鑰簽名（RFC 8292）、照 RFC 8291 加密後送過去，再由手機自己的推播服務轉送；iPhone 用的是 Apple 的推播服務，所以這一則會經過 Apple，這是 2026-11-26 盤點時明知 10-26 拔掉第三方推播、仍為鎖屏這一則選的。金鑰與訂閱放在 Claude 設定目錄下的 `fankeel/push.json`，不進 repo。打開：`node <plugin>/scripts/task.js profile set notify.push on --default`；再在手機的 /m「等你」按「開鎖屏通知」、允許通知。iPhone 的 Safari 沒有推播，要先按分享 › 加入主畫面，從主畫面的 fankeel 打開 /m 再按；那裡若顯示還沒配對，就在裡面再配對一次。
```

5. Add the row to `docs/90-agent/reference/profile-keys.md`, directly below the `foreign.via` row (`:55`). `lib/webpush.js:98` is `pushOn`'s `values['notify.push']` line as Task 1 wrote it; if the file you wrote puts it elsewhere, cite that line.

In `docs/90-agent/reference/profile-keys.md`, below the `foreign.via` row:

```md
| `notify.push` | `lib/webpush.js:98`、`lib/profile.js:624` | gate 開出時推不推鎖屏通知（`pushOn`、`tick`）；`/station/push/subscribe` 收不收訂閱 | 一致（只讀機器層） |
```

6. Run them and watch them pass, with the profile tests this key touches:

```
node --test tests/webpush.test.js tests/notify-gone-profile.test.js tests/notify-gone-guide.test.js tests/notify-gone-lib.test.js tests/notify-gone-reference.test.js tests/profile.test.js tests/profile-table.test.js tests/hook-reads-profile.test.js tests/notify-gone-settings.test.js
```

7. Commit:

```
git add lib/profile.js docs/01-guide/profile.md docs/90-agent/reference/profile-keys.md tests/webpush.test.js tests/notify-gone-profile.test.js tests/notify-gone-guide.test.js tests/notify-gone-lib.test.js tests/notify-gone-reference.test.js
git commit -m "feat(profile): the notify.push key and its docs (notify-3)"
```

## Coverage

| promise | task |
|---|---|
| notify-3 「通知｜gate 開出時手機收不到」, the user's pick Web Push 只送題目: the library half (E2 holds the station, /m and the iPhone check) | Task 1, Task 2 |
| Web Push with VAPID, using Node's own `crypto` (no new dependency): a key pair kept machine-level in the config directory, not in the repo; payloads encrypted per RFC 8291 (`aes128gcm`). | Task 1 |
| Subscriptions are stored machine-level beside the keys. | Task 1 (`addSubscription`, `push.json`) |
| When a gate opens, the station sends one push per subscription whose body is that gate's first question text and nothing else; a gate already pushed is not pushed twice. | Task 1 (`tick`, `textOf`, `gateKey`), Task 2 (the `tick` tests with the key on); the station timer is E2 |
| Off by default behind one machine-level profile key, `notify.push` (`off\|on`). | Task 2 |
| `tests/notify-gone-*.test.js` are updated to the new design, not deleted (entry 完成條件). `tests/notify-gone-settings.test.js` is a neighbour session's untracked file: read, not modified. | Task 2 (profile, guide, lib, reference); `notify-gone-station` is E2's; `notify-gone-hooks` and `notify-gone-remote` read files no group changes; `notify-gone-settings` is Read only |
| Done when tests prove the encryption round-trips … | Task 1 (RFC vector, round trip), Task 2 (`tick` against a stub `send`); the fake endpoint and the iPhone are E2 |
