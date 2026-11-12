---
status: design-intent
last_verified: 2026-11-13
---

# TODO 全表盤點 11-13 第二輪 Implementation Plan

**Goal:** 做完 survey 標 do now 的三條（bench 停止訊息補測試、照文件核對 worktree land、任務卡鑽入在真瀏覽器可驗），並把過時的使用者地圖補上 `/v2`。
**Architecture:** bench 那行停止訊息搬進 `lib/benchcap.js` 的 `callStop`，讓測試不必叫 claude 就能走到它；worktree land 的兩處落差（先把 main 合進 `fk/<id8>`、整個順序要在 session 還 active 時跑）寫進 land skill 與 development.md，users.md 一起改；render.js 的 `--act` 多一種 `key` 步驟，`.fankeel/render.json` 多兩格，讓 verify 的 render reviewer 在真 Chrome 裡按 Esc、拖曳平移並在 412 寬拍麵包屑。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，無任何依賴；瀏覽器走 DevTools protocol（`scripts/render.js`）。
**Spec:** [../records/task-20261112T224709/survey.md](../records/task-20261112T224709/survey.md)

## Global Constraints

- `node scripts/map.js` 在 HEAD acc9f9bde 印出：2267 markdown files, 5 planned, not built, 551 retired, 566 undeclared。
- 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`。`lib/` 不得 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 每個匯出名都要有 importer，新檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）：`callStop` 由 `scripts/bench.js` 用，`KEYS` 由 `scripts/render.js` 用。
- 不加依賴：根目錄 `package.json` 沒有 `dependencies`，`engines.node` 是 `>=22.13`。
- 檔頭 `'use strict';`，4 格縮排，單引號；測試的暫存目錄一律從 `tests/tmp.js` 拿（`tmp(prefix)`）。
- `.fankeel/render.json` 的最後一格必須是 `v2-answer`（`tests/render-json-cells.test.js:93`）：新格插在 `docs-flow` 那一格後面。
- 實作者只跑自己的測試檔，不跑整套；整套由 parent 在 commit 前跑 `suite.js --fast`。用到瀏覽器的 `@slow` 測試要 `FANKEEL_BROWSER` 設成 Chrome 的完整路徑。
- 改到的文件頁把 frontmatter `last_verified` 改成 `2026-11-13`；`node scripts/docs-check.js` 不得多出新發現。
- TODO 條目不在 build 動：`todo.js done` 要 `--sha`，而修正的 sha 要等 parent commit 之後才有，所以 bench-1 與 station-96 的關閉、land-16 的補註、phone-qr-1 移到 Blocked、七條 Blocked 改蓋 `stamp: 2026-11-13`，都在 land 的收尾 commit 一起做。
- 版本號不在本計畫動（land 時 `scripts/version.js` 處理）。

## Risks

- `scripts/bench.js` 換掉兩行後，`bench.callError` 仍由第 254 行使用，不能刪 — Task 1 — 先 `grep -n "callError" scripts/bench.js` 確認還剩第 254 行那一處。
- 文件裡引用的拒絕字串若與程式不同，讀者會找不到 — Task 2 — 測試同時讀 `scripts/task.js`，斷言 `No active entry for this session` 真的在那裡（`scripts/task.js:1760`）。
- 拖曳的終點若落在某個 stage node 上，mouseup 可能被當成點擊而直接鑽入 — Task 3 — 拖曳只做在桌面格、往右 120px，接著用 `expect` 確認仍在路線層（`.dg-crumb[data-dg-go="top"]` 不存在）才點鑽入；真瀏覽器的結果由 verify 的 render reviewer 判定，本 task 只保證格子的形狀與 `key` 步驟本身在真 Chrome 裡會送出按鍵。

## Task 1: bench 停止訊息搬進 `callStop` 並補測試

**Files:**
- Modify: `lib/benchcap.js` — 加 `callStop(i, total, r)`，匯出它，檔頭註解補一句
- Modify: `scripts/bench.js` — 第 160-161 行換成 `return benchcap.callStop(i, prompts.length, r);`
- Read: `lib/bench.js` — `callError(r)`（第 355-359 行）的三種回傳
- Test: `tests/benchcap-callstop.test.js`

**Interfaces:**
- Consumes: `bench.callError(r: { error?: Error, status: number|null, stderr?: string }) → string|null`（`lib/bench.js:355`）
- Produces: `benchcap.callStop(i: number, total: number, r: object) → string|null`，失敗時是 `'call ' + (i + 1) + ' of ' + total + ': ' + callError(r)`

**Dispatch:** implementer, sonnet — 計畫帶了全部程式；轉錄加測試。

1. Write the failing test.

   新檔 `tests/benchcap-callstop.test.js`：

   ```js
   'use strict';
   // bench-1: the stop line scripts/bench.js writes when one claude call fails,
   // "call N of M: <callError>", lives in lib/benchcap.js's callStop so a test
   // reaches it without a claude. Replacing it with null turns these red.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const benchcap = require('../lib/benchcap.js');

   test('callStop numbers a failed call among the item\'s calls and passes a clean one', () => {
       assert.equal(benchcap.callStop(1, 3, { status: 1, stderr: ' boom \n' }), 'call 2 of 3: claude exited 1: boom');
       assert.equal(benchcap.callStop(0, 2, { error: new Error('ENOENT'), status: null }), 'call 1 of 2: claude did not run: ENOENT');
       assert.equal(benchcap.callStop(0, 2, { status: 0, stderr: 'warn' }), null);
   });

   test('calls stops on the line callStop gives and makes no call after it', () => {
       const results = [{ status: 0 }, { status: 2, stderr: 'x' }, { status: 0 }];
       const made = [];
       const stop = benchcap.calls(3, 10, () => 0, (i) => {
           made.push(i);
           return benchcap.callStop(i, 3, results[i]);
       });
       assert.deepEqual(made, [0, 1]);
       assert.equal(stop, 'call 2 of 3: claude exited 2: x');
   });

   test('scripts/bench.js turns each call\'s result into its stop line through benchcap.callStop', () => {
       const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'bench.js'), 'utf8');
       assert.match(src, /return benchcap\.callStop\(i, prompts\.length, r\);/);
       assert.doesNotMatch(src, /' of ' \+ prompts\.length \+ ': ' \+ failed/);
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/benchcap-callstop.test.js
   ```

   三個測試都紅：`benchcap.callStop is not a function`，第三個是 `return benchcap.callStop` 不在 `scripts/bench.js`。

3. Write the minimal implementation.

   In `lib/benchcap.js`, 第 4-5 行的檔頭註解 `// lib/bench.js's capStop allows; `calls` runs one item's claude calls while` 與 `// CALL_FLOOR or more of that item's own cap is left.` 換成：

   ```js
   // lib/bench.js's capStop allows; `calls` runs one item's claude calls while
   // CALL_FLOOR or more of that item's own cap is left; `callStop` is the line
   // one failed call stops them on.
   ```

   In `lib/benchcap.js`, 在 `calls` 函式的結尾 `}` 之後、`module.exports` 之前加：

   ```js
   // One claude call's stop line: why it did not complete (lib/bench.js
   // callError), numbered among the item's calls; null when it completed.
   function callStop(i, total, r) {
       const failed = bench.callError(r);
       return failed ? 'call ' + (i + 1) + ' of ' + total + ': ' + failed : null;
   }
   ```

   In `lib/benchcap.js`, 最後一行換成：

   ```js
   module.exports = { batch, calls, callStop };
   ```

   In `scripts/bench.js`, 第 160-161 行（`const failed = bench.callError(r);` 與其下 `return failed ? 'call ' + ...`）換成這一行：

   ```js
               return benchcap.callStop(i, prompts.length, r);
   ```

4. Run it and watch it pass.

   ```sh
   node --test tests/benchcap-callstop.test.js tests/benchcap.test.js tests/bench.test.js
   ```

   全綠；`grep -n "callError" scripts/bench.js` 只剩第 254 行附近那一處。

5. Commit: parent 跑 `suite.js --fast` 後提交，subject `test: bench stop line goes through benchcap.callStop`。

## Task 2: worktree land 順序與使用者地圖對齊實際

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — 第 400 行「then `land.js clean`.」之後插兩句；frontmatter `last_verified: 2026-11-13`
- Modify: `docs/01-guide/development.md` — 第 297 行「then `land.js clean`.」之後插同義的兩句；frontmatter `last_verified: 2026-11-13`
- Modify: `docs/02-architecture/users.md` — `## Frame` 兩條改寫、`source_of_truth` 補 `station-ui/package.json` 與 `lib/remote.js`、`last_verified: 2026-11-13`
- Read: `scripts/task.js` — `cmdLand` 第 1760 行的 `No active entry for this session` 拒絕
- Read: `scripts/land.js` — 第 4-8 行，`clean` 在「suite is green on the merged result」之後才跑
- Read: `station-ui/package.json` — `devDependencies` 的 react 19.3.1、vite 8.3.8
- Read: `lib/remote.js` — 第 26-29 行，`/v2` 在 `OPEN_GET`，配對手機沒帶 `?full=1` 會被送去 `/m`
- Test: `tests/worktree-land-order.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 文字全在計畫裡；轉錄加測試。

1. Write the failing test.

   新檔 `tests/worktree-land-order.test.js`：

   ```js
   'use strict';
   // land-16 (patrol 2026-11-13): the two worktree lands of 2026-11-13 each merged
   // main into fk/<id8> first (a15381dfe, 1cc1b6fac), and 605f7e5a's record has no
   // `land` because task.js land refuses an entry that is no longer active. The
   // land skill and the development guide say both. users.md names station v2.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
   const flat = (rel) => read(rel).replace(/\s+/g, ' ');

   test('the refusal the pages quote is the one task.js land prints', () => {
       assert.match(read('scripts/task.js'), /fail\('No active entry for this session under ' \+ root\)/);
   });

   test('land skill: main is merged into fk/<id8> before the worktree suite, and the order runs while the record is active', () => {
       const t = flat('skills/fankeel-land/SKILL.md');
       assert.match(t, /`merge: main into fk\/<id8> before landing`/);
       assert.match(t, /`No active entry for this session`/);
       assert.match(t, /`605f7e5a`/);
       assert.ok(t.indexOf('before landing') < t.indexOf('`land.js merge` merges `fk/<id8>`'), 'the new sentences sit before the merge paragraph');
       assert.match(read('skills/fankeel-land/SKILL.md'), /^last_verified: 2026-11-13$/m);
   });

   test('development guide says the same two things', () => {
       const t = flat('docs/01-guide/development.md');
       assert.match(t, /`merge: main into fk\/<id8> before landing`/);
       assert.match(t, /`No active entry for this session`/);
       assert.match(read('docs/01-guide/development.md'), /^last_verified: 2026-11-13$/m);
   });

   test('users.md names station v2 at /v2 and the versions station-ui/package.json pins', () => {
       const t = flat('docs/02-architecture/users.md');
       const dev = JSON.parse(read('station-ui/package.json')).devDependencies;
       assert.match(t, /`\/v2`/);
       assert.match(t, /`station-ui\/`/);
       assert.ok(t.includes('React ' + dev.react), 'React ' + dev.react);
       assert.ok(t.includes('Vite ' + dev.vite), 'Vite ' + dev.vite);
       assert.match(t, /`assets\/station-v2\/`/);
       assert.match(t, /roles ↔ render\.json: match/);
       assert.match(read('docs/02-architecture/users.md'), /^last_verified: 2026-11-13$/m);
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/worktree-land-order.test.js
   ```

   第一個綠，其餘三個紅。

3. Write the minimal implementation.

   In `skills/fankeel-land/SKILL.md`, frontmatter 的 `last_verified: 2026-11-09` 換成 `last_verified: 2026-11-13`；第 400 行那句以 `then \`npm test\` on main, then \`land.js clean\`.` 結尾，緊接在它之後（同一段、`` `land.js merge` merges `fk/<id8>` `` 之前）插入：

   ```md
   Where main has moved since the task branch forked, merge it into that branch inside the worktree first (`git merge main`, subject `merge: main into fk/<id8> before landing`) and run the suite after that merge, so the green record is on the result `land.js merge` will make; both worktree lands of 2026-11-13 did this (`a15381dfe`, `1cc1b6fac`). Run the whole order while this session's record is still active: `task.js land` refuses an entry that is not (`No active entry for this session`), so a 收工清單 that leaves the merge to the user after the session ended leaves the record with no `land`, and `land.js clean` then has no card to refile. The 2026-11-12 TODO batch (`605f7e5a`) landed that way.
   ```

   In `docs/01-guide/development.md`, frontmatter 的 `last_verified: 2026-11-09` 換成 `last_verified: 2026-11-13`；第 297 行以 `then \`npm test\` from the main checkout, then \`land.js clean\`.` 結尾，緊接在它之後插入：

   ```md
   If `main` has moved since the branch forked, first merge it into the task branch inside the worktree (`git merge main`, subject `merge: main into fk/<id8> before landing`) and run the suite there after that merge, so the green record describes what `land.js merge` will produce. Do all of this while the session's record is still active: `task.js land` stops with `No active entry for this session` on an ended one, so a merge left to the user after the session ended lands with no `land` on the record, and `land.js clean` refiles no card.
   ```

   In `docs/02-architecture/users.md`, frontmatter 改成：

   ```md
   ---
   status: current
   last_verified: 2026-11-13
   source_of_truth: .fankeel/render.json, assets/station/index.html, lib/station.js, scripts/station.js, station-ui/package.json, lib/remote.js
   ---
   ```

   In `docs/02-architecture/users.md`, `## Frame` 底下的兩條（第 13、14 行）換成：

   ```md
   - Framework and components: two fronts. The station's pages are plain HTML, CSS and JavaScript under `assets/station/`, and the root `package.json` has no `dependencies`. Station v2, at `/v2`, is built from `station-ui/` (React 19.3.1, Vite 8.3.8, Tailwind 4.3.5, Radix, cmdk, Sonner and Vaul, all `devDependencies` of `station-ui/package.json`) into `assets/station-v2/` by `npm run build` there; nothing under `station-ui/` ships.
   - Shell: the station page's header (`.mast` in `assets/station/index.html`: brand, crumbs, search, language, appearance, bell), its side nav `aside#nav` and footer; a session's focus page at `/f/<id>/gate` and `/f/<id>/plan` (`focusShell` in `lib/station.js`); the phone page at `/m`; and station v2 at `/v2` (`assets/station-v2/index.html`), which a paired phone reaching it through the tailnet is sent on to `/m` from unless it asks `?full=1` (`lib/remote.js:26-29`).
   ```

4. Run it and watch it pass.

   ```sh
   node --test tests/worktree-land-order.test.js tests/worktree-docs.test.js tests/design-screen-jobs-docs.test.js
   node scripts/docs-check.js
   ```

   全綠；`docs-check.js` 沒有多出新發現。

5. Commit: parent 跑 `suite.js --fast` 後提交，subject `docs: worktree land merges main first and runs while the record is active; users.md names /v2`。

## Task 3: render.js 的 `key` 步驟與鑽入的兩格

**Files:**
- Modify: `lib/act.js` — 檔頭註解第 3 行補 `key`、`KINDS` 加 `key`、新常數 `KEYS`、`parseSteps` 讀 `{ "key": "<name>" }`、匯出 `KEYS`
- Modify: `scripts/render.js` — 第 67 行的 require 多拿 `KEYS`；`mouse` 之後加 `press`；步驟迴圈裡 `shot` 那行之後處理 `key`
- Modify: `.fankeel/render.json` — `docs-flow` 那一格後面插 `docs-flow-drill` 與 `docs-flow-drill-412` 兩格
- Read: `assets/station/diagram.js` — 第 211-223 行麵包屑（`.dg-crumb[data-dg-go="top"]` 只在子圖層出現），第 345-353 行 Esc 在子圖層 `preventDefault` 並回路線層，第 225-236 行鑽入後焦點移到麵包屑
- Read: `tests/render-act.test.js` — 第 75-94 行有瀏覽器的 `@slow` 測試寫法
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/render-act-key.test.js`
- Test: `tests/render-drill-cells.test.js`

**Interfaces:**
- Consumes: `parseSteps(text) → Array<step>`、`findBrowser()`（`scripts/render.js` 匯出）
- Produces: `act.KEYS: { Escape: 27, Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }`；`parseSteps` 的新步驟 `{ kind: 'key', key: string }`

**Dispatch:** implementer, sonnet — 計畫帶了全部程式與兩格 JSON；轉錄加測試。

1. Write the failing test.

   新檔 `tests/render-act-key.test.js`：

   ```js
   'use strict';
   // station-96: an --act step can press a key, so a real browser can check that
   // Esc leaves a drilled-in diagram without closing the docs reader's dialog.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const { parseSteps, KEYS } = require('../lib/act.js');
   const { findBrowser } = require('../scripts/render.js');
   const tmp = require('./tmp.js');

   const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

   test('parseSteps reads a key step and refuses a key it cannot press, naming the step', () => {
       assert.deepEqual(parseSteps('[{"key":"Escape"},{"key":"Enter"}]'), [{ kind: 'key', key: 'Escape' }, { kind: 'key', key: 'Enter' }]);
       assert.equal(KEYS.Escape, 27);
       for (const text of ['[{"key":"Esc"}]', '[{"key":5}]', '[{"key":""}]']) {
           assert.throws(() => parseSteps(text), { message: /^step 1: key is one of Escape, Enter, Tab, ArrowLeft, ArrowUp, ArrowRight, ArrowDown$/ }, text);
       }
       assert.throws(() => parseSteps('[{"key":"Escape","click":"#a"}]'), { message: /^step 1: names more than one of/ });
   });

   test('with a browser, a key step reaches the focused element @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
       const dir = tmp('fankeel-render-key-');
       const page = path.join(dir, 'page.html');
       fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body>'
           + '<input id="k" onkeydown="this.setAttribute(\'data-k\', event.key)">');
       const steps = path.join(dir, 'steps.json');
       fs.writeFileSync(steps, JSON.stringify([{ click: '#k' }, { key: 'Escape' }, { expect: '#k[data-k="Escape"]', within: 2000 }]));
       const out = path.join(dir, 'out');
       const r = spawnSync(process.execPath, [RENDER, page, '--act', steps, '--out', out, '--size', '800,600'], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
       assert.equal(r.status, 0, r.stderr);
       assert.match(fs.readFileSync(path.join(out, 'render.html'), 'utf8'), /data-k="Escape"/);
   });
   ```

   新檔 `tests/render-drill-cells.test.js`：

   ```js
   'use strict';
   // station-96: two cells verify's render reviewer shoots for the diagram drill-in —
   // the desktop one pans, drills into a stage, presses Esc and checks the reader
   // stayed open; the 412 one shows the crumbs at phone width.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { parseTargets } = require('../lib/shots.js');
   const { parseSteps } = require('../lib/act.js');

   const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
   const text = () => fs.readFileSync(FILE, 'utf8');
   const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));
   const kinds = (p) => parseSteps(JSON.stringify(p.act)).map((s) => s.kind + (s.sel ? ' ' + s.sel : s.key ? ' ' + s.key : s.name ? ' ' + s.name : ''));

   test('the desktop drill cell pans, drills in, presses Esc and checks the route came back with the reader still open', () => {
       const byName = pages();
       const base = byName.get('docs-flow');
       const p = byName.get('docs-flow-drill');
       assert.ok(p, 'docs-flow-drill');
       assert.equal(p.url, base.url);
       assert.deepEqual(p.src, base.src);
       assert.equal(p.ready, base.ready);
       assert.equal(p.viewport, undefined);
       const k = kinds(p);
       const at = (step) => { const i = k.indexOf(step); assert.ok(i >= 0, step); return i; };
       const drag = at('drag #dlg-read [data-dg-pan]');
       const panned = at('shot drill-panned');
       const drill = at('click #dlg-read .pele-node[data-drill]');
       const inShot = at('shot drill-in');
       const esc = at('key Escape');
       assert.ok(drag < panned && panned < drill && drill < inShot && inShot < esc, k.join(' | '));
       const after = p.act.slice(esc + 1);
       assert.ok(after.some((s) => s.expect === '#dlg-read .dg-crumb[data-dg-go="top"]' && s.absent === true), 'the crumbs left the stage');
       assert.ok(after.some((s) => s.expect === '#dlg-read[open]'), 'Esc did not close the reader');
   });

   test('the 412 cell drills in and waits for the crumbs, without the pan', () => {
       const p = pages().get('docs-flow-drill-412');
       assert.ok(p, 'docs-flow-drill-412');
       assert.equal(p.viewport, '412,900');
       const k = kinds(p);
       assert.ok(k.includes('click #dlg-read .pele-node[data-drill]'), k.join(' | '));
       assert.ok(p.act.some((s) => s.expect === '#dlg-read .dg-crumb[data-dg-go="top"]' && s.absent !== true), 'the crumbs are waited for');
       assert.ok(!k.some((s) => s.startsWith('drag')), 'no pan at 412');
   });

   test('render.json still parses, and the two cells follow docs-flow', () => {
       const t = parseTargets(text());
       for (const n of ['docs-flow-drill', 'docs-flow-drill-412']) assert.ok(t.pages.has(n), n);
       const names = JSON.parse(text()).pages.map((p) => p.name);
       assert.deepEqual(names.slice(names.indexOf('docs-flow'), names.indexOf('docs-flow') + 3), ['docs-flow', 'docs-flow-drill', 'docs-flow-drill-412']);
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/render-act-key.test.js tests/render-drill-cells.test.js
   ```

   `parseSteps` 以 `names none of` 拒絕 `key`，兩格不存在，全紅。

3. Write the minimal implementation.

   In `lib/act.js`, 第 3 行註解裡的 `click, drag, type, wait, shot, expect` 換成 `click, drag, type, wait, shot, expect, key`（只改這串字，換行不動）。

   In `lib/act.js`, 第 6 行換成下面兩段（`KINDS` 多一個 `key`，`KEYS` 是新常數）：

   ```js
   const KINDS = ['click', 'drag', 'type', 'wait', 'shot', 'expect', 'key'];
   // The keys a `key` step can press, each with the Windows virtual key code
   // Input.dispatchKeyEvent needs before the browser acts on it (a dialog's cancel on Escape).
   const KEYS = { Escape: 27, Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
   ```

   In `lib/act.js`, `parseSteps` 裡 `if (typeof v !== 'string' || !v.trim()) throw new Error(at + kind + ' is a CSS selector');` 那一行之前插入：

   ```js
           if (kind === 'key') {
               if (typeof v !== 'string' || !has(KEYS, v)) throw new Error(at + 'key is one of ' + Object.keys(KEYS).join(', '));
               return { kind, key: v };
           }
   ```

   In `lib/act.js`, 最後一行換成：

   ```js
   module.exports = { parseSteps, expectProbe, expectMet, KEYS };
   ```

   In `scripts/render.js`, 第 67 行換成：

   ```js
   const { parseSteps, expectProbe, expectMet, KEYS } = require('../lib/act.js');
   ```

   In `scripts/render.js`, `const mouse = (cdp, type, x, y, buttons) => ...` 那個宣告（第 431-433 行）結束之後加：

   ```js
   // A `key` step: one key down and up on whatever has focus, as a person pressing it.
   async function press(cdp, key) {
       const code = KEYS[key];
       for (const type of ['keyDown', 'keyUp']) {
           await cdp.send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code });
       }
   }
   ```

   In `scripts/render.js`, 步驟迴圈裡 `if (step.kind === 'shot') { ... continue; }` 那一行（第 500 行）之後加：

   ```js
               if (step.kind === 'key') { await press(cdp, step.key); continue; }
   ```

   In `.fankeel/render.json`, `"name": "docs-flow"` 那一格（第 48 行）之後插入這兩格，`src` 照抄 `docs-flow` 那一格：

   ```json
       { "name": "docs-flow-drill", "url": "http://127.0.0.1:28888/#/docs", "src": ["assets/station/docs-page.js", "assets/station/diagram.js", "assets/station/diagram.css", "assets/station/flows.json", "lib/flows.js", "docs/02-architecture/pipeline.md", "scripts/station.js"], "ready": "#dq", "act": [{ "click": "#dq" }, { "type": "#dq", "text": "flow:route" }, { "expect": "[data-dk-hit=\"0\"]", "within": 5000 }, { "click": "[data-dk-hit=\"0\"]" }, { "expect": "#rd-t", "text": "pipeline.md", "within": 5000 }, { "expect": "#dlg-read [data-block=\"dg-crumbs\"]:not([hidden])", "within": 8000 }, { "drag": "#dlg-read [data-dg-pan]", "by": [120, 0] }, { "wait": 300 }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "absent": true }, { "shot": "drill-panned" }, { "click": "#dlg-read .pele-node[data-drill]" }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "within": 3000 }, { "shot": "drill-in" }, { "key": "Escape" }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "absent": true, "within": 3000 }, { "expect": "#dlg-read[open]" }, { "wait": 300 }] },
       { "name": "docs-flow-drill-412", "url": "http://127.0.0.1:28888/#/docs", "src": ["assets/station/docs-page.js", "assets/station/diagram.js", "assets/station/diagram.css", "assets/station/flows.json", "lib/flows.js", "docs/02-architecture/pipeline.md", "scripts/station.js"], "viewport": "412,900", "ready": "#dq", "act": [{ "click": "#dq" }, { "type": "#dq", "text": "flow:route" }, { "expect": "[data-dk-hit=\"0\"]", "within": 5000 }, { "click": "[data-dk-hit=\"0\"]" }, { "expect": "#rd-t", "text": "pipeline.md", "within": 5000 }, { "expect": "#dlg-read [data-block=\"dg-crumbs\"]:not([hidden])", "within": 8000 }, { "click": "#dlg-read .pele-node[data-drill]" }, { "expect": "#dlg-read .dg-crumb[data-dg-go=\"top\"]", "within": 3000 }, { "wait": 300 }] },
   ```

4. Run it and watch it pass.

   ```sh
   node --test tests/render-act-key.test.js tests/render-drill-cells.test.js tests/render-act.test.js tests/render-json-cells.test.js tests/station-v2-render-json.test.js
   ```

   全綠；`@slow` 那一條要 `FANKEEL_BROWSER` 指到 Chrome 的完整路徑才會跑，沒跑就在回報裡說它被跳過。

5. Commit: parent 跑 `suite.js --fast` 後提交，subject `feat(render): --act key step; drill-in cells for Esc, pan and 412 crumbs`。

## Coverage

| promise | task |
|---|---|
| bench-1 bench 停止訊息沒測試：我打開了 scripts/bench.js:160-161，「call N of M: <callError>」這行停止訊息還在。 | Task 1 |
| land-16 實走一次 worktree land：條件裡的事件已經發生，因為 605f7e5a 這個 worktree 任務在 11-13 已經 land 了 | Task 2 |
| station-96 任務卡與鑽入沒在真瀏覽器看過：assets/station/diagram.js 從 11-10 以來只多了 8ee73a551 與 4743bb429 兩個 commit | Task 3 — 任務卡分頁已由 `s-card` 格在 7099f356c 判定 ship，本 task 補 Esc、平移與 412 麵包屑 |
| users: docs/02-architecture/users.md。它已經過時，因為 Frame 一節寫 package.json 沒有 dependencies，也沒有提到 /v2 | Task 2 |
| phone-qr-1 iPhone 掃配對 QR：條目本文記著程式碼 11-06 已落地 | struck — 只是條目移到 Blocked，不改程式；land 的收尾 commit 做 |
| Blocked 七條（audit-1、build-17、chartroom-1、design-16、foreign-1、security-1、test-19）改蓋今天的日期 | struck — 條目檔的 stamp，land 的收尾 commit 一起做（見 Global Constraints） |
| land-16 的兩個殘留目錄 `.fankeel/worktrees/605f7e5a` 與 `48f63efa` | struck — 不在 git 裡；land 開一條 TODO 追是誰在 worktree 移除後又建了 `48f63efa/.fankeel/build/task-20261112T034555` |
