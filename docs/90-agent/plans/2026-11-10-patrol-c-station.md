---
status: design-intent
last_verified: 2026-11-10
---

# 站頁三筆小修（C station）Implementation Plan

**Goal:** 關掉 station-90、station-91、station-92 三筆 TODO：gate 頁的英文標籤進字串表、手機版 plain 只濾掉缺的段、週報按鈕達到 44px 點擊範圍。
**Architecture:** 三個任務各動各的檔，互不共用路徑：gate-tab.js 的標籤改走 `loc()` 並補 i18n.js 的英文；`lib/mobile.js` 的 `plainOf` 改成回傳現有的段、四段全缺才回 `null`，由新函式 `plainRows` 排成行；`weekly-page.css` 的 `.wk-rng` 加 44px 高。
**Tech Stack:** Node >=22.13，`node --test`，不加相依套件；站頁是瀏覽器端 ES5 風格的 IIFE（`assets/station/*.js`），`lib/` 是純函式。
**Spec:** ../records/task-20261110T050424/survey.md

## Global Constraints

- Node >=22.13（`package.json` engines）；測試用 `node --test`；不新增任何相依套件（package.json 沒有 "dependencies"）。
- `lib/` 內是純函式，不碰 `scripts/` 或 `hooks/`（CONTRIBUTING.md）。
- 不手改 station 產生的輸出（`lib/station.js` 的 EMITTED）。
- 每個匯出的名稱都要有 importer；新增的函式若只在檔內用，就不匯出（`plainRows` 不匯出）。
- 新增的測試檔要先 `git add`，`tests/source.test.js` 才看得到。
- `assets/station/` 內每個 `loc('key', '中文')` 的 key 要帶該檔的前綴（gate-tab.js 是 `det`），一個 key 只有一個中文字串，並在 `assets/station/i18n.js` 的 `STRINGS.en` 有英文，且每個英文 key 都要被用到（`tests/station-i18n.test.js`）。
- 站上真實文字不小於 11px（`tests/station-css-floor.test.js`）；手機與週報的點擊目標至少 44px、控制之間至少 8px（`lib/probes/a11y.js` 的 `TAP = 44`、`GAP = 8`）。
- 超過 1500 行的檔要在 `Modify:` 寫行範圍；本組動到的檔都在 1500 行以內。
- 語言：程式碼與 commit 訊息用英文，聊天與 gate 用繁體中文。

## Risks

- `tests/render-gate-plain.test.js:21` 斷言真頁出現 `did not hold`，標籤改成中文後會紅 — Task 1 — 先改那一行為 `沒成立`；這個檔落在 B render 組的 `tests/render*.test.js` 範圍，B 組若也改它，兩組併成一組。
- 手機版 `plainLines`（`lib/plain.js:225`）用 `plain.done` 判斷語言，`done` 缺時會誤判成英文標籤 — Task 2 — `plainRows` 用第一個現有的段當語言探針。
- 週報行的 `.wk-rng::after` 把連結框拉滿整列（`weekly-page.css:41`），a11y 探針量到的是 `<a>` 本身還是整列要先量 — Task 3 — 先在 305、412 寬量，再改。
- `.themebtn` 的間距是否真的不足，TODO 沒給數字 — Task 3 — 量完若探針仍列出週報頁的 themebtn 間距，該項不標完成。

## Task 1: gate 頁的英文標籤進字串表（station-90）

**Files:**
- Modify: `assets/station/gate-tab.js:165-280` — verify、plan、audit 與 build 任務表的英文字面改走 `loc()`
- Modify: `assets/station/i18n.js:488-500` — 補 `det.gateK*` 與 `det.gateHeld` 等英文
- Modify: `tests/render-gate-plain.test.js:21` — 真頁斷言改成中文標籤
- Test: `tests/station-gate-decisions.test.js`

**Interfaces:**
- Consumes: `loc(key, zh, vars)`（gate-tab.js 內的 `K.loc` 別名）
- Produces: 新 key `det.gateKConstraints`、`det.gateKLint`、`det.gateKReviewer`、`det.gateKDocs`、`det.gateKFixed`、`det.gateKAdversary`、`det.gateKPairs`、`det.gateKPromptLens`、`det.gateKRouted`、`det.gateKClean`、`det.gateHeld`、`det.gateNotHeld`；表頭與 build 區塊的 `task` 重用既有 `det.gateSecTasks`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 寫會紅的測試**

In `tests/station-gate-decisions.test.js`, 把原本 `did not hold` 的斷言（第 44 行）改成中文，並在檔尾加一個測試：

```js
// tests/station-gate-decisions.test.js, in the verify test, replace the line
//     assert.match(html, /gv-red[^>]*>did not hold/);
// with:
    assert.match(html, /gv-red[^>]*>沒成立/);
```

In `tests/station-gate-decisions.test.js`, in the plan test at line 27, replace `assert.match(html, /reviewer[\s\S]*?1 gaps, fixed/);` with:

```js
    assert.match(html, /審查[\s\S]*?1 gaps, fixed/);
```

Before committing, `grep -n "reviewer\|constraints\|adversary\|fixed here\|did not hold" tests/station-gate*.test.js tests/render*.test.js tests/station-mod-gate-tab.test.js` and update any other assertion on a label this task localises (the grep run while writing this plan found only line 27 and line 44 of the decisions test, and line 21 of render-gate-plain).

In `tests/station-gate-decisions.test.js`, at the end of the file, add:

```js
test('station-90: the plan, verify and audit gates draw no English label in the Chinese page', () => {
    const base = (stage, parts) => ({ stage, path: '.fankeel/build/t/' + stage + '.md', text: '', gate: null, parts });
    const plan = V.gateTabHtml({ stage: 'plan', gateAt: 1 }, base('plan', { tasks: [{ n: 1, name: 'a', files: ['x.js'] }], constraints: 'c', lint: 'l', reviewer: 'r' }), []);
    const verify = V.gateTabHtml({ stage: 'verify', gateAt: 1 }, base('verify', { claims: [{ held: true, what: 'a' }, { held: false, what: 'b' }], docs: 'd', fixed: 'f', adversary: 'v' }), []);
    const audit = V.gateTabHtml({ stage: 'audit', gateAt: 1 }, base('audit', { findings: [{ path: 'a.js', line: 1, what: 'w' }], adversary: 'v', pairs: 'p', promptLens: 'l', routed: 'r', clean: 'c' }), []);
    const english = /<dt>(constraints|lint|reviewer|docs|fixed here|adversary|pairs disagree|prompt lens|routed|clean)<\/dt>|<th scope="col">task<\/th>|>held<|>did not hold</;
    for (const html of [plan, verify, audit]) assert.doesNotMatch(html, english);
    assert.match(plan, /<dt>限制<\/dt>/);
    assert.match(verify, /<dt>這裡修的<\/dt>/);
    assert.match(verify, />成立</);
    assert.match(audit, /<dt>互相矛盾<\/dt>/);
    assert.match(audit, /<dt>乾淨<\/dt>/);
});
```

- [ ] **Step 2: 跑，看它紅**

```
node --test tests/station-gate-decisions.test.js
```

- [ ] **Step 3: 改 gate-tab.js**

In `assets/station/gate-tab.js`, in `gateBuild` at line 170, replace `gateSec('task', ` with `gateSec(loc('det.gateSecTasks', '任務'), `.

In `assets/station/gate-tab.js`, in `gatePlan` at line 243, replace `<th scope="col">task</th>` with `<th scope="col">' + loc('det.gateSecTasks', '任務') + '</th>` (the string before it ends `...<thead><tr><th scope="col">`; the result reads `'<table class="gv-tbl"><thead><tr><th scope="col">' + loc('det.gateSecTasks', '任務') + '</th><th scope="col">' + loc('det.gateColFile', '檔') + ...`).

In `assets/station/gate-tab.js`, in `gatePlan` at line 252, replace the `gateKv` first argument with:

```js
                + gateKv([[loc('det.gateKConstraints', '限制'), gateText(p.constraints)], [loc('det.gateKLint', '檢查'), gateText(p.lint)], [loc('det.gateKReviewer', '審查'), gateText(p.reviewer)]], 'gv-checks');
```

In `assets/station/gate-tab.js`, in `gateVerify` at line 262, replace `(c.held ? 'held' : 'did not hold')` with `(c.held ? loc('det.gateHeld', '成立') : loc('det.gateNotHeld', '沒成立'))`.

In `assets/station/gate-tab.js`, in `gateVerify` at line 265, replace the `gateKv` first argument with:

```js
                + gateKv([[loc('det.gateKDocs', '文件'), gateText(p.docs)], [loc('det.gateKFixed', '這裡修的'), gateText(p.fixed)], [loc('det.gateKAdversary', '反方審查'), gateText(p.adversary), 'warn']], 'gv-checks');
```

In `assets/station/gate-tab.js`, in `gateAudit` at lines 277-278, replace the `gateKv` first argument with:

```js
                + gateKv([[loc('det.gateKAdversary', '反方審查'), gateText(p.adversary)], [loc('det.gateKPairs', '互相矛盾'), gateText(p.pairs)], [loc('det.gateKPromptLens', '提示角度'), gateText(p.promptLens)],
                    [loc('det.gateKRouted', '轉去處理'), gateText(p.routed)], [loc('det.gateKClean', '乾淨'), gateText(p.clean)]], 'gv-checks');
```

- [ ] **Step 4: 補英文**

In `assets/station/i18n.js`, in the `STRINGS.en` table after `'det.gateSecClaims': 'What was checked',` (line 498), add:

```js
            'det.gateKConstraints': 'Constraints',
            'det.gateKLint': 'Lint',
            'det.gateKReviewer': 'Reviewer',
            'det.gateKDocs': 'Docs',
            'det.gateKFixed': 'Fixed here',
            'det.gateKAdversary': 'Adversary',
            'det.gateKPairs': 'Pairs that disagree',
            'det.gateKPromptLens': 'Prompt lens',
            'det.gateKRouted': 'Routed',
            'det.gateKClean': 'Clean',
            'det.gateHeld': 'held',
            'det.gateNotHeld': 'did not hold',
```

- [ ] **Step 5: 真頁斷言改中文**

In `tests/render-gate-plain.test.js`, at line 21, replace `/did not hold/` with `/沒成立/`.

- [ ] **Step 6: 跑，看它綠**

```
node --test tests/station-gate-decisions.test.js tests/station-i18n.test.js tests/station-gate-tab.test.js tests/station-mod-gate-tab.test.js
```

Expected: 全綠；`station-i18n` 確認新 key 都有英文且都被用到。

- [ ] **Step 7: Commit**

```
git add assets/station/gate-tab.js assets/station/i18n.js tests/render-gate-plain.test.js tests/station-gate-decisions.test.js
git commit -m "fix: gate page labels go through the string table"
node F:/ymlab/fankeel/scripts/todo.js done station-90 --sha $(git rev-parse --short HEAD)
```

## Task 2: 手機版 plain 只濾掉缺的段（station-91）

**Files:**
- Modify: `lib/mobile.js:285-304` — `plainOf` 回傳現有的段或 `null`，新增 `plainRows`，呼叫處（第 304 行）改用 `plainRows`
- Read: `lib/plain.js:225` — `plainLines` 的標籤與語言判斷
- Test: `tests/station-mobile-gate-plain.test.js`

**Interfaces:**
- Consumes: `plainLines(plain) → string`（lib/plain.js，四段 `done/result/decide/risk` 依序一行，語言看 `plain.done` 有沒有漢字）
- Produces: `plainOf(plain) → { done?, result?, decide?, risk? } | null`（檔內，只留非空字串的段，四段全缺才 `null`）；`plainRows(plain) → string[]`（檔內，`phoneModel` 的 `gate.plain`）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 寫會紅的測試**

In `tests/station-mobile-gate-plain.test.js`, replace the whole test named `phoneModel: a gate block with no plain, or a part missing, carries no lines` with:

```js
test('phoneModel: a gate block with no plain carries no lines; a part missing drops only that line', () => {
    const lines = (plain) => mobile.phoneModel(model(fixture(plain), [held()]), SID, NOW, new Set(), look).gate.plain;
    assert.deepEqual(lines(null), []);
    assert.deepEqual(lines({}), []);
    assert.deepEqual(lines({ done: '  ', result: '' }), []);
    const some = lines({ done: '讀者讀了六個 hook。', risk: '沒有未驗證的地方。' });
    assert.equal(some.length, 2);
    assert.ok(some[0].includes('讀者讀了六個 hook。'));
    assert.ok(some[1].includes('沒有未驗證的地方。'));
    assert.match(some[0], /^做了什麼：/);
    const noDone = lines({ result: '測試全部通過。' });
    assert.equal(noDone.length, 1);
    assert.match(noDone[0], /^結果：測試全部通過。/);
});
```

- [ ] **Step 2: 跑，看它紅**

```
node --test tests/station-mobile-gate-plain.test.js
```

- [ ] **Step 3: 改 lib/mobile.js**

In `lib/mobile.js`, replace the comment and `plainOf` at lines 285-291 (from `// The gate block's \`plain\` as four labelled lines` through the closing `}` of `plainOf`) with:

```js
// The gate block's `plain` parts that hold text, as { done?, result?, decide?, risk? };
// null when none does. The desktop gatePlain (assets/station/gate-tab.js) filters the
// same way, so a gate with some parts reads the same on both.
const PLAIN_KEYS = ['done', 'result', 'decide', 'risk'];
function plainOf(plain) {
    if (!plain || typeof plain !== 'object') return null;
    const part = {};
    for (const k of PLAIN_KEYS) if (typeof plain[k] === 'string' && plain[k].trim()) part[k] = plain[k];
    return Object.keys(part).length ? part : null;
}

// plainOf's parts as labelled lines for the phone's 關卡 pane, in done, result, decide, risk order.
// plainLines reads the language off `done`, so a gate without one borrows the first part there.
function plainRows(plain) {
    const part = plainOf(plain);
    if (!part) return [];
    const probe = Object.assign({ done: '', result: '', decide: '', risk: '' }, part);
    if (!part.done) probe.done = part[PLAIN_KEYS.find((k) => part[k])];
    return plainLines(probe).split('\n').filter((_, i) => part[PLAIN_KEYS[i]]);
}
```

In `lib/mobile.js`, in `phoneModel` at line 304, replace `gate.plain = plainOf(rep && rep.gate ? rep.gate.plain : null);` with `gate.plain = plainRows(rep && rep.gate ? rep.gate.plain : null);`.

- [ ] **Step 4: 跑，看它綠**

```
node --test tests/station-mobile-gate-plain.test.js tests/mobile-model.test.js tests/station-mobile-gate-detail.test.js
```

Expected: 全綠。把 `plainOf` 改回舊的 `every` 判斷，Step 1 的測試會紅。

- [ ] **Step 5: Commit**

```
git add lib/mobile.js tests/station-mobile-gate-plain.test.js
git commit -m "fix: phone plain keeps the parts a gate has"
node F:/ymlab/fankeel/scripts/todo.js done station-91 --sha $(git rev-parse --short HEAD)
```

## Task 3: 週報按鈕 44px（station-92）

**Files:**
- Modify: `assets/station/weekly-page.css:39` — `.wk-rng` 的 `min-height` 24 改 44
- Read: `assets/station/station.css:2340-2341` — the `.themebtn` 44px rule the weekly button is measured against
- Test: `tests/station-weekly-tap.test.js`

**Interfaces:**
- Consumes: none（`lib/probes/a11y.js` 的 `TAP = 44`、`GAP = 8` 是量測門檻，不是呼叫）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 先量**

站要先開著（`.fankeel/render.json` 的週報頁用 `http://127.0.0.1:28888/#/weekly`）：

```
node F:/ymlab/fankeel/scripts/station.js serve --port 28888 --detach
node F:/ymlab/fankeel/scripts/render.js "http://127.0.0.1:28888/#/weekly" --a11y --viewport 305,900 --out F:/ymlab/fankeel/.fankeel/build/wk-305
node F:/ymlab/fankeel/scripts/render.js "http://127.0.0.1:28888/#/weekly" --a11y --viewport 412,900 --out F:/ymlab/fankeel/.fankeel/build/wk-412
```

讀兩個資料夾裡的 `*.a11y.json`，記下 `target-size` 與 `target-spacing` 兩類裡點名 `.wk-rng` 或 `.themebtn` 的項目與量到的尺寸。`.wk-rng` 預期是 24px 高；`.themebtn` 在 `station.css:2340-2341` 已有 44px 規則，若探針沒點它的尺寸，只看間距。

- [ ] **Step 2: 寫會紅的測試**

Create `tests/station-weekly-tap.test.js`:

```js
'use strict';
// station-92: the weekly page's range link is a 44px tap target (guide: 44x44), like .themebtn.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'weekly-page.css'), 'utf8');

test('the weekly range link is at least 44px tall', () => {
    const rule = css.split('\n').find((l) => l.startsWith('.wk-rng{'));
    assert.ok(rule, '.wk-rng rule');
    assert.match(rule, /min-height:44px/);
});
```

- [ ] **Step 3: 跑，看它紅**

```
node --test tests/station-weekly-tap.test.js
```

- [ ] **Step 4: 改 CSS**

In `assets/station/weekly-page.css`, at line 39, replace `min-height:24px` with `min-height:44px` in the `.wk-rng{...}` rule.

- [ ] **Step 5: 跑，看它綠，再量一次**

```
node --test tests/station-weekly-tap.test.js tests/station-weekly-page.test.js tests/station-css-floor.test.js
node F:/ymlab/fankeel/scripts/render.js "http://127.0.0.1:28888/#/weekly" --a11y --viewport 305,900 --out F:/ymlab/fankeel/.fankeel/build/wk-305
node F:/ymlab/fankeel/scripts/render.js "http://127.0.0.1:28888/#/weekly" --a11y --viewport 412,900 --out F:/ymlab/fankeel/.fankeel/build/wk-412
```

兩個寬度的 `*.a11y.json` 裡不再有 `.wk-rng` 的 `target-size` 項。若仍點名週報頁的 `.themebtn` 間距，不跑 Step 6 的 `todo.js done`，回報剩下的量測值。

- [ ] **Step 6: Commit**

```
git add assets/station/weekly-page.css tests/station-weekly-tap.test.js
git commit -m "fix: weekly range link is a 44px tap target"
node F:/ymlab/fankeel/scripts/todo.js done station-92 --sha $(git rev-parse --short HEAD)
```

## Coverage

| promise | task |
|---|---|
| station-90：`assets/station/gate-tab.js:255-278` 仍有未進字串表的英文字面；do now | Task 1 |
| station-91：`lib/mobile.js` 的 `plainOf` 缺任一段就整塊不給，桌面版卻只濾掉缺的段；do now | Task 2 |
| station-92：`.themebtn` 已有 44px 全域規則，但週報按鈕 `.wk-rng` 仍是 24px，要先用 `render --a11y` 在 305/412 量；do now | Task 3 |
