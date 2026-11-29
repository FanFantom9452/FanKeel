---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）G probe-attach Implementation Plan

**Goal:** a11y 探針不再把 modal 背後（aria-hidden／inert）與 disabled 的控制項算成 focus 與點擊目標；`POST /phone/attach` 從 station、peer 轉送白名單、文件與測試裡拿掉。
**Architecture:** Task 1 只改 `collect()` 裡 `els` 的篩選——focus 清單（:88）和點擊目標（:99）都讀 `els`，一處改兩處好；fixture 測試過了以後再用真的 render 探針跑 m-ask、m-scope、m-drawer 三格對 render-11 的完成條件。Task 2 把 `PHONE_ACT` 的 `attach` 分支刪掉、`FORWARD.POST` 拿掉那一項，`/phone/say` 本來就會先接上（`lib/phone.js:71`），所以手機不缺任何步驟；station.md 的 `scripts/station.js:<行>` 引用因刪掉 5 行而整批往前移 5。
**Tech Stack:** Node `>=22.13`（package.json `engines`），`node:test`，Chromium 系瀏覽器經 `scripts/render.js --a11y`（`lib/browser.js` 的 `findBrowser`）。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md) §8、§9
**Planned at:** bb829ffeb

## Global Constraints

- CommonJS，檔頭 `'use strict';`，四格空白縮排，單引號——照 `lib/probes/a11y.js`、`lib/peers.js`、`scripts/station.js` 現有寫法。
- 不加任何依賴；測試只用 `node:test`、`node:assert/strict` 與 `tests/tmp.js`。
- 測試指令（package.json `test`）：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`；實作者只跑自己的測試檔。
- 要開瀏覽器的測試名字結尾帶 `@slow`，並以 `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }` 跳過（`tests/render-a11y.test.js:46` 的寫法）。
- 探針門檻不動：`TAP = 44`、`GAP = 8`、`SLACK = 1`（`lib/probes/a11y.js:11-13`）。
- `collect()` 會被 `collect.toString()` 送進頁面跑（`lib/probes/a11y.js:114`），所以它用到的 helper 必須寫在 `collect()` 裡面，不能引用模組層的名字。
- `tests/station-doc.test.js:31-35` 要求 `scripts/station.js` 裡每個 `url.pathname === '<route>'` 都出現在 station.md；`PHONE_ACT` 是 regex，不在此列，但 `/phone/detach`、`/phone/say` 的文字要留著（`tests/station-phone.test.js` 最後一案也斷言）。
- `docs/90-agent/todo/*.md` 只用 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>` 關，不手改（index 開頭）。
- 瀏覽器一律 `FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe"`（完整路徑）。
- 一次性腳本與輸出放 `F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/`，不 commit。

## Risks

- `scripts/station.js` 刪掉 5 行後，所有引用 `scripts/station.js:<行>`（行號 > 1410）的文件都會差 5 行——Task 2——Task 2 在 owned 的 station.md 一次平移並用 `scripts/cite-check.js` 比對前後；不在本組的 `docs/90-agent/reference/profile-keys.md:31` 由 Task 3 改，另寫在 notes 檔交給 session。
- H 組也可能動 `scripts/station.js`（index 共用介面那一列）——Task 2——H 排在 G 之後，Task 2 動手前先確認 `scripts/station.js:1396-1410` 仍是下面引的那 15 行舊文字，不是就照實際行號重算平移量。
- 這台機器沒有 Chromium 時 `@slow` 的 a11y 測試會被 skip，看起來像通過——Task 1——跑測試前先設 `FANKEEL_BROWSER` 為 Chrome 的完整路徑；輸出裡這一案必須是 `ok`，不是 `# SKIP`。
- disabled 按鈕與 modal 背後的文字仍走 :87 的 `default` 對比檢查（和改之前一樣）——Task 1——fixture 測試只斷言 focus-visible、tap-target、tap-spacing 三種；真探針那一步若在 modal 外留下 contrast finding，照實回報、不關 render-11，由 session 決定要不要另開 TODO。
- 真探針那一步要兩個 fixture station（28889、28890）在跑；瀏覽器或 fixture 起不來時不能假裝通過——Task 1——腳本在 `index.json` 缺格或 `ok: false` 時印 `render-11 cells: not measured` 並以非 0 結束，render-11 不關，照實回報。

## Task 1: a11y 探針略過 aria-hidden、inert 子樹與 disabled 控制項

**Files:**
- Modify: `lib/probes/a11y.js` — `collect()` 裡 `els` 的篩選多排除 aria-hidden／inert 子樹與 `:disabled`
- Read: `tests/render-a11y.test.js` — `cells()` 與 `@slow` 測試跑 `scripts/render.js --a11y` 的寫法
- Read: `lib/browser.js` — `findBrowser()`
- Read: `scripts/render.js` — `--config <render.json>`、`--out`、`--a11y`；`index.json` 是 `{ config, size, cells }`，每格 `{ role, page, html, ok, a11y }`（:325-339）
- Read: `.fankeel/render.json` — `m-ask`（28890）、`m-scope`、`m-drawer`（28889）三列與 `roles`
- Read: `tests/fixtures/mobile-station.js`、`tests/fixtures/focus-station.js` — 預設埠 28889、28890
- Read: `.fankeel/build/task-20261124T130719/scratch/g-a11y.js` — 第 5 步寫出的一次性腳本，不 commit
- Test: `tests/render-a11y-hidden.test.js`

**Interfaces:**
- Consumes: none
- Produces: none（`lib/probes/a11y.js` 的 exports `{ key, flag, run, classify, ratio }` 不變）

**Dispatch:** implementer, sonnet

1. Write the failing test. 新檔 `tests/render-a11y-hidden.test.js`：

   In `tests/render-a11y-hidden.test.js`, the whole file:

   ```js
   'use strict';
   // render-11: a Radix modal sets aria-hidden (or inert) on everything behind it, and a
   // disabled control takes neither focus nor a tap. The probe counted them anyway, so m-ask,
   // m-scope and m-drawer always carried focus-visible and tap findings that were not real.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const { findBrowser } = require('../lib/browser.js');
   const tmp = require('./tmp.js');

   // No outline, no change on focus, 20x20: a focus-visible and a tap-target error wherever it is counted.
   const BAD = 'style="outline:none;border:0;background:#eee;color:#000;width:20px;height:20px"';

   function a11yOf(html) {
       const dir = tmp('fankeel-a11y-hidden-');
       const page = path.join(dir, 'p.html');
       fs.writeFileSync(page, '<!doctype html><meta charset="utf-8">' + html);
       const cfg = path.join(dir, 'render.json');
       fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
       const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
       assert.equal(r.status, 0, r.stderr + r.stdout);
       return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0].a11y;
   }

   test('controls under aria-hidden or inert, and disabled ones, are no focus or tap target; the open dialog\'s still are @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
       const got = a11yOf('<body style="margin:0">'
           + '<div aria-hidden="true"><button id="behind" ' + BAD + '>a</button></div>'
           + '<div inert><button id="frozen" ' + BAD + '>b</button></div>'
           + '<button id="off" disabled ' + BAD + '>c</button>'
           + '<div role="dialog"><button id="inside" ' + BAD + '>d</button></div>'
           + '</body>');
       const named = (id) => got.errors
           .filter((e) => /^(focus-visible|tap-target|tap-spacing)$/.test(e.check) && e.sel.split('|').includes('button#' + id))
           .map((e) => e.check)
           .sort();
       for (const id of ['behind', 'frozen', 'off']) assert.deepEqual(named(id), [], id + ': ' + got.findings.join('; '));
       assert.deepEqual(named('inside'), ['focus-visible', 'tap-target'], got.findings.join('; '));
   });
   ```

2. Run it and watch it fail（`behind`、`frozen`、`off` 三個都還有 `focus-visible` 與 `tap-target`）：

   ```sh
   cd F:/ymlab/fankeel && FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node --test --test-timeout=300000 tests/render-a11y-hidden.test.js
   ```

   輸出必須是 `not ok`，不是 `# SKIP`；若是 SKIP，`FANKEEL_BROWSER` 指的路徑不對，先修好再往下。

3. Write the minimal implementation. In `lib/probes/a11y.js`, inside `collect()`, replace the line `const els = Array.from(document.querySelectorAll(FOCUSABLE)).filter(visible);` (:72) with:

   ```js
       // render-11: a modal sets aria-hidden or inert on everything behind it, and a disabled
       // control takes no focus or tap; the focus list (below) and the targets (:99) both read els.
       const outOfReach = (e) => e.matches(':disabled') || e.closest('[aria-hidden="true"],[inert]') !== null;
       const els = Array.from(document.querySelectorAll(FOCUSABLE)).filter((e) => visible(e) && !outOfReach(e));
   ```

   In `lib/probes/a11y.js`, after the header comment's last line `// never counted as passing.` (:10), add one line:

   ```js
   // A control under aria-hidden="true" or inert, or one that is :disabled, is not a focus or tap target (render-11).
   ```

4. Run it and watch it pass, then the old a11y tests beside it:

   ```sh
   cd F:/ymlab/fankeel && FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node --test --test-timeout=300000 tests/render-a11y-hidden.test.js tests/render-a11y.test.js
   ```

5. Run the real probe on m-ask, m-scope and m-drawer（render-11 完成條件：三格的 a11y 只剩 modal 內部的 finding）。這一步寫出一次性腳本 `g-a11y.js`：它從 `.fankeel/render.json` 挑出那三列寫成 scratch 的 render.json，跑 `scripts/render.js --config <它> --out <scratch>/g-a11y --a11y`，再拿每格動作跑完後的 DOM（`<page>.html`，modal 開著）判斷每個 finding 的元素是不是在第一個 `role="dialog"` 之後（Radix 把 dialog portal 到 body 尾端，所以它之後的就是 modal 內）。

```sh
cd F:/ymlab/fankeel
mkdir -p .fankeel/build/task-20261124T130719/scratch/g-a11y
cat > .fankeel/build/task-20261124T130719/scratch/g-a11y.js <<'JS'
'use strict';
// render-11 done check, not committed: the real --a11y probe on m-ask, m-scope, m-drawer.
// Every element finding left must sit inside the open dialog of that cell's DOM dump.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const dir = path.resolve('.fankeel/build/task-20261124T130719/scratch/g-a11y');
const verdict = path.join(dir, 'verdict.txt');
fs.writeFileSync(verdict, 'not measured\n');
const base = JSON.parse(fs.readFileSync('.fankeel/render.json', 'utf8'));
const want = ['m-ask', 'm-scope', 'm-drawer'];
const pages = base.pages.filter((p) => want.includes(p.name));
if (pages.length !== want.length) throw new Error('.fankeel/render.json lacks one of ' + want.join(', '));
const cfg = path.join(dir, 'render.json');
fs.writeFileSync(cfg, JSON.stringify({ pages, roles: base.roles }, null, 2));
const r = spawnSync(process.execPath, ['scripts/render.js', '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 600000 });
process.stdout.write(r.stdout || '');
process.stderr.write(r.stderr || '');
const indexFile = path.join(dir, 'index.json');
if (!fs.existsSync(indexFile)) { console.log('render-11 cells: not measured (no index.json, render exit ' + r.status + ')'); process.exit(2); }
const cells = JSON.parse(fs.readFileSync(indexFile, 'utf8')).cells;
let bad = 0;
let missing = 0;
for (const name of want) {
    const c = cells.find((x) => x.page === name);
    if (!c || !c.ok || !c.a11y) { missing += 1; console.log(name + ': not measured — ' + (c ? c.error || 'no a11y' : 'no cell')); continue; }
    const html = fs.readFileSync(path.resolve(c.html), 'utf8');
    const start = html.indexOf('role="dialog"');
    if (start < 0) { missing += 1; console.log(name + ': no role="dialog" in ' + c.html + ' — the modal never opened'); continue; }
    const where = (s) => {
        const m = /^[a-z0-9-]+(?:#([^.]+))?(?:\.(.+))?$/.exec(s);
        const needle = m && m[1] ? 'id="' + m[1] + '"' : m && m[2] ? 'class="' + m[2] : null;
        if (!needle) return 'unknown';
        const at = [];
        for (let i = html.indexOf(needle); i >= 0; i = html.indexOf(needle, i + 1)) {
            const next = html[i + needle.length];
            if (needle.startsWith('id=') || next === '"' || next === ' ') at.push(i);
        }
        if (!at.length) return 'unknown';
        return at.every((i) => i > start) ? 'inside' : 'outside';
    };
    for (const e of c.a11y.errors) {
        if (e.sel === 'page') { console.log(name + '  page     ' + e.check + ': ' + e.detail); continue; }
        const parts = e.sel.split('|').map(where);
        const place = parts.includes('outside') ? 'outside' : parts.includes('unknown') ? 'unknown' : 'inside';
        if (place !== 'inside') bad += 1;
        console.log(name + '  ' + place.padEnd(8) + ' ' + e.check + ' ' + e.sel + ': ' + e.detail);
    }
}
const out = missing ? 'not measured' : bad ? 'outside ' + bad : 'clean';
fs.writeFileSync(verdict, out + '\n');
console.log('render-11 cells: ' + out);
process.exit(out === 'clean' ? 0 : 1);
JS
node tests/fixtures/mobile-station.js > .fankeel/build/task-20261124T130719/scratch/g-a11y/mobile-station.log 2>&1 &
MOBILE=$!
node tests/fixtures/focus-station.js > .fankeel/build/task-20261124T130719/scratch/g-a11y/focus-station.log 2>&1 &
FOCUS=$!
FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node .fankeel/build/task-20261124T130719/scratch/g-a11y.js
STATUS=$?
kill $MOBILE $FOCUS
echo "g-a11y exit $STATUS"
```

   讀輸出：
   - 最後一行 `render-11 cells: clean`：三格的元素 finding 全在 modal 內，往第 6 步關 render-11。`page` 開頭的列（reflow、reduced-motion）是整頁的，不屬 modal 前後，照列在回報裡，不擋。
   - `render-11 cells: outside <n>`：列出的 `outside`／`unknown` 那幾列逐條到該格的 `<page>.html` 確認；`unknown`（沒有 id 或 class 的元素）人工確認在 dialog 內的，在回報裡寫明是哪一條、怎麼確認的；任何一條確定在 modal 外，就照實回報那幾列，**不關 render-11**。
   - `render-11 cells: not measured`（瀏覽器開不了、fixture 沒起來、格子失敗、modal 沒打開）：回報這一行和 `g-a11y/*.log` 的錯誤，**不關 render-11**。

6. Commit; close render-11 only when step 5 wrote `clean`:

   ```sh
   cd F:/ymlab/fankeel
   git add lib/probes/a11y.js tests/render-a11y-hidden.test.js
   git commit -m "fix(render): a11y probe skips aria-hidden, inert and disabled controls"
   if grep -qx clean .fankeel/build/task-20261124T130719/scratch/g-a11y/verdict.txt; then node F:/ymlab/fankeel/scripts/todo.js done render-11 --sha "$(git rev-parse --short HEAD)"; else echo "render-11 stays open: $(cat .fankeel/build/task-20261124T130719/scratch/g-a11y/verdict.txt)"; fi
   ```

## Task 2: 拿掉沒人呼叫的 `/phone/attach`

**Files:**
- Modify: `scripts/station.js:1396-1410` — `PHONE_ACT` 只剩 `detach|say`，刪掉 `attach` 分支（:1406-1410），註解改兩個動作
- Modify: `lib/peers.js` — `FORWARD.POST` 拿掉 `'/phone/attach'`（:175）
- Modify: `docs/90-agent/reference/station.md` — :1102、:1155-1156、:1177 拿掉 attach，`scripts/station.js:<行>` 行號 > 1410 的引用減 5
- Read: `lib/phone.js` — `say()`（:71）在沒接上時先 `attach()`，`isAttached()`
- Read: `scripts/cite-check.js` — 用法 `cite-check.js [--root <repo>] <file>`
- Test: `tests/station-phone.test.js`

**Interfaces:**
- Consumes: none
- Produces: `scripts/station.js` 不再有 `/phone/attach`（index 共用介面：G 只拿掉這段，H 之後再讀改完的檔）；`POST /phone/attach` 落到 handler 尾端的 `fail(404, 'not here')`（`scripts/station.js:1645`，改後 :1640）

**Dispatch:** implementer, sonnet

1. Write the failing test. In `tests/station-phone.test.js`:

   a. 檔頭註解（:2-5）改成：

   ```js
   // The phone's routes on the station (docs/99-archive/2026-10-22-mobile-session-design.md
   // §4): one session's conversation at /station/phone.json and the phone's two
   // actions, /phone/detach and /phone/say, behind a paired device's cookie like /answer.
   // say attaches the session itself (lib/phone.js say), so there is no attach route (station-116).
   // `tailscaleRun` is faked: no test runs the real tailscale.
   ```

   b. In `tests/station-phone.test.js`, below the line that requires lib/phone.js, add:

   ```js
   const peers = require('../lib/peers.js');
   ```

   c. In `tests/station-phone.test.js`, the first test (:75) through its fourth assertion becomes the lines below; say is now the first action, and from the inbox.json assertion (:85) on the test is unchanged:

   ```js
   test('a paired phone says without attaching first, is refused a second message, and detaches', async () => {
       const f = fixture();
       const s = await start(f, fakeTailscale());
       const as = (cookie) => Object.assign({ cookie }, TAILNET);
       const body = (o) => form(Object.assign({ root: f.r1, id: SID }, o));
       try {
           assert.equal((await request(s.url + 'phone/say', { headers: TAILNET, body: body({ text: 'x' }) })).status, 401);
           const first = await request(s.url + 'phone/say', { headers: as(f.cookie), body: body({ text: '跑吧' }) });
           assert.equal(first.status, 201);
           assert.equal(first.text, 'attached; waiting for the turn to end\n');
           assert.equal(fs.existsSync(path.join(phone.dirOf(f.r1, SID), 'attach.json')), true);
   ```

   d. In `tests/station-phone.test.js`, the test that says attach refuses a session that is not running (:122-136) is replaced whole by these two:

   ```js
   test('say refuses a session that is not running, and attaches nothing', async () => {
       const f = fixture();
       // A registry row with no Claude Code process behind it: on the station, not live.
       const idle = 'ffffffff-9999-4999-8999-000000000002';
       registry.writeSession(f.r1, idle, { task: 't2', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
           started: '2026-10-22T08:00:00.000Z', updated: new Date().toISOString(), configDir: f.cfg });
       const s = await start(f, fakeTailscale());
       try {
           const r = await request(s.url + 'phone/say', { headers: Object.assign({ cookie: f.cookie }, TAILNET), body: form({ root: f.r1, id: idle, text: 'x' }) });
           assert.equal(r.status, 409);
           assert.match(r.text, /no live session to send the reply to/);
           assert.equal(phone.isAttached(f.r1, idle), false);
       } finally {
           s.close();
       }
   });

   test('POST /phone/attach is gone: 404 on this station, and not passed on to another computer', async () => {
       const f = fixture();
       const s = await start(f, fakeTailscale());
       try {
           const r = await request(s.url + 'phone/attach', { headers: Object.assign({ cookie: f.cookie }, TAILNET), body: form({ root: f.r1, id: SID }) });
           assert.equal(r.status, 404);
           assert.equal(phone.isAttached(f.r1, SID), false);
       } finally {
           s.close();
       }
       const sent = [];
       const fwd = await peers.forward(f.cfg, 'nobody', 'POST', '/phone/attach', {}, Buffer.alloc(0), async (o) => { sent.push(o); return { status: 201, body: '' }; });
       assert.equal(fwd.status, 404);
       assert.match(fwd.body, /not passed on to another computer/);
       assert.equal(sent.length, 0);
   });
   ```

   e. `say refuses empty text and text over SAY_MAX with 400` 案裡，刪掉 `assert.equal((await request(s.url + 'phone/attach', { headers, body: form({ root: f.r1, id: SID }) })).status, 201);` 這一行（:144）；其餘不動——`phone.say` 先檢查空白與長度再 attach（`lib/phone.js:74-78`）。

   f. 最後一案（:255-261）換成：

   ```js
   test('the phone routes are device routes, and the reference names them and no /phone/attach', () => {
       assert.equal(remote.policy('POST', '/phone/say'), 'device');
       assert.equal(remote.policy('GET', '/station/phone.json'), 'device');
       const ref = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'station.md'), 'utf8');
       for (const route of ['/station/phone.json', '/phone/detach', '/phone/say', '/phone/upload']) assert.ok(ref.includes(route), route);
       assert.equal(ref.includes('/phone/attach'), false);
   });
   ```

2. Run it and watch it fail（`POST /phone/attach is gone` 拿到 201 與 forward 的 201；最後一案 station.md 仍有 `/phone/attach`）：

   ```sh
   cd F:/ymlab/fankeel && node --test --test-timeout=300000 tests/station-phone.test.js
   ```

3. Write the minimal implementation.

   先記下 station.md 引用的基準（改之前跑，存下 `do not` 的數字）：

   ```sh
   cd F:/ymlab/fankeel && node scripts/cite-check.js docs/90-agent/reference/station.md | head -1
   ```

   a. In `scripts/station.js`, replace exactly these 15 lines (:1396-1410, the comment through the closing `}` of the attach branch):

   ```js
           // The phone's three actions on a session (2026-10-22-mobile-session-design.md §4),
           // under the same device policy as /answer.
           const PHONE_ACT = /^\/phone\/(attach|detach|say)$/.exec(url.pathname);
           if (req.method === 'POST' && PHONE_ACT) {
               const got = await formAndRegistry();
               if (!got) return;
               const { form, reg } = got;
               const id = form.get('id') || '';
               const row = reg && reg.sessions.find((s) => s.sessionId === id);
               if (!row) return fail(404, 'no such session on this station');
               if (PHONE_ACT[1] === 'attach') {
                   if (row.state !== 'live') return fail(409, 'that session is not running');
                   phone.attach(reg.root, id, device ? device.name : 'this machine', Date.now());
                   return send(201, 'text/plain; charset=utf-8', 'attached\n');
               }
   ```

   In `scripts/station.js`, with these 10 lines; the next line, `if (PHONE_ACT[1] === 'detach') {` (now :1411, after the edit :1406), stays as it is and is not part of either block:

   ```js
           // The phone's two actions on a session (2026-10-22-mobile-session-design.md §4), under the
           // same device policy as /answer; say attaches the session itself, so there is no attach (station-116).
           const PHONE_ACT = /^\/phone\/(detach|say)$/.exec(url.pathname);
           if (req.method === 'POST' && PHONE_ACT) {
               const got = await formAndRegistry();
               if (!got) return;
               const { form, reg } = got;
               const id = form.get('id') || '';
               const row = reg && reg.sessions.find((s) => s.sessionId === id);
               if (!row) return fail(404, 'no such session on this station');
   ```

   b. In `lib/peers.js`, replace the line at :175:

   ```js
       POST: new Set(['/answer', '/phone/attach', '/phone/detach', '/phone/say', '/phone/upload', '/station/stop']),
   ```

   In `lib/peers.js`, with:

   ```js
       POST: new Set(['/answer', '/phone/detach', '/phone/say', '/phone/upload', '/station/stop']),
   ```

   c. In `docs/90-agent/reference/station.md`, replace the whole line at :1102:

   ```md
   `/phone/attach`, `/phone/detach` and `/phone/say` from a paired phone carry no nonce, and from loopback they need it as before.
   ```

   In `docs/90-agent/reference/station.md`, with:

   ```md
   `/phone/detach` and `/phone/say` from a paired phone carry no nonce, and from loopback they need it as before.
   ```

   d. In `docs/90-agent/reference/station.md`, replace the whole line :1155 and the first 19 characters of :1156 — this exact span, the line break after `that` included, ending at the space after `(409);`:

   ```md
   The phone acts on a session with `POST /phone/attach`, `POST /phone/detach` and `POST /phone/say` (`root`, `id`, and `text` for say): all three answer 404 for a root or id not on this station; attach refuses a session that
   is not live (409); 
   ```

   In `docs/90-agent/reference/station.md`, with this line and its line break, so that :1156 then begins `` say refuses empty text or text over `SAY_MAX` `` and the line count stays the same:

   ```md
   The phone acts on a session with `POST /phone/detach` and `POST /phone/say` (`root`, `id`, and `text` for say): both answer 404 for a root or id not on this station;
   ```

   e. In `docs/90-agent/reference/station.md` :1177, replace only this span (the rest of the line, before and after, is untouched):

   ```md
   `POST /answer`, `/phone/attach`, `/phone/detach`,
   ```

   In `docs/90-agent/reference/station.md`, with:

   ```md
   `POST /answer`, `/phone/detach`,
   ```

   f. 把 station.md 裡 `scripts/station.js:<行>` 行號大於 1410 的引用都減 5（刪掉的正是 :1406-1410；:1399 的 `PHONE_ACT` 引用不動），再比對 cite-check，最後在 station-116 完成條件列的目錄裡 grep：

   ```sh
   cd F:/ymlab/fankeel
   node -e "const fs=require('fs');const f='docs/90-agent/reference/station.md';fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/scripts\/station\.js:(\d+)/g,(m,n)=>Number(n)>1410?'scripts/station.js:'+(Number(n)-5):m))"
   node scripts/cite-check.js docs/90-agent/reference/station.md | head -1
   git grep -n "phone/attach" -- scripts lib station-ui tests docs ':!docs/90-agent/plans' ':!docs/90-agent/records' ':!docs/90-agent/judgements' ':!docs/99-archive'
   ```

   cite-check 的 `do not` 數字不得比基準多。`git grep` 只該剩下面這些，多一條就是漏改：
   - `tests/station-phone.test.js`：`POST /phone/attach is gone` 那一案的測試名、`s.url + 'phone/attach'` 的請求、`peers.forward(... '/phone/attach' ...)`（斷言 404 與不轉送），以及最後一案的測試名與 `ref.includes('/phone/attach')`（斷言文件不含）——共 5 行，都是 G 自己斷言 404／不存在的字串。
   - `station-ui/src/components/MobileSession.test.tsx:149` 的註解——屬 H 組，H 的計畫會被告知去改，這裡不動。
   - `station-ui/src/components/MobileSession.test.tsx:343` 的 `expect(hits.some((h) => h.url.includes('/phone/attach'))).toBe(false)`——斷言頁面不呼叫它，是「不存在」的斷言，留著。
   - `docs/90-agent/todo/station-116.md` 的 :3、:4、:9、:10——這張 TODO 本身，第 5 步 `todo.js done` 關掉後就是歷史紀錄。

   `docs/90-agent/plans`、`records`、`judgements` 與 `docs/99-archive` 底下的都是歷史，不改。

4. Run it and watch it pass, then the doc test beside it:

   ```sh
   cd F:/ymlab/fankeel && node --test --test-timeout=300000 tests/station-phone.test.js tests/station-doc.test.js
   ```

5. Commit, then close the TODO with that commit's sha:

   ```sh
   cd F:/ymlab/fankeel
   git add scripts/station.js lib/peers.js docs/90-agent/reference/station.md tests/station-phone.test.js
   git commit -m "fix(station): drop /phone/attach, which nothing calls; say attaches itself"
   node F:/ymlab/fankeel/scripts/todo.js done station-116 --sha "$(git rev-parse --short HEAD)"
   ```

## Task 3: profile-keys.md 的 station.hide 引用改到刪行後的行號

**Files:**
- Modify: `docs/90-agent/reference/profile-keys.md`（`station.hide` 那列，現在 :31）— `scripts/station.js:1671` 改成 Task 2 刪行後 `station.hide` 所在的行（現在 :1853，刪 5 行後 :1848）
- Read: `.fankeel/build/task-20261124T130719/scratch/g-hide.js` — 第 1 步寫出的一次性腳本，不 commit

**Interfaces:** none

**Dispatch:** in-session — 一行文件引用，Task 2 commit 後才知道確切行號

1. Task 2 commit 之後，先記下 profile-keys.md 引用的基準，再用這一步寫出的一次性腳本找出 `station.hide` 現在的行號，把 profile-keys.md 那一列的舊行號換掉：

```sh
cd F:/ymlab/fankeel
node scripts/cite-check.js docs/90-agent/reference/profile-keys.md | head -1
cat > .fankeel/build/task-20261124T130719/scratch/g-hide.js <<'JS'
const fs = require('fs');
const n = fs.readFileSync('scripts/station.js', 'utf8').split('\n').findIndex((l) => l.includes("values['station.hide']")) + 1;
if (!n) throw new Error('station.hide not found');
const f = 'docs/90-agent/reference/profile-keys.md';
const out = fs.readFileSync(f, 'utf8').split('\n').map((l) => l.startsWith('| ' + '\x60station.hide\x60') ? l.replace(/scripts\/station\.js:\d+/, 'scripts/station.js:' + n) : l).join('\n');
fs.writeFileSync(f, out);
console.log('station.hide at', n);
JS
node .fankeel/build/task-20261124T130719/scratch/g-hide.js
grep -n "station.hide" docs/90-agent/reference/profile-keys.md
node scripts/cite-check.js docs/90-agent/reference/profile-keys.md | head -1
```

   預期印 `station.hide at 1848`（A1 若已在表裡多插一列，行號仍取自 station.js，不受影響）。
   印出的那一行要寫 `scripts/station.js:<n>`；cite-check 的 `do not` 數字不得比基準多。

2. Commit：

   ```sh
   cd F:/ymlab/fankeel
   git add docs/90-agent/reference/profile-keys.md
   git commit -m "docs(profile-keys): point station.hide at its line after /phone/attach left"
   ```

## Coverage

| promise | task |
|---|---|
| `lib/probes/a11y.js:53` 的 `FOCUSABLE` 篩選排除 `[aria-hidden="true"]`、`[inert]` 底下的元素，以及 `:disabled`。:99 的點擊目標用同一份清單，所以一起修好。 | Task 1 |
| 驗收：`tests/render-a11y.test.js` 的 fixture 裡有 aria-hidden、inert、disabled 三種鈕，它們都不出現在 focus 清單和點擊目標裡。 | Task 1（index 把這個 fixture 放在新檔 `tests/render-a11y-hidden.test.js`，並加一顆 dialog 內的鈕證明 modal 內部仍被量） |
| render-11 完成條件：m-ask、m-scope、m-drawer 三格的 a11y 只剩 modal 內部的 finding | Task 1 第 5 步（真探針；量不到或有 modal 外的就不關） |
| 從 `lib/peers.js:175` 的 POST 白名單拿掉這條路由，也從 `scripts/station.js` 的處理（約 :1390）和 station.md 的 :1102、:1155、:1177 拿掉。 | Task 2 |
| 驗收：`tests/station-phone.test.js:82`、`:130`、`:144` 原本斷言回 201，改成斷言回 404，或刪掉這幾案；最後 `git grep phone/attach` 找不到程式碼裡的呼叫。 | Task 2（grep 範圍照 station-116：scripts、lib、station-ui、tests、docs，歷史目錄除外） |
| profile-keys.md:31 的 `scripts/station.js:1671` 早已不指 `station.hide`（實際 :1853），Task 2 刪行後再移 5 行（G notes） | Task 3 |
