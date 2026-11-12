---
status: design-intent
last_verified: 2026-11-13
---

# 渲染格與圖數 Implementation Plan

**Goal:** `.fankeel/render.json` 補上 verify 拍不到的四類格（任務卡分頁、流程圖、ERD 淺色、ERD 412 寬），並讓 J 計畫的手畫圖數與三頁實際的標記區一致。
**Architecture:** 四格照現有格的寫法加進 `render.json`，插在 `v2-home` 之前，`v2-answer` 仍是最後一格；ERD 兩格是 `f-gate-verify-schema-only` 的同一段點擊，只多 `theme` 或 `viewport`。新測試 `tests/render-json-cells.test.js` 斷言四格的網址、`ready`、`act` 與 `lib/shots.js`、`lib/act.js` 都收得下；同一檔另一條測試以 `lib/flows.js` 的 `regionsIn` 讀三頁，對照 J 計畫新寫的那行數字。重拍與 ship 的判定在 verify，不在本組任務裡。
**Tech Stack:** Node `>=22.13` 內建模組（`node:test`、`node:fs`、`node:path`），無依賴；`lib/shots.js` 的 `parseTargets`、`lib/act.js` 的 `parseSteps`、`lib/flows.js` 的 `regionsIn`。
**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)

本組在 index 的 build order 裡等 G：ERD 兩格拍的是 G 做好的「只看改到的表」開關（改到的表加上外鍵相連的表，`## 共用介面` 第三列）。本組不改 G 的檔，只拍它的畫面。

使用者在 survey gate（11-13）的決定：audit-6 四類格都補並重拍，由 render reviewer 重拍，拿到 ship 才結案。

## Global Constraints

數值取自 `CONTRIBUTING.md`、`package.json`、`lib/shots.js`、`lib/act.js` 與既有測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- 測試用 `node --test`；每個 export 出去的名字都要有 importer，新測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。本組不新增 export。
- 新測試檔四個空白縮排，`'use strict';` 開頭，沿用 `tests/station-v2-render-json.test.js` 的寫法。
- `render.json` 的格：`name` 只能是字母、數字、`-`、`_`（`lib/shots.js:42` `NAME`）；`viewport` 是 `W,H`、`theme` 只能是 `light` 或 `dark`（`lib/shots.js:73-74`）；`act` 每一步只能是 `click`、`drag`、`type`、`wait`、`shot`、`expect` 之一（`lib/act.js:6` `KINDS`），`wait` 與 `expect` 的 `within` 是 0 到 30000 毫秒（`lib/act.js:27`、`:39`）；`type` 要帶 `text`（`lib/act.js:49`）。
- `render.json` 一格寫一行，與現有格同樣格式；最後一格必須是 `v2-answer`——送出的那段走法留在最後，因為 toast 留過 5 秒會送出 fixture 的答案（`tests/station-v2-render-json.test.js:55-57`）。
- `render.js` 的 `click` 先把元素 `scrollIntoView({ block: "center" })` 再點中心（`scripts/render.js:421`）；這是 `docs-flow` 那格把路線圖捲進畫面的方法。
- TODO 條目以 `node scripts/todo.js done <id>` 關，只動那條的 `docs/90-agent/todo/<id>.md`（index 末段；這個 repo 沒有 `TODO.md`，`CONTRIBUTING.md:27`）。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在本組任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js` 的 `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄，不寫系統暫存。
- 本計畫除了 `render.json` 那一格的 `type` 文字，不寫出路線生成區開頭標記的字面：`docs-flow` 在文件搜尋裡打這段字，`docs/` 底下任何一頁出現的次數追上 `pipeline.md` 的 2 次，第一筆搜尋結果就可能不是 `pipeline.md`（Task 1 的第三條測試守這件事）。

## Risks

- G 改了 ERD 開關的標記，`.se-only>summary` 不再是開關 — Task 1 的 ERD 兩格 — Task 1 第一步先讀 G 落地後 `.fankeel/render.json` 的 `f-gate-verify-schema-only`（G 若改了開關，那一格由 G 跟著改）；ERD 兩格一律複製那一格當下的 `ready` 與 `act`，測試也以那一格為準比對，不寫死選擇器。
- `focus-station` fixture 的工作階段在桌面版 `/#/s/<id>/card` 不出現，或沒有任務紀錄目錄 — Task 1 的 `s-card` — `ready` 等 `[data-block="session-card"]` 離開 `loading`，`act` 再 `expect` `.tcd-top`（`live` 與 `card` 兩態都有，`error` 沒有），兩種情形都讓這一格失敗而不是拍空頁；拍不出來時由 verify 的 render reviewer 回報，本組不改 fixture（不在 owns）。
- 文件搜尋（`station/search`）讀的範圍比 `docs/` 大（README、別的已登記專案，例如 fankeel-dist 的同一頁），第一筆結果不是本 repo 的 `pipeline.md` — Task 1 的 `docs-flow` — `act` 在點開後 `expect` `#rd-t` 含 `pipeline.md`，標題不對就失敗；第三條測試只能守 `docs/` 底下，範圍外的頁面由 verify 重拍時看出。
- 28888 是使用者主 checkout 的常駐 station，`docs-flow` 拍的是那份的 `pipeline.md` 與 `flows.json`，與 worktree 不同 — Task 1 — 與其他 28888 格同樣的前提；`expect` 等的是 `dg-crumbs` 沒有 `hidden`，`flows.json` 沒載到時這一格失敗。
- B 與本組同時跑，B 改 `assets/station/session-page.js` 時任務卡分頁的 `data-block="session-card"`、`data-state` 或 `.tcd-top` 可能跟著變 — Task 1 的 `s-card` — 選擇器取自 11-13 的 `cardTab`（`session-page.js:808-823`）；B 落地後選擇器不中，`s-card` 在 verify 重拍時失敗而不是拍空頁，由 verify 回報。
- audit-6 的完成條件是 ship，本組做不到 — Task 1 — Task 1 只在條目補一行「格已補，等 verify ship」，`todo.js done audit-6` 由 verify 拿到 ship 後跑（見 Coverage）。
- J 計畫裡寫的標題位置與三頁現況不同 — Task 2 — Task 2 只寫逐頁的數字，數字由測試以 `regionsIn` 對照；位置只寫到頁，不寫標題。

## Task 1: render.json 補四類格

**Files:**
- Modify: `.fankeel/render.json` — 在 `v2-home` 那一行之前插入 `s-card`、`docs-flow`、`f-gate-verify-schema-only-light`、`f-gate-verify-schema-only-412` 四行
- Modify: `docs/90-agent/todo/audit-6.md` — 本文末補一行：四格已補、由 verify 的 ship 結案
- Read: `lib/shots.js` — `parseTargets(text) → { pages: Map, ... }`，不改
- Read: `lib/act.js` — `parseSteps(text)`，不改
- Read: `tests/station-v2-render-json.test.js` — 讀 `render.json` 的寫法、`v2-answer` 必須最後，不改
- Read: `assets/station/docs-page.js` — 搜尋框 `#dq`、結果 `data-dk-hit`、閱讀器 `#dlg-read` 與標題 `#rd-t`，不改
- Read: `assets/station/diagram.js` — 路線圖的 `data-block="dg-crumbs"` 與 `.dg-gen`，不改
- Read: `tests/fixtures/focus-station.js` — `IDS.plan = 'f0c05000-0000-4000-8000-000000000006'`，不改
- Read: `docs/` — 第三條測試遞迴掃這底下每一頁數搜尋字串出現次數，不改
- Test: `tests/render-json-cells.test.js`

**Interfaces:**
- Consumes: `lib/shots.js` 的 `parseTargets(text: string) → { pages: Map<string, string>, ... }`（不合法時 throw `render.json: ...`）；`lib/act.js` 的 `parseSteps(text: string) → Array<step>`（不合法時 throw）；G 的 ERD gate 頁畫面（index `## 共用介面` 第三列：「只看改到的表」開關打開時畫出改到的表加上外鍵相連的表）。
- Produces: `render.json` 的四個格名 `s-card`、`docs-flow`、`f-gate-verify-schema-only-light`、`f-gate-verify-schema-only-412`，verify 的 render reviewer 以 `node scripts/render.js --config` 拍它們；`tests/render-json-cells.test.js` 的 `pages()`、`steps(p, kind)` 兩個檔內 helper 供 Task 2 的測試沿用。

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼與 JSON；照抄加測試。

1. 先讀 G 落地後的 `.fankeel/render.json` 的 `f-gate-verify-schema-only` 那一行（見 Risks）；ERD 開關的程式屬 G、任務卡分頁的程式屬 B，本任務不開它們，選擇器以下面寫的為準。下面 step 4 的 ERD 兩行照現在那一格的 `url`、`src`、`ready`、`act` 寫；那一格若已被 G 改過，兩行就照改過的版本抄，只多 `theme` 或 `viewport`。

2. Write the failing test. 新檔，四個空白縮排。

In `tests/render-json-cells.test.js`, the whole file:

```js
'use strict';
// audit-6 (patrol 2026-11-13): .fankeel/render.json carries the four cells verify could not
// shoot before — the session page's 任務卡 tab, a docs page holding the generated route
// diagram, and the ERD 只看改到的表 view in light and at 412 px. Whether the shots ship is the
// render reviewer's call at verify; this file only holds that the cells exist and say what
// they wait for.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const REPO = path.join(__dirname, '..');
const FILE = path.join(REPO, '.fankeel', 'render.json');
const CELLS = ['s-card', 'docs-flow', 'f-gate-verify-schema-only-light', 'f-gate-verify-schema-only-412'];

const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));
const steps = (p, kind) => (p.act || []).filter((s) => s[kind] !== undefined);

test('the 任務卡 tab cell opens a fixture session on its card tab and waits past loading', () => {
    const p = pages().get('s-card');
    assert.ok(p, 's-card');
    assert.equal(p.url, 'http://127.0.0.1:28890/#/s/f0c05000-0000-4000-8000-000000000006/card');
    for (const f of ['assets/station/session-page.js', 'assets/station/session-page.css', 'lib/gatepage.js', 'tests/fixtures/focus-station.js']) {
        assert.ok(p.src.includes(f), f);
    }
    assert.equal(p.ready, '[data-block="session-card"]:not([data-state="loading"])');
    parseSteps(JSON.stringify(p.act));
    assert.ok(steps(p, 'expect').some((s) => s.expect === '[data-block="session-card"] .tcd-top'));
});

test('the flow diagram cell opens pipeline.md in the docs reader and waits for the route crumbs', () => {
    const p = pages().get('docs-flow');
    assert.ok(p, 'docs-flow');
    assert.equal(p.url, 'http://127.0.0.1:28888/#/docs');
    for (const f of ['assets/station/docs-page.js', 'assets/station/diagram.js', 'assets/station/flows.json', 'docs/02-architecture/pipeline.md']) {
        assert.ok(p.src.includes(f), f);
    }
    assert.equal(p.ready, '#dq');
    parseSteps(JSON.stringify(p.act));
    const typed = steps(p, 'type');
    assert.equal(typed.length, 1);
    assert.equal(typed[0].type, '#dq');
    const ex = steps(p, 'expect');
    assert.ok(ex.some((s) => s.expect === '#rd-t' && s.text === 'pipeline.md'), 'the reader is checked to hold pipeline.md');
    assert.ok(ex.some((s) => s.expect.includes('[data-block="dg-crumbs"]:not([hidden])')), 'the route crumbs are waited for');
    assert.deepEqual(steps(p, 'click').map((s) => s.click), ['#dq', '[data-dk-hit="0"]', '#dlg-read [data-block="dg-crumbs"] .dg-gen']);
});

test('the typed query is found more often in pipeline.md than in any other page under docs/', () => {
    const q = steps(pages().get('docs-flow'), 'type')[0].text;
    assert.ok(q.length > 3, q);
    const docs = path.join(REPO, 'docs');
    let pipe = 0;
    let best = { rel: null, n: 0 };
    for (const rel of fs.readdirSync(docs, { recursive: true })) {
        if (!String(rel).endsWith('.md')) continue;
        const posix = String(rel).split(path.sep).join('/');
        const n = fs.readFileSync(path.join(docs, rel), 'utf8').split(q).length - 1;
        if (posix === '02-architecture/pipeline.md') pipe = n;
        else if (n > best.n) best = { rel: posix, n };
    }
    assert.ok(pipe > best.n, 'docs/' + best.rel + ' holds the query ' + best.n + ' times, pipeline.md ' + pipe + ': the first search hit may not be pipeline.md');
});

test('the ERD 只看改到的表 view is shot in light and at 412 px by the same walk as the desktop cell', () => {
    const byName = pages();
    const base = byName.get('f-gate-verify-schema-only');
    assert.ok(base, 'f-gate-verify-schema-only');
    const light = byName.get('f-gate-verify-schema-only-light');
    const narrow = byName.get('f-gate-verify-schema-only-412');
    assert.ok(light, 'f-gate-verify-schema-only-light');
    assert.ok(narrow, 'f-gate-verify-schema-only-412');
    for (const p of [light, narrow]) {
        assert.equal(p.url, base.url, p.name);
        assert.deepEqual(p.src, base.src, p.name);
        assert.equal(p.ready, base.ready, p.name);
        assert.deepEqual(p.act, base.act, p.name);
    }
    assert.equal(light.theme, 'light');
    assert.equal(light.viewport, undefined);
    assert.equal(narrow.viewport, '412,900');
    assert.equal(narrow.theme, undefined);
});

test('render.json parses with the four cells, and the walk that sends stays last', () => {
    const t = parseTargets(text());
    for (const n of CELLS) assert.ok(t.pages.has(n), n);
    const names = JSON.parse(text()).pages.map((p) => p.name);
    assert.equal(names[names.length - 1], 'v2-answer');
});
```

3. Run it and watch it fail：

```
node --test tests/render-json-cells.test.js
```

預期第一、二、四條在 `assert.ok(p, ...)` 失敗，第三條在 `pages().get('docs-flow')` 是 `undefined` 時 throw，第五條在 `t.pages.has('s-card')` 失敗。

4. Write the minimal implementation. In `.fankeel/render.json`, directly before the line that begins `{ "name": "v2-home"`, insert these four lines (each ends in a comma, like its neighbours):

```json
    { "name": "s-card", "url": "http://127.0.0.1:28890/#/s/f0c05000-0000-4000-8000-000000000006/card", "src": ["assets/station/session-page.js", "assets/station/session-page.css", "assets/station/station.js", "assets/station/station.css", "lib/station.js", "lib/gatepage.js", "scripts/station.js", "tests/fixtures/focus-station.js"], "ready": "[data-block=\"session-card\"]:not([data-state=\"loading\"])", "act": [{ "expect": "[data-block=\"session-card\"] .tcd-top" }, { "wait": 300 }] },
    { "name": "docs-flow", "url": "http://127.0.0.1:28888/#/docs", "src": ["assets/station/docs-page.js", "assets/station/diagram.js", "assets/station/diagram.css", "assets/station/flows.json", "lib/flows.js", "docs/02-architecture/pipeline.md", "scripts/station.js"], "ready": "#dq", "act": [{ "click": "#dq" }, { "type": "#dq", "text": "flow:route" }, { "expect": "[data-dk-hit=\"0\"]", "within": 5000 }, { "click": "[data-dk-hit=\"0\"]" }, { "expect": "#rd-t", "text": "pipeline.md", "within": 5000 }, { "expect": "#dlg-read [data-block=\"dg-crumbs\"]:not([hidden]) .dg-gen", "within": 8000 }, { "click": "#dlg-read [data-block=\"dg-crumbs\"] .dg-gen" }, { "wait": 400 }] },
    { "name": "f-gate-verify-schema-only-light", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000009/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "assets/station/focus-page.js", "assets/station/gate-frame.css", "assets/station/gate-frame.js", "assets/station/gate-tab.js", "assets/station/i18n.js", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js"], "theme": "light", "ready": ".se-only>summary", "act": [{ "click": ".se-only>summary" }, { "wait": 200 }] },
    { "name": "f-gate-verify-schema-only-412", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000009/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "assets/station/focus-page.js", "assets/station/gate-frame.css", "assets/station/gate-frame.js", "assets/station/gate-tab.js", "assets/station/i18n.js", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js"], "viewport": "412,900", "ready": ".se-only>summary", "act": [{ "click": ".se-only>summary" }, { "wait": 200 }] },
```

`docs-flow` 的走法：點搜尋框、打字（`docs-page.js` 的 `onInput` 等 200 ms 再問 station 的搜尋端點）、等第一筆結果、點開閱讀器、確認標題是 `pipeline.md`、等路線圖的麵包屑（`flows.json` 載到才拿掉 `hidden`）、點麵包屑提示裡的「由 lib/flows.js 生成」文字——這一下只為了 `scrollIntoView` 把路線圖捲到畫面中央，那段文字不是按鈕，點了不換層。

5. In `docs/90-agent/todo/audit-6.md`, append after the last line of the body (one blank line before it):

```md

2026-11-13 patrol D：四格已補進 `.fankeel/render.json`——`s-card`（任務卡分頁）、`docs-flow`（文件閱讀器裡 pipeline.md 的路線圖）、`f-gate-verify-schema-only-light`、`f-gate-verify-schema-only-412`（ERD 只看改到的表，含外鍵相連的表），`tests/render-json-cells.test.js` 守格的形狀。verify 的 fankeel-render-reviewer 重拍拿到 ship 後，verify 跑 `node scripts/todo.js done audit-6` 結案。
```

6. Run it and watch it pass：

```
node --test tests/render-json-cells.test.js
node --test tests/station-v2-render-json.test.js
```

兩支都 0 failures；後者確認 v2 的格與 `v2-answer` 在最後都沒被插入打亂。

7. Commit：

```
git add tests/render-json-cells.test.js .fankeel/render.json docs/90-agent/todo/audit-6.md
git commit -m "test: render.json cells for card, flow and ERD"
```

## Task 2: J 計畫的手畫圖數對齊三頁

**Files:**
- Modify: `docs/99-archive/2026-11-12-todo-batch-j-flow-docs.md` — 開頭盤點清單之後加一段「後續（2026-11-13，audit-9）」，寫出落地後逐頁的手畫區與生成區數字
- Modify: `docs/90-agent/todo/audit-9.md` — 由 `node scripts/todo.js done audit-9` 關掉（不手改）
- Read: `lib/flows.js` — `regionsIn(text) → [{ name, line, body }]`，不改
- Read: `scripts/docs-audit.js` — `flow region` 那一類的 defect 列，不改
- Read: `docs/02-architecture/pipeline.md` — 數標記區，不改
- Read: `docs/01-guide/design.md` — 數標記區，不改
- Read: `docs/02-architecture/layout.md` — 數標記區，不改
- Read: `tests/docs-audit-flows.test.js` — step 5 依賴它的 hand === 18、generated === 4，不改
- Test: `tests/render-json-cells.test.js`

**Interfaces:**
- Consumes: `lib/flows.js` 的 `regionsIn(text: string) → Array<{ name: string, line: number, body: string }>`；Task 1 的 `tests/render-json-cells.test.js`（本任務在檔尾加一條測試，用檔內已有的 `REPO`、`fs`、`path`）。
- Produces: J 計畫裡一行可以被測試讀的數字：`手畫區 <n> 個：`docs/02-architecture/pipeline.md` <a>、`docs/01-guide/design.md` <b>、`docs/02-architecture/layout.md` <c>；生成區 <g> 個`。

**Dispatch:** implementer, sonnet — 計畫帶了全部文字與測試；照抄。

1. 先數一次，確認現況與下面要寫的數字相同（2026-11-13 讀到：pipeline.md 9、design.md 8、layout.md 1，生成區 4 個全在 pipeline.md；`docs-audit` 沒有 `flow region` 列）：

```
node -e "const f=require('./lib/flows.js');const fs=require('fs');for(const p of ['docs/02-architecture/pipeline.md','docs/01-guide/design.md','docs/02-architecture/layout.md']){const r=f.regionsIn(fs.readFileSync(p,'utf8'));console.log(p,r.filter(x=>x.name==='hand').length,r.filter(x=>x.name!=='hand').map(x=>x.name).join(','))}"
node scripts/docs-audit.js
```

數字若不同，step 4 的那一行照實際數字寫，測試會對照。

2. Write the failing test. In `tests/render-json-cells.test.js`, append at the end of the file:

```js

test('audit-9: the J plan tallies the drawn and generated diagrams the three pages hold', () => {
    const flows = require('../lib/flows.js');
    const plan = fs.readFileSync(path.join(REPO, 'docs', '99-archive', '2026-11-12-todo-batch-j-flow-docs.md'), 'utf8');
    const m = /手畫區 (\d+) 個：`docs\/02-architecture\/pipeline\.md` (\d+)、`docs\/01-guide\/design\.md` (\d+)、`docs\/02-architecture\/layout\.md` (\d+)；生成區 (\d+) 個/.exec(plan);
    assert.ok(m, 'the J plan has no 手畫區 tally line');
    const rels = ['docs/02-architecture/pipeline.md', 'docs/01-guide/design.md', 'docs/02-architecture/layout.md'];
    const regions = rels.map((rel) => flows.regionsIn(fs.readFileSync(path.join(REPO, ...rel.split('/')), 'utf8')));
    const hand = regions.map((r) => r.filter((x) => x.name === 'hand').length);
    const generated = regions.reduce((n, r) => n + r.filter((x) => x.name !== 'hand').length, 0);
    assert.deepEqual([Number(m[2]), Number(m[3]), Number(m[4])], hand, 'per page: pipeline.md, design.md, layout.md');
    assert.equal(Number(m[1]), hand.reduce((a, b) => a + b, 0), 'the total is the sum of the pages');
    assert.equal(Number(m[5]), generated);
});
```

3. Run it and watch it fail：

```
node --test tests/render-json-cells.test.js
```

預期新的一條在 `the J plan has no 手畫區 tally line` 失敗，前五條仍通過。

4. Write the tally. In `docs/99-archive/2026-11-12-todo-batch-j-flow-docs.md`, directly after the last bullet of the inventory list (the one saying two more pages hold no mermaid fence, right before `## Global Constraints`), add:

```md

後續（2026-11-13，audit-9）：落地後三頁的手畫區 18 個：`docs/02-architecture/pipeline.md` 9、`docs/01-guide/design.md` 8、`docs/02-architecture/layout.md` 1；生成區 4 個，全在 pipeline.md（`hooks`、`route`、`agents`、`gate`）。上面的 19 是落地前畫的圖數（pipeline.md 10 個），其中 1 個換成 `hooks` 生成區，所以現況是 18 個手畫加 4 個生成，不是 19 個手畫。在 repo 裡 grep 手畫標記會多出 1 筆，那是 `docs/90-agent/records/task-20261112T194201/survey.md` 引用的字面，不是圖。`node scripts/docs-audit.js` 沒有任何 `flow region` 列，四個生成區都與 `lib/flows.js` 一致；手畫區 docs-audit 不比對也不計數，數字以 `lib/flows.js` 的 `regionsIn` 讀三頁為準，`tests/render-json-cells.test.js` 對照這一行。
```

5. Run it and watch it pass：

```
node --test tests/render-json-cells.test.js
node --test tests/docs-audit-flows.test.js
```

兩支都 0 failures；後者是既有的 `hand === 18`、`generated === 4` 斷言，與這一行同一組數字。

6. 關掉條目：

```
node scripts/todo.js done audit-9
```

7. Commit：

```
git add tests/render-json-cells.test.js docs/99-archive/2026-11-12-todo-batch-j-flow-docs.md docs/90-agent/todo/audit-9.md
git commit -m "docs: J plan tallies 18 hand and 4 generated flows"
```

這個 repo 沒有 `TODO.md`（`CONTRIBUTING.md:27`），`todo.js done` 只動條目檔。

## Coverage

| promise | task |
|---|---|
| audit-6 render.json 補四類格 — 讀 `.fankeel/render.json`，沒有任務卡分頁與流程圖頁，ERD 頁沒有 light 與 412 — needs the user | Task 1（四格與測試）；ship 與 `todo.js done audit-6` 在 verify：render reviewer 重拍拿到 ship 後由 verify 跑 |
| audit-9 手畫圖 19 對 18+4 — 數 `<!-- flow:hand -->` 共 18 個（design.md 8、layout.md 1、pipeline.md 9），條目的數字要改 — do now | Task 2 |
| 四類都補並重拍 (Recommended) — 四類格都加進 render.json，由 render reviewer 重拍，拿到 ship 才結案。 | Task 1（格）；重拍在 verify |
