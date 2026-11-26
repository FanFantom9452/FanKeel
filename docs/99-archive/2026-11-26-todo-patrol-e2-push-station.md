---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — E2 push-station Implementation Plan

**Goal:** a gate that opens sends one lock-screen Web Push per subscribed phone whose payload is that gate's first question and nothing else, with the subscribe control on /m (notify-3, flow F1), on top of group E1's `lib/webpush.js` and `notify.push`.
**Architecture:** `scripts/station.js` only wires E1's `lib/webpush.js`: three `/station/push/*` routes, the service worker's push handler appended at `/sw.js`, and a 5-second timer that hands `lib/mobile.js` `mobileModel(...).gates` to `tick()`. /m gets one control on 等你 (`PushControl` in `Mobile.tsx`), and the bundle is rebuilt once. The last task is the user's, on a real locked iPhone.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), `node:http`, `node:crypto` (the test's decrypt); station-ui React 19.3.1, TypeScript 7.0.2, Vite 8.3.8 in `lib` mode writing `assets/station-v2/` (`station-ui/vite.config.ts:94-105`).
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md) — §5 and flow F1; index [2026-11-26-todo-patrol-index.md](2026-11-26-todo-patrol-index.md), row E2 (depends on E1).
**Planned at:** eb7009bb5

## Global Constraints

- No new dependency, in the plugin or in `station-ui/package.json`: "Zero dependencies, as everywhere in this repository" (`scripts/station.js:28`); `tests/station-v2-bundle.test.js:102-110` fails a bundled package NOTICE.md does not name.
- CommonJS, `'use strict'`, 4-space indent in `lib/`, `scripts/`, `tests/`; 2-space in `station-ui/src`.
- Tests are `node:test` with `node:assert/strict`; scratch directories only from `tests/tmp.js`. An implementer runs only its own test files (`node --test tests/<file>.test.js`); the parent runs `node scripts/suite.js --fast` before committing the group.
- `scripts/station.js` and `lib/mobile.js` hold no `notify.`, `subscribeOf` or `ntfy`, comments included (`tests/notify-gone-station.test.js:16-20`, kept); no `.js`/`.ts` under `lib/`, `scripts/`, `hooks/` names `ntfy` or `lib/notify.js` (`tests/notify-gone-lib.test.js:16-26`, kept). The key's name lives in `lib/webpush.js`, never in `scripts/station.js`.
- `scripts/station.js` is 1963 lines: read it with offset/limit; this group's edits sit in `:1255-1660` only. `lib/webpush.js` is required inline there, as `require('../lib/phonetodos.js')` is at `:1249`.
- The service worker's cache name stays `fankeel-m-2` (`tests/station-mobile-route.test.js:159`); the push handler is appended to `SW` at the route, `SW` itself (`scripts/station.js:121-150`) is not edited.
- New routes fall to `device` in `lib/remote.js` `policy` (`:65-70`): a paired phone's cookie through the tailnet, and the tailnet Origin on a POST (`scripts/station.js:632-636`). `lib/remote.js` is not changed.
- `assets/station-v2/` is written only by `npm --prefix station-ui run build` and committed; five to seven files, classic IIFE scripts (`tests/station-v2-bundle.test.js:43-66`).
- `station-ui/src/components/Mobile.css` is not changed: the control uses existing classes only (`m-sec`, `sd-p`, `m-btn`, `m-field-err`, `m-chime`, `text-muted-foreground`); `.m-away-sum` (`Mobile.css:63`) is group B's shot target.
- `tests/notify-gone-settings.test.js` is a neighbour session's untracked file: Read only, and it must stay green (nothing under `assets/station/` changes).
- `lib/webpush.js`, `lib/profile.js` and their tests are group E1's: Read only here, used as E1's Task 1 `Produces:` names them.
- No version bump in this group; land bumps.

## Risks

- Apple refuses the VAPID JWT (`403 BadJwtToken`) for its `sub` — Task 2 — the station logs one stderr line `station: push to web.push.apple.com answered 403`; the fix is `SUBJECT` in `lib/webpush.js`, a one-line change that goes back through E1's `tests/webpush.test.js`, a change to E1's file.
- An iPhone Home Screen web app does not share Safari's cookie, so the installed /m may read 401 and ask to pair again — Task 2 — the guide paragraph says to pair inside the Home Screen app when it asks; Task 2 confirms which.
- The rebuild rewrites more than `app.js` (`app.css`, `editor.js`, `review.js`) — Task 1 — `git status --short assets/station-v2` after the build; every file under `assets/station-v2/` is this group's (index row E2), so any changed one is committed with the task and named in its report.
- `PushControl` drawing on an existing render page or in `Mobile.test.tsx` — Task 1 — it draws nothing unless the browser has `serviceWorker` and `PushManager` and the station says `on`; jsdom has neither, and the render fixtures leave `notify.push` unset, so `m-home` shoots as before. The one exception is an iPhone user agent with no `PushManager`, which draws the one-line home-screen hint on 等你; `Mobile.test.tsx:316` mocks that agent but opens `#/remote`, where 等你 is not drawn — if that test turns red, it is this line.
- `tick()` runs while the station gathers — Task 1 — one tick at a time (`pushing`), only while `wanted()` (key on and a subscription), on the memoised `sharedModel()`.

## Task 1: station push loop, /m subscribe control, rebuilt bundle


**Flows:** F1

**Files:**
- Modify: `scripts/station.js:1255-1660` — `/sw.js` appends `SW_PUSH`; `GET /station/push/key`, `POST /station/push/subscribe`, `POST /station/push/unsubscribe`; the push timer after `server = http.createServer(handler)`
- Modify: `station-ui/src/components/Mobile.tsx` — `PushControl` on 等你; the notify-3 comment above `gateKey`
- Modify: `assets/station-v2/app.js` — rebuilt by `npm --prefix station-ui run build`
- Read: `lib/webpush.js` — E1's exports
- Read: `lib/mobile.js` — `mobileModel(model, now, host, hidden, look, me, others, more).gates` (`:191-233`)
- Read: `lib/station.js` — `hiddenPkeys(model)` (`:930`)
- Read: `lib/remote.js` — `policy` (`:65-70`): the new routes are `device`
- Read: `lib/handoff.js` — `pendingPath(root, data, stage)`, for the fixture
- Read: `lib/registry.js` — `ensureLayout`, `writeSession`, for the fixture
- Read: `lib/profile.js` — `write`, `machineFile`
- Read: `tests/station-mobile-route.test.js` — the fixture copied below (`:31-53`)
- Read: `station-ui/src/lib/fetch.ts` — `getJson`, `postForm`
- Read: `station-ui/vite.config.ts` — what the build writes
- Read: `tests/notify-gone-settings.test.js` — a neighbour's file, kept green, not edited
- Test: `tests/push-gate.test.js`
- Test: `tests/notify-gone-station.test.js`

**Interfaces:**
- Consumes: `tick(configDir, gates, opts?) → Promise<{ pushed: number, dropped: number }>`, `wanted(configDir) → boolean`, `pushOn(configDir) → boolean`, `publicKey(configDir) → string`, `addSubscription(configDir, { endpoint, p256dh, auth }, { device?, anyHost? }) → { ok: true, count } | { ok: false, reason }`, `removeSubscription(configDir, endpoint) → boolean`, `SW_PUSH: string`, `OFF_TEXT: string` from E1's `lib/webpush.js` (index 共用介面); `mobile.mobileModel(...)` `.gates`; `station.hiddenPkeys(model)`
- Produces: routes `GET /station/push/key → { on: boolean, key: string | null }`, `POST /station/push/subscribe` (form `endpoint`, `p256dh`, `auth`) `→ 201 { ok: true, count } | 409 OFF_TEXT | 400 reason`, `POST /station/push/unsubscribe` (form `endpoint`) `→ 200 { ok: boolean }`; `serve(opts)` reads `opts.pushMs` (default 5000, 0 is off) and `opts.pushSend` (passed to `tick` as `send`); `Mobile.tsx` exports `keyBytes(s) → Uint8Array`, `canPush() → boolean`, `needsHomeScreen(ua, standalone) → boolean`, and draws `data-block="m-push"` with `data-action="push-on" | "push-off"`; the rebuilt `assets/station-v2/` (index 共用介面, for group B)

**Dispatch:** implementer, sonnet — the plan carries the routes, the timer, the component and the tests.

1. Write the failing tests.

In `tests/push-gate.test.js`, the whole new file:

```js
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
```

In `tests/notify-gone-station.test.js`, the whole file:

```js
'use strict';
// notify-1: the station server reads no notify.* key and writes no topic, and
// the phone page's model carries no subscribe button.
// notify-3 (2026-11-25): the /m page itself polls mobile.json and, on a gate it
// has not seen, rings, vibrates and puts the first question in the tab title —
// over Tailscale to this station, with no push server, so it cannot reach a locked phone.
// notify-3 (2026-11-26 patrol §5, the user's pick Web Push 只送題目): for the locked phone,
// /m subscribes through the browser's PushManager to this station only, and the station hands
// each new gate to lib/webpush.js; scripts/station.js still names no notify key itself.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mobile = require('../lib/mobile.js');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('scripts/station.js and lib/mobile.js hold no notify', () => {
    for (const rel of ['scripts/station.js', 'lib/mobile.js']) {
        assert.doesNotMatch(read(rel), /lib\/notify\.js|notify\.|subscribeOf|ntfy/i, rel);
    }
});

test('lib/mobile.js exports no subscribeOf', () => {
    assert.equal('subscribeOf' in mobile, false);
});

test('lib/render.js no longer points at lib/notify.js', () => {
    assert.doesNotMatch(read('lib/render.js'), /lib\/notify\.js|remoteBase/);
});

test('/m rings for a gate it has not seen, from its own poll', () => {
    const src = read('station-ui/src/components/Mobile.tsx');
    assert.match(src, /export const gateKey = \(r: MRow\)/);
    assert.match(src, /export function freshGates\(seen: Set<string> \| null, rows: MRow\[\]\): MRow\[\]/);
    assert.match(src, /if \(seen === null\) return \[\];/, 'the first read only seeds');
    assert.match(src, /r\.gate && !r\.was && !seen\.has\(gateKey\(r\)\)/);
    assert.match(src, /function useGateChime\(/);
    assert.match(src, /createOscillator\(\)/);
    assert.match(src, /navigator\.vibrate\?\.\(/);
    assert.match(src, /document\.title = chimeTitle\(/);
    assert.match(src, /' gate 在等你'/, 'falls back to "<stage> gate 在等你"');
    assert.match(src, /usePoll<MobileModel>\(tab === 'session' \? '\/station\/mobile\.json' : null, 5000\)/, 'keeps reading on the session page');
    assert.match(src, /data-block="m-chime"/);
});

test('/m subscribes through PushManager to this station only, and draws nothing it cannot do', () => {
    const src = read('station-ui/src/components/Mobile.tsx');
    assert.match(src, /function PushControl\(/);
    assert.match(src, /data-block="m-push"/);
    assert.match(src, /pushManager\.subscribe\(\{ userVisibleOnly: true, applicationServerKey: keyBytes\(/);
    assert.match(src, /getJson<PushKey>\('\/station\/push\/key'\)/);
    assert.match(src, /postForm\('\/station\/push\/subscribe'/);
    assert.match(src, /if \(!key\?\.on \|\| !key\.key \|\| sub === null\) return null;/);
    assert.match(src, /\{m && <PushControl \/>\}/);
    assert.doesNotMatch(src, /new Notification\(|ntfy/);
});

test('scripts/station.js hands gates to lib/webpush.js and serves its worker part', () => {
    const src = read('scripts/station.js');
    assert.match(src, /SW \+ require\('\.\.\/lib\/webpush\.js'\)\.SW_PUSH/);
    assert.match(src, /url\.pathname === '\/station\/push\/key'/);
    assert.match(src, /url\.pathname === '\/station\/push\/subscribe'/);
    assert.match(src, /wp\.tick\(configDir, gates, \{ send: opts\.pushSend \}\)/);
});
```

2. Run them and watch them fail:

```
node --test tests/push-gate.test.js tests/notify-gone-station.test.js
```

Expected: no push arrives and `/station/push/key` is a 404 in `push-gate`; the last two `notify-gone-station` tests fail.

3. Wire `scripts/station.js`.

In `scripts/station.js`, the `/sw.js` route (`:1261-1263`) becomes the route plus the three push routes, directly above `if (req.method === 'GET' && url.pathname === '/station/mobile.json') {`:

```js
        if (req.method === 'GET' && url.pathname === '/sw.js') {
            return send(200, 'text/javascript; charset=utf-8', SW + require('../lib/webpush.js').SW_PUSH, Object.assign({ 'service-worker-allowed': '/' }, noStore));
        }
        // notify-3 (2026-11-26 patrol design §5): /m's lock-screen control. The key route says
        // whether this computer pushes at all and hands over the VAPID public key; the two posts
        // keep or drop one phone's PushSubscription. Through the tailnet all three need a paired
        // device (lib/remote.js policy), and the posts the tailnet Origin besides.
        if (req.method === 'GET' && url.pathname === '/station/push/key') {
            const wp = require('../lib/webpush.js');
            const on = wp.pushOn(configDir);
            return send(200, 'application/json; charset=utf-8', JSON.stringify({ on, key: on ? wp.publicKey(configDir) : null }), noStore);
        }
        if (req.method === 'POST' && (url.pathname === '/station/push/subscribe' || url.pathname === '/station/push/unsubscribe')) {
            const form = await formOf();
            if (!form) return;
            const wp = require('../lib/webpush.js');
            if (url.pathname === '/station/push/unsubscribe') {
                return send(200, 'application/json; charset=utf-8', JSON.stringify({ ok: wp.removeSubscription(configDir, form.get('endpoint') || '') }), noStore);
            }
            if (!wp.pushOn(configDir)) return fail(409, wp.OFF_TEXT);
            const got = wp.addSubscription(configDir, { endpoint: form.get('endpoint'), p256dh: form.get('p256dh'), auth: form.get('auth') }, { device: device ? device.name : null });
            if (!got.ok) return fail(400, got.reason);
            return send(201, 'application/json; charset=utf-8', JSON.stringify({ ok: true, count: got.count }), noStore);
        }
```

In `scripts/station.js`, directly below `server = http.createServer(handler);` (`:1647`), add:

```js
    // notify-3: every `pushMs` (5 s) while this computer pushes and a phone has subscribed, the
    // gates /station/mobile.json shows for this machine go to lib/webpush.js tick, which pushes
    // each new one once. One tick at a time; unref'd like the timers below; it clears itself once
    // the server has closed. hostName is defined below and read only when the timer fires.
    const pushMs = opts.pushMs === undefined ? 5e3 : opts.pushMs;
    let pushing = false;
    const pushTimer = pushMs > 0 ? setInterval(() => {
        if (!server.listening) {
            if (closeAll) clearInterval(pushTimer);
            return;
        }
        const wp = require('../lib/webpush.js');
        if (pushing || !wp.wanted(configDir)) return;
        pushing = true;
        Promise.resolve().then(() => {
            const model = sharedModel();
            const gates = mobile.mobileModel(model, Date.now(), hostName(), station.hiddenPkeys(model), null, null, [], {}).gates;
            return wp.tick(configDir, gates, { send: opts.pushSend });
        }).catch((e) => process.stderr.write('station: push failed — ' + ((e && e.message) || e) + '\n'))
            .then(() => { pushing = false; });
    }, pushMs) : null;
    if (pushTimer) pushTimer.unref();
```

4. Add the control to `station-ui/src/components/Mobile.tsx`.

In `station-ui/src/components/Mobile.tsx`, the comment above `gateKey` (`:123-124`) becomes:

```tsx
/** notify-3（使用者 2026-11-25 選的頁內響鈴）：等你裡多出一個沒見過的 gate 就響一聲、震一下、分頁標題換成它第一題的 question。
 *  只經 Tailscale 讀這台 station 的 mobile.json；手機鎖著、這頁在背景被凍住時不會響，鎖屏那一則是下面 PushControl 訂的 Web Push。 */
```

In `station-ui/src/components/Mobile.tsx`, directly above `function Dots(` (`:191`), add:

```tsx
/** notify-3（2026-11-26 盤點，使用者選 Web Push 只送題目）：等你頂上的鎖屏通知。只在這個瀏覽器做得到推播、而且這台電腦的
 *  鎖屏通知開著（GET /station/push/key 的 on）時才畫；iPhone 的 Safari 沒有 PushManager，先請它加到主畫面。
 *  按一次 → 系統問通知權限 → 訂閱交給 /station/push/subscribe；之後 station 對每個新 gate 推一則，內容只有第一題。 */
type PushKey = { on: boolean; key: string | null };
export const keyBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
const b64u = (buf: ArrayBuffer | null) => (buf ? btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');
export const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window;
export const needsHomeScreen = (ua: string, standalone: boolean) => /iPhone|iPad/.test(ua) && !standalone;
function PushControl() {
  const [key, setKey] = useState<PushKey | null>(null);
  const [sub, setSub] = useState<boolean | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches === true || (navigator as unknown as { standalone?: boolean }).standalone === true;
  useEffect(() => {
    if (!canPush()) return;
    void getJson<PushKey>('/station/push/key').then((r) => { if (r.ok && typeof r.data.on === 'boolean') setKey(r.data); });
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((s) => setSub(Boolean(s)), () => setSub(false));
  }, []);
  if (needsHomeScreen(navigator.userAgent, standalone) && !canPush()) {
    return <p data-block="m-push" className="m-chime">要在手機鎖著時收到 gate：在 Safari 按分享 › 加入主畫面，從主畫面的 fankeel 打開這頁，再按「開鎖屏通知」。</p>;
  }
  if (!key?.on || !key.key || sub === null) return null;
  const vapidKey = key.key;
  const turnOn = async () => {
    setBusy(true);
    setSaid(null);
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setSaid('沒拿到通知權限：到手機的 設定 › 通知 打開 fankeel，再按一次。');
      const reg = await navigator.serviceWorker.ready;
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) });
      const r = await postForm('/station/push/subscribe', { endpoint: s.endpoint, p256dh: b64u(s.getKey('p256dh')), auth: b64u(s.getKey('auth')) });
      if (!r.ok) {
        await s.unsubscribe();
        return setSaid('電腦沒收下這支手機（' + r.status + '）：' + r.why);
      }
      setSub(true);
    } catch (e) {
      setSaid('開不起來：' + (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };
  const turnOff = async () => {
    setBusy(true);
    try {
      const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (s) {
        await postForm('/station/push/unsubscribe', { endpoint: s.endpoint });
        await s.unsubscribe();
      }
      setSub(false);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section data-block="m-push" className="m-sec" aria-label="鎖屏通知">
      <p className={sub ? 'sd-p' : 'sd-p text-muted-foreground'}>{sub ? '鎖屏通知開著：新的 gate 開出時，這支手機收到它的第一題。' : '手機鎖著也收到 gate：只送第一題的題目，經這支手機自己的推播服務（iPhone 是 Apple）轉送。'}</p>
      <Button variant="outline" className="m-btn" data-action={sub ? 'push-off' : 'push-on'} disabled={busy} onClick={() => void (sub ? turnOff() : turnOn())}>{sub ? '關掉鎖屏通知' : '開鎖屏通知'}</Button>
      {said && <p className="m-field-err" role="alert">{said}</p>}
    </section>
  );
}
```

In `station-ui/src/components/Mobile.tsx` `Mobile()`, directly below the `m-chime` line (`:597`, `{m && !armed && <p data-block="m-chime" …>…</p>}`), add:

```tsx
          {m && <PushControl />}
```

5. Check the types, run the phone page's own tests, rebuild the bundle:

```
npm --prefix station-ui run check
npm --prefix station-ui test -- src/components/Mobile.test.tsx
npm --prefix station-ui run build
git status --short assets/station-v2
```

Expected: `check` and the Mobile tests pass unchanged (jsdom has no `serviceWorker`, so `PushControl` draws nothing there); the build rewrites `assets/station-v2/app.js`. Any other file `git status` lists under `assets/station-v2/` is committed with this task and named in the report.

6. Run them and watch them pass, with the route and bundle tests that read the same files:

```
node --test tests/push-gate.test.js tests/notify-gone-station.test.js tests/station-mobile-route.test.js tests/station-v2-bundle.test.js tests/notify-gone-settings.test.js tests/webpush.test.js
```

7. Commit:

```
git add scripts/station.js station-ui/src/components/Mobile.tsx assets/station-v2 tests/push-gate.test.js tests/notify-gone-station.test.js
git commit -m "feat(station): lock-screen push for held gates and the /m subscribe control (notify-3)"
```

## Task 2: a real locked iPhone gets the gate's question


**Flows:** F1

**Files:**
- Modify: none — a hands-on check; what it finds goes to the 收工清單 and the notify-3 record at land
- Read: `docs/01-guide/profile.md` — the `notify.push` paragraph the user follows
- Read: `lib/webpush.js` — `SUBJECT`, if Apple answers 403

**Interfaces:**
- Consumes: Task 1's `/m` control and the running station with `station.remote` on
- Produces: none

**Dispatch:** user — a locked iPhone, its permission prompt and its lock screen are the user's hands; no subagent can hold the phone.

1. On the computer: `node <plugin>/scripts/task.js profile set notify.push on --default`, then restart the station so it runs Task 1's code (`/fankeel` restarts a stale one).
2. On the iPhone, in Safari: open the station's tailnet address `/m`, Share › Add to Home Screen, open fankeel from the Home Screen; pair there if it shows 配對這支手機.
3. On 等你, press 開鎖屏通知 and allow notifications. Done when the block reads 鎖屏通知開著.
4. Lock the phone. Open any gate on the computer (any task reaching a gate). Done when the lock screen shows one fankeel notification whose collapsed text is that gate's first question, and a tap opens /m.
5. Say what you saw. If nothing arrived, read the station's stderr for `station: push to web.push.apple.com answered <status>`; a 403 means Apple refused `SUBJECT` in `lib/webpush.js`. If it cannot be done this round, it goes to the 收工清單 as the hands-on check spec §5 names.

## Coverage

| promise | task |
|---|---|
| notify-3 「通知｜gate 開出時手機收不到」, the user's pick Web Push 只送題目: the station half (E1 holds `lib/webpush.js` and `notify.push`) | Task 1, Task 2 |
| /m becomes an installable PWA: a manifest and a service worker served by the station; a subscribe control on /m (F1). | Task 1 (the manifest at `lib/mobile.js:386` is already `display: 'standalone'` and served; the worker gains the push handler; `PushControl`) |
| When a gate opens, the station sends one push per subscription whose body is that gate's first question text and nothing else; a gate already pushed is not pushed twice. | Task 1 (the timer and its restart test) |
| `tests/notify-gone-*.test.js` are updated to the new design, not deleted (entry 完成條件). | Task 1 (station); profile, guide, lib and reference are E1's; `notify-gone-settings` is Read only |
| Done when tests prove the encryption round-trips against a local fake push endpoint and a new gate sends exactly one push with only the question text; the real locked iPhone is a hands-on check for the user, queued for the 收工清單 if it cannot be done in the round. | Task 1 (`tests/push-gate.test.js` fake endpoint), Task 2 |
| a gate sends one encrypted push with only its question — the fake-endpoint test in §5 | Task 1 |
| F1 user: turn on lock-screen gate pings on the phone — one subscribe control on /m | Task 1, Task 2 |
