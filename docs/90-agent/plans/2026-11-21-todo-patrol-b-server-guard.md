---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 B server-guard Implementation Plan

**Goal:** 補上 station 伺服器的三個守門缺口：`/phone/upload` 與 `/station/remote/pair` 擋跨站、配對手機寫 profile 只准白名單鍵、靜態頁與指紋涵蓋延遲載入的三個檔。
**Architecture:** 跨站檢查從 `formOf` 抽成 `refuseForeign()`，三處讀自己 body 的 POST 都先問它；手機可寫鍵是 `lib/remote.js` 的 `PHONE_KEYS`，`/profile` 在有 `device` 時先對它查；`lib/station.js` 的 `PAGE` 從三個檔長成六個，`emit`、`ensureIgnored`、`modulesOf`、`EMITTED` 都從它來。
**Tech Stack:** Node >=22.13（`package.json:8`），`node:test`，沒有任何 npm 依賴。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- Node `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，這組不加任何套件。
- 每個 `.js` 檔第一行 `'use strict';`，四格空白縮排，CommonJS `require`（照 `scripts/station.js`、`lib/remote.js` 現有寫法）。
- `lib/` 不 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`）。
- 每個 export 出去的名字都要有 importer；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看到（`CONTRIBUTING.md:24`）。三個新測試檔都要 `git add`。
- 不手改 `station.js serve` 產生的檔；`EMITTED` 多出的名字由 `registry.ensureIgnored` 自動附加到 `.fankeel/.gitignore`（`CONTRIBUTING.md:26`）。本 repo 的 `.fankeel/.gitignore` 在第一次 write 後會多三行，那三行一起 commit。
- 測試不跑真的 tailscale：`serve({ ..., tailscaleRun })` 傳假的（照 `tests/station-phone-img.test.js:37-49`），並先 `process.chdir` 到 fixture 目錄、`test.after` 切回（`tests/station-phone-img.test.js:64-66`），免得真 repo 的 live session 混進來。
- 實作者只跑自己的測試檔（`node --test tests/<file>.test.js`），不跑整套；整套由 parent 在 commit 前跑 `suite.js --fast`。
- `scripts/station.js` 超過 1500 行（`READ_CAP`），`Modify:` 一律寫行號範圍。
- 每個 task 最後一步在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id>` 關掉它那條 TODO。

## Risks

- `tests/serve-fingerprint.test.js:25-28` 把 `modulesOf` 的輸出 `deepEqual` 成三個名字，Task 3 讓它變六個就會紅 — Task 3 — 這個檔歸 B，Task 3 步驟 7 把它的名單改成六個，和 `lib/station.js` 同一個 commit，不留紅的測試。
- 在 tailnet 上，`sameOrigin`（`scripts/station.js:631`）已經擋掉 Origin 不對的 POST，所以 `/station/remote/pair` 的「拿掉 helper 會紅」只能靠 `sec-fetch-site: cross-site` 加上正確 Origin 這個組合 — Task 1 — 所以 `foreign()` 把 `sec-fetch-site` 那一行移到 `kind` 判斷之前，任何來源都看它；Task 1 的紅燈步驟要確認兩個測試都真的轉紅。
- 手機 `/m?full=1` 打開的設定頁會對 `/profile` 寫 `ui.*` 等鍵（`station-ui/src/lib/settings.ts:22`、`station-ui/src/lib/layout.ts:77`），白名單之後經 tailnet 會回 403 — Task 2 — 這正是 remote-1 要的結果；頁面怎麼顯示這個 403 不在本組範圍。
- `PHONE_KEYS` 只能列 `KEYS` 還有的鍵；group E 會刪掉 `KEYS['ui.landing']`（`lib/profile.js:927`）— Task 2 — 白名單只有 `phone.hold`（`lib/profile.js:52`），測試斷言每個名字都在 `profile.KEYS`，E 怎麼改都會被抓到。
- `lib/serve.js:51` 的註解還寫「index.html, app.js, app.css」— Task 3 — 那個檔不在本組 owns，註解不改，行為由 `modulesOf` 帶過去。

## Task 1: 上傳與配對路由擋跨站（station-112）

**Files:**
- Modify: `scripts/station.js:672-1353` — `foreign()` 改成先看 `sec-fetch-site`，新增 `refuseForeign()`，`formOf`（:687）、`/station/remote/pair`（:1168）、`/phone/upload`（:1319）都先呼叫它
- Read: `lib/remote.js` — `liveCode`、`devicesOf`，測試拿來發碼與數裝置
- Read: `lib/phone.js` — `dirOf(root, id)`，測試數 uploads 底下的檔
- Read: `tests/station-phone-img.test.js` — fixture 與假 tailscale 的寫法照抄
- Test: `tests/station-foreign-upload.test.js`

**Interfaces:**
- Consumes: none
- Produces: `refuseForeign(): boolean`，`serve()` 的 handler 裡的區域函式 — 回 `true` 表示已經回了 `403 text/plain` `cross-site post refused: open the page this server printed and try again\n`，呼叫端直接 `return`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 新檔 `tests/station-foreign-upload.test.js`：

   In `tests/station-foreign-upload.test.js`, the whole file:

   ```js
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
   ```

2. Run it and watch it fail:

   ```
   node --test tests/station-foreign-upload.test.js
   ```

   兩個 test 都紅：上傳回 201（`/phone/upload` 只查 nonce），配對回 201（`/station/remote/pair` 不看 `sec-fetch-site`）。

3. Write the minimal implementation. In `scripts/station.js`, replace `foreign` and the head of `formOf` (:677-691) with:

   ```js
           const foreign = () => {
               if (req.headers['sec-fetch-site'] === 'cross-site') return true;
               if (kind !== 'loopback') return false;
               if (req.headers.origin === undefined) return false;
               try {
                   return new URL(req.headers.origin).host !== String(req.headers.host || '').toLowerCase();
               } catch (e) {
                   return true;
               }
           };
           // station-112: every POST that reads a body asks this first — formOf below, /phone/upload
           // and /station/remote/pair, which read their own. True when the 403 has been answered.
           // `sec-fetch-site: cross-site` is refused from any Host: on the tailnet the Origin check
           // above already stops a foreign Origin, and this is the browser's own word besides it.
           const refuseForeign = () => {
               if (!foreign()) return false;
               fail(403, 'cross-site post refused: open the page this server printed and try again');
               return true;
           };
           const formOf = async (max) => {
               if (refuseForeign()) return null;
   ```

   `formOf` 其餘（`const raw = await readBody(...)` 起）不動。

4. In `scripts/station.js`, in the `/station/remote/pair` route (:1168), add the check after the `kind !== 'tailnet'` line:

   ```js
           if (req.method === 'POST' && url.pathname === '/station/remote/pair') {
               if (kind !== 'tailnet') return fail(403, 'pair from the phone, through the tailnet address');
               if (refuseForeign()) return;
               const form = new URLSearchParams(await readBody(req));
   ```

5. In `scripts/station.js`, in the `/phone/upload` route (:1319), add the check before the nonce line:

   ```js
           if (req.method === 'POST' && url.pathname === '/phone/upload') {
               if (refuseForeign()) return;
               if (!device && url.searchParams.get('nonce') !== nonce) return fail(403, 'wrong nonce: open the page this server printed and try again');
   ```

6. Run it and watch it pass:

   ```
   node --test tests/station-foreign-upload.test.js
   ```

7. Prove the helper is what holds it: 暫時把 `refuseForeign` 的第一行改成 `return false;`，再跑一次上面的指令，兩個 test 都要紅；改回來再跑一次要綠。這一步不 commit 任何東西。

8. Commit, then close the TODO:

   ```
   git add tests/station-foreign-upload.test.js scripts/station.js
   git commit -m "fix: /phone/upload 與 /station/remote/pair 擋跨站 POST（station-112）"
   node F:/ymlab/fankeel-dist/scripts/todo.js done station-112
   ```

## Task 2: 配對手機寫 profile 只准白名單鍵（remote-1）

**Files:**
- Modify: `lib/remote.js` — 新增並 export `PHONE_KEYS`
- Modify: `scripts/station.js:1530-1562` — `/profile` 在 `device` 不是 null 時，白名單外的鍵回 403，在驗證與寫入任何一對之前
- Read: `lib/profile.js` — `KEYS`（group E 產出，`ui.landing` 會被刪掉）、`machineFile(configDir)`
- Read: `tests/station-phone-img.test.js` — fixture 與假 tailscale 的寫法照抄
- Test: `tests/remote-profile-keys.test.js`

**Interfaces:**
- Consumes: `KEYS: { [key: string]: { ... } }` in `lib/profile.js`，from group E（`KEYS['ui.landing']` 已刪）
- Produces: `PHONE_KEYS: Set<string>` exported from `lib/remote.js`，現在只有 `'phone.hold'`；`POST /profile` 經 tailnet 帶白名單外的鍵回 `403 text/plain` `a paired phone may set only phone.hold: <key> is set on this machine\n`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 新檔 `tests/remote-profile-keys.test.js`：

   In `tests/remote-profile-keys.test.js`, the whole file:

   ```js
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
           assert.match(off.text, /a paired phone may set only phone\.hold: ui\.panels/);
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
           assert.equal(machine(f)['ui.panels'], 'changes:bottom');
       } finally {
           s.close();
       }
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/remote-profile-keys.test.js
   ```

   第一個 test 因 `remote.PHONE_KEYS` 是 undefined 而紅；第二個 test 的 `ui.panels` 回 303 而不是 403。

3. Write the minimal implementation. In `lib/remote.js`, after the `LOCAL` set (:32), add:

   ```js
   // remote-1: the profile keys a paired phone may write through the tailnet — only what the phone
   // page itself sets. Every name here must still be a key of lib/profile.js KEYS
   // (tests/remote-profile-keys.test.js holds that); any other key answers 403 at POST /profile.
   const PHONE_KEYS = new Set(['phone.hold']);
   ```

   And in `lib/remote.js`, the last line becomes:

   ```js
   module.exports = { hostKind, sameOrigin, policy, newCode, liveCode, pair, deviceFor, revoke, devicesOf, tokenOf, cookieFor, PHONE_KEYS };
   ```

4. In `scripts/station.js`, in the `/profile` route, right after the `key and value come in pairs` check (:1551-1553) and before the `// Validate every pair before writing any` comment, add:

   ```js
               // remote-1: `device` is set only through the tailnet, for a paired phone; it writes
               // remote.PHONE_KEYS and nothing else. Asked before any pair is validated or written, so a
               // post mixing one listed key with one unlisted writes neither.
               if (device) {
                   const off = keys.find((k) => !remote.PHONE_KEYS.has(k));
                   if (off !== undefined) return fail(403, 'a paired phone may set only ' + [...remote.PHONE_KEYS].join(', ') + ': ' + off + ' is set on this machine');
               }
   ```

5. Run it and watch it pass:

   ```
   node --test tests/remote-profile-keys.test.js
   ```

6. Commit, then close the TODO:

   ```
   git add tests/remote-profile-keys.test.js lib/remote.js scripts/station.js
   git commit -m "fix: 配對手機經 tailnet 寫 profile 只准 phone.hold（remote-1）"
   node F:/ymlab/fankeel-dist/scripts/todo.js done remote-1
   ```

## Task 3: 靜態頁與指紋涵蓋延遲載入的檔（station-114）

**Files:**
- Modify: `lib/station.js:1483-1600` — `PAGE` 加 `editor.js`、`review.js`、`review.css`；`emit` 從 `PAGE` 讀檔；`ensureIgnored` 的清單改成 `[...PAGE, 'station/']`；`modulesOf` 與 `EMITTED` 照舊從 `PAGE` 來
- Read: `lib/serve.js` — `diskFingerprint(pluginDir)` 經 `modulesOf` 雜湊每個檔，不改
- Read: `station-ui/src/lib/lazy.ts` — `HAS_CSS` 說 editor 沒有 css，所以 PAGE 是 scripts/station.js:96 STATIC_V2 少掉 `editor.css` 的六個名字
- Modify: `.fankeel/.gitignore` — 第一次 write 後 `registry.ensureIgnored` 自動附加的三行，一起 commit
- Modify: `tests/serve-fingerprint.test.js:2-25` — 檔頭註解、`V2` 名單、test 名從三個檔改成六個；它的 `copy()` 寫法新測試照抄
- Test: `tests/station-static-copy.test.js`

**Interfaces:**
- Consumes: none
- Produces: `PAGE` in `lib/station.js` = `['index.html', 'app.js', 'app.css', 'editor.js', 'review.js', 'review.css']`（不 export）；`modulesOf()` 回這六個名字各加 `'../station-v2/'` 前綴；`EMITTED` 多三個名字

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 新檔 `tests/station-static-copy.test.js`：

   In `tests/station-static-copy.test.js`, the whole file:

   ```js
   'use strict';
   // station-114: the v2 page loads editor.js, review.js and review.css from beside app.js
   // (station-ui/src/lib/lazy.ts), so write() copies them into the static page, ignores them in the
   // registry copy, and diskFingerprint watches them. Edits go to a copy, never to this checkout.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const registry = require('../lib/registry.js');
   const station = require('../lib/station.js');
   const { diskFingerprint } = require('../lib/serve.js');
   const tmp = require('./tmp.js');

   const PLUGIN = path.join(__dirname, '..');
   const LAZY = ['editor.js', 'review.js', 'review.css'];
   const SID = 'ffffffff-9999-4999-8999-000000000114';

   function fixture() {
       const base = tmp('fankeel-station-static-');
       const cfg = path.join(base, 'cfg');
       const r1 = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(r1);
       registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
           started: '2026-11-21T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
       fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-21T08:00:00.000Z' }) + '\n');
       return { cfg, r1 };
   }

   function pluginCopy() {
       const dir = tmp('fankeel-static-fingerprint-');
       fs.cpSync(path.join(PLUGIN, 'assets', 'station-v2'), path.join(dir, 'assets', 'station-v2'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'lib'));
       fs.copyFileSync(path.join(PLUGIN, 'lib', 'station.js'), path.join(dir, 'lib', 'station.js'));
       fs.copyFileSync(path.join(PLUGIN, 'package.json'), path.join(dir, 'package.json'));
       return dir;
   }

   test('write() copies editor.js, review.js and review.css beside the page, and ignores them in the registry', () => {
       const f = fixture();
       station.write({ configDir: f.cfg, root: f.r1 });
       const built = (n) => fs.readFileSync(path.join(PLUGIN, 'assets', 'station-v2', n), 'utf8');
       for (const n of LAZY) {
           assert.equal(fs.readFileSync(path.join(f.cfg, 'fankeel', n), 'utf8'), built(n), n);
           assert.equal(fs.readFileSync(path.join(f.r1, '.fankeel', n), 'utf8'), built(n), n + ' in the registry copy');
           assert.ok(station.EMITTED.includes(n), n + ' is in EMITTED');
       }
       const lines = fs.readFileSync(path.join(f.r1, '.fankeel', '.gitignore'), 'utf8').split(/\r?\n/);
       for (const n of LAZY) assert.equal(lines.filter((l) => l === n).length, 1, n + ' is ignored once');
   });

   test('an edit to editor.js, review.js or review.css moves the fingerprint', () => {
       const dir = pluginCopy();
       for (const n of LAZY) {
           assert.ok(station.modulesOf().includes('../station-v2/' + n), n + ' is in modulesOf');
           const before = diskFingerprint(dir);
           fs.appendFileSync(path.join(dir, 'assets', 'station-v2', n), '\n/* edited */\n');
           assert.notEqual(diskFingerprint(dir), before, n);
       }
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/station-static-copy.test.js
   ```

   第一個 test 因設定目錄的 fankeel/editor.js 不存在（ENOENT）而紅；第二個因 `modulesOf()` 沒有 `editor.js` 而紅。

3. Write the minimal implementation. In `lib/station.js`, replace the comment and `PAGE` line (:1483-1488) with:

   ```js
   // The page write() leaves for file:// (docs/03-decisions/2026-11-17-station-react-cutover.md): station v2's
   // built files as `npm --prefix station-ui run build` left them under assets/station-v2/. index.html
   // names app.js and app.css by relative path, and app.js loads editor.js, review.js and review.css from
   // beside itself on demand (station-ui/src/lib/lazy.ts; station-114), so the copy opens beside all of them.
   // editor.js has no editor.css: CodeMirror inserts its own styles. The list matches scripts/station.js
   // STATIC_V2 but for that name. The focus shell went with the old page: scripts/station.js answers
   // /f/<id>/<tab> with a redirect to the v2 session page.
   const V2 = path.join(__dirname, '..', 'assets', 'station-v2');
   const PAGE = ['index.html', 'app.js', 'app.css', 'editor.js', 'review.js', 'review.css'];
   ```

4. In `lib/station.js`, in `write()`'s `emit`, replace the comment above it and the copied-file list (:1549-1565) with:

   ```js
       // The copied files are compared before they are written, so a prompt that changed nothing
       // rewrites the data and nothing else. `hooks/inject.js` calls this on every prompt.
       const emit = (into) => {
           fs.mkdirSync(path.join(into, 'station'), { recursive: true });
           const same = (file, text) => {
               try {
                   return fs.readFileSync(file, 'utf8') === text;
               } catch (e) {
                   return false;
               }
           };
           for (const [name, text] of [
               ['index.html', html],
               ...PAGE.slice(1).map((n) => [n, fs.readFileSync(path.join(V2, n), 'utf8')]),
               ['station/flows.json', flowsText()],
           ]) {
   ```

   迴圈本體（`const at = path.join(into, name);` 起）不動。

5. In `lib/station.js`, in `write()`, replace the `ensureIgnored` line (:1591) with:

   ```js
               registry.ensureIgnored(root, [...PAGE, 'station/']);
   ```

   `modulesOf()` 與 `EMITTED` 的程式碼不動：兩者都 `PAGE.map` / `...PAGE`，自動多出三個名字。

6. Run it and watch it pass:

   ```
   node --test tests/station-static-copy.test.js
   ```

7. In `tests/serve-fingerprint.test.js`, the header comment (:2) becomes:

   ```js
   // station-55, station-97 after the station-react cutover: diskFingerprint watches station v2's six
   ```

   In `tests/serve-fingerprint.test.js`, the `V2` line (:14) becomes:

   ```js
   const V2 = ['index.html', 'app.js', 'app.css', 'editor.js', 'review.js', 'review.css'];
   ```

   In `tests/serve-fingerprint.test.js`, the test name line (:25) becomes:

   ```js
   test('modulesOf names the six v2 files under assets/station/, whatever it is handed', () => {
   ```

   其餘不動。再跑：

   ```
   node --test tests/serve-fingerprint.test.js tests/station.test.js
   ```

   兩個都要綠；`tests/station.test.js:602-611` 比對的 `EMITTED` 與實際寫出的檔會一起多三個名字。

8. Commit, then close the TODO:

   ```
   git add tests/station-static-copy.test.js lib/station.js tests/serve-fingerprint.test.js .fankeel/.gitignore
   git commit -m "fix: station 靜態頁複製並雜湊 editor.js、review.js、review.css（station-114）"
   node F:/ymlab/fankeel-dist/scripts/todo.js done station-114
   ```

## Coverage

| promise | task |
|---|---|
| station-112 上傳與配對路由｜沒擋跨站 — scripts/station.js:1319 `/phone/upload` 只查 nonce，沒呼叫 foreign() — do now | Task 1 |
| station-114 station 靜態頁｜少複製檔 — lib/station.js:1488 只複製三個檔，scripts/station.js:96 卻列七個 — do now | Task 3 |
| remote-1 手機寫 profile｜無鍵白名單 — lib/remote.js:31 沒有限制手機能寫哪些設定鍵 — do now | Task 2 |
