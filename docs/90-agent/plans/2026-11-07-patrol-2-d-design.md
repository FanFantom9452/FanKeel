---
status: design-intent
last_verified: 2026-11-07
---

# 手機頁 UI 守則 Implementation Plan

**Goal:** 把 ux_snacks 的 UI 守則從 untracked 的 tmp 搬進 `docs/90-agent/reference/`，並用前 10 條審一遍監控站手機頁（`/m`），能量測的違反處逐項修掉並各配一個測試，需要使用者裁決的設計判斷留給最後的 user 任務。
**Architecture:** 守則頁是一份 reference 頁加 `docs/README.md` 的索引列，由一個測試固定它的路徑與十條原則。手機頁的審查結果拆成三個各有測試的修正（觸控目標、骨架屏、動詞加結果的按鈕文字），其餘三條是設計取捨（間距尺度、色數、深色模式）以及兩條需要在畫面上看過的（單一主按鈕、數字脈絡），交給使用者。
**Tech Stack:** Node >=22.13（`package.json` engines），`node --test`；手機頁是 `assets/station/mobile.js`（2306 行）加 `assets/station/mobile.css`（1019 行），無依賴可加。
**Spec:** `../records/task-20261107T032623/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`（1787 個 markdown，HEAD 969ba5d9e）、`CONTRIBUTING.md`、`package.json` 與 `.fankeel/docs.json` 整理。本 repo 沒有 `CLAUDE.md`，慣例寫在 `CONTRIBUTING.md`。

- 檔案分類跟 `.fankeel/docs.json` 的 `audience` preset：`docs/90-agent/reference` 是 agent 用的 reference，新頁在同一個變更裡要有 `docs/README.md` 的索引列（CONTRIBUTING「A new or renamed page gets its index row in the same change」）。
- reference 頁的 frontmatter 三行：`status: current`、`last_verified: <日期>`、`source_of_truth: <路徑>`（見 `docs/90-agent/reference/station.md` 開頭）。
- 測試用 `node --test`，新檔要先 `git add` 才能被 `tests/source.test.js` 看到；每個匯出名稱要有 importer（CONTRIBUTING Tests 列）。
- 版本號只用 `scripts/version.js` 動，不手改（CONTRIBUTING Version numbers 列）。
- Node 版本下限 `"node": ">=22.13"`；`package.json` 沒有 dependencies，不得新增。
- 測試指令：`npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`npm run test:fast` 多一個 `--test-skip-pattern=@slow`。實作者只跑自己那一個測試檔。
- 手機頁既有測試的做法：`tests/station-mobile-polish.test.js` 以 `css.split('\n').find(l => l.startsWith(sel + '{'))` 讀單條 CSS 規則；`tests/station-mobile-shell.test.js`、`tests/station-mobile-page.test.js` 以 `require('../assets/station/mobile.js')` 的 `P.screen(M, P.parseRoute(hash), NOW, ui)` 讀 HTML。新測試照這兩種寫。
- 已被別的條目涵蓋、本計畫只引用不重做：render-3（`scripts/render.js` 自動 a11y 檢查，含 44x44）、design-7（用守則審 mockup）、station-73（小於 12px 的字級）。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案（用法見 `todo.js` 無引數時印的 usage）。

## Risks

- 守則頁的來源檔 `.fankeel/tmp/ux_snacks/guide.md` 是 untracked，其他 session 的 `npm run clean`（`scripts/tmp-clean.js`）可能先刪掉它 — Task 1 — 先確認檔案還在，不在就停下來回報，不要憑記憶重寫。
- 守則頁內含 368 條與大量 tiktok 連結，`docs-check` 可能對外部連結或行數有意見 — Task 1 — 先跑 `node F:/ymlab/fankeel-dist/scripts/docs-check.js` 看這一頁有沒有被報。
- `.ab .bk` 從 36 放大到 44 會推擠標題列 — Task 2 — 同時把 `margin-left` 由 `-8px` 改 `-12px`，讓箭頭視覺位置不動，再跑 `tests/station-mobile-shell.test.js`。
- `screen()` 在 `M === null` 時畫骨架，可能打到既有的 `P.screen(null, …)` 呼叫 — Task 3 — 既有呼叫全是 `mode: 'pair'` 或 `'off'`，骨架只在 `mode: 'app'` 且路由是首頁時出現，先 grep `screen(null` 確認。
- 按鈕文字可能被既有測試用字面比對 — Task 4 — 先 grep `配對`、`重試` 在 `tests/` 的出現處，已查過目前沒有字面比對，仍要跑 `station-mobile-page.test.js` 與 `station-mobile-compact-flow.test.js`。

## Task 1: 守則頁進 reference，並記下十條的審查結果

**Files:**
- Modify: `docs/90-agent/reference/ui-guide.md` — 新檔：frontmatter 加 `.fankeel/tmp/ux_snacks/guide.md` 全文
- Modify: `docs/README.md` — 在 reference 索引表加一列指到 `ui-guide.md`
- Read: `assets/station/station.css` — 桌面站的樣式與 token，審查用
- Read: `assets/station/station.js` — 桌面站的頁面腳本，審查用
- Test: `tests/ui-guide-page.test.js`
- Test: `tests/ui-guide-review.test.js`

**Interfaces:**
- Consumes: none
- Produces: `## 審查結果` 小節，表列 `| 1 |` 到 `| 10 |`，每列「手機頁」「桌面站」兩欄，結尾為 `已修正`、`不適用（…）` 或 `未修正，轉 <todo id>`，Task 5 在其中補使用者裁決；路徑 `docs/90-agent/reference/ui-guide.md`，內含 `## 最常出現的 10 條原則` 與編號 1–10 的條目；Task 5 以這十條為審查準則。

**Dispatch:** implementer, sonnet — 搬檔加 frontmatter 加一個測試，計畫已給全部內容。

- [ ] **Step 1: 先寫失敗的測試**

寫 `tests/ui-guide-page.test.js`：

```js
'use strict';
// design-9: the @ux_snacks UI guide lives in the repo at one fixed path, indexed, with its ten leading principles.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PAGE = path.join(ROOT, 'docs', '90-agent', 'reference', 'ui-guide.md');

test('ui-guide: frontmatter names its status, date and sources', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\nsource_of_truth: [^\n]*assets\/station\/mobile\.css/);
});

test('ui-guide: the ten leading principles are numbered 1 to 10', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^## 最常出現的 10 條原則$/m);
    for (let n = 1; n <= 10; n++) assert.match(text, new RegExp('^' + n + '\\. \\*\\*', 'm'), 'principle ' + n);
});

test('ui-guide: docs/README.md indexes it', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'docs', 'README.md'), 'utf8');
    assert.match(readme, /\]\(90-agent\/reference\/ui-guide\.md\)/);
});
```

- [ ] **Step 2: 跑測試看它失敗**

```sh
git add tests/ui-guide-page.test.js
node --test tests/ui-guide-page.test.js
```

預期三個測試都失敗（頁不存在）。

- [ ] **Step 3: 建頁**

來源檔不在就停（見 Risks）。在 repo 根目錄：

```sh
test -f .fankeel/tmp/ux_snacks/guide.md || { echo "guide.md gone"; exit 1; }
{ printf -- '---\nstatus: current\nlast_verified: 2026-11-07\nsource_of_truth: assets/station/mobile.css, assets/station/mobile.js\n---\n\n'; cat .fankeel/tmp/ux_snacks/guide.md; } > docs/90-agent/reference/ui-guide.md
printf '\n[Back to the front page](../../README.md)\n' >> docs/90-agent/reference/ui-guide.md
git add docs/90-agent/reference/ui-guide.md
```

- [ ] **Step 4: 加索引列**

在 `docs/README.md` 開頭的「問題 → 頁」表（含 `todo.md` 那一列的那張，約第 47 行），緊接 `| What a TODO entry file holds … |` 之後加：

```markdown
| Which UI rules the station's phone page is checked against, and where the 368 come from | [ui-guide.md](90-agent/reference/ui-guide.md) |
```

- [ ] **Step 5: 跑測試與 docs-check**

```sh
node --test tests/ui-guide-page.test.js
node F:/ymlab/fankeel-dist/scripts/docs-check.js
```

測試三個通過；`docs-check` 沒有報 `ui-guide.md`。有報就依訊息修（連結寫法、行數上限），不要把頁面刪減。

- [ ] **Step 6: Commit（守則頁）**

```sh
git add tests/ui-guide-page.test.js docs/90-agent/reference/ui-guide.md docs/README.md
git commit -m "docs: file the ux_snacks UI guide under reference"
```

### 桌面站審查與審查結果表

審查依據：守則前 10 條，對象是桌面監控站的頁面（`assets/station/station.css`、`assets/station/station.js` 與各 `*-page.js`）。手機頁的修正在 Task 2–4；第 7 條（觸控目標）桌面站用滑鼠，44pt 的自動檢查另屬 render-3，這裡記不適用；第 8、9、10 條共用 `station.css` 的 token，裁決跟 Task 5 一起問，這裡先量。本任務把十條的結果與手機頁已查兩條（錯誤訊息位置、即時回饋）寫進 `ui-guide.md` 的 `## 審查結果`，並用測試固定「十條各有一行、結尾合法」。

- [ ] **Step 7: 先寫失敗的測試**

寫 `tests/ui-guide-review.test.js`：

```js
'use strict';
// design-9: every one of the ten leading rules has a recorded verdict for the phone page and the desktop station.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PAGE = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'ui-guide.md');
const END = /(已修正|不適用（[^）]+）|未修正，轉 [a-z]+-\d+)\s*$/;

test('ui-guide review: ten rows, each cell ends in a verdict', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    const at = text.indexOf('\n## 審查結果');
    assert.ok(at >= 0, 'no 審查結果 section');
    const rows = text.slice(at).split('\n').filter(l => /^\| (\d+) \|/.test(l));
    assert.deepEqual(rows.map(l => Number(/^\| (\d+) \|/.exec(l)[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const row of rows) {
        const cells = row.split('|').slice(1, -1).map(c => c.trim());
        assert.equal(cells.length, 4, row);
        assert.match(cells[2], END, 'phone: ' + row);
        assert.match(cells[3], END, 'desktop: ' + row);
    }
});
```

- [ ] **Step 8: 跑測試看它失敗**

```sh
git add tests/ui-guide-review.test.js docs/90-agent/reference/ui-guide.md
node --test tests/ui-guide-review.test.js
```

預期失敗（沒有 `## 審查結果`）。

- [ ] **Step 9: 量桌面站**

```sh
grep -c "<button" assets/station/station.js assets/station/session-page.js assets/station/settings-page.js
grep -n "btn-primary\|\.primary{" assets/station/station.css | head
grep -n "Loading…\|loadingDetail\|skeleton\|\.sk" assets/station/*.js assets/station/station.css | head
grep -n "aria-invalid\|field-err\|\.err{" assets/station/*.js assets/station/station.css | head
```

依輸出對照第 1–6 條：每頁實心主按鈕是否多於一個、按鈕字是否為泛稱、錯誤是否貼在欄位下、載入是否只有文字、操作後是否有回饋。每個具體違反：改動不超過三個檔就在本任務修並加測試；否則開 TODO（`node F:/ymlab/fankeel-dist/scripts/todo.js new …`）取得 id。量不出違反的寫 `不適用（…）` 並寫明查了什麼。

- [ ] **Step 10: 填表**

在 `docs/90-agent/reference/ui-guide.md` 末尾加下面這個小節。手機頁欄是已知結果；桌面站欄依 Step 9 的量測填；第 8、9、10 條與第 1、4 條的 `轉 design-9` 是占位，Task 5 取得裁決後逐格改寫成合法結尾。

```md
## 審查結果

| # | 原則 | 手機頁 | 桌面站 |
|---|---|---|---|
| 1 | 單一主按鈕 | 未修正，轉 design-9 | 未修正，轉 design-9 |
| 2 | 動詞加結果 | 已修正 | 未修正，轉 design-9 |
| 3 | 錯誤貼在欄位下 | 不適用（配對碼錯誤 pcode-err 已緊接輸入欄下方，無違反） | 未修正，轉 design-9 |
| 4 | 數字附脈絡 | 未修正，轉 design-9 | 未修正，轉 design-9 |
| 5 | 骨架屏 | 已修正 | 未修正，轉 design-9 |
| 6 | 操作後立即回饋 | 不適用（配對中、上傳百分比、按鈕 disabled 已有，無違反） | 未修正，轉 design-9 |
| 7 | 觸控目標 44pt | 已修正 | 不適用（滑鼠指標，44pt 的自動檢查屬 render-3） |
| 8 | 8pt 間距 | 未修正，轉 design-9 | 未修正，轉 design-9 |
| 9 | 約四色 | 未修正，轉 design-9 | 未修正，轉 design-9 |
| 10 | 深色獨立設計 | 未修正，轉 design-9 | 未修正，轉 design-9 |
```

- [ ] **Step 11: 跑測試並提交**

```sh
node --test tests/ui-guide-review.test.js
node --test tests/ui-guide-page.test.js
git add docs/90-agent/reference/ui-guide.md tests/ui-guide-review.test.js
git commit -m "docs: record the ten-rule review of the phone page and the desktop station"
```

## Task 2: 手機頁觸控目標補到 44

審查依據：守則第 7 條。`assets/station/mobile.css` 有三處可點目標小於 44：`.ab .bk`（第 24 行，36×36 的返回鈕）、`.ph-n`（第 548 行，`min-height:40px`）、`.ph-lim summary`（第 552 行，`min-height:40px`）。render-3 的自動檢查另案做；本任務只修已量到的三處。

**Files:**
- Modify: `assets/station/mobile.css:20-560` — 三條規則放大到 44
- Test: `tests/station-mobile-touch.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 三條規則改數字，測試照 `station-mobile-polish.test.js` 的 `rule()` 寫法。

- [ ] **Step 1: 先寫失敗的測試**

寫 `tests/station-mobile-touch.test.js`：

```js
'use strict';
// design-9, guide rule 7: every tappable target on the phone page is at least 44 x 44.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const rule = sel => { const m = css.split('\n').find(l => l.startsWith(sel + '{')); assert.ok(m, sel); return m; };

test('touch: the app bar back button is 44 x 44 and keeps its arrow where it was', () => {
    const r = rule('.ab .bk');
    assert.match(r, /width:44px/);
    assert.match(r, /height:44px/);
    assert.match(r, /margin-left:-12px/);
});

test('touch: the photo count and the limit summary are at least 44 high', () => {
    assert.match(rule('.ph-n'), /min-height:44px/);
    assert.match(rule('.ph-lim summary'), /min-height:44px/);
});
```

- [ ] **Step 2: 跑測試看它失敗**

```sh
git add tests/station-mobile-touch.test.js
node --test tests/station-mobile-touch.test.js
```

預期兩個測試都失敗。

- [ ] **Step 3: 改 CSS**

在 `assets/station/mobile.css` 第 24 行，把 `.ab .bk` 規則改為（`assets/station/mobile.css`）：

```css
.ab .bk{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin-left:-12px;color:inherit}
```

第 548 與 552 行各把 `min-height:40px` 改成 `min-height:44px`（其餘宣告不動），例如 `.ph-n` 開頭變成：（`assets/station/mobile.css`）

```css
.ph-n{display:inline-flex;align-items:center;gap:5px;min-height:44px;
```

- [ ] **Step 4: 跑測試**

```sh
node --test tests/station-mobile-touch.test.js
node --test tests/station-mobile-shell.test.js
node --test tests/station-mobile-photos.test.js
```

預期全過。

- [ ] **Step 5: Commit**

```sh
git add assets/station/mobile.css tests/station-mobile-touch.test.js
git commit -m "fix: lift the phone page's back button and photo targets to 44px"
```

## Task 3: 首頁載入用骨架屏

審查依據：守則第 5 條。`load()`（`assets/station/mobile.js` 第 1913 行）要等 `/station/mobile.json` 回來才有 `st.M`；在那之前 `screen(null, …)` 走 `homeHtml({})` 畫一個空的清單，沒有任何載入跡象，內容出現時版面才跳出來。

**Files:**
- Modify: `assets/station/mobile.js:1-1480` — `screen()` 在首頁、`mode: 'app'`、`M === null` 時回骨架；新增 `skelHtml()` 與 `sk.load` 字串
- Modify: `assets/station/mobile.css:60-70` — `.sk-row`、`.sk-b` 與 `prefers-reduced-motion`
- Test: `tests/station-mobile-skeleton.test.js`

**Interfaces:**
- Consumes: `t(key)`、`ic()`、`parseRoute()`（同檔）
- Produces: `skelHtml() → string`（私有，`screen()` 內呼叫）

**Dispatch:** implementer, sonnet — 計畫已給 HTML、CSS 與接點；要先確認 `STR` 兩種語言的位置。

- [ ] **Step 1: 先寫失敗的測試**

寫 `tests/station-mobile-skeleton.test.js`：

```js
'use strict';
// design-9, guide rule 5: the home screen draws a skeleton while the first /station/mobile.json is on its way.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const NOW = new Date(2026, 10, 7, 9, 0).getTime();
const APP = () => ({ mode: 'app', draft: '', open: {}, note: '', sheet: false, photos: [], over: false, lim: false });

test('skeleton: no data yet on the home route draws three placeholder rows and says it is busy', () => {
    const html = P.screen(null, P.parseRoute(''), NOW, APP());
    assert.equal((html.match(/class="sk-row"/g) || []).length, 3);
    assert.match(html, /aria-busy="true"/);
    assert.match(html, /class="vh">[^<]+<\/span>/);
});

test('skeleton: once the data is here the placeholder is gone', () => {
    const html = P.screen({ host: 'pc', at: NOW, gates: [], tasks: [], stopped: [], done: [] }, P.parseRoute(''), NOW, APP());
    assert.doesNotMatch(html, /sk-row/);
});

test('skeleton: the pair and offline screens never get it', () => {
    assert.doesNotMatch(P.screen(null, null, NOW, { mode: 'pair', camera: false }), /sk-row/);
    assert.doesNotMatch(P.screen(null, null, NOW, { mode: 'off', host: 'pc' }), /sk-row/);
});

test('skeleton: the pulse stops under reduced motion', () => {
    assert.match(css, /\.sk-b\{[^}]*animation:sk /);
    assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.sk-b\{animation:none\}\}/);
});
```

- [ ] **Step 2: 跑測試看它失敗**

```sh
git add tests/station-mobile-skeleton.test.js
node --test tests/station-mobile-skeleton.test.js
```

預期失敗（沒有 `sk-row`）。

- [ ] **Step 3: 加骨架函式與接點**

在 `assets/station/mobile.js` 的 `homeHtml` 函式（第 756 行）正上方加：

```js
    // Guide rule 5: until the first mobile.json arrives, draw the list's shape rather than an empty page.
    function skelHtml() {
        var row = '<div class="sk-row"><span class="sk-b sk-t"></span><span class="sk-b sk-m"></span></div>';
        return '<div class="scr"><div class="pg"><div class="body" role="status" aria-busy="true"><span class="vh">'
            + t('sk.load') + '</span>' + row + row + row + '</div></div></div>';
    }
```

在 `screen()`（第 1471 行起）裡，緊接 `var r = R || parseRoute('');` 之後、`var at = …` 之前加：（`assets/station/mobile.js`）

```js
        if (M === null && u.mode === 'app' && r.view !== 'chat' && r.view !== 'unreg') return skelHtml();
```

`STR` 的兩種語言各加一個鍵。中文那一塊緊接第 23 行 `'sh.close': '關閉',` 之後：（`assets/station/mobile.js`）

```js
            'sk.load': '讀取中…',
```

英文那一塊緊接第 105 行 `'sh.close': 'Close',` 之後：（`assets/station/mobile.js`）

```js
            'sk.load': 'Loading…',
```

（兩個 `sh.close` 的所在行以 `grep -n "'sh.close'" assets/station/mobile.js` 為準；`M === null` 用嚴格比較，既有的 `screen(HOME, …)` 與 `mode: 'pair'|'off'` 呼叫都不受影響。）

- [ ] **Step 4: 加 CSS**

在 `assets/station/mobile.css` 的 `.lv` 動畫（第 65 行 `@keyframes lv` 之後）加：

```css
.sk-row{display:grid;gap:8px;margin-bottom:8px;padding:16px;min-height:76px;border-radius:var(--r);background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule)}
.sk-b{display:block;height:16px;border-radius:var(--r-sm);background:var(--inset);animation:sk 1.4s ease-in-out infinite}
.sk-t{width:62%}
.sk-m{width:38%;height:12px}
@keyframes sk{0%,100%{opacity:1}50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){.sk-b{animation:none}}
```

- [ ] **Step 5: 跑測試**

```sh
node --test tests/station-mobile-skeleton.test.js
node --test tests/station-mobile-page.test.js
node --test tests/station-mobile-shell.test.js
node --test tests/station-mobile-compact-flow.test.js
```

預期全過；`station-css-dead.test.js` 若列出新類別未被用到，確認 `sk-row`、`sk-b` 確實出現在 `skelHtml()`。

- [ ] **Step 6: Commit**

```sh
git add assets/station/mobile.js assets/station/mobile.css tests/station-mobile-skeleton.test.js
git commit -m "feat: draw a skeleton on the phone home until the first data arrives"
```

## Task 4: 手機頁按鈕文字寫成動詞加結果

審查依據：守則第 2 條。`assets/station/mobile.js` 裡兩個主按鈕的字太泛：`pair.go` 是「配對」／`Pair`（第 65、147 行，配對畫面的 `.cta`）、`off.retry` 是「重試」／`Retry`（第 66、148 行，離線畫面的 `.cta`）。`att.go`「接上這個 session」、`sh.send`「送出 N 個答案」已是動詞加受詞，不動。

**Files:**
- Modify: `assets/station/mobile.js:60-150` — 四個字串（中英各兩個）
- Test: `tests/station-mobile-labels.test.js`

**Interfaces:**
- Consumes: `P.screen(null, null, NOW, { mode: 'pair'|'off', … })`（`tests/station-mobile-compact-flow.test.js` 第 69–79 行的呼叫法）
- Produces: none

**Dispatch:** implementer, sonnet — 四個字串，測試照既有的 `P.screen` 呼叫法。

- [ ] **Step 1: 先寫失敗的測試**

寫 `tests/station-mobile-labels.test.js`：

```js
'use strict';
// design-9, guide rule 2: a primary button says the verb and what it does, not a bare verb.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');

const NOW = new Date(2026, 10, 7, 9, 0).getTime();

test('labels: the pairing button says what it pairs', () => {
    const html = P.screen(null, null, NOW, { mode: 'pair', camera: false, manual: true });
    assert.match(html, /class="cta" data-action="pair">配對這支手機<\/button>/);
});

test('labels: the offline retry says what it retries', () => {
    const html = P.screen(null, null, NOW, { mode: 'off', host: 'ymlab-pc' });
    assert.match(html, /data-act="retry">[\s\S]*重試連線<\/button>/);
});
```

- [ ] **Step 2: 跑測試看它失敗**

```sh
git add tests/station-mobile-labels.test.js
node --test tests/station-mobile-labels.test.js
```

預期兩個測試都失敗。

- [ ] **Step 3: 改字串**

在 `assets/station/mobile.js` 第 65 行（中文）把 `'pair.go': '配對'` 改為：

```js
'pair.go': '配對這支手機'
```

第 147 行（英文）把 `'pair.go': 'Pair'` 改為：（`assets/station/mobile.js`）

```js
'pair.go': 'Pair this phone'
```

第 66 行（中文）把 `'off.retry': '重試'` 改為：（`assets/station/mobile.js`）

```js
'off.retry': '重試連線'
```

第 148 行（英文）把 `'off.retry': 'Retry'` 改為：（`assets/station/mobile.js`）

```js
'off.retry': 'Retry connection'
```

（行內其他鍵不動；用 `grep -n "'pair.go'\|'off.retry'" assets/station/mobile.js` 確認四處。）

- [ ] **Step 4: 跑測試**

```sh
node --test tests/station-mobile-labels.test.js
node --test tests/station-mobile-page.test.js
node --test tests/station-mobile-compact-flow.test.js
```

預期全過。

- [ ] **Step 5: Commit**

```sh
git add assets/station/mobile.js tests/station-mobile-labels.test.js
git commit -m "fix: name what the pair and retry buttons do on the phone page"
```

## Task 5: 需要使用者過目的設計判斷，並結案 design-9

這些項目審查時看得到違反，但修法是設計取捨，不是猜得出來的；先量，再請使用者在手機或 mockup 上看過裁決。守則第 10 條裡「深色模式」的 token 在 `assets/station/station.css`（第 35、54 行），`/m` 的 `theme-color` 兩色在 `lib/mobile.js` 第 337–338 行。

**Files:**
- Modify: `docs/90-agent/todo/design-9.md` — 由 `todo.js done` 寫入完成欄位
- Modify: `docs/90-agent/reference/ui-guide.md` — 末尾 `## 審查結果` 補上使用者裁決與轉出的 TODO
- Read: `assets/station/mobile.css` — 量間距與色數
- Read: `assets/station/station.css` — 深色 token

**Interfaces:**
- Consumes: Task 1 的 `docs/90-agent/reference/ui-guide.md`、Task 1–4 的修正與 Task 1 寫下的 `## 審查結果` 小節
- Produces: none

**Dispatch:** user — 需要使用者在手機上看畫面並裁決下面四項；任何 subagent 都替代不了這個判斷。

- [ ] **Step 1: 量出每一項，貼給使用者**

```sh
# 守則第 8 條：mobile.css 的 gap/padding 有多少個不是 8 的倍數
grep -o "gap:[0-9.]*px\|padding:[0-9. px]*" assets/station/mobile.css | grep -o "[0-9.]*px" | sort | uniq -c | sort -rn | head -20
# 守則第 9 條：mobile.css 與 station.css :root 宣告了幾個顏色 token
sed -n 1,34p assets/station/station.css | grep -o "\-\-[a-z0-9-]*:#[0-9a-fA-F]*" | wc -l
# 守則第 10 條：深色區塊是否另設計（與淺色比對 token 數）
sed -n 35,53p assets/station/station.css
# 守則第 1 條：mobile.js 裡每個 .cta 所在的畫面
grep -n 'class="cta' assets/station/mobile.js | cut -c1-120
```

- [ ] **Step 2: 一次問使用者這四項**

在問題上方先印出 Step 1 的結果，再問：

- 守則第 8 條（8pt 倍數）：`mobile.css` 現用 10、14、5、7 等 4 的倍數與非倍數，要全面改成 8 的倍數，還是只守 4 的倍數、留給 station-73 後續？
- 守則第 9 條（約四色）：`station.css` 的 keel/teal/warn/live 等 token 是否算超過四色，要合併哪幾個？
- 守則第 10 條（深色獨立設計）：目前深色是 token 換值（不是純黑、有獨立 `theme-color`），是否視為已符合，還是要降低強調色飽和度？
- 守則第 1 條與第 4 條（單一主按鈕、數字附脈絡）：首頁與 gate 卡片同屏有幾顆實心 `.cta`、花費與 token 數字有沒有附趨勢，要在手機上看過才能判斷，是否現在看？

每一項最後都要在 `docs/90-agent/reference/ui-guide.md` 的 `## 審查結果` 小節（Task 1 已建）把對應格子改成三種結尾之一：`已修正`、`不適用（<原因>）`、`未修正，轉 <todo id>`。使用者回答「要改」時，先用 `node F:/ymlab/fankeel-dist/scripts/todo.js new …` 開新 TODO 取得 id，再寫 `未修正，轉 <id>`，不在本計畫內做；回答「符合」或「不適用」就寫 `不適用（…）`。

- [ ] **Step 3: 結案**

Task 1–4 與上面裁決都落地並提交之後：

```sh
node F:/ymlab/fankeel-dist/scripts/todo.js done design-9 --sha $(git rev-parse --short HEAD) --disposition done
```

## Coverage

| promise | task |
|---|---|
| 守則檔在 repo 內有固定路徑 | Task 1 |
| 以前 10 條逐項檢查監控站頁面與手機頁；每個畫面只有一個主要按鈕 | Task 1（桌面站）與 Task 5（量出每屏 `.cta` 數，使用者裁決） |
| 按鈕文字用動詞加結果 | Task 4 |
| 錯誤訊息放在出錯的欄位下方 | 已查：配對碼錯誤 `pcode-err`（`role="alert"`）緊接在輸入欄之後，符合；Task 1 Step 10 把這條寫進 `## 審查結果` |
| 數字要有大小層級並附上變化或趨勢等脈絡 | Task 5（使用者在手機上看過裁決） |
| 載入中用骨架屏 | Task 3 |
| 操作後立即有回饋 | 已查：`.cta:disabled`、`pair.busy`「配對中…」、`ph.up`「Uploading {n}%」已有；Task 1 Step 10 把這條寫進 `## 審查結果` |
| 觸控目標至少 44pt | Task 2（自動化檢查另屬 render-3，只引用） |
| 間距用 8pt 的倍數 | Task 5（使用者裁決 8 或 4 的倍數） |
| 顏色不超過四種 | Task 5（使用者裁決） |
| 深色模式要獨立設計 | Task 5（使用者裁決） |
| 逐條列出違反處並修正 | Task 2、3、4（能量測的修正）；Task 5（需裁決的，結果記進守則頁 `## 審查結果`） |
| 每個違反處都已修正，或明確標為不適用 | Task 1（桌面站與已查項）、Task 5 Step 2–3 |
