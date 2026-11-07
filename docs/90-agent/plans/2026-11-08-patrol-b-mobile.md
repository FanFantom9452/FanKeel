---
status: design-intent
last_verified: 2026-11-08
---

# 手機頁：間距、主按鈕、轉發 gate 頁 Implementation Plan

**Goal:** 手機頁 `mobile.css` 的 margin／padding／gap 全是 4 的倍數、每個手機畫面最多一顆實心 `.cta` 且花費數字旁有占比，並讓已配對的手機經 station 開 gate 的 mockup HTML 頁（有樣式、僅檢視）。
**Architecture:** 間距用一次性腳本改檔，再由測試守住；主按鈕與數字脈絡是 `assets/station/mobile.js` 內三處小改；轉發頁是新的純函式模組 `lib/gatepage.js`（路徑解析、連結改寫），`scripts/station.js` 加一條 `GET /station/page/<session>/<root 相對路徑>`，手機端模型（`lib/mobile.js`）把 127.0.0.1 的 build 連結與 mockup 頁改寫成該路由，`mobile.js` 把它畫成連結與按鈕。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，無第三方依賴；`assets/station/mobile.js` 是 ES5 風格 IIFE（`var`、`function`），不是模組。
**Spec:** [../records/task-20261107T175528/survey.md](../records/task-20261107T175528/survey.md)

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`（HEAD cbe611029）、`CONTRIBUTING.md` 與 `package.json` 取出：

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`。
- `lib/*.js` 是純函式、直接被測；「Nothing in `lib/` reaches into `scripts/` or `hooks/`」（CONTRIBUTING.md Core logic 列）。`scripts/*.js` 是 `lib/` 的薄包裝。
- 測試：`node --test`；「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」本計畫新增的 `lib/gatepage.js` 與六個測試檔（`tests/mobile-spacing.test.js`、`tests/mobile-cta-context.test.js`、`tests/gatepage.test.js`、`tests/station-page-route.test.js`、`tests/mobile-gate-page.test.js`、`tests/station-mobile-gate-page.test.js`）都要 `git add`，`lib/gatepage.js` 的每個 export 都要有 importer（Task 3 的測試與 Task 4 的 `scripts/station.js`）。
- `package.json`：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`，`"test:fast"` 另加 `--test-skip-pattern=@slow`；implementer 只跑自己列出的測試檔，不跑整套。
- 無新依賴：`package.json` 沒有 `dependencies`，不得加。
- Hooks 不動：本計畫不碰 `hooks/`（它們任何路徑都 exit `0`）。
- 程式風格照現有檔案：`lib/`、`scripts/`、`tests/` 為 4 空白縮排、單引號、檔頭 `'use strict';`、分號；`assets/station/mobile.js` 維持 ES5（`var`、不用箭頭函式）；`mobile.css` 維持一條規則一行。
- 版本號只能由 `scripts/version.js` 動，不手改；版本與 release 由 controller 在 land 處理，不在本計畫。
- 讀檔上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js`）。`assets/station/mobile.js` 共 2316 行、`scripts/station.js` 共 1648 行，以行範圍標示；`assets/station/mobile.css` 1026 行、`lib/mobile.js` 364 行，整檔可讀。
- 既有釘住的手機頁行為不可翻：`tests/station-mobile-*.test.js`、`tests/mobile-*.test.js` 除本計畫明列要改的兩行外全部維持綠。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案（用法：`todo.js list | new … | done <id> --sha <sha> [--session <id>] [--disposition done] [--record <text> --commits <sha,sha>]`）。

## Risks

- 把 242 條 margin／padding／gap 宣告就近取 4 的倍數（6→8、10→12、14→16、2→4、1→0）會讓版面略微變動；無法靠測試證明「沒有跑版」 — Task 1、Task 7 — Task 1 只能證明數值，跑版由 Task 7 的使用者手機檢查承擔。
- `tests/station-mobile-shell.test.js:159` 與 `tests/station-mobile-shots-css.test.js:12` 逐字釘住 `gap:6px`，改間距會讓它們紅 — Task 1 — 這兩行與 CSS 同一個 commit 改成 `gap:8px`；若別的 mobile 測試也因間距值變紅，implementer 停下回報，不自己改。
- 數 `.cta` 以 `P.screen(...)` 輸出的 HTML 為準，只涵蓋有 `.cta` 的畫面（機器清單 sheet、聊天、配對、離線）；第二顆以後的配對送出鍵改 `ghost` 後，樣式在 Task 1 補的 `.mm-pair .ghost` 規則 — Task 2 — 先寫「兩台未配對機器同時展開」的測試，確認紅了再改。
- 「趨勢或分母」只做分母（占比）：計畫列依該 session 已完成站的合計，完成列依當天各站合計；沒有趨勢資料來源，不新增 — Task 2 — `kind === 'end'` 的列本身就是整個任務的總額，不加占比。
- tune.js 在 `127.0.0.1:<port>` 服務的是 `<dir>` 本身，網址裡沒有 `.fankeel/build/`，station 無從反推目錄；只有網址路徑含 `.fankeel/build/` 的連結能改寫成轉發路由，其餘靠 gate 的 mockup 按鈕（來自 design 報告的 `spec:`） — Task 3、Task 5 — 改寫規則的測試同時釘住「不含 build 路徑就原樣不動」。
- 轉發頁與 station 同源；mockup 內的 script 若執行，就能帶著已配對裝置的 cookie 呼叫 `/answer` — Task 4 — 每個回應帶 `content-security-policy: script-src 'none'`，頁面僅檢視，也因此沒有 tune overlay；測試釘住這個標頭。
- 專案樣式表在 `.fankeel/build/` 之外（例如 `assets/…/site.css`），只放行專案根下不經點開頭目錄與 `node_modules` 的 `.css`；樣式表裡 `@import` 的另一份 `.css` 一樣放行，`url()` 指到 build 外的圖會 404 — Task 3、Task 4 — Task 3 的測試釘住允許與拒絕兩邊，Task 4 的測試走完整條連結：頁面連的每份樣式表（兩份）、`@import` 的一份回 200，`url()` 的圖回 404。
- 未配對的請求，`remote.policy` 對這條路由回 `device`，`scripts/station.js` 對沒有 cookie 的 tailnet 請求回 401（不是 403）；沿用，不改 `lib/remote.js` — Task 4 — 測試釘住 401 與 policy 為 `device`。
- 新路由要不要在 `docs/90-agent/reference/station.md` 開一行：該檔不在本組 files，留給 land／audit — Task 4 — 不改，也不在測試裡宣稱文件已更新。

## Task 1: 手機間距全改成 4 的倍數（design-11）

**Files:**
- Modify: `assets/station/mobile.css` — 242 條 margin／padding／gap 宣告的 px 值就近取 4 的倍數；補 `.mm-pair .ghost`、`.pg-link`、`.gt-links`、`.ov>.ghost` 四條規則
- Modify: `tests/station-mobile-shell.test.js:159` — `gap:6px` 改 `gap:8px`
- Modify: `tests/station-mobile-shots-css.test.js:12` — `gap:6px` 改 `gap:8px`
- Test: `tests/mobile-spacing.test.js`

**Interfaces:**
- Consumes: none
- Produces: `assets/station/mobile.css` 內的 `.mm-pair .ghost` 規則（Task 2 把第二顆以後的配對送出鍵改成 `class="ghost"` 時用）、`.pg-link`、`.gt-links`、`.ov>.ghost`（Task 6 的連結與關卡分頁按鈕用）；之後 `mobile.css` 的每個 margin／padding／gap px 值都是 4 的倍數

**Dispatch:** implementer, sonnet — the plan carries the codemod and the test; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/mobile-spacing.test.js`:

  ```js
  'use strict';

  // design-11: ui-guide rule 8 on the phone page — every margin, padding and gap
  // length in assets/station/mobile.css is a multiple of 4px.
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');

  const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
  const DECL = /(?:^|[;{\s])((?:margin|padding)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?|(?:row-|column-)?gap)\s*:([^;}]*)/gm;

  test('mobile.css: no margin, padding or gap length that is not a multiple of 4px', () => {
      const all = [...CSS.matchAll(DECL)];
      assert.ok(all.length > 200, 'the scan found ' + all.length + ' declarations, it is looking at the wrong thing');
      const bad = [];
      for (const m of all) {
          for (const px of m[2].matchAll(/(-?\d*\.?\d+)px/g)) {
              if (Number(px[1]) % 4 !== 0) bad.push(m[1] + ':' + m[2].trim());
          }
      }
      assert.deepEqual(bad, []);
  });

  test('mobile.css: a second pair-form button is a ghost the same size as the solid one', () => {
      assert.match(CSS, /\n\.mm-pair \.ghost\{width:auto;min-height:44px;padding:0 16px\}/);
  });

  test('mobile.css: the gate page link, the link row and the mockup button on a pane are styled', () => {
      assert.match(CSS, /\n\.pg-link\{[^}]*text-decoration:underline/);
      assert.match(CSS, /\n\.gt-links\{display:grid;gap:8px;margin:12px 0 0/);
      assert.match(CSS, /\n\.ov>\.ghost\{[^}]*margin:12px 0 0/);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/mobile-spacing.test.js
  ```

  預期三個 test 都紅：第一個列出 `gap:10px`、`padding:10px 16px 14px 20px` 等；第二、第三個找不到新規則。

- [ ] **Step 3: 一次性改寫間距**

  `assets/station/mobile.css` 的改寫由下面這支腳本做，不留在 repo 裡；規則是每個不是 4 的倍數的 px 值取最近的 4 的倍數（對半時往遠離 0 的方向），`1px` 取 `0`，負值同理。腳本只碰 `margin*`、`padding*`、`gap` 三種屬性的值，`calc()` 與 `var()` 裡的 px 一併處理：

  ```sh
  node - <<'EOF'
  const fs = require('node:fs');
  const f = 'assets/station/mobile.css';
  const css = fs.readFileSync(f, 'utf8');
  const near = (v) => { const r = Math.round(Math.abs(v) / 4) * 4; return v < 0 && r ? -r : r; };
  const re = /((?:^|[;{\s])(?:margin|padding)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?|(?:^|[;{\s])(?:row-|column-)?gap)(\s*:)([^;}]*)/gm;
  let n = 0;
  const out = css.replace(re, (all, p, c, v) => {
      const nv = v.replace(/(-?\d*\.?\d+)px/g, (m, x) => (Number(x) % 4 === 0 ? m : near(Number(x)) + 'px'));
      if (nv !== v) n++;
      return p + c + nv;
  });
  fs.writeFileSync(f, out);
  console.log(n + ' declarations rewritten');
  EOF
  ```

  預期印出 `242 declarations rewritten`。

- [ ] **Step 4: 補 `.mm-pair .ghost`，以及 Task 6 用的三條規則**

  In `assets/station/mobile.css`, directly under the line `.mm-pair .cta{min-height:44px;padding:0 16px}`, add (the last three are for Task 6: the link in a message and the link row on the 關卡 pane, and the mockup button there; all spacing is a multiple of 4px):

  ```css
  .mm-pair .ghost{width:auto;min-height:44px;padding:0 16px}
  .pg-link{color:var(--keel);text-decoration:underline;overflow-wrap:anywhere}
  .gt-links{display:grid;gap:8px;margin:12px 0 0;font-size:13px}
  .ov>.ghost{margin:12px 0 0;text-decoration:none}
  ```

- [ ] **Step 5: 兩個逐字釘 `gap:6px` 的測試跟著改**

  In `tests/station-mobile-shell.test.js`, line 159, replace the assertion with:

  ```js
      assert.ok(CSS.includes('\nbody.m .ab.hd{display:flex;align-items:center;gap:8px;min-height:56px;'));
  ```

  In `tests/station-mobile-shots-css.test.js`, line 12, replace the assertion with:

  ```js
      assert.ok(css.includes('\n.shots{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}'));
  ```

- [ ] **Step 6: 跑測試，確認通過**

  ```
  node --test tests/mobile-spacing.test.js tests/station-mobile-shell.test.js tests/station-mobile-shots-css.test.js tests/station-mobile-account-ui.test.js tests/station-mobile-touch.test.js tests/station-mobile-polish.test.js
  ```

  若這些之外的 `tests/*mobile*.test.js` 也因間距值變紅，停下回報是哪一行，不自己改。

- [ ] **Step 7: Stage 並 commit**

  ```
  git add tests/mobile-spacing.test.js assets/station/mobile.css tests/station-mobile-shell.test.js tests/station-mobile-shots-css.test.js
  git commit -m "fix: mobile.css margin, padding and gap are multiples of 4px (design-11)"
  ```

  design-11 的結案在 Task 7，等使用者在手機寬度看過沒有跑版。

## Task 2: 每個手機畫面最多一顆實心主按鈕，花費數字旁加占比（design-12）

**Files:**
- Modify: `assets/station/mobile.js:874-884` — `sheetHtml` 裡未配對機器的配對表單，只有第一個展開的送出鍵是 `.cta`
- Modify: `assets/station/mobile.js:1248-1259` — `planInner` 加 `usdIn` 與合計，計畫列的花費附占比
- Modify: `assets/station/mobile.js:1393-1429` — `doneRow`、`doneHtml`，完成列的花費附當天占比
- Test: `tests/mobile-cta-context.test.js`

**Interfaces:**
- Consumes: Task 1 的 `.mm-pair .ghost` 規則（`assets/station/mobile.css`）；`P.screen(M, route, now, ui, session) → string`、`P.parseRoute(hash)`（`assets/station/mobile.js` 既有 export）
- Produces: `mobile.js` 內部 `usdIn(v: number | null, total: number) → string`（`'$1.50 · 25%'`，沒有金額或 `total` 為 0 時只回 `usd(v)`）；`doneRow(x, m, dayTotal)` 多一個參數

**Dispatch:** implementer, sonnet — the plan carries the edits and the test; transcription plus tests.

行號是 Task 2 動手前的現況；每處都先照函式名找到，再改。Task 2 完成後，`sheetHtml` 之後到 `gateInner` 之前共多 9 行（Task 6 的範圍已把這 9 行算進去）：`sheetHtml` +3、`usdIn` +5、`planInner` +1。

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/mobile-cta-context.test.js`:

  ```js
  'use strict';

  // design-12: ui-guide rules 1 and 4 on the phone page — at most one solid .cta
  // on a screen, and a spend figure never stands alone.
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const P = require('../assets/station/mobile.js');

  const NOW = new Date(2026, 10, 8, 11, 2).getTime();
  const APP = (o) => Object.assign({ mode: 'app' }, o);
  const Q = [{ question: '核准這份 design？', header: 'design', multiSelect: false, options: [{ label: '核准 (Recommended)', description: 'a' }, { label: '改', description: 'b' }] }];
  const row = (id, state) => ({ id, root: '/w', task: 'task ' + id, project: 'proj', stage: 'build', route: [], gate: state === 'gate', updated: NOW, state, attached: false, background: [], last: null });
  const HOME = { host: 'sh-pro6000', at: NOW, gates: [], tasks: [row('aaaaaaaa-1', 'running')], done: [] };
  const sess = (state, extra) => Object.assign({ id: 'aaaaaaaa-2', root: '/w', task: 't', project: 'proj', stage: 'design', route: [], state, attached: false, waiting: null, chat: [], gate: null, background: [], at: NOW }, extra);
  const solid = (html) => (html.match(/class="cta"/g) || []).length;

  test('the machine sheet with two unpaired computers open has one solid button, the first form\'s', () => {
      const M = Object.assign({}, HOME, { machines: [
          { name: 'h', state: 'on', me: true, n: 1 },
          { name: 'far', state: 'unpaired', url: 'https://far.ts.net:8443' },
          { name: 'lab', state: 'unpaired', url: 'https://lab.ts.net:8443' }] });
      const html = P.screen(M, P.parseRoute('#/'), NOW, APP({ sheet: true, open: { 'mm:far': true, 'mm:lab': true } }));
      assert.equal(solid(html), 1);
      assert.match(html, /<form class="mm-pair" data-peer-form="far\.ts\.net">[\s\S]*?<button type="submit" class="cta">/);
      assert.match(html, /<form class="mm-pair" data-peer-form="lab\.ts\.net">[\s\S]*?<button type="submit" class="ghost">/);
  });

  test('no phone screen carries more than one solid button', () => {
      const screens = {
          home: P.screen(HOME, P.parseRoute('#/'), NOW, APP()),
          rc: P.screen(HOME, P.parseRoute('#/rc'), NOW, APP()),
          done: P.screen(HOME, P.parseRoute('#/done'), NOW, APP()),
          running: P.screen(HOME, P.parseRoute('#/s/aaaaaaaa-2'), NOW, APP(), sess('running')),
          gate: P.screen(HOME, P.parseRoute('#/s/aaaaaaaa-2'), NOW, APP({ gate: 'aaaaaaaa-2' }), sess('gate', { gate: { questions: Q, since: NOW - 60e3, until: NOW + 240e3 } })),
          pair: P.screen(null, P.parseRoute('#/'), NOW, { mode: 'pair', manual: true }),
          off: P.screen(null, P.parseRoute('#/'), NOW, { mode: 'off', host: 'sh-pro6000' }),
      };
      for (const k of Object.keys(screens)) assert.ok(solid(screens[k]) <= 1, k + ' has ' + solid(screens[k]) + ' solid buttons');
      assert.equal(solid(screens.running), 1);
      assert.equal(solid(screens.gate), 1);
  });

  test('the plan pane prints each finished stage\'s spend with its share of the session\'s', () => {
      const M = Object.assign({}, HOME, { done: [
          { id: 'aaaaaaaa-2', root: '/w', task: 't', project: 'proj', stage: 'survey', route: [], kind: 'stage', at: NOW - 3 * 3600e3, usd: 1.5 },
          { id: 'aaaaaaaa-2', root: '/w', task: 't', project: 'proj', stage: 'design', route: [], kind: 'stage', at: NOW - 3600e3, usd: 4.5 }] });
      const html = P.screen(M, P.parseRoute('#/s/aaaaaaaa-2/plan'), NOW, APP(), sess('running', { route: ['survey', 'design', 'plan'] }));
      assert.match(html, /<b class="usd">\$1\.50 · 25%<\/b>/);
      assert.match(html, /<b class="usd">\$4\.50 · 75%<\/b>/);
  });

  test('the done list prints a stage\'s spend with its share of that day\'s stages; a finished task\'s total stands as the total it is', () => {
      const at = NOW - 3600e3;
      const M = Object.assign({}, HOME, { done: [
          { id: 'aaaaaaaa-3', root: '/w', task: 'one', project: 'proj', stage: 'build', route: [], kind: 'stage', at, usd: 1 },
          { id: 'aaaaaaaa-4', root: '/w', task: 'two', project: 'proj', stage: 'verify', route: [], kind: 'stage', at, usd: 3 },
          { id: 'aaaaaaaa-5', root: '/w', task: 'three', project: 'proj', stage: 'land', route: [], kind: 'end', at, usd: 9.99, stages: 6 }] });
      const html = P.screen(M, P.parseRoute('#/done'), NOW, APP());
      assert.match(html, /<span class="usd">\$1\.00 · 25%<\/span>/);
      assert.match(html, /<span class="usd">\$3\.00 · 75%<\/span>/);
      assert.match(html, /<span class="usd">\$9\.99<\/span>/);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/mobile-cta-context.test.js
  ```

  預期：第一個 test 數到 2 顆實心鍵；第三、第四個 test 找不到 `· 25%`。第二個 test 現況即綠（它是守門，不是這次要翻的）。

- [ ] **Step 3: 機器清單 sheet 只留第一顆實心鍵**

  In `assets/station/mobile.js`, in `sheetHtml` (starts at line 851), directly above the line `var found = list.filter(` (line 874), add:

  ```js
          var solid = true;
  ```

  Still in `assets/station/mobile.js`, in `sheetHtml`, inside that `.map(function (x) {`, directly under the line `var id = 'mm-c-' + esc(x.name || '');`, add:

  ```js
              var cls = open && solid ? 'cta' : 'ghost';
              if (open) solid = false;
  ```

  And in the same `.map` of `assets/station/mobile.js`, in the pair form's submit button, replace the fragment `<button type="submit" class="cta">' + t('pair.go')` with:

  ```js
  <button type="submit" class="' + cls + '">' + t('pair.go')
  ```

- [ ] **Step 4: 計畫列的花費附占比**

  In `assets/station/mobile.js`, directly above the comment line `// 計畫: phone.json carries no plan tasks` (line 1248), add:

  ```js
      // A cost with its context: its share of the group it sits in, so a bare dollar figure never stands alone.
      function usdIn(v, total) {
          return usd(v) + (num(v) && total > 0 ? ' · ' + Math.round(v / total * 100) + '%' : '');
      }

  ```

  In `assets/station/mobile.js`, in `planInner`, directly under the line `var done = (m.done || []).filter(function (x) { return x.id === p.id && x.kind === 'stage'; });`, add:

  ```js
          var total = done.reduce(function (s, x) { return s + (num(x.usd) ? x.usd : 0); }, 0);
  ```

  And in the same function of `assets/station/mobile.js`, in the `evRow('pl:' + s, …)` call, replace `hit ? usd(hit.usd) : ''` with:

  ```js
  hit ? usdIn(hit.usd, total) : ''
  ```

- [ ] **Step 5: 完成列的花費附當天占比**

  In `assets/station/mobile.js`, change the `doneRow` header (line 1393, `function doneRow(x, m) {`) to:

  ```js
      function doneRow(x, m, dayTotal) {
  ```

  and in its body (`assets/station/mobile.js`) replace `'<span class="usd">' + usd(x.usd) + '</span>'` with:

  ```js
  '<span class="usd">' + (x.kind === 'end' ? usd(x.usd) : usdIn(x.usd, dayTotal)) + '</span>'
  ```

  In `assets/station/mobile.js`, in `doneHtml`, directly under the line `var yday = dayOf(now - 864e5);`, add:

  ```js
          var perDay = {};
          done.forEach(function (x) { if (x.kind !== 'end' && num(x.usd)) perDay[dayOf(x.at)] = (perDay[dayOf(x.at)] || 0) + x.usd; });
  ```

  and in `assets/station/mobile.js` replace `out += doneRow(x, M);` with:

  ```js
              out += doneRow(x, M, perDay[day]);
  ```

- [ ] **Step 6: 跑測試，確認通過**

  ```
  node --test tests/mobile-cta-context.test.js tests/station-mobile-compact-lists.test.js tests/station-mobile-machines.test.js tests/station-mobile-shell.test.js tests/station-mobile-rows.test.js
  ```

- [ ] **Step 7: Stage 並 commit**

  ```
  git add tests/mobile-cta-context.test.js assets/station/mobile.js
  git commit -m "fix: one solid .cta per phone screen, spend figures carry their share (design-12)"
  ```

  design-12 的結案在 Task 7，等使用者在手機上看過。

## Task 3: 轉發頁的純函式模組 `lib/gatepage.js`

**Files:**
- Modify: `lib/gatepage.js` — 新檔：路徑解析、路由解析、連結改寫
- Test: `tests/gatepage.test.js`

**Interfaces:**
- Consumes: none
- Produces（`lib/gatepage.js` 的 export，全部同步）:
  - `CSP: string` — `"script-src 'none'"`
  - `pageFile(root: string, rel: string) → { file: string, type: string } | null` — `rel` 是專案根相對、斜線分隔的路徑；`.fankeel/build/**` 下放行 `.html .htm .css .png .jpg .jpeg .gif .webp .svg .ico .woff .woff2`，build 之外只放行不經點開頭目錄與 `node_modules` 的 `.css`；出了根（含 symlink）、含 `\`、含 NUL、副檔名不在表內都回 `null`
  - `pagePath(id: string, rel: string) → string` — `/station/page/<id>/<各段 encodeURIComponent>`
  - `parseRoute(pathname: string) → { id: string, rel: string } | null` — 解 `/station/page/<id>/<rel>`（`rel` 已 decode）
  - `rewriteLinks(text: string, id: string) → string` — 把 `http(s)://127.0.0.1|localhost[:port]/…/.fankeel/build/<rest>` 改成 `pagePath(id, '.fankeel/build/<rest>')`，網址尾端的 `.,;:!?` 留在原處；不含 `.fankeel/build/` 的網址原樣不動
  - `mockupHref(id: string, spec: string) → string | null` — `spec` 是 `.fankeel/build/…html` 才回 `pagePath(id, spec)`

**Dispatch:** implementer, sonnet — the plan carries the module and the test; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/gatepage.test.js`:

  ```js
  'use strict';

  // lib/gatepage.js (docs/90-agent/todo/phone-html-2.md): the files a design gate's
  // HTML page loads, as a paired phone may be shown them through the station.
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const gp = require('../lib/gatepage.js');
  const tmp = require('./tmp.js');

  function project() {
      const root = tmp('fankeel-gatepage-');
      const put = (rel, text) => {
          const f = path.join(root, rel);
          fs.mkdirSync(path.dirname(f), { recursive: true });
          fs.writeFileSync(f, text);
      };
      put('.fankeel/build/m/mockup.html', '<p>x</p>');
      put('.fankeel/build/m/shot.png', 'png');
      put('.fankeel/build/m/notes.md', 'x');
      put('.fankeel/build/m/app.js', '1');
      put('assets/site.css', 'p{}');
      put('assets/app.js', '1');
      put('.git/x.css', 'p{}');
      put('node_modules/a/a.css', 'p{}');
      put('.fankeel/profile.json', '{}');
      put('.fankeel/other.css', 'p{}');
      return root;
  }

  test('pageFile: pages and images under .fankeel/build, stylesheets anywhere else that is not hidden', () => {
      const root = project();
      const ok = (rel, type) => {
          const got = gp.pageFile(root, rel);
          assert.ok(got, rel);
          assert.equal(got.type, type, rel);
          assert.equal(fs.readFileSync(got.file, 'utf8').length > 0, true);
      };
      ok('.fankeel/build/m/mockup.html', 'text/html; charset=utf-8');
      ok('.fankeel/build/m/shot.png', 'image/png');
      ok('assets/site.css', 'text/css; charset=utf-8');
  });

  test('pageFile: nothing else is shown — no script, no note, no hidden or vendored stylesheet, no way out of the root', () => {
      const root = project();
      for (const rel of [
          '.fankeel/build/m/notes.md', '.fankeel/build/m/app.js', 'assets/app.js', '.git/x.css', 'node_modules/a/a.css',
          '.fankeel/profile.json', '.fankeel/other.css', '../x.css', '/etc/x.css', 'assets\\site.css', 'assets/site.css\0', 'assets/missing.css', '', 'assets',
      ]) assert.equal(gp.pageFile(root, rel), null, JSON.stringify(rel));
  });

  test('parseRoute and pagePath are each other\'s inverse, with each path segment encoded', () => {
      const id = 'ffffffff-8888-4888-8888-888888888881';
      const rel = '.fankeel/build/2026 11/mock up.html';
      const url = gp.pagePath(id, rel);
      assert.equal(url, '/station/page/' + id + '/.fankeel/build/2026%2011/mock%20up.html');
      assert.deepEqual(gp.parseRoute(url), { id, rel });
      assert.equal(gp.parseRoute('/station/page/' + id), null);
      assert.equal(gp.parseRoute('/station/shot/' + id + '.png'), null);
      assert.equal(gp.parseRoute('/station/page/' + id + '/%E0%A4%A'), null);
  });

  test('rewriteLinks: a loopback url with .fankeel/build in its path becomes the station route; any other url is left alone', () => {
      const id = 'ffffffff-8888-4888-8888-888888888881';
      const route = '/station/page/' + id + '/.fankeel/build/m/mockup.html';
      assert.equal(gp.rewriteLinks('open http://127.0.0.1:7819/.fankeel/build/m/mockup.html now', id), 'open ' + route + ' now');
      assert.equal(gp.rewriteLinks('see http://localhost:7819/x/y/.fankeel/build/m/mockup.html.', id), 'see ' + route + '.');
      assert.equal(gp.rewriteLinks('(http://127.0.0.1:7819/.fankeel/build/m/mockup.html)', id), '(' + route + ')');
      for (const same of ['http://127.0.0.1:7819/mockup.html', 'https://example.com/.fankeel/build/m/mockup.html', 'no link at all']) {
          assert.equal(gp.rewriteLinks(same, id), same);
      }
  });

  test('mockupHref: only an .html page under .fankeel/build; CSP is the no-script policy', () => {
      const id = 'ffffffff-8888-4888-8888-888888888881';
      assert.equal(gp.mockupHref(id, '.fankeel/build/m/mockup.html'), '/station/page/' + id + '/.fankeel/build/m/mockup.html');
      assert.equal(gp.mockupHref(id, 'docs/design.md'), null);
      assert.equal(gp.mockupHref(id, ''), null);
      assert.equal(gp.CSP, "script-src 'none'");
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/gatepage.test.js
  ```

  預期失敗於 `Cannot find module '../lib/gatepage.js'`。

- [ ] **Step 3: 寫模組**

  Write `lib/gatepage.js`:

  ```js
  'use strict';
  // The gate's mockup page for a paired phone (docs/90-agent/todo/phone-html-2.md):
  // the files an HTML page under .fankeel/build/ loads, served by the station at
  // /station/page/<session>/<path from the project root> so a phone on the
  // tailnet can open what tune.js serves on 127.0.0.1 only. The path after the
  // session is the project-relative one, so a relative `href="../../assets/x.css"`
  // in the page resolves to the same file it does on disk.
  const fs = require('node:fs');
  const path = require('node:path');

  // View only: no script runs in these pages. That is also why they carry no tune
  // overlay, and why a mockup's own code never runs with a paired phone's cookie.
  const CSP = "script-src 'none'";
  const TYPES = {
      '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
      '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
      '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  };
  const ROUTE = /^\/station\/page\/([0-9A-Za-z-]+)\/(.+)$/;
  const BUILD_URL = /https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/(?:[^\s"'<>`)\]]*?\/)?(\.fankeel\/build\/[^\s"'<>`)\]]+)/g;

  function within(base, file) {
      const r = path.relative(base, file);
      return r !== '' && r !== '..' && !r.startsWith('..' + path.sep) && !path.isAbsolute(r);
  }

  // The file a request for `rel` may read, or null. Under .fankeel/build/ any
  // of TYPES; elsewhere in the project only a stylesheet, and not one in a hidden
  // directory or node_modules. A symlink that leads out of the root is out.
  function pageFile(root, rel) {
      if (typeof rel !== 'string' || !rel || rel.includes('\0') || rel.includes('\\')) return null;
      const base = path.resolve(root);
      const file = path.resolve(base, rel);
      if (!within(base, file)) return null;
      const type = TYPES[path.extname(file).toLowerCase()];
      if (!type) return null;
      const parts = path.relative(base, file).split(path.sep);
      const build = parts[0] === '.fankeel' && parts[1] === 'build';
      if (!build && (type !== TYPES['.css'] || parts.some((p) => p.startsWith('.') || p === 'node_modules'))) return null;
      let real;
      try {
          real = fs.realpathSync(file);
          if (!fs.statSync(real).isFile() || !within(fs.realpathSync(base), real)) return null;
      } catch (e) {
          return null;
      }
      return { file: real, type };
  }

  function pagePath(id, rel) {
      return '/station/page/' + encodeURIComponent(id) + '/' + String(rel).split('/').map(encodeURIComponent).join('/');
  }

  function parseRoute(pathname) {
      const m = ROUTE.exec(String(pathname || ''));
      if (!m) return null;
      try {
          return { id: m[1], rel: decodeURIComponent(m[2]) };
      } catch (e) {
          return null;
      }
  }

  // Chat and gate text names a page by the url tune.js printed. When that url's
  // path holds .fankeel/build/ it names a file the station can serve; the rest
  // of the text, and any url that does not, is left as written.
  function rewriteLinks(text, id) {
      return String(text).replace(BUILD_URL, (all, rel) => {
          const m = /^(.*?)([.,;:!?]*)$/.exec(rel);
          let clean = m[1];
          try {
              clean = decodeURIComponent(clean);
          } catch (e) {
              clean = m[1];
          }
          return pagePath(id, clean) + m[2];
      });
  }

  // The design report's `spec:` page, as the route that serves it.
  function mockupHref(id, spec) {
      return /^\.fankeel\/build\/.+\.html$/.test(String(spec || '')) ? pagePath(id, spec) : null;
  }

  module.exports = { CSP, pageFile, pagePath, parseRoute, rewriteLinks, mockupHref };
  ```

- [ ] **Step 4: 跑測試，確認通過**

  ```
  node --test tests/gatepage.test.js
  ```

- [ ] **Step 5: Stage 並 commit**

  ```
  git add lib/gatepage.js tests/gatepage.test.js
  git commit -m "feat: lib/gatepage.js — the files a gate's mockup page may load, and its route (phone-html-2)"
  ```

## Task 4: station 的 `GET /station/page/<session>/<path>` 路由

**Files:**
- Modify: `scripts/station.js:59-62` — 加 `gatepage` 的 require
- Modify: `scripts/station.js:836-843` — 在 `/station/shot/<id>.png` 路由之後、`boardOf` 之前加新路由
- Read: `lib/remote.js` — `policy` 對這條路由的結果（不改）
- Test: `tests/station-page-route.test.js`

**Interfaces:**
- Consumes: `gatepage.parseRoute(pathname) → { id, rel } | null`、`gatepage.pageFile(root, rel) → { file, type } | null`、`gatepage.CSP: string`（Task 3）；`scripts/station.js` 內既有 `sharedModel()`、`send`、`fail`
- Produces: 路由 `GET /station/page/<sessionId>/<root 相對路徑>`：已配對裝置（tailnet）或本機（loopback）回 200 與該檔，帶 `content-security-policy: script-src 'none'`；沒有 cookie 的 tailnet 請求回 401；不認得的 session 或不放行的檔回 404。`lib/remote.js` 不改——`remote.policy('GET', '/station/page/…')` 本來就是 `'device'`

**Dispatch:** implementer, sonnet — the route is a dozen lines and the test is in the plan; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/station-page-route.test.js`:

  ```js
  'use strict';

  // The gate's mockup page through the station (docs/90-agent/todo/phone-html-2.md):
  // a paired phone gets the page and the stylesheet it links, an unpaired one is
  // refused, and nothing else under the project is reachable. The tailnet is
  // faked as in tests/station-mobile-route.test.js.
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

  const NAME = 'ymlab-pc.tail1234.ts.net';
  const ONE = 'ffffffff-8888-4888-8888-888888888881';

  // One live session in one registry, `station.remote` on, a mockup page that
  // links a stylesheet outside .fankeel/build/, and files that must stay private.
  function fixture() {
      const base = tmp('fankeel-station-page-');
      const cfg = path.join(base, 'cfg');
      const root = path.join(base, 'ws');
      fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
      registry.ensureLayout(root);
      registry.writeSession(root, ONE, { task: 'mockup', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
          started: '2026-11-08T08:00:00.000Z', updated: new Date().toISOString(), configDir: cfg });
      fs.writeFileSync(path.join(cfg, 'sessions', ONE + '.json'), JSON.stringify({ pid: process.pid, sessionId: ONE, cwd: root, startedAt: Date.now() }));
      fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
      fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: '2026-11-08T08:00:00.000Z' }) + '\n');
      assert.equal(profile.write(profile.machineFile(cfg), 'station.remote', 'true').ok, true);
      const put = (file, text) => {
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, text);
      };
      put(path.join(root, '.fankeel', 'build', 'demo', 'mockup.html'), '<link rel="stylesheet" href="../../../assets/site.css"><link rel="stylesheet" href="../../../assets/theme.css"><p data-block="a">hi</p>');
      put(path.join(root, 'assets', 'site.css'), 'p{color:red}');
      put(path.join(root, 'assets', 'theme.css'), '@import "base.css";
b{background:url(logo.png)}');
      put(path.join(root, 'assets', 'base.css'), 'i{color:blue}');
      put(path.join(root, 'assets', 'logo.png'), 'png');
      put(path.join(root, 'secret.txt'), 'private');
      put(path.join(root, '.git', 'config.css'), 'p{}');
      put(path.join(base, 'outside.css'), 'p{}');
      return { cfg, root };
  }

  // A fake tailscale CLI: Running with this machine's MagicDNS name.
  function fakeTailscale() {
      let proxy = null;
      return (args) => {
          const a = args.join(' ');
          if (a === 'status --json') return { status: 0, stdout: JSON.stringify({ BackendState: 'Running', Self: { DNSName: NAME + '.' } }), stderr: '' };
          if (a === 'serve status --json') return { status: 0, stdout: proxy ? JSON.stringify({ Web: { [NAME + ':443']: { Handlers: { '/': { Proxy: proxy } } } } }) : '{}', stderr: '' };
          const bg = /^serve --bg (\d+)$/.exec(a);
          if (bg) {
              proxy = 'http://127.0.0.1:' + bg[1];
              return { status: 0, stdout: '', stderr: '' };
          }
          return { status: 1, stdout: '', stderr: 'unexpected: ' + a };
      };
  }

  const get = (port, pathname, headers) => new Promise((resolve, reject) => {
      const req = http.request({ hostname: '127.0.0.1', port, path: pathname, method: 'GET', headers: headers || {} }, (res) => {
          let text = '';
          res.setEncoding('utf8');
          res.on('data', (c) => { text += c; });
          res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
      });
      req.on('error', reject);
      req.end();
  });

  async function served(f) {
      const fx = fixture();
      const s = await serve({ configDir: fx.cfg, port: 0, idleMs: 60e3, open: false, tailscaleRun: fakeTailscale() });
      try {
          await f(Object.assign({ port: Number(new URL(s.url).port) }, fx));
      } finally {
          s.close();
      }
  }

  // A phone paired the way POST /station/remote/pair pairs one, as its cookie.
  function phone(cfg) {
      const now = Date.now();
      const got = remote.pair(cfg, remote.newCode(cfg, now).value, 'S24', now);
      assert.equal(got.ok, true);
      return { host: NAME, cookie: 'fk_device=' + got.token };
  }

  const PAGE = '/station/page/' + ONE + '/.fankeel/build/demo/mockup.html';
  const SHEET = '/station/page/' + ONE + '/assets/site.css';

  test('policy: the page route is a device route — nothing opens it without a paired phone', () => {
      assert.equal(remote.policy('GET', PAGE), 'device');
      assert.equal(remote.policy('GET', SHEET), 'device');
  });

  test('a paired phone gets the page with no script allowed, and the stylesheet it links', () => served(async (s) => {
      const p = phone(s.cfg);
      const page = await get(s.port, PAGE, p);
      assert.equal(page.status, 200);
      assert.match(page.headers['content-type'], /^text\/html/);
      assert.equal(page.headers['content-security-policy'], "script-src 'none'");
      assert.ok(page.text.includes('data-block="a"'));
      const css = await get(s.port, SHEET, p);
      assert.equal(css.status, 200);
      assert.match(css.headers['content-type'], /^text\/css/);
      assert.equal(css.text, 'p{color:red}');
  }));

  test('every stylesheet the page links answers 200, and so does one a stylesheet @imports; a url() image outside .fankeel/build does not', () => served(async (s) => {
      const p = phone(s.cfg);
      const page = await get(s.port, PAGE, p);
      const base = 'http://x' + PAGE;
      const sheets = [...page.text.matchAll(/href="([^"]+.css)"/g)].map((m) => new URL(m[1], base).pathname);
      assert.deepEqual(sheets, ['/station/page/' + ONE + '/assets/site.css', '/station/page/' + ONE + '/assets/theme.css']);
      for (const sheet of sheets) assert.equal((await get(s.port, sheet, p)).status, 200, sheet);
      const theme = await get(s.port, sheets[1], p);
      const imported = new URL(/@import "([^"]+)"/.exec(theme.text)[1], 'http://x' + sheets[1]).pathname;
      assert.equal((await get(s.port, imported, p)).status, 200, imported);
      const image = new URL(/url(([^)]+))/.exec(theme.text)[1], 'http://x' + sheets[1]).pathname;
      assert.equal((await get(s.port, image, p)).status, 404, 'an image outside .fankeel/build is not served: ' + image);
  }));

  test('an unpaired phone is refused; this machine\'s own browser is not', () => served(async (s) => {
      assert.equal((await get(s.port, PAGE, { host: NAME })).status, 401);
      assert.equal((await get(s.port, SHEET, { host: NAME })).status, 401);
      assert.equal((await get(s.port, PAGE)).status, 200);
  }));

  test('a paired phone still gets nothing outside the gate page and its stylesheets', () => served(async (s) => {
      const p = phone(s.cfg);
      const seen = (rel) => get(s.port, '/station/page/' + ONE + '/' + rel, p).then((r) => r.status);
      assert.equal(await seen('secret.txt'), 404);
      assert.equal(await seen('.git/config.css'), 404);
      assert.equal(await seen('..%2foutside.css'), 404);
      assert.equal(await seen('assets/missing.css'), 404);
      assert.equal((await get(s.port, '/station/page/ffffffff-8888-4888-8888-888888888899/assets/site.css', p)).status, 404);
  }));
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/station-page-route.test.js
  ```

  預期：`policy` 那個 test 綠，其餘紅（路由還不存在，`PAGE` 回 404 或被別的路由吃掉）。

- [ ] **Step 3: require**

  In `scripts/station.js`, after the line `const remote = require('../lib/remote.js');` (line 59), add:

  ```js
  const gatepage = require('../lib/gatepage.js');
  ```

- [ ] **Step 4: 加路由**

  In `scripts/station.js`, directly after the end of the `shotOf` route (the `return send(200, 'image/png', body, noStore);` and the `}` closing it, line 841-842) and before the line `const boardOf = `, add:

  ```js
          // The gate's mockup page and the stylesheets it links, for a paired phone
          // (docs/90-agent/todo/phone-html-2.md). `remote.policy` has no row for
          // this route, so through the tailnet it is `device`, answered above. The
          // file is picked by lib/gatepage.js from the session's own project root,
          // never from the request alone; no script runs in it (gatepage.CSP).
          const pageOf = gatepage.parseRoute(url.pathname);
          if (req.method === 'GET' && pageOf) {
              const reg = sharedModel().registries.find((r) => r.sessions.some((x) => x.sessionId === pageOf.id));
              const hit = reg ? gatepage.pageFile(reg.root, pageOf.rel) : null;
              if (!hit) return fail(404, 'no such page for that session');
              let body;
              try {
                  body = fs.readFileSync(hit.file);
              } catch (e) {
                  return fail(404, 'no such page for that session');
              }
              return send(200, hit.type, body, Object.assign({ 'content-security-policy': gatepage.CSP, 'x-content-type-options': 'nosniff' }, noStore));
          }
  ```

- [ ] **Step 5: 跑測試，確認通過**

  ```
  node --test tests/station-page-route.test.js tests/station-mobile-route.test.js tests/remote.test.js tests/station-detail.test.js
  ```

- [ ] **Step 6: Stage 並 commit**

  ```
  git add tests/station-page-route.test.js scripts/station.js
  git commit -m "feat: station serves a gate's mockup page and its stylesheets to a paired phone (phone-html-2)"
  ```

## Task 5: 手機的 phone.json 帶 mockup 頁網址並改寫文字裡的 build 連結

**Files:**
- Modify: `lib/mobile.js` — 加 `gatepage` 的 require；`reportText` 改 `reportOf`，`phoneModel` 填 `gate.page`、改寫 `chat` 與 gate 問題文字裡的連結
- Test: `tests/mobile-gate-page.test.js`

**Interfaces:**
- Consumes: `gatepage.mockupHref(id, spec) → string | null`、`gatepage.rewriteLinks(text, id) → string`（Task 3）；`gatereport.read(root, data)` 回傳的 `parts.mockup.path`（既有）
- Produces: `phoneModel(...)` 的 `gate` 多一欄 `page: string | null`（design 報告 `spec:` 指到 `.fankeel/build/**.html` 時是 `/station/page/<id>/…`，否則 `null`）；`chat[].text`、`gate.questions[].question`、`gate.questions[].options[].description` 內含 `.fankeel/build/` 的 127.0.0.1 網址已改成 `/station/page/<id>/…`。沒有 gate 時 `gate` 仍是 `null`

**Dispatch:** implementer, sonnet — the plan carries the edits and the test; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/mobile-gate-page.test.js`:

  ```js
  'use strict';

  // phone-html-2: phone.json names the held design gate's mockup page as the
  // station's route for it, and writes the chat's and the gate's 127.0.0.1 build
  // links the same way (lib/gatepage.js does the writing).
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const mobile = require('../lib/mobile.js');
  const registry = require('../lib/registry.js');
  const tmp = require('./tmp.js');

  const NOW = Date.parse('2026-11-08T10:00:00.000Z');
  const SID = 'bbbbbbbb-1111-4111-8111-00000000000b';
  const STARTED = '2026-09-11T10:00:00.000Z';
  const TASK = '.fankeel/build/task-20260911T100000';
  const URL_IN = 'http://127.0.0.1:7819/.fankeel/build/m/mockup.html';
  const ROUTE = '/station/page/' + SID + '/.fankeel/build/m/mockup.html';
  const Q = [{ question: '看 ' + URL_IN + ' 再答', multiSelect: false, options: [{ label: '核准', description: '圖在 ' + URL_IN }, { label: '再想想' }] }];
  const row = (o) => Object.assign({ sessionId: SID, task: 't', project: '', stage: 'design', route: ['survey', 'design'], state: 'live', updated: NOW - 60e3, ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null }, o);
  const model = (root, sessions) => ({ registries: [{ root, profiles: {}, sessions }] });
  const look = () => ({ attached: false, waiting: null, background: [], holdUntil: null, chat: [{ role: 'assistant', text: '開 ' + URL_IN + ' 看', at: NOW }, { role: 'user', text: 'http://127.0.0.1:7819/mockup.html', at: NOW }] });

  // A registry holding SID at design, its design.md written where gatereport.read looks.
  function fixture(spec) {
      const r = tmp('fankeel-mobile-gate-page-');
      registry.ensureLayout(r);
      registry.writeSession(r, SID, { task: 't', stage: 'design', route: ['survey', 'design'], active: true, started: STARTED, moves: [['design', 1]] });
      const dir = path.join(r, TASK);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'design.md'), 'An approach.\n\nspec: `' + spec + '`\n');
      return r;
  }
  const held = () => row({ pending: { questions: Q, until: NOW + 60e3, at: NOW - 1e3 }, gateAt: NOW - 1e3 });

  test('phoneModel: a held design gate carries its mockup page as the station route, and its text links are rewritten', () => {
      const p = mobile.phoneModel(model(fixture('.fankeel/build/m/mockup.html'), [held()]), SID, NOW, new Set(), look);
      assert.equal(p.gate.page, ROUTE);
      assert.equal(p.gate.questions[0].question, '看 ' + ROUTE + ' 再答');
      assert.equal(p.gate.questions[0].options[0].description, '圖在 ' + ROUTE);
      assert.equal(p.gate.questions[0].options[1].description, undefined);
      assert.equal(p.chat[0].text, '開 ' + ROUTE + ' 看');
      assert.equal(p.chat[1].text, 'http://127.0.0.1:7819/mockup.html', 'a url without .fankeel/build is left as written');
      assert.equal(Q[0].question, '看 ' + URL_IN + ' 再答', 'the registry\'s own question is not rewritten in place');
  });

  test('phoneModel: a spec that is not an html page under .fankeel/build, or no gate at all, has no page', () => {
      assert.equal(mobile.phoneModel(model(fixture('docs/design.md'), [held()]), SID, NOW, new Set(), look).gate.page, null);
      assert.equal(mobile.phoneModel(model(fixture('.fankeel/build/m/mockup.html'), [row()]), SID, NOW, new Set(), look).gate, null);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/mobile-gate-page.test.js
  ```

  預期第一個 test 紅於 `gate.page` 是 `undefined`。

- [ ] **Step 3: require**

  In `lib/mobile.js`, after the line `const registry = require('./registry.js');` (line 12), add:

  ```js
  const gatepage = require('./gatepage.js');
  ```

- [ ] **Step 4: 讀報告改成回整份**

  In `lib/mobile.js`, replace the function `reportText` (the comment above it and its body, lines 277-281) with:

  ```js
  // The report a session's current stage waits at its gate with, null when it has none or none reads.
  function reportOf(root, id) {
      const rep = gatereport.read(root, registry.readSession(root, id));
      return rep && typeof rep.text === 'string' ? rep : null;
  }
  ```

- [ ] **Step 5: `phoneModel` 填 `page` 並改寫連結**

  In `lib/mobile.js`, replace the body of `phoneModel` from `const gate = gateOf(s, now);` through its closing `});` (lines 288-297) with:

  ```js
      const gate = gateOf(s, now);
      const rep = gate ? reportOf(root, s.sessionId) : null;
      const links = (v) => (typeof v === 'string' ? gatepage.rewriteLinks(v, s.sessionId) : v);
      if (gate) {
          gate.page = gatepage.mockupHref(s.sessionId, rep && rep.parts && rep.parts.mockup ? rep.parts.mockup.path : '');
          gate.questions = (Array.isArray(gate.questions) ? gate.questions : []).map((q) => Object.assign({}, q, {
              question: links(q.question),
              options: Array.isArray(q.options) ? q.options.map((o) => (o && typeof o.description === 'string' ? Object.assign({}, o, { description: links(o.description) }) : o)) : q.options,
          }));
      }
      const chat = (p ? p.chat : []).map((c) => (c && typeof c.text === 'string' ? Object.assign({}, c, { text: links(c.text) }) : c));
      return Object.assign(base(root, s), {
          state: phone.stateOf(s.state === 'live', Boolean(gate), p),
          attached: Boolean(p && p.attached), waiting: p ? p.waiting : null, chat,
          gate, background: p ? p.background : [], at: now,
          diagrams: rep ? diagramsOf(rep.text) : [],
          holdUntil: p && Number.isFinite(p.holdUntil) ? p.holdUntil : null,
          // The server fills these two (scripts/station.js, /station/phone.json).
          context: null, limits: null,
      });
  ```

  The two lines above it, `const hit = rowsOf(...)` through `const p = look ? ... : null;`, stay as they are.

- [ ] **Step 6: 跑測試，確認通過**

  ```
  node --test tests/mobile-gate-page.test.js tests/mobile-diagrams.test.js tests/mobile-data.test.js tests/mobile-model.test.js tests/station-mobile-data.test.js
  ```

- [ ] **Step 7: Stage 並 commit**

  ```
  git add tests/mobile-gate-page.test.js lib/mobile.js
  git commit -m "feat: phone.json carries a gate's mockup page and rewrites build links to the station route (phone-html-2)"
  ```

## Task 6: 手機畫面把轉發連結畫成連結，並在關卡分頁放開 mockup 的按鈕

**Files:**
- Modify: `assets/station/mobile.js:908-914` — `prose` 把 `/station/page/…` 畫成連結
- Modify: `assets/station/mobile.js:1292-1308` — `gateInner` 把問題與選項說明裡的轉發連結列成連結，並在「去答」前放開 mockup 頁的按鈕
- Test: `tests/station-mobile-gate-page.test.js`

**Interfaces:**
- Consumes: Task 5 的 `gate.page: string | null` 與已改寫成 `/station/page/<id>/…` 的文字；`P.screen`、`P.parseRoute`
- Produces: 聊天文字裡的 `/station/page/<id>/…` 是 `<a class="pg-link" … target="_blank" rel="noopener">`；關卡分頁把問題與選項說明裡的 `/station/page/<id>/…` 列成一排 `<a class="pg-link">`（`<p class="gt-links">`，字樣是檔名），`gate.page` 有值時多一顆 `<a class="ghost" href="<page>" target="_blank" rel="noopener">`，字樣是檔名（例如 `mockup.html`）。不新增文案 key

**Dispatch:** implementer, sonnet — the plan carries the edits and the test; transcription plus tests.

行號是 Task 2 完成之後的（Task 2 在這兩處之前共加了 3 與 9 行）；兩處都先照函式名找到再改。

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/station-mobile-gate-page.test.js`:

  ```js
  'use strict';

  // phone-html-2: the phone draws the station's route for a gate's mockup page as
  // a link in the chat, and as a button on the 關卡 pane.
  const test = require('node:test');
  const assert = require('node:assert/strict');
  const P = require('../assets/station/mobile.js');

  const NOW = new Date(2026, 10, 8, 11, 2).getTime();
  const ID = 'aaaaaaaa-2';
  const PAGE = '/station/page/' + ID + '/.fankeel/build/m/mockup.html';
  const Q = [{ question: '核准這份 design？', header: 'design', multiSelect: false, options: [{ label: '核准 (Recommended)', description: 'a' }, { label: '改', description: 'b' }] }];
  const HOME = { host: 'sh-pro6000', at: NOW, gates: [], tasks: [], done: [] };
  const APP = { mode: 'app' };
  const gate = (page, chat) => ({ id: ID, root: '/w', task: 't', project: 'proj', stage: 'design', route: [], state: 'gate', attached: false, waiting: null,
      chat: chat || [], gate: { questions: Q, since: NOW - 60e3, until: NOW + 240e3, page }, background: [], at: NOW });

  test('the chat turns the station route for a page into a link that opens in a new tab', () => {
      const html = P.screen(HOME, P.parseRoute('#/s/' + ID), NOW, APP, gate(PAGE, [{ role: 'assistant', text: '開 ' + PAGE + ' 看', at: NOW }]));
      assert.match(html, /開 <a class="pg-link" href="\/station\/page\/aaaaaaaa-2\/\.fankeel\/build\/m\/mockup\.html" target="_blank" rel="noopener">\/station\/page\/aaaaaaaa-2\/\.fankeel\/build\/m\/mockup\.html<\/a> 看/);
  });

  test('a path that merely looks like the route inside a word, or a script, is not made a link', () => {
      const html = P.screen(HOME, P.parseRoute('#/s/' + ID), NOW, APP, gate(null, [{ role: 'assistant', text: 'x/station/page/a/b.html and <script>1</script>', at: NOW }]));
      assert.doesNotMatch(html, /pg-link/);
      assert.doesNotMatch(html, /<script>/);
  });

  test('the 關卡 pane lists the page links its questions and option notes carry, each clickable, once', () => {
      const g = gate(null);
      g.gate.questions = [{ question: '看 ' + PAGE + ' 再答', header: 'design', multiSelect: false, options: [{ label: '核准', description: '圖在 ' + PAGE }, { label: '改', description: 'b' }] }];
      const html = P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, g);
      assert.match(html, /<p class="gt-links"><a class="pg-link" href="/station/page/aaaaaaaa-2/.fankeel/build/m/mockup.html" target="_blank" rel="noopener">mockup.html</a></p>/);
      assert.equal((html.match(/class="pg-link"/g) || []).length, 1);
      assert.doesNotMatch(P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, gate(null)), /gt-links/);
  });

  test('the 關卡 pane opens the mockup page from a button named for the file; with no page there is no button', () => {
      const withPage = P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, gate(PAGE));
      assert.match(withPage, /<a class="ghost" href="\/station\/page\/aaaaaaaa-2\/\.fankeel\/build\/m\/mockup\.html" target="_blank" rel="noopener">[\s\S]*?mockup\.html<\/a>/);
      assert.ok(withPage.indexOf('class="ghost"') < withPage.indexOf('class="ov-end"'), 'the button sits above 去答');
      assert.doesNotMatch(P.screen(HOME, P.parseRoute('#/s/' + ID + '/gate'), NOW, APP, gate(null)), /class="ghost"/);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/station-mobile-gate-page.test.js
  ```

  預期四個 test 都紅（沒有 `pg-link`、沒有 `gt-links`、沒有 `ghost` 按鈕）。

- [ ] **Step 3: `prose` 畫連結**

  In `assets/station/mobile.js`, in `prose`, replace the line

  ```js
              return '<p>' + esc(p.trim()).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>') + '</p>';
  ```

  with, in `assets/station/mobile.js`:

  ```js
              return '<p>' + esc(p.trim()).replace(/`([^`\n]+)`/g, '<code>$1</code>')
                  .replace(/(^|[\s(])(\/station\/page\/[0-9A-Za-z-]+\/[^\s<>"')]+)/g, '$1<a class="pg-link" href="$2" target="_blank" rel="noopener">$2</a>')
                  .replace(/\n/g, '<br>') + '</p>';
  ```

- [ ] **Step 4: 關卡分頁的連結列與按鈕**

  In `assets/station/mobile.js`, in `gateInner`, directly under the line `if (!qs.length) return empty('gt.empty');`, add:

  ```js
          var links = [];
          qs.forEach(function (q) {
              var text = String(q.question || '') + ' ' + (Array.isArray(q.options) ? q.options : []).map(function (o) { return String((o && o.description) || ''); }).join(' ');
              (text.match(//station/page/[0-9A-Za-z-]+/[^s<>"')]+/g) || []).forEach(function (h) { if (links.indexOf(h) < 0) links.push(h); });
          });
  ```

  The question labels sit inside a `<button>`, so a link cannot be clicked there; the row below the list is where they are. Still in `gateInner` of `assets/station/mobile.js`, replace the fragment `+ '</ol><p class="ov-end"><a class="sc-btn" href="'` with:

  ```js
  + '</ol>' + (links.length ? '<p class="gt-links">' + links.map(function (h) { return '<a class="pg-link" href="' + esc(h) + '" target="_blank" rel="noopener">' + esc(h.split('/').pop()) + '</a>'; }).join('') + '</p>' : '') + (p.gate.page ? '<a class="ghost" href="' + esc(p.gate.page) + '" target="_blank" rel="noopener">' + ic('out') + esc(p.gate.page.split('/').pop()) + '</a>' : '') + '<p class="ov-end"><a class="sc-btn" href="'
  ```

- [ ] **Step 5: 跑測試，確認通過**

  ```
  node --test tests/station-mobile-gate-page.test.js tests/mobile-cta-context.test.js tests/station-mobile-resize.test.js tests/station-mobile-harness-turns.test.js tests/station-mobile-shell.test.js
  ```

- [ ] **Step 6: Stage 並 commit**

  ```
  git add tests/station-mobile-gate-page.test.js assets/station/mobile.js
  git commit -m "feat: the phone links a gate's mockup page and opens it from the 關卡 pane (phone-html-2)"
  ```

## Task 7: 在手機上看過、確認僅檢視，然後結案

**Files:**
- Modify: `docs/90-agent/todo/design-11.md` — 由 `todo.js done` 結案時寫入，不手改
- Modify: `docs/90-agent/todo/design-12.md` — 同上
- Modify: `docs/90-agent/todo/phone-html-2.md` — 同上
- Read: `assets/station/mobile.css` — 使用者看版面時對照，不改

**Interfaces:**
- Consumes: Task 1 到 Task 6 的 commit sha
- Produces: 三條 TODO 結案（design-11、design-12、phone-html-2）；一個使用者裁定：tune overlay 在手機上僅檢視，或要改成可用

**Dispatch:** user — 要用使用者的手機經 tailnet 開 station；沒有 subagent 能拿到那支手機。

- [ ] **Step 1: 看間距（design-11）**

  用已配對的手機開 `/m`，逐頁看首頁、對話、關卡分頁、機器 sheet、配對、完成列：沒有字被切掉、沒有兩個元件黏在一起，就是沒有跑版。有跑版回報是哪一頁，Task 1 的腳本規則（6→8、10→12、14→16、2→4）要針對那條改。

- [ ] **Step 2: 看主按鈕與花費脈絡（design-12）**

  同一輪逐頁數實心藍底按鈕：每頁最多一顆；機器 sheet 兩台未配對同時展開時，只有第一個表單的送出鍵是實心。計畫分頁與完成列的花費旁應有 `· 25%` 這樣的占比。

- [ ] **Step 3: 開 gate 的 mockup 頁（phone-html-2）**

  讓一個 design gate 停著（其 `spec:` 指到 `.fankeel/build/**.html`），在手機的關卡分頁點 mockup 按鈕：頁面開出來有樣式；開發者工具或換一支未配對的手機對同一網址要被拒。

- [ ] **Step 4: 裁定 tune overlay 在手機上的用法**

  phone-html-2 本文留下的唯一設計問題：預設做成**僅檢視**（頁面沒有 tune overlay、不跑 script，`content-security-policy: script-src 'none'`）。回覆「僅檢視」就照此結案；若要在手機上也能標 block、送 tune 請求，這條不結案，改開新條目另議（要 overlay、script 放行與 POST 的 origin 檢查一起重新設計）。

- [ ] **Step 5: 結案**

  使用者確認後，各條以它落地的 commit sha 結案（Task 1 的 commit 對 design-11、Task 2 的對 design-12、Task 6 的對 phone-html-2）：

  ```
  node F:/ymlab/fankeel-dist/scripts/todo.js done design-11 --sha <Task 1 的 sha>
  node F:/ymlab/fankeel-dist/scripts/todo.js done design-12 --sha <Task 2 的 sha>
  node F:/ymlab/fankeel-dist/scripts/todo.js done phone-html-2 --sha <Task 6 的 sha>
  ```

## Coverage

| promise | task |
|---|---|
| design-11 手機間距刪非 4 倍數值 — 讀本文，mobile.css 未動；do now | Task 1 |
| mobile.css 的 margin／padding／gap 沒有不是 4 倍數的 px 值，手機頁看起來沒有跑版。 | Task 1（數值）、Task 7（跑版由使用者看） |
| design-12 手機主按鈕與數字脈絡檢查 — 讀本文，mobile.js 未動；do now（數 `.cta` 可讀碼，趨勢要在手機看） | Task 2、Task 7 |
| 每個手機畫面最多一顆實心 .cta；花費與 token 數字旁都有脈絡（趨勢或分母）。 | Task 2（`.cta` 與花費占比；token 旁本來就有分母，見 `meters` 的 `sub`）、Task 7 |
| phone-html-2 station 轉發 gate 頁 — 讀本文，scripts/station.js 路由未做；do now | Task 3、Task 4、Task 5、Task 6 |
| 已配對手機經 tailnet 點關卡中的 mockup 連結，開出有樣式的頁面且每個樣式表都回 200；未配對的請求被拒 | Task 4（路由、樣式表、401）、Task 6（按鈕）、Task 7（真機） |
| 有測試涵蓋 policy 與連結改寫。 | Task 3（`rewriteLinks`）、Task 4（policy 與路由）、Task 5（phone.json 改寫） |
| 仍待設計時決定：tune overlay 在手機上可用還是僅檢視。 | Task 4（預設僅檢視，CSP 釘住）、Task 7（使用者裁定） |
