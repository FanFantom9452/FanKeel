---
status: design-intent
last_verified: 2026-11-08
---

# gate 版面重新設計（gate-25）Implementation Plan

**Goal:** station 的 gate 頁與 AskUserQuestion 共用一套題幹、選項、選項說明的層次規則，寫成一份文件，gate 頁照它重排，使用者在 station 看過並接受，且 gate-check 仍然通過。
**Architecture:** 先寫規則文件（層次表加排列規則，數字是唯一來源），再改 `assets/station/gate-frame.css` 與 `gate-frame.js` 的 `ask()` 讓頁面照表排，新測試把「表上的字級」和「頁面的順序」都釘住；最後一個 `user` 任務請使用者在 station 看新版並接受。AskUserQuestion 的形狀由 host 繪製，我們只管字怎麼寫：Task 3 把「題幹一行、說明先寫後果」寫進 `lib/stages.js` 的 `ALWAYS` 第二條，並讓 `lib/handoff.js` 的 `shapeProblem` 擋下帶換行的題幹，文件裡的 AskUserQuestion 欄就是這兩處。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，無第三方依賴；前端是 `assets/station/` 下的純 JS 與 CSS，無建置步驟。
**Spec:** `../records/task-20261107T175528/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`（HEAD cbe611029）、`CONTRIBUTING.md` 與 `package.json` 取出：

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`。
- `lib/*.js` 是純函式、直接被測；`lib/` 不得 require `scripts/` 或 `hooks/`。本計畫不動 `lib/`、`hooks/`、`scripts/`。
- `hooks/*.js` 任何路徑都 exit `0`；`hooks/gate.js` 不改。
- 測試：`node --test`；「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」兩個新測試檔都要 `git add`；本計畫不新增 export。
- 文件：「A new or renamed page gets its index row in the same change.」新頁 `docs/90-agent/reference/gate-layout.md` 在同一個 task 加 `docs/README.md` 的索引列。`docs/90-agent/reference` 是 reference bucket。
- `package.json`：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；implementer 只跑自己的測試檔，不跑整套。
- 無新依賴：`package.json` 沒有 `dependencies`，不得加。
- 程式風格照現狀：`gate-frame.js` 是 ES5 風格 IIFE（`var`、`function`、單引號、4 空白縮排）；`gate-frame.css` 一條規則一行。
- 每個 `loc()` 的中文字面量要在 `EN` 表有英文（`tests/station-gate-frame.test.js` 的 `stringsLeft` 檢查）；本計畫不加新字串，所以不碰 `assets/station/i18n.js`（A 組擁有）。
- 既有釘住的樣式不可翻：`tests/station-gate-pick-style.test.js` 釘 `.gq-pick` 的 `min-height:32px`、`border:1px solid var(--rule2)`、`.gt-n` 的 `/32px`、`.gt-more` 的 `min-height:32px`；`tests/station-gate-frame.test.js` 釘 `gt-q`、`gt-d`、`data-gq-pick` 的 HTML 片段；`tests/station-gate-free.test.js:28` 釘 `gt-opts` 在 `gate-free` 之前。
- gate-check 的欄位限制（`lib/handoff.js`）：`MAX_HEADER_WIDTH` 12 欄、`MAX_QUESTIONS` 4、選項 2 到 4 個、題幹開頭 `<This> -> <Next> | <project> : <task>`、選項一 `Go to`／`Wrap up`／`Back to`、選項二 `Stay in`／`Back to`。
- `tests/stages.test.js` 釘 `ALWAYS.length <= 4` 與每站規則字數上限，`tests/render.test.js` 釘整段注入 2400 字，`tests/enforcement.test.js` 用每條 ALWAYS 的前五個字對 `docs/90-agent/reference/enforcement.md` 的列；所以 ALWAYS 第二條改寫不得比原本（84 字）長，前五個字不變。
- 讀檔上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js`）；`gate-frame.js` 349 行、`gate-frame.css` 91 行，皆以行範圍標示。
- 版本號只能由 `scripts/version.js` 動，不手改；版本與 commit 由 controller 在 land 處理。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案。

## Risks

- 使用者按眼睛評斷版面，字級與間距的數字可能第一版就不對 — Task 4 — 數字只放在規則文件的表裡，Task 2 的測試讀那張表比對 CSS，所以使用者要調，改表一處加 CSS 一處，測試仍自洽。
- 把狀態列 `gq-cd` 從題幹上方移到選項下方，會改變 `#gq-line` 的位置；`paint()` 用 `getElementById('gq-line')` 找它，不依位置 — Task 2 — 先跑 `tests/station-gate-frame.test.js` 與 `tests/station-gate-free.test.js` 確認原有行為沒掉。
- `.gq-pick` 與 `.gt-n`、`.gt-more` 的 32px 被既有測試釘住，標籤放大到 15px 後仍要在 32px 的列高裡垂直對齊 — Task 2 — 不動那三個 32px，只改字級與 `line-height`，新測試不碰它們。
- gate-tab.js 畫的是報告（`gv-` 系列），不是題目；題目與選項只在 `gate-frame.js` 的 `ask()` — Task 2 — 本計畫不改 `gate-tab.js`，也不改報告欄；若使用者看了覺得報告欄也要重排，是另一條 TODO。
- ALWAYS 第二條是每站注入的一部分，多一個字就可能超過 `tests/render.test.js` 的 2400 字 — Task 3 — 新句 83 字、比原句短一字；先跑 `tests/render.test.js` 與 `tests/stages.test.js`。
- `shapeProblem` 新增的換行檢查可能擋下既有測試或樣本裡的多行題幹 — Task 3 — 先跑列出的 gate 測試；紅的若是 fixture 帶換行，把 fixture 改成單行，不放寬檢查。
- 新字串：本計畫不需要；若 Task 4 使用者要求改字，`gate-frame.js` 自己有 `EN` 表，不經 `i18n.js`。

## Task 1: 層次規則文件

**Files:**
- Modify: `docs/README.md` — 在索引表加一列指向新頁
- Modify: `docs/90-agent/reference/gate-layout.md` — 新檔，規則全文
- Test: `tests/gate-layout-doc.test.js`

**Interfaces:**
- Consumes: `gateProblems(gate, next, route) → { at, detail }[]`、`gateHeader(from, to) → string`（`lib/handoff.js` 既有 export）
- Produces: 文件裡的層次表，列格式固定為 ``| L<n> | <名稱> | `<css 選擇器>` | <整數>px | … |``（L1 至 L4）；Task 2 的測試用這個格式讀字級。

**Dispatch:** implementer, sonnet — the plan carries the document text and the test; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/gate-layout-doc.test.js`:

  ```js
  'use strict';

  // gate-25: one written hierarchy for the station gate page and the
  // AskUserQuestion shape. The page (Task 2) is pinned to the numbers in this
  // table; the AskUserQuestion column only restates what gate-check already
  // refuses, so the doc may not claim a limit gate-check does not hold.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const { gateProblems, gateHeader } = require('../lib/handoff.js');

  const ROOT = path.join(__dirname, '..');
  const doc = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'gate-layout.md'), 'utf8');
  const ROUTE = ['survey', 'design', 'plan', 'build', 'land'];

  const gate = (n, header) => ({
      questions: [{ header: header || gateHeader('Plan', 'Build'), question: 'Plan -> Build | fankeel : t 要進 build 嗎？', multiSelect: false,
          options: [{ label: 'Go to Build', description: 'a' }, { label: 'Stay in Plan', description: 'b' }, { label: '暫停', description: 'c' }, { label: '其他', description: 'd' }, { label: '再多', description: 'e' }].slice(0, n) }],
      next: 'pause here',
  });

  test('the doc is a current reference page with the four-level table', () => {
      assert.match(doc, /^---\nstatus: current\n/);
      assert.match(doc, /source_of_truth: assets\/station\/gate-frame\.css/);
      const rows = [...doc.matchAll(/^\| L(\d) \| [^|]+ \| `([^`]+)` \| (\d+)px \|/gm)].map((m) => [Number(m[1]), m[2], Number(m[3])]);
      assert.deepEqual(rows.map((r) => r[0]), [1, 2, 3, 4]);
      assert.deepEqual(rows.map((r) => r[1]), ['.gt-q', '.gt-l', '.gt-d', '.gq-cd']);
      for (let i = 1; i < rows.length; i++) assert.ok(rows[i][2] < rows[i - 1][2], 'L' + rows[i][0] + ' is smaller than L' + rows[i - 1][0]);
  });

  test('the AskUserQuestion limits the doc states are the ones gate-check holds', () => {
      assert.match(doc, /2 到 4 個選項/);
      assert.match(doc, /12 欄/);
      assert.deepEqual(gateProblems(gate(3), 'build', ROUTE), []);
      assert.deepEqual(gateProblems(gate(2), 'build', ROUTE), []);
      assert.deepEqual(gateProblems(gate(4), 'build', ROUTE), []);
      assert.equal(gateProblems(gate(1), 'build', ROUTE)[0].at, 'questions[0].options');
      assert.equal(gateProblems(gate(5), 'build', ROUTE)[0].at, 'questions[0].options');
      assert.equal(gateProblems(gate(3, 'abcdefghijklm'), 'build', ROUTE)[0].at, 'questions[0].header');
  });

  test('the index row exists', () => {
      const index = fs.readFileSync(path.join(ROOT, 'docs', 'README.md'), 'utf8');
      assert.ok(index.includes('(90-agent/reference/gate-layout.md)'));
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/gate-layout-doc.test.js
  ```

  預期三個 test 都失敗（找不到 `gate-layout.md`）。

- [ ] **Step 3: 寫規則文件**

  Create `docs/90-agent/reference/gate-layout.md`:

  ```md
  ---
  status: current
  last_verified: 2026-11-08
  source_of_truth: assets/station/gate-frame.css, assets/station/gate-frame.js, lib/handoff.js, lib/stages.js
  ---

  # gate 的版面層次

  station 的 gate 頁（`/f/<id>/gate`）與 AskUserQuestion 的題目共用同一套層次：人先看到題目，再看到有哪些選項，再讀每個選項的說明。下表是唯一的數字來源；`assets/station/gate-frame.css` 照它排，`tests/station-gate-layout.test.js` 讀它比對。

  ## 層次表

  | 層 | 內容 | station 頁的選擇器 | 字級 | AskUserQuestion 的對應 |
  |---|---|---|---|---|
  | L1 | 題幹：這題要決定什麼 | `.gt-q` | 18px | `question`，一行，開頭 `This -> Next | project : task` |
  | L2 | 選項標籤：選了會去哪 | `.gt-l` | 15px | `label`，`Go to X`、`Stay in X`、`Wrap up — 收工` |
  | L3 | 選項說明：後果與背景 | `.gt-d` | 13px | `description`，一到兩句 |
  | L4 | 輔助：狀態列、下一步、自由答案提示 | `.gq-cd` | 12px | 無 |

  字級一層比一層小，差距至少 2px；L1 和 L2 粗體，L3 常體且用次要墨色，L4 用淡墨色。

  ## 排列規則

  1. **順序**：卡頭（階段、header 小標）、L1 題幹、L2 加 L3 的選項列表、狀態列（L4）、自由答案、下一步（L4）。狀態列跟在選項後面，因為它說的是「選了之後會怎樣」，不是題目的一部分。
  2. **題幹只有一行**。背景、為什麼、會發生什麼，全寫進選項說明，不寫進題幹。AskUserQuestion 的 `question` 同樣一行。
  3. **選項說明預設展開**，緊接在它的標籤下面、縮排對齊標籤的第一個字；點標籤才收起。說明第一句先寫後果，再寫背景。
  4. **建議的那一項永遠是第一項**，整列有底色，標籤後面跟一個「建議」小標；整頁只有一項有底色。AskUserQuestion 裡同一項是 `(Recommended)` 標在 `label` 後面，而且永遠是選項一。
  5. **數量**：2 到 4 個選項，header 不超過 12 欄（一個中文字算兩欄）。這兩條由 `lib/handoff.js` 的 `gateProblems` 在 gate 送出前檢查；station 頁最多畫 9 個，是頁面的上限，不是 AskUserQuestion 的。
  6. **選這個的按鈕**是次要動作：平時是有框的淺色按鈕，只有建議項與已按下的那一項填色，按鍵數字寫在按鈕裡。

  ## 不在這套規則裡的

  - 報告欄（`gate-tab.js` 畫的 `gv-` 區塊）：它是上一站的報告，不是題目；版面照原樣。
  - AskUserQuestion 本身由 host 繪製，我們只能控制字怎麼寫：`lib/stages.js` 的 `ALWAYS` 第二條寫下「說明先寫後果、題幹一行」，`lib/handoff.js` 的 `shapeProblem` 擋下帶換行的題幹；header、選項一與選項二的字面規則仍在 `ALWAYS` 第一條與 `formatProblems`。
  ```

- [ ] **Step 4: 加索引列**

  In `docs/README.md`, in the table, directly after the row that links the ui-guide page, add:

  ```md
  | How the station gate page and an AskUserQuestion share one stem, option and description hierarchy, with the sizes the page is held to | [gate-layout.md](90-agent/reference/gate-layout.md) |
  ```

- [ ] **Step 5: 跑測試，確認通過；stage**

  ```
  node --test tests/gate-layout-doc.test.js tests/docs-check.test.js
  git add tests/gate-layout-doc.test.js docs/90-agent/reference/gate-layout.md docs/README.md
  ```

## Task 2: gate 頁照層次表重排

**Files:**
- Modify: `assets/station/gate-frame.css:43-62` — 題幹、選項列、標籤、說明的字級與間距、狀態列的位置樣式
- Modify: `assets/station/gate-frame.js:169-179` — `ask()` 的輸出順序
- Read: `tests/station-module.js` — `page()`、`stringsLeft` 的載入方式
- Test: `tests/station-gate-layout.test.js`

**Interfaces:**
- Consumes: Task 1 的層次表列格式 ``| L<n> | … | `<selector>` | <n>px |``；`FK_GATE.frame(args)`（`gate-frame.js` 既有，簽名不變）
- Produces: 無新名稱；`ask()` 的輸出順序改為卡頭、`h2.gt-q`、`ol.gt-opts`、`p.gq-cd`、（FK_BOARD 變更）、自由答案、`p.gt-next`。

**Dispatch:** implementer, sonnet — the plan carries the CSS and JS text and the test; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/station-gate-layout.test.js`:

  ```js
  'use strict';

  // gate-25: the gate page is held to the hierarchy in
  // docs/90-agent/reference/gate-layout.md — sizes from its table, order from
  // its rule 1, the description under its label (rule 3).

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const { page } = require('./station-module.js');

  const ROOT = path.join(__dirname, '..');
  const css = fs.readFileSync(path.join(ROOT, 'assets', 'station', 'gate-frame.css'), 'utf8');
  const doc = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'gate-layout.md'), 'utf8');

  const SID = 'dddddddd-4444-4444-8444-444444444444';
  const S = { id: SID, task: 'Gate layout', project: 'fankeel', pkey: 'F:\\ws/fankeel', state: 'live', stage: 'plan',
      route: ['survey', 'design', 'plan', 'build', 'land'], gateAt: Date.parse('2026-10-20T10:00:00.000Z') };
  const GATE = { stage: 'plan', gate: { next: 'build the twelve tasks', questions: [{ question: 'Go to build?', header: 'plan', options: [
      { label: 'build (Recommended)', description: 'Approve the plan and start build.' },
      { label: 'rewrite', description: 'Send the plan back.' }] }] } };
  const boot = () => page(['gate-frame.js'], { sessions: [S] }).M['gate-frame.js'];
  const args = (extra) => Object.assign({ session: S, gate: GATE, tasks: [], reportHtml: '', shellsHtml: '' }, extra);

  const rule = (sel) => {
      const at = css.indexOf(sel + '{');
      assert.ok(at >= 0, sel + ' has a rule');
      return css.slice(at, css.indexOf('}', at));
  };
  const size = (sel) => {
      const m = /font-size:([\d.]+)px/.exec(rule(sel));
      assert.ok(m, sel + ' sets a px font-size');
      return Number(m[1]);
  };

  test('the css sizes are the sizes the layout doc tables, one step smaller per level', () => {
      const rows = [...doc.matchAll(/^\| L(\d) \| [^|]+ \| `([^`]+)` \| (\d+)px \|/gm)];
      assert.equal(rows.length, 4);
      for (const m of rows) assert.equal(size(m[2]), Number(m[3]), m[2]);
      const sizes = rows.map((m) => size(m[2]));
      for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i - 1] - sizes[i] >= 2, 'at least 2px between levels');
  });

  test('stem and label are bold, the description is regular and quieter', () => {
      assert.match(rule('.gt-q'), /font-weight:700/);
      assert.match(rule('.gt-l'), /font-weight:700/);
      assert.doesNotMatch(rule('.gt-d'), /font-weight:(6|7)00/);
      assert.match(rule('.gt-d'), /color:var\(--ink2\)/);
  });

  test('the question card runs stem, options, status line, free answer, next step', () => {
      const G = boot();
      const asked = { question: 'Go to build?', send() {} };
      const html = G.frame(args({ answer: asked }));
      const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; };
      const order = ['class="dcard-h"', '<h2 class="gt-q">', 'class="gt-opts"', 'class="gq-cd"', 'data-block="gate-free"', 'class="gt-next"'].map(at);
      assert.deepEqual(order, [...order].sort((a, b) => a - b));
      assert.ok(html.includes('id="gq-line"'));
  });

  // Rules 3 and 6 of the layout doc already hold in the code and are pinned here:
  // gate-frame.js option() opens a description unless the reader closed it
  // (`st.more[n] !== false`) and draws it inside the same .gq-b after the label;
  // the pick button is the bordered .gq-pick, filled only for .is-rec and
  // [aria-pressed="true"] (gate-frame.css), with its number key in a <kbd>.
  test('descriptions start open under their label, and only the recommended or pressed pick button is filled', () => {
      const G = boot();
      const html = G.frame(args());
      assert.ok(!/id="gq-d-\d" hidden/.test(html), 'no description starts closed');
      assert.ok(html.includes('data-gq-more="1" aria-expanded="true"'));
      assert.match(html, /data-gq-pick="1" aria-pressed="false">選這個<kbd>1<\/kbd>/);
      assert.match(rule('.gq-pick'), /border:1px solid var\(--rule2\)/);
      assert.doesNotMatch(rule('.gq-pick'), /background:var\(--keel\)/);
      assert.match(rule('.gt-opts .is-rec .gq-pick,.gq-pick[aria-pressed="true"]'), /background:var\(--keel\)/);
  });

  test('inside an option the label comes first and its description follows in the same body', () => {
      const html = boot().frame(args());
      assert.match(html, /<div class="gq-b"><button type="button" class="gt-more"[^>]*><span class="gt-l">[^<]*(?:<span class="gt-rec">[^<]*<\/span>)?<\/span>[\s\S]*?<\/button><p class="gt-d" id="gq-d-1">Approve the plan and start build\.<\/p><\/div>/);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/station-gate-layout.test.js
  ```

  預期第一個 test 失敗於 `.gt-q`（現為 17px，表上是 18px），第三個失敗於 `gq-cd` 在 `<h2 class="gt-q">` 之前。

- [ ] **Step 3: 改 CSS**

  In `assets/station/gate-frame.css`, replace lines 44-46 (the `.gq-cd`, `.gq-cd .hatchsw` and `.gt-q` rules) with this, still in `assets/station/gate-frame.css`:

  ```css
  .gq-cd{display:flex;align-items:center;gap:10px;margin:14px 0 0;font-size:12px;line-height:1.5;color:var(--muted)}
  .gq-cd .hatchsw{flex:none}
  .gt-q{margin:14px 0 16px;font-size:18px;font-weight:700;line-height:1.45;letter-spacing:-.005em;color:var(--ink);text-wrap:balance}
  ```

  Replace line 48 (the `.gt-opts>li` rule) of `assets/station/gate-frame.css` with:

  ```css
  .gt-opts>li{display:grid;grid-template-columns:22px minmax(0,1fr) auto;align-items:start;column-gap:10px;padding:12px 6px 12px 10px;border-top:1px solid var(--rule)}
  ```

  Replace line 60 (the `.gt-l` rule) of `assets/station/gate-frame.css` with:

  ```css
  .gt-l{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;font-size:15px;font-weight:700;line-height:22px}
  ```

  Replace line 62 (the `.gt-d` rule) of `assets/station/gate-frame.css` with:

  ```css
  .gt-d{margin:2px 0 4px;font-size:13px;font-weight:400;line-height:1.65;color:var(--ink2);max-width:62ch}
  ```

  Leave `.gt-n`, `.gt-more`, `.gq-pick` and their 32px alone: the existing pick-style test pins them.

- [ ] **Step 4: 改 `ask()` 的順序**

  In `assets/station/gate-frame.js`, replace the whole `function ask(g, stage, st, s) {` (lines 169-179) with:

  ```js
      function ask(g, stage, st, s) {
          var k = kit(), q = g && g.gate && g.gate.questions && g.gate.questions[0] ? g.gate.questions[0] : null;
          var opts = q && Array.isArray(q.options) ? q.options : [], next = g && g.gate && g.gate.next;
          return '<section class="dcard gt-ask" data-block="gate-question"><div class="dcard-h">' + k.icon('gate') + '<b>' + loc('gf.ask', '等你決定') + '</b>'
              + '<span class="kn wait">' + esc(stage) + ' gate</span>' + (q && q.header ? '<span class="gt-hr chip">' + esc(q.header) + '</span>' : '') + '</div>'
              + '<h2 class="gt-q">' + (q ? esc(q.question) : loc('gf.noQ', '報告裡沒有讀得出的 gate 問題')) + '</h2>'
              + (opts.length ? '<ol class="gt-opts">' + opts.slice(0, 9).map(function (o, i) { return option(o, i, st); }).join('') + '</ol>' : '')
              + '<p class="gq-cd" role="status" aria-live="polite"><i class="hatchsw" aria-hidden="true"></i><span id="gq-line">' + esc(lineText(st)) + '</span></p>'
              + (w && w.FK_BOARD ? w.FK_BOARD.changesHtml(s) : '') + (ANSWER ? freeHtml(st) : '')
              + (next ? '<p class="gt-next"><span>' + loc('gf.next', '報告寫的下一步') + '</span>' + esc(next) + '</p>' : '') + '</section>';
      }
  ```

  (The function sits inside the IIFE at four-space indent, as the original does.)

- [ ] **Step 5: 跑測試，確認通過**

  ```
  node --test tests/station-gate-layout.test.js tests/station-gate-frame.test.js tests/station-gate-free.test.js tests/station-gate-pick-style.test.js tests/station-gate-tab.test.js tests/station-gate.test.js
  ```

- [ ] **Step 6: Stage**

  ```
  git add tests/station-gate-layout.test.js assets/station/gate-frame.css assets/station/gate-frame.js
  ```

## Task 3: AskUserQuestion 的題幹與說明規則

**Files:**
- Modify: `lib/stages.js:124-127` — `ALWAYS` 第二條的字
- Modify: `lib/handoff.js:464-468` — `shapeProblem` 在題幹非空檢查後加單行檢查
- Modify: `docs/02-architecture/pipeline.md:123-208` — 該頁兩處引用同一句規則，同步改字
- Test: `tests/gate-stem-line.test.js`

**Interfaces:**
- Consumes: `gateProblems(gate, next, route) → { at, detail }[]`、`gateHeader(from, to) → string`（`lib/handoff.js`）；`ALWAYS: string[]`（`lib/stages.js`）
- Produces: `gateProblems` 對帶 `\r` 或 `\n` 的 `questions[i].question` 回 `{ at: 'questions[i].question', detail: … }`；`ALWAYS[1]` 的新字。無新 export。

**Dispatch:** implementer, sonnet — the plan carries the rule text, the check and the test; transcription plus running the pinned neighbours.

規則本來就寫著「題幹一行」，但沒有東西檢查它；這一個 task 讓它可檢查，並把「說明先寫後果」（層次文件的規則 3）寫進同一句規則。說明內容本身無法機器檢查，所以只改規則文字，不加檢查；已有的檢查（說明必須是字串、一句不超過 160 欄的 `proseProblem`）不動。

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/gate-stem-line.test.js`:

  ```js
  'use strict';

  // gate-25: the stem is one line (lib/stages.js ALWAYS[1]) and now a gate that
  // breaks it is refused; the rule says background goes in the descriptions,
  // consequence first.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const { gateProblems, gateHeader } = require('../lib/handoff.js');
  const { ALWAYS } = require('../lib/stages.js');

  const ROUTE = ['survey', 'design', 'plan', 'build', 'land'];
  const gate = (question) => ({
      questions: [{ header: gateHeader('Plan', 'Build'), question, multiSelect: false,
          options: [{ label: 'Go to Build', description: 'Start build.' }, { label: 'Stay in Plan', description: 'Rewrite.' }, { label: '暫停', description: 'Stop here.' }] }],
      next: 'pause here',
  });

  test('a one-line stem passes, a stem with a line break is refused at the question', () => {
      assert.deepEqual(gateProblems(gate('Plan -> Build | fankeel : t 要進 build 嗎？'), 'build', ROUTE), []);
      for (const q of ['Plan -> Build | fankeel : t\n背景：很長', 'Plan -> Build | fankeel : t\r\n背景']) {
          const all = gateProblems(gate(q), 'build', ROUTE);
          assert.equal(all[0].at, 'questions[0].question');
          assert.match(all[0].detail, /one line/);
      }
  });

  test('the second always-rule keeps its opening, says consequence first, and is no longer than before', () => {
      const rule = ALWAYS[1];
      assert.ok(rule.startsWith('Background belongs in the option'));
      assert.ok(rule.includes('consequence first'));
      assert.ok(rule.includes('stem is one line'));
      assert.ok(rule.length <= 84, 'was 84 characters, now ' + rule.length);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/gate-stem-line.test.js
  ```

  預期兩個 test 都失敗（換行的題幹目前通過、規則還沒有 `consequence first`）。

- [ ] **Step 3: 改規則文字**

  In `lib/stages.js`, replace the second entry of `ALWAYS` (line 126, the one beginning `'Background belongs in the option`) with:

  ```js
      'Background belongs in the option descriptions, consequence first; stem is one line.',
  ```

- [ ] **Step 4: 加單行檢查**

  In `lib/handoff.js`, in `shapeProblem`, directly after the line that returns `question is missing or empty` (line 466), add:

  ```js
          if (/[\r\n]/.test(q.question)) return { at: at + 'question', detail: 'question has a line break: the stem is one line, and background goes in the option descriptions' };
  ```

- [ ] **Step 5: 同步 pipeline.md 兩處引用**

  Both quoted copies sit in `docs/02-architecture/pipeline.md` (lines 123 and 208):

  ```
  sed -i 's/Background belongs in the option descriptions, never in the stem, which is one line\./Background belongs in the option descriptions, consequence first; stem is one line./' docs/02-architecture/pipeline.md
  ```

- [ ] **Step 6: 跑測試，確認通過；stage**

  ```
  node --test tests/gate-stem-line.test.js tests/stages.test.js tests/render.test.js tests/enforcement.test.js tests/pipeline-doc.test.js tests/gate-check.test.js tests/gate-problems.test.js tests/gate-format.test.js tests/gate-write.test.js tests/gate-preanswer.test.js tests/gate-askhuman.test.js
  git add tests/gate-stem-line.test.js lib/stages.js lib/handoff.js docs/02-architecture/pipeline.md
  ```

  `tests/render.test.js` 或 `stages.test.js` 紅於字數時，不放寬上限，把句子再縮短到過；其他測試紅於換行題幹時，見 Risks。

## Task 4: 使用者在 station 看新版面與新形狀的 gate 並接受，gate-check 仍通過

**Files:**
- Modify: `docs/90-agent/todo/gate-25.md` — Step 5 的 `todo.js done` 改它的狀態，沒有人手改
- Read: `hooks/gate.js` — gate-check 的入口，不改

**Interfaces:**
- Consumes: Task 1 的規則文件、Task 2 的新版 gate 頁、Task 3 的新規則與檢查
- Produces: 使用者的接受（或要調整的地方）；接受後 gate-25 結案

**Dispatch:** user — the user judges the layout by eye in the running station; no subagent can see the page for them.

- [ ] **Step 1: 起 station，開有 gate 的 session 的 gate 頁**

  ```
  node scripts/station.js serve
  ```

  在瀏覽器開 `/f/<id>/gate`，`<id>` 用目前停在 gate 的 session（本任務自己的 session 即可）。看三件事：題幹是否一眼先看到；選項標籤與它下面的說明是否分得出兩層；建議那一項是否明顯但不吵。也縮窄視窗到 1180px 以下看單欄。

  再看一個真的 AskUserQuestion：本 session 在下一個 gate 用新規則的形狀問（題幹一行、各選項說明先寫後果），使用者判斷這個形狀比以前好讀，同一題在 station 的 gate 頁上也看一次，兩邊層次一致才算過。

- [ ] **Step 2: 使用者說接受，或指出要調的地方**

  要調：只改兩處，`docs/90-agent/reference/gate-layout.md` 的層次表字級與 `assets/station/gate-frame.css` 同一條規則，`tests/station-gate-layout.test.js` 會比對兩處是否一致。調完重看，直到使用者接受。

- [ ] **Step 3: gate-check 仍通過**

  ```
  node --test tests/gate-check.test.js tests/gate-problems.test.js tests/gate-format.test.js tests/gate-check-review.test.js tests/gate-layout-doc.test.js tests/station-gate-layout.test.js
  node F:/ymlab/fankeel-dist/scripts/suite.js --fast
  ```

  `hooks/gate.js` 本計畫沒動，`lib/handoff.js` 只多了 Task 3 的換行檢查，所以這些測試應與動工前同樣綠；整套有紅，先比較 `git diff --stat` 是不是只有 Task 1 至 3 列的檔，再判斷是不是本計畫造成。

- [ ] **Step 4: 使用者接受後結案**

  前面三個 task 的 commit 由 build 迴圈做；取最後一個 commit 的 sha，然後：

  ```
  node F:/ymlab/fankeel-dist/scripts/todo.js done gate-25 --sha <sha>
  ```

## Coverage

| promise | task |
|---|---|
| gate-25 所有 gate 的排版要重新調整 — 讀本文，完成標準是使用者看過新版面 | Task 4 |
| station 的 gate 頁與 AskUserQuestion 的版面（題幹、選項、選項說明）兩者都要重新排 | Task 1（規則文件）、Task 2（gate 頁）、Task 3（AskUserQuestion 的規則文字與檢查） |
| 應成為一套重新設計過的版面，station gate 頁與 AskUserQuestion 形狀共用同一套層次與排列原則 | Task 1 |
| 讓人一眼看出題目、各選項與各自的說明 | Task 2 |
| 完成標準：使用者在 station 的 gate 頁上看過新版面並接受 | Task 4 |
| 且 gate-check 仍然通過 | Task 4 Step 3，Task 1 與 Task 3 的測試也跑 `gateProblems` |
