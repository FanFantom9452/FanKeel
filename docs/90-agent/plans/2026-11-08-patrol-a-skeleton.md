---
status: design-intent
last_verified: 2026-11-08
---

# 桌面站載入補骨架屏（design-10）Implementation Plan

**Goal:** 桌面站三處載入態（對話 tab、session 概覽的細節讀數、細節 tab 的 `detailNote`）從一行「讀取中…」文字改成與版面同形的骨架，並有測試固定。
**Architecture:** 骨架標記由 `session-talk.js` 的 `skel(label, kind)` 一處產生（純字串，不依賴 K），樣式寫在 `session-talk.css`（已由 `index.html` 載入，不碰 2326 行的 `station.css`）；`session-body.js` 與 `station.js` 經 `window.FK_STALK` 取用，取不到就退回原本的文字，所以沒有 `FK_STALK` 的測試環境行為不變。形狀與動畫照 `mobile.css` 的 `.sk-row`／`.sk-b`（只讀），但類名另取 `skl-*`，避免與手機頁樣式表同名。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，無第三方依賴；桌面站腳本是 IIFE、ES5 風格。
**Spec:** ../records/task-20261107T175528/survey.md

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`、`CONTRIBUTING.md` 與 `package.json` 取出：

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`。
- 測試：`node --test`；「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」`skel` 是新 export，由 Task 1 的測試 import；新測試檔必須 `git add`。
- `package.json`：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；implementer 只跑自己的測試檔，不跑整套。
- 無新依賴：`package.json` 沒有 `dependencies`，不得加。
- Node `>=22.13`（`package.json` `engines.node`）。
- 桌面站文字不得設在 11px 以下（`tests/station-css-floor.test.js`）；新規則不寫 `font-size`。
- `assets/station/mobile.css` 是 B 組的檔，本計畫只讀、不改；`assets/station/i18n.js` 本計畫不改（骨架的無障礙文字沿用既有 key `ses.talkLoading`、`stalk.loading`、`ses.loadingDetail`、`det.loadingDetail`）。
- 讀檔上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js`）；`assets/station/station.js` 共 1961 行，以行範圍標示。
- 風格照各檔現狀：桌面站腳本 4 空白縮排、單引號、`var`、分號；CSS 一條規則一行。
- 版本號只能由 `scripts/version.js` 動，不手改；版本與 commit 由 controller 在 land 處理。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案。

## Risks

- 骨架標記放進 `<p class="tally">` 原本的位置，若外層是 `<p>`，`<div>` 會被瀏覽器拆開 — Task 1、Task 2 — `skel` 一律回 `<div>`（talk、detail）或 `<span>`（inline），呼叫處不再包 `<p>`；測試斷言輸出不含 `<p class="tally">讀取`。
- 既有測試用 `includes('讀取中…')`／`includes('讀取細節…')` 找載入文字 — Task 1、Task 2 — 骨架把同一句文字放進 `.skl-vh`（螢幕閱讀器用，視覺隱藏），那些斷言維持通過；改完先跑 `tests/station-talk-redesign.test.js`、`tests/station-talk-acts.test.js`、`tests/station-session-redesign.test.js`。
- `tests/station-talk-view.test.js:98-99` 釘住 `'<p class="tally">讀取中…</p>'`，該測試的 `window` 沒有 `FK_STALK` — Task 2 — 因為取不到就退回原文字，那兩行不動也應維持通過；若紅，是 fallback 寫錯，不是改測試。
- `detailNote` 與 `#/s/zzz/talk` 要走哪條 hash 才會畫到，只有跑了才知道 — Task 2 — 探測過的結果：`#/s/s1/events` 與 `#/s/s1/plan` 畫出概覽讀數的「讀取細節…」，`#/s/s1/dispatch` 畫出 `detailNote`，`#/s/zzz/talk` 且 `serve:true` 走 `talkHtml`；測試先寫、先看紅。
- 動畫對 `prefers-reduced-motion` 使用者要關 — Task 1 — CSS 末尾加 `@media (prefers-reduced-motion:reduce)`，與 `mobile.css:71` 一致。

## Task 1: skel 產生器與骨架樣式，對話 tab 的載入態

**Files:**
- Modify: `assets/station/session-talk.js:186-232` — 新增 `skel(label, kind)`，`html()` 的 `h.total === null` 載入分支改用它，`api` 多匯出 `skel`
- Modify: `assets/station/session-talk.css` — 檔尾加 `.skl*` 規則與 keyframes
- Read: `assets/station/mobile.css` — `.sk-row`／`.sk-b`／`@keyframes sk` 的形狀（第 66-71 行），不改
- Test: `tests/station-skeleton-stalk.test.js`

**Interfaces:**
- Consumes: `loc(key, zh, vars)`（`session-talk.js` 內既有）
- Produces: `FK_STALK.skel(label: string, kind: 'talk' | 'detail' | 'inline') → string`。輸出的類名：`skl`（外框，`role="status" aria-busy="true"`）、`skl-vh`（視覺隱藏的 label）、`skl-b`（條）、`skl-s`（行內的短條）、`skl-in`（行內外框）、`skl-turn`、`skl-user`、`skl-claude`（對話列）、`skl-card`（細節卡）、寬度 `skl-w34`、`skl-w46`、`skl-w62`、`skl-w71`、`skl-w84`、`skl-w92`。`label` 由呼叫端用 `loc()` 傳入，不再跳脫。

**Dispatch:** implementer, sonnet — the plan carries the markup and the CSS; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/station-skeleton-stalk.test.js`:

  ```js
  'use strict';

  // design-10: the desktop station draws a loading shape, not a line of text.
  // skel() is the one place that writes it; every class it emits has a rule in
  // session-talk.css; the 對話 tab's first-page wait is a skeleton whose
  // screen-reader label is still the old sentence.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');

  const M = require('../assets/station/session-talk.js');
  const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-talk.css'), 'utf8');

  test('skel(): a status region with the label hidden from sight and bars hidden from readers', () => {
      for (const kind of ['talk', 'detail', 'inline']) {
          const h = M.skel('讀取中…', kind);
          assert.match(h, /role="status" aria-busy="true"/, kind);
          assert.ok(h.includes('<span class="skl-vh">讀取中…</span>'), kind);
          assert.match(h, /<span class="skl-b [^"]*" aria-hidden="true"><\/span>/, kind);
          assert.doesNotMatch(h, /<p[ >]/, kind + ': no <p> around block bars');
      }
      assert.match(M.skel('x', 'talk'), /skl-turn skl-user/);
      assert.match(M.skel('x', 'talk'), /skl-turn skl-claude/);
      assert.match(M.skel('x', 'detail'), /skl-card/);
      assert.match(M.skel('x', 'inline'), /^<span class="skl skl-in"/);
  });

  test('every class skel() emits has a rule in session-talk.css', () => {
      const seen = new Set();
      for (const kind of ['talk', 'detail', 'inline']) {
          for (const m of M.skel('x', kind).matchAll(/class="([^"]+)"/g)) m[1].split(/\s+/).forEach((c) => seen.add(c));
      }
      assert.ok(seen.size >= 10, [...seen].join(' '));
      for (const c of seen) assert.ok(CSS.includes('.' + c), c + ' has no rule');
      assert.match(CSS, /@keyframes skl\{/);
      assert.match(CSS, /prefers-reduced-motion:reduce\)\{[^}]*\.skl-b\{animation:none\}/);
  });

  test('the 對話 tab before its first page is a talk skeleton that still says 讀取中…', () => {
      for (const held of [undefined, { turns: [], total: null, state: 'loading' }]) {
          const h = M.html('abc', held, {});
          assert.match(h, /class="skl"/);
          assert.match(h, /skl-turn skl-user/);
          assert.ok(h.includes('讀取中…'), 'label kept for readers');
          assert.doesNotMatch(h, /<p class="tally">讀取中…<\/p>/);
      }
  });

  test('a page already held keeps its inline 讀取中… tail, not a skeleton', () => {
      const h = M.html('abc', { total: 9, state: 'loading', counts: {}, turns: [{ kind: 'user', at: '2026-10-01T10:00:00.000Z', text: 'q' }] }, {});
      assert.ok(h.includes('<span>讀取中…</span>'));
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/station-skeleton-stalk.test.js
  ```

  預期第一、二、三個 test 失敗（`M.skel is not a function`），第四個已通過。

- [ ] **Step 3: 寫 `skel` 並接上載入分支**

  In `assets/station/session-talk.js`, directly above `function html(id, held, o) {`, add:

  ```js
      // Guide rule 5: a wait draws the shape of what is coming, not a sentence.
      // `label` is the old sentence, kept for screen readers; the bars are
      // aria-hidden. Always a <div> or <span>, never inside a <p>.
      function skBar(cls) { return '<span class="skl-b ' + cls + '" aria-hidden="true"></span>'; }
      function skel(label, kind) {
          var vh = '<span class="skl-vh">' + label + '</span>';
          if (kind === 'inline') return '<span class="skl skl-in" role="status" aria-busy="true">' + vh + skBar('skl-s') + '</span>';
          var rows = kind === 'talk'
              ? '<div class="skl-turn skl-user">' + skBar('skl-w46') + '</div>'
                  + '<div class="skl-turn skl-claude">' + skBar('skl-w92') + skBar('skl-w84') + skBar('skl-w62') + '</div>'
                  + '<div class="skl-turn skl-user">' + skBar('skl-w34') + '</div>'
                  + '<div class="skl-turn skl-claude">' + skBar('skl-w84') + skBar('skl-w71') + '</div>'
              : '<div class="skl-card">' + skBar('skl-w62') + skBar('skl-w34') + '</div>'
                  + '<div class="skl-card">' + skBar('skl-w71') + skBar('skl-w46') + '</div>'
                  + '<div class="skl-card">' + skBar('skl-w84') + skBar('skl-w34') + '</div>';
          return '<div class="skl" role="status" aria-busy="true">' + vh + rows + '</div>';
      }

  ```

  In `assets/station/session-talk.js`, in `html()`, replace

  ```js
                : '<p class="tally">' + loc('stalk.loading', '讀取中…') + '</p>';
  ```

  with, in `assets/station/session-talk.js`:

  ```js
                : skel(loc('stalk.loading', '讀取中…'), 'talk');
  ```

  And in `assets/station/session-talk.js`, replace `var api = { html: html, step: step, EN: EN };` with:

  ```js
      var api = { html: html, step: step, skel: skel, EN: EN };
  ```

- [ ] **Step 4: 加樣式**

  Append to the end of `assets/station/session-talk.css`:

  ```css
  /* design-10 / guide rule 5: the loading shape (session-talk.js skel()); the pulse is mobile.css's .sk-b, under its own names */
  .skl{position:relative;display:block}
  .skl-vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .skl-b{display:block;height:14px;border-radius:var(--r-sm);background:var(--inset);animation:skl 1.4s ease-in-out infinite}
  .skl-s{height:11px;width:84px}
  .skl-in{display:inline-block;vertical-align:middle}
  .skl-turn{display:flex;max-width:760px;margin:14px auto}
  .skl-user{justify-content:flex-end}
  .skl-user .skl-b{height:38px;border-radius:16px 16px 4px 16px}
  .skl-claude{flex-direction:column;gap:8px}
  .skl-claude .skl-b{height:12px}
  .skl-card{display:grid;gap:8px;min-height:76px;margin-bottom:8px;padding:16px;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule)}
  .skl-w34{width:34%}
  .skl-w46{width:46%}
  .skl-w62{width:62%}
  .skl-w71{width:71%}
  .skl-w84{width:84%}
  .skl-w92{width:92%}
  @keyframes skl{0%,100%{opacity:1}50%{opacity:.45}}
  @media (prefers-reduced-motion:reduce){.skl-b{animation:none}}
  ```

- [ ] **Step 5: 跑測試，確認通過**

  ```
  node --test tests/station-skeleton-stalk.test.js tests/station-talk-redesign.test.js tests/station-css-floor.test.js tests/station-css-dead.test.js
  ```

- [ ] **Step 6: Stage**

  ```
  git add tests/station-skeleton-stalk.test.js assets/station/session-talk.js assets/station/session-talk.css
  git commit -m "feat: design-10 — talk tab loads as a skeleton, skel() and its styles"
  ```

## Task 2: 對話面板、概覽讀數、細節 tab 的載入態改用骨架

**Files:**
- Modify: `assets/station/session-body.js:410-416` — `sessionHeadHtml` 的「讀取細節…」子行
- Modify: `assets/station/session-body.js:564-571` — `talkHtml` 的 `h.total === null` 載入分支（`loading` 變數不動）
- Modify: `assets/station/station.js:790-796` — `detailNote` 的載入分支
- Read: `tests/station-src.js` — 新測試用它取 `SRC`，不改
- Test: `tests/station-skeleton-body.test.js`

**Interfaces:**
- Consumes: `window.FK_STALK.skel(label: string, kind: 'talk' | 'detail' | 'inline') → string`（Task 1）；`w`（`session-body.js` 的 `K.w`、`station.js` 的 `w`）；`loc`
- Produces: none（`talkHtml`、`sessionHeadHtml`、`detailNote` 簽名不變；沒有 `FK_STALK` 時輸出與現在逐字相同）

**Dispatch:** implementer, sonnet — three call sites, each a few lines the plan spells out; transcription plus a vm-booted test.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/station-skeleton-body.test.js`:

  ```js
  'use strict';

  // design-10: the three waits the desktop station used to print as a line of
  // text. station.js is booted as the browser runs it (every script of
  // index.html), once per hash, with a fetch that never answers.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const vm = require('node:vm');

  const { SRC } = require('./station-src.js');
  const NOW = Date.parse('2026-10-01T12:00:00.000Z');
  const PK = 'F:\\ws\\alpha';

  function page(hash) {
      const els = {};
      const el = () => ({ innerHTML: '', textContent: '', className: '', attrs: {}, style: {}, hidden: false,
          setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute() { return null; }, hasAttribute() { return false; },
          removeAttribute() {}, appendChild() {}, addEventListener() {}, focus() {}, classList: { add() {}, remove() {}, toggle() {} } });
      els.page = el();
      const win = { location: { hash }, addEventListener() {}, scrollTo() {}, setInterval: () => 1, setTimeout: () => 1, clearTimeout() {},
          navigator: { language: 'zh-TW' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
          STATION: { generatedAt: new Date(NOW).toISOString(), configDir: 'C:\\cfg', pricesVerified: '2026-09-24', serve: true, nonce: 'N0NCE',
              projects: [{ root: PK, gone: false, unreadable: 0, build: [], mapAt: null, docs: [] }],
              profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: {} }, profileKeys: {}, classes: {},
              sessions: [{ id: 's1', pkey: PK, root: PK, task: 't-s1', state: 'live', route: ['survey', 'build'], stage: 'build',
                  stages: [], notes: [], claims: [], conflicts: [], burn: 0, backtracks: 0, updated: NOW - 1000,
                  started: new Date(NOW - 120000).toISOString(), days: [], hasDetail: true }] } };
      const doc = { hidden: false, documentElement: el(), body: el(), title: '', head: { appendChild() {} },
          getElementById: (id) => els[id] || (els[id] = el()), addEventListener() {}, createElement: el,
          querySelectorAll: () => [], querySelector: () => null };
      vm.runInNewContext(SRC, { window: win, document: doc, URLSearchParams, fetch: () => new Promise(() => {}), module: { exports: {} } });
      return els.page.innerHTML;
  }

  test('a session whose detail has not arrived: the readout\'s sub line and the tab body are skeletons', () => {
      for (const hash of ['#/s/s1/events', '#/s/s1/plan']) {
          const h = page(hash);
          assert.match(h, /<span class="skl skl-in" role="status"/, hash + ' readout');
          assert.match(h, /class="skl" role="status"/, hash + ' body');
          assert.ok(h.includes('讀取細節…'), hash + ' label kept for readers');
          assert.doesNotMatch(h, /<p class="tally">讀取細節…<\/p>/, hash);
      }
  });

  test('the dispatch tab waiting for its detail is a skeleton too', () => {
      const h = page('#/s/s1/dispatch');
      assert.match(h, /skl-card/);
      assert.doesNotMatch(h, /<p class="tally">讀取細節…<\/p>/);
  });

  test('a session in no registry: its conversation, before the first page, is a talk skeleton', () => {
      const h = page('#/s/zzz/talk');
      assert.match(h, /skl-turn skl-user/);
      assert.ok(h.includes('讀取中…'));
      assert.doesNotMatch(h, /<p class="tally">讀取中…<\/p>/);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/station-skeleton-body.test.js
  ```

  預期三個 test 都失敗（找不到 `skl`）。

- [ ] **Step 3: 概覽讀數的子行**

  In `assets/station/session-body.js`, in `sessionHeadHtml`, replace

  ```js
  m ? loc('ses.nGates', '{n} 次 gate', { n: m.waits.length }) : loc('ses.loadingDetail', '讀取細節…'))
  ```

  with, in `assets/station/session-body.js`:

  ```js
  m ? loc('ses.nGates', '{n} 次 gate', { n: m.waits.length }) : waitNote(loc('ses.loadingDetail', '讀取細節…'), 'inline'))
  ```

  and in `assets/station/session-body.js`, directly above `function sessionHeadHtml(s, x) {`, add:

  ```js
        // design-10: a wait is a shape (session-talk.js skel()), the old sentence
        // only where that module is not loaded.
        function waitNote(text, kind) {
            return w.FK_STALK && w.FK_STALK.skel ? w.FK_STALK.skel(text, kind) : text;
        }
  ```

- [ ] **Step 4: 對話面板的載入分支**

  In `assets/station/session-body.js`, in `talkHtml`, replace

  ```js
                      : '<p class="tally">' + loading + '</p>';
  ```

  with, in `assets/station/session-body.js`:

  ```js
                      : (w.FK_STALK && w.FK_STALK.skel ? w.FK_STALK.skel(loading, 'talk') : '<p class="tally">' + loading + '</p>');
  ```

  （同一函式後面 `h.state === 'loading' ? '<span>' + loading + '</span>'` 的行內尾巴不動。）

- [ ] **Step 5: 細節 tab 的 `detailNote`**

  In `assets/station/station.js`, replace the whole `detailNote` function (lines 790-796) with:

  ```js
      function detailNote(s) {
          var text = !s.hasDetail
              ? loc('det.noTranscriptOnMachine', '這台機器的 config dir 裡沒有這個 session 的 transcript，所以沒有 context、階段順序、派工與過程還原')
              : LS.status(s.id) === 'failed' ? loc('det.detailFileUnreadable', '細節檔讀不到：station/detail/{id}.js', { id: esc(s.id) })
                  : null;
          // design-10: still loading is a shape; the two sentences above are answers, so they stay text.
          if (text === null) {
              var wait = loc('det.loadingDetail', '讀取細節…');
              return w.FK_STALK && w.FK_STALK.skel ? w.FK_STALK.skel(wait, 'detail') : '<p class="tally">' + wait + '</p>';
          }
          return '<p class="tally">' + text + '</p>';
      }
  ```

- [ ] **Step 6: 跑測試，確認通過**

  ```
  node --test tests/station-skeleton-body.test.js tests/station-talk-view.test.js tests/station-talk-redesign.test.js tests/station-talk-acts.test.js tests/station-talk-page.test.js tests/station-session-redesign.test.js tests/station-mod-session-body.test.js
  ```

- [ ] **Step 7: Stage**

  ```
  git add tests/station-skeleton-body.test.js assets/station/session-body.js assets/station/station.js
  git commit -m "feat: design-10 — session readout, talk panel and detail tabs load as skeletons"
  ```

## Task 3: 在真的桌面站頁面上看一眼，然後結案

**Files:**
- Modify: `docs/90-agent/todo/design-10.md` — 由 `todo.js done` 結案（不手改）

**Interfaces:**
- Consumes: Task 1、Task 2 已提交的 sha
- Produces: design-10 條目結案

**Dispatch:** user — 要在真的瀏覽器看載入態與深淺色，沒有 subagent 可代；使用者看過再說可以結案。

- [ ] **Step 1: 開站**

  ```
  node scripts/station.js serve --open
  ```

- [ ] **Step 2: 看三處**（開發者工具 Network 設 Slow 3G，或重新整理時看）

  一、任一 session 頁的「對話」tab：第一頁回來前是兩個你的氣泡、兩段 Claude 的文字條，而不是一行字；二、同一頁的概覽讀數「等你回答」下面是一條短條，不是「讀取細節…」；三、「事件」或「派工」tab 在細節檔還沒到時是三張卡片形狀。深色與淺色各看一次；系統設「減少動態效果」時條不再閃。

- [ ] **Step 3: 結案**

  使用者說看過、可以後，用 Task 2 的 sha：

  ```
  node F:/ymlab/fankeel-dist/scripts/todo.js done design-10 --sha <sha>
  ```

## Coverage

| promise | task |
|---|---|
| 守則第 5 條：session-body.js talkHtml、session-talk.js、station.js detailNote 的載入狀態只有「讀取中…」文字，改成與版面同形的骨架。 | Task 1、Task 2 |
| 位置：assets/station/session-body.js:414,566-583（ses.talkLoading）、session-talk.js:25（stalk.loading）、station.js:794（det.loadingDetail）、i18n.js:110,146,312。 | Task 1、Task 2（`i18n.js` 三個 key 不改，沿用為骨架的無障礙 label） |
| 做法比照手機頁的骨架（mobile.css 的 skeleton 規則），加測試固定載入態輸出骨架。 | Task 1、Task 2 |
| 要動 session-body.js、session-talk.js、station.js、station.css 四個檔，超過任務三檔上限。 | struck — 樣式改放已載入的 `session-talk.css`，不動 `station.css`，拆成兩個任務各不超過三檔 |
