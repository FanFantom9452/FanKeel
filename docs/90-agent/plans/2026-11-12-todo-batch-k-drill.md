---
status: design-intent
last_verified: 2026-11-12
---

# K station 鑽入 Implementation Plan

**Goal:** 文件頁上由 `lib/flows.js` 生成的 stage 路線圖，點一站就在同一個圖框裡展開該站的 hook 與 agent 子圖，附麵包屑與 Esc 回上層。
**Architecture:** 只動 `assets/station/diagram.js` 與 `assets/station/diagram.css`。`one()` 拆出 `paint(src)`：同一個 pan 換畫一層，換層前先 `ctl.destroy()` 放掉上一層的 pele zoom；第一行是 `%% flow:route` 的 fence、且不是 gate 頁的標記模式時，才從 `flows.json`（I 組生成）取 `stages[<stage>]` 鑽入。麵包屑是 `fence()` 裡一個預設 `hidden` 的 `<nav data-block="dg-crumbs">`，由 `diagram.js` 填內容。
**Tech Stack:** Node `>=22.13` 跑 `node:test`；瀏覽器端是 classic script（IIFE，`var`），vendored pele（`assets/station/vendor/pele.js`，`enableZoom` 回傳的控制器有 `destroy()`，`pele.js:42`）；不加依賴。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- 真 station 上的 `flows.json` 是執行期依賴：由 E 組送出（索引 `/station/flows.json` 列：`scripts/station.js` 的 `SERVED` 列 `flows.json`、`TYPES` 加 `.json`，`lib/station.js` 的 `EMITTED` 列 `station/flows.json`），K 的測試用 fixture、不依賴它 — 打到 Task 1 與 verify 的真瀏覽器檢查 — E 未落地或送不出時，Task 1 讓路線圖照舊畫、不鑽入、不報錯（測試 `a failed fetch leaves the route plain` 涵蓋取不到的情形）；verify 的真瀏覽器點擊要在 E 落地後才點得出子圖，排在 E 之後驗。
- `flow('route')` 的 node id 不一定等於站名（共用介面只規定 `flows.json` 的 `stages` 鍵是 `FULL_ROUTE`）— Task 1 — `stageOf()` 先比 `data-id`、再比 node 標籤文字，兩者任一是 `stages` 的鍵就可鑽；Task 1 第一步先讀 I 組已生成的 `assets/station/flows.json` 的 `route`，看 node 是 `survey` 還是 `s1["survey"]` 形狀，兩種測試都涵蓋。
- 文件閱讀器是 `<dialog>`（`assets/station/docs-page.js:494` `dialogEl`），Esc 預設會關掉整個閱讀器 — Task 1 — 只有在子圖層才 `preventDefault()` + `stopPropagation()` 攔 Esc，在最上層照舊讓閱讀器關；真瀏覽器裡 keydown 的 `preventDefault` 能否擋住 dialog 的 cancel 由使用者在 verify 看。
- 同一個 pan 反覆 `pele.enableZoom` 會疊監聽 — Task 1 — `paint()` 先呼叫上一個控制器的 `destroy()`（vendored `pele.js:42` 有），測試數 `destroyed.length`。
- gate 頁點 node 是「標記進答案」（`assets/station/gate-frame.js:399` 以 `mark: true` 呼叫 `draw`），與鑽入搶同一個點擊 — Task 1 — `o.mark` 為真時整個鑽入關閉，路線圖在 gate 頁照舊只能標記；測試 `on the gate page a stage node marks rather than drills`。

## Task 1: 路線圖鑽入與麵包屑（diagram.js）

**Files:**
- Modify: `assets/station/diagram.js` — `EN` 加六個鍵；`fence()` 加麵包屑 `<nav>`；新增 `isRoute`、`flowsOk`、`loadFlows`；`one()` 拆出 `paint`/`size`/`trail`/`goTo`；`openFull` 多帶 `flows`；`draw()` 在有路線圖時等 `flows.json`
- Read: `assets/station/flows.json` — I 組生成；只讀共用介面表的形狀 `{ version, route, stages }`
- Read: `lib/stages.js` — `FULL_ROUTE`（`:492`，`:845` export）
- Read: `tests/station-module.js` — `page()` 與 `stringsLeft()`
- Read: `tests/station-diagram.test.js` — 既有 fake 的寫法；本任務不改它，但 `one()` 重構後它要照舊綠
- Read: `assets/station/vendor/pele.js` — `enableZoom` 控制器的 `destroy()`（`:42`）
- Test: `tests/diagram-drill.test.js`

**Interfaces:**
- Consumes: `assets/station/flows.json`（I 組，共用介面表）：`{ "version": 1, "route": "<flow('route')>", "stages": { "<stage>": "<drill(stage)>" } }`，`route` 第一行 `%% flow:route`，每個 `stages[s]` 第一行 `%% flow:drill:<s>`，鍵是 `FULL_ROUTE` 全部站名。
- Produces: 路線圖 node 屬性 `data-drill="<stage>"`；麵包屑 `<nav class="dg-crumbs" data-dg-crumbs data-block="dg-crumbs">`，內含 `ol.dg-trail`、`button.dg-crumb[data-dg-go="top"]`、`button.btn.dg-up[data-dg-go="top"]`、`p.dg-crumb-hint`、`span.dg-gen`；figure 屬性 `data-dg-at="top" | "<stage>"`；`FK_DIAGRAM.draw(root, { flows })` 新選項 `flows`（`flows.json` 形狀的物件，或 `null` 表示不鑽入；省略時自己去取 `flows.json`）。Task 2 用這些 class 名。

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. 寫失敗測試。先讀 `assets/station/flows.json` 的 `route`，確認 node 的寫法（見 Risks 第二條）。在 `tests/diagram-drill.test.js` 寫：

```js
'use strict';
// assets/station/diagram.js drill (spec §6, bullet 5): a route diagram (first line `%% flow:route`, lib/flows.js)
// opens a stage's hook and agent subgraph from flows.json in the same frame, with breadcrumbs
// (data-block="dg-crumbs") and Esc back up. The fixture is the shape the index's 共用介面 table gives flows.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE } = require('../lib/stages.js');
const { page, stringsLeft } = require('./station-module.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const ROUTE = '%% flow:route\nflowchart LR\n  survey --> design --> plan --> build --> verify --> audit --> land';
const FLOWS = { version: 1, route: ROUTE, stages: Object.fromEntries(FULL_ROUTE.map((s) => [s, '%% flow:drill:' + s + '\nflowchart TD\n  h1["UserPromptSubmit"] --> a1["fankeel-reader"]'])) };
// one node whose id is the stage, one whose label is, one that is neither
const ROUTE_NODES = [['survey', 'survey'], ['n5', 'verify'], ['legend', 'bounded 沒有 plan']];
const DRILL_NODES = [['h1', 'UserPromptSubmit'], ['a1', 'fankeel-reader']];

function loaded() { return page(['diagram.js'], {}).win; }

// Just enough DOM for draw(): one figure with its code, pan, crumbs and error line; the fake pele
// records each source it is given and gives back the nodes of that level.
function fake(code) {
    const handlers = {}, renders = [], destroyed = [], attrs = {};
    let current = [];
    const node = (id, text) => {
        const cls = new Set(), a = { 'data-id': id };
        const n = { focused: 0, focus() { n.focused++; },
            classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) },
            getAttribute: (k) => (k in a ? a[k] : null), setAttribute(k, v) { a[k] = String(v); },
            querySelector: (s) => (s === 'text' ? { textContent: text } : null), closest: (s) => (s === '.pele-node[data-id]' ? n : null) };
        return n;
    };
    const up = { focused: 0, focus() { up.focused++; } };
    const crumbs = { innerHTML: '', hidden: true, querySelector: (s) => (s === '[data-dg-go]' ? up : null) };
    const codeEl = { textContent: code };
    const err = { textContent: '', hidden: true };
    const pan = { innerHTML: '', addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        querySelectorAll: (s) => (s === '.pele-node.is-marked' ? current.filter((n) => n.classList.contains('is-marked')) : current) };
    const els = { code: codeEl, '[data-dg-pan]': pan, '[data-dg-crumbs]': crumbs, '[data-dg-err]': err, '[data-dg-scale]': { textContent: '' }, '[data-dg-count]': { textContent: '' } };
    const fig = { querySelector: (s) => els[s] || null, querySelectorAll: () => [],
        setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => attrs[k], removeAttribute(k) { delete attrs[k]; },
        addEventListener(t, f) { handlers[t] = f; } };
    const pele = {
        render: (src) => {
            renders.push(src);
            current = (src.startsWith('%% flow:route') ? ROUTE_NODES : DRILL_NODES).map(([id, t]) => node(id, t));
            return { svg: '<svg></svg>' };
        },
        enableZoom: () => { const c = { scale: 1, fit: 1, zoomTo() {}, zoomBy() {}, reset() {}, destroy() { destroyed.push(c); } }; return c; },
    };
    return { fig, root: { querySelectorAll: () => [fig] }, pele, handlers, crumbs, codeEl, renders, destroyed, attrs, err, up, nodes: () => current };
}
const at = (f, id) => f.nodes().find((n) => n.getAttribute('data-id') === id);
const go = (el) => ({ closest: (q) => (q === '[data-dg-go]' ? el : null) });
const key = (k, target) => ({ key: k, target, preventDefault() {}, stopPropagation() {} });
const nowhere = { closest: () => null };

test('fence carries a hidden crumbs nav with data-block="dg-crumbs" between the bar and the drawing', () => {
    const h = loaded().FK_DIAGRAM.fence(ROUTE, 3);
    assert.match(h, /<\/figcaption><nav class="dg-crumbs" data-dg-crumbs data-block="dg-crumbs" aria-label="[^"]+" hidden><\/nav><div class="dg-pan"/);
});

test('a route fence marks each stage node data-drill, by id or by label, and shows the crumbs at the top level', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    assert.equal(at(f, 'survey').getAttribute('data-drill'), 'survey');
    assert.equal(at(f, 'n5').getAttribute('data-drill'), 'verify');
    assert.equal(at(f, 'legend').getAttribute('data-drill'), null);
    assert.match(at(f, 'n5').getAttribute('aria-label'), /verify/);
    assert.equal(at(f, 'n5').getAttribute('aria-pressed'), null, 'a drill node is not a toggle');
    assert.equal(f.crumbs.hidden, false);
    assert.match(f.crumbs.innerHTML, /<span aria-current="page">stage 路線<\/span>/);
    assert.match(f.crumbs.innerHTML, /data-dg-go="top" disabled>/);
    assert.match(f.crumbs.innerHTML, /<code>lib\/flows\.js<\/code>/);
    assert.equal(f.attrs['data-dg-at'], 'top');
});

test('clicking a stage draws that stage\'s subgraph from flows.stages and the crumbs name it', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    f.handlers.click({ target: at(f, 'n5') });
    assert.equal(f.renders.at(-1), FLOWS.stages.verify);
    assert.equal(f.codeEl.textContent, FLOWS.stages.verify, 'the source view follows the level');
    assert.equal(f.attrs['data-dg-at'], 'verify');
    assert.equal(f.destroyed.length, 1, 'the route\'s zoom is let go before the subgraph gets its own');
    assert.match(f.crumbs.innerHTML, /<button type="button" class="dg-crumb" data-dg-go="top">stage 路線<\/button>/);
    assert.match(f.crumbs.innerHTML, /<span aria-current="page">verify<\/span>/);
    assert.doesNotMatch(f.crumbs.innerHTML, /disabled/);
    assert.equal(f.up.focused, 1, 'focus moves to the crumbs');
    assert.ok(f.nodes().every((n) => n.getAttribute('data-drill') === null), 'the subgraph does not drill further');
});

test('the crumb back to the route redraws the fence\'s own source and puts focus on the stage it came from', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    f.handlers.click({ target: at(f, 'n5') });
    f.handlers.click({ target: go({ disabled: false }) });
    assert.equal(f.renders.at(-1), ROUTE);
    assert.equal(f.codeEl.textContent, ROUTE);
    assert.equal(f.attrs['data-dg-at'], 'top');
    assert.equal(at(f, 'n5').focused, 1);
    assert.equal(f.destroyed.length, 2);
});

test('Esc at the top does nothing; Enter on a stage node drills; Esc in a subgraph goes back up', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    const n = f.renders.length;
    let stopped = 0;
    f.handlers.keydown(Object.assign(key('Escape', nowhere), { stopPropagation() { stopped++; } }));
    assert.equal(f.renders.length, n);
    assert.equal(stopped, 0, 'at the top Esc is left to the reader dialog');
    f.handlers.keydown(key('Enter', at(f, 'survey')));
    assert.equal(f.renders.at(-1), FLOWS.stages.survey);
    f.handlers.keydown(Object.assign(key('Escape', nowhere), { stopPropagation() { stopped++; } }));
    assert.equal(f.renders.at(-1), ROUTE);
    assert.equal(stopped, 1);
});

test('on the gate page a stage node marks rather than drills', () => {
    const f = fake(ROUTE), got = [];
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS, mark: true, onMark: (m) => got.push(m.length) });
    assert.equal(at(f, 'n5').getAttribute('data-drill'), null);
    f.handlers.click({ target: at(f, 'n5') });
    assert.equal(f.renders.length, 1);
    assert.deepEqual(got, [1]);
    assert.equal(f.crumbs.hidden, true);
});

test('a fence that is not the route, or flows that are missing or the wrong version, draws as before with no drill', () => {
    for (const [code, flows] of [['flowchart TD\n  survey --> verify', FLOWS], [ROUTE, null], [ROUTE, { version: 2, route: ROUTE, stages: FLOWS.stages }]]) {
        const f = fake(code);
        loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows });
        assert.equal(f.attrs['data-drawn'], '1', code);
        assert.ok(f.nodes().every((x) => x.getAttribute('data-drill') === null), code);
        assert.equal(f.crumbs.hidden, true, code);
        assert.equal(f.attrs['data-dg-at'], undefined, code);
    }
});

test('without o.flows, draw fetches flows.json beside diagram.js once and drills when it arrives; a failed fetch leaves the route plain', async () => {
    const win = loaded(), urls = [];
    win.fetch = (u) => { urls.push(u); return Promise.resolve({ ok: true, json: () => Promise.resolve(FLOWS) }); };
    const a = fake(ROUTE), b = fake(ROUTE);
    win.FK_DIAGRAM.draw(a.root, { pele: a.pele });
    win.FK_DIAGRAM.draw(b.root, { pele: b.pele });
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(urls, ['/station/flows.json']);
    assert.equal(at(a, 'n5').getAttribute('data-drill'), 'verify');
    assert.equal(at(b, 'survey').getAttribute('data-drill'), 'survey');
    const bad = loaded(), c = fake(ROUTE);
    bad.fetch = () => Promise.resolve({ ok: false });
    bad.FK_DIAGRAM.draw(c.root, { pele: c.pele });
    await new Promise((r) => setImmediate(r));
    assert.equal(c.attrs['data-drawn'], '1');
    assert.equal(at(c, 'survey').getAttribute('data-drill'), null);
    assert.equal(c.crumbs.hidden, true);
});

test('the generated assets/station/flows.json is the shape the drill reads: version 1, the route, one subgraph per FULL_ROUTE stage', () => {
    const got = JSON.parse(fs.readFileSync(path.join(ASSETS, 'flows.json'), 'utf8'));
    assert.equal(got.version, 1);
    assert.match(got.route, /^%% flow:route\r?\n/);
    assert.deepEqual(Object.keys(got.stages).sort(), [...FULL_ROUTE].sort());
    for (const s of FULL_ROUTE) assert.match(got.stages[s], new RegExp('^%% flow:drill:' + s + '\\r?\\n'));
});

test('diagram.js still has English for every Chinese string it shows, the drill\'s included', () => {
    assert.deepEqual(stringsLeft('diagram.js', loaded().FK_DIAGRAM.EN), []);
});
```

2. 跑它，看它紅：

```sh
git add tests/diagram-drill.test.js
node --test tests/diagram-drill.test.js
```

預期：`fence` 那條找不到 `dg-crumbs`、鑽入各條 `data-drill` 是 `null`、`stringsLeft` 因 `dg.*` 新鍵尚未存在而綠或紅都可能（實作後才用到新鍵）；`flows.json` 那條在 I 組落地後應已綠。

3. 在 `assets/station/diagram.js` 的 `EN` 物件，`'dg.noLoad'` 那一列之後加：

```js
        'dg.crumbs': 'Diagram levels',
        'dg.route': 'Stage route',
        'dg.up': 'Up one level',
        'dg.drillAria': 'Open the {s} subgraph: hook order and the agents it sends',
        'dg.drillHint': 'Click a stage to open its hook order and the agents it sends.',
        'dg.upHint': 'Press Esc or "Up one level" to go back to the route.',
        'dg.gen': 'Generated by {f}',
```

4. 在 `assets/station/diagram.js` 的 `fence()`，在 figcaption 收尾那一列（結尾是 aria-pressed="true" 的「原始碼」按鈕）與 dg-pan 那一列之間插入：

```js
            + '<nav class="dg-crumbs" data-dg-crumbs data-block="dg-crumbs" aria-label="' + loc('dg.crumbs', '圖的層級') + '" hidden></nav>'
```

5. 在 `assets/station/diagram.js` 的 `load(then)` 函式之後、`labels(code)` 之前，加：

```js
    // A route diagram is the fence lib/flows.js writes for flow('route'): its first line is `%% flow:route`.
    function isRoute(code) { return String(code == null ? '' : code).replace(/^\s+/, '').split('\n')[0].trim() === '%% flow:route'; }

    // flows.json (scripts/flows.js gen writes it) beside diagram.js, fetched once a page; anything but
    // { version: 1, route, stages } reads as none, and a route then draws as a plain diagram.
    var FLOWS, FLOWS_Q = null;
    function flowsOk(f) { return f && f.version === 1 && typeof f.route === 'string' && f.stages && typeof f.stages === 'object' ? f : null; }
    function loadFlows(then) {
        if (FLOWS !== undefined) return then(FLOWS);
        if (FLOWS_Q) return FLOWS_Q.push(then);
        FLOWS_Q = [then];
        var done = function (f) { var q = FLOWS_Q; FLOWS = flowsOk(f); FLOWS_Q = null; q.forEach(function (g) { g(FLOWS); }); };
        var tag = doc && doc.querySelector && doc.querySelector('script[src$="diagram.js"]');
        if (!w || typeof w.fetch !== 'function') return done(null);
        w.fetch(tag ? tag.getAttribute('src').replace(/diagram\.js$/, 'flows.json') : '/station/flows.json')
            .then(function (r) { return r && r.ok ? r.json() : null; })
            .then(done, function () { done(null); });
    }
```

6. 在 `assets/station/diagram.js` 的 `openFull`，簽名改成 `function openFull(from, code, line, pele, flows)`，最後一列 `draw(dlg, { pele: pele });` 改成：

```js
        draw(dlg, { pele: pele, flows: flows || null });
```

7. 在 `assets/station/diagram.js`，把整個 `one(fig, pele, o)`（從註解 `// draws one figure; returns a reader of its marks.` 到 `return function () { return marks.slice(); };` 與其後的 `}`）換成：

```js
    // draws one figure; returns a reader of its marks. Throws when the drawing fails (draw() puts the source back).
    // Drill: a route fence (isRoute) drawn without marks and with `o.flows` makes each stage node data-drill="<stage>";
    // a click or Enter on one paints flows.stages[<stage>] in the same pan, and the crumbs (data-block="dg-crumbs") or Esc go back up.
    function one(fig, pele, o) {
        var codeEl = fig.querySelector('code'), top = codeEl.textContent, pan = fig.querySelector('[data-dg-pan]');
        var out = fig.querySelector('[data-dg-scale]'), count = fig.querySelector('[data-dg-count]'), crumbs = fig.querySelector('[data-dg-crumbs]');
        var flows = !o.mark && o.flows && isRoute(top) ? o.flows : null;
        var at = null, names = {}, marks = [], overview = false, ctl = null, r;
        var cs = w && w.getComputedStyle ? w.getComputedStyle(fig) : null;
        var look = cs ? { fontFamily: cs.getPropertyValue('--pele-font').trim() || undefined, fontFamilyMono: cs.getPropertyValue('--pele-font-mono').trim() || undefined } : {};
        function labelOf(g) {
            var id = g.getAttribute('data-id'), t;
            if (has(names, id) && names[id]) return names[id];
            t = g.querySelector('text');
            return t ? String(t.textContent).trim() : id;
        }
        function show() { if (ctl && out) out.textContent = Math.round(ctl.scale * 100) + '%'; }
        function nodes() { return pan.querySelectorAll('.pele-node[data-id]'); }
        // a stage node: its id is a stage, or (when lib/flows.js gives the route its own ids) its label is
        function stageOf(g) {
            var id = g.getAttribute('data-id'), t = labelOf(g);
            return has(flows.stages, id) ? id : has(flows.stages, t) ? t : null;
        }
        // one level into the pan, the route or a stage's subgraph; the zoom of the level before is let go first
        function paint(src) {
            if (ctl && ctl.destroy) ctl.destroy();
            ctl = null;
            r = pele.render(src, look);
            names = labels(src);
            pan.innerHTML = r.svg;
            codeEl.textContent = src;
            [].forEach.call(nodes(), function (g) {
                var st = flows && at === null ? stageOf(g) : null;
                g.setAttribute('tabindex', '0');
                g.setAttribute('role', 'button');
                if (st) {
                    g.setAttribute('data-drill', st);
                    g.setAttribute('aria-label', loc('dg.drillAria', '展開 {s} 的子圖：hook 順序與派的 agent', { s: st }));
                    return;
                }
                g.setAttribute('aria-pressed', 'false');
                g.setAttribute('aria-label', loc('dg.nodeAria', '標記 {id}「{t}」', { id: g.getAttribute('data-id'), t: labelOf(g) }));
            });
            ctl = pele.enableZoom(pan, { always: true, controls: false, maxScale: 3 });
            if (ctl.fit < FLOOR) ctl.zoomTo(FLOOR);
            show();
        }
        // The frame follows the drawing (gate page, diagram.css): --dg-w widens the figure, then the pan's own width says what scale the
        // drawing opens at, floor FLOOR, and --dg-ph is that scale times its natural height. Measured after the figure is shown:
        // a pan that is still display:none has no width.
        function size() {
            if (fig.style && fig.style.setProperty && r.width > 0 && r.height > 0) {
                fig.style.setProperty('--dg-w', r.width + 'px');
                var open = Math.max(FLOOR, Math.min(1, (pan.clientWidth || r.width) / r.width));
                fig.style.setProperty('--dg-ph', Math.ceil(r.height * open) + 16 + 'px');
            }
        }
        // the crumbs: the route, then the stage open now; an up button; one line on what a click or Esc does
        function trail() {
            if (!crumbs) return;
            crumbs.hidden = !flows;
            if (!flows) return;
            var root = loc('dg.route', 'stage 路線');
            crumbs.innerHTML = '<ol class="dg-trail">' + (at === null
                ? '<li><span aria-current="page">' + root + '</span></li>'
                : '<li><button type="button" class="dg-crumb" data-dg-go="top">' + root + '</button></li>'
                    + '<li><span class="dg-sep" aria-hidden="true">›</span><span aria-current="page">' + esc(at) + '</span></li>')
                + '</ol><button type="button" class="btn dg-up" data-dg-go="top"' + (at === null ? ' disabled' : '') + '>' + loc('dg.up', '回上層') + '</button>'
                + '<p class="dg-crumb-hint">' + (at === null ? loc('dg.drillHint', '點一站，展開它的 hook 觸發順序與派出的 agent。') : loc('dg.upHint', '按 Esc 或「回上層」回到路線。'))
                + ' <span class="dg-gen">' + loc('dg.gen', '由 {f} 生成', { f: '<code>lib/flows.js</code>' }) + '</span></p>';
        }
        // null is the route; going up puts focus back on the stage the reader came from, going down on the crumbs
        function goTo(stage) {
            var from = at, back;
            if (!flows || stage === at || (stage !== null && !has(flows.stages, stage))) return;
            at = stage;
            overview = false;
            paint(stage === null ? top : flows.stages[stage]);
            size();
            fig.setAttribute('data-dg-at', stage === null ? 'top' : stage);
            trail();
            back = stage === null ? [].filter.call(nodes(), function (g) { return g.getAttribute('data-drill') === from; })[0] : crumbs && crumbs.querySelector('[data-dg-go]');
            if (back && back.focus) back.focus();
        }
        function safe(stage) { try { goTo(stage); } catch (e) { fail(fig, e); } }

        // an id tag in the corner, so a mark does not rest on colour alone
        function tag(g, on) {
            var old = g.querySelector('.dg-tag');
            if (old) old.remove();
            if (!on || !g.getBBox || !doc.createElementNS) return;
            var b = g.getBBox(), ns = 'http://www.w3.org/2000/svg', t = doc.createElementNS(ns, 'g'), rc = doc.createElementNS(ns, 'rect'), x = doc.createElementNS(ns, 'text');
            var id = g.getAttribute('data-id'), wd = 12 + id.length * 7.5;
            t.setAttribute('class', 'dg-tag');
            t.setAttribute('aria-hidden', 'true');
            rc.setAttribute('x', b.x - 6); rc.setAttribute('y', b.y - 10); rc.setAttribute('width', wd); rc.setAttribute('height', 18); rc.setAttribute('rx', 4);
            x.setAttribute('x', b.x - 6 + wd / 2); x.setAttribute('y', b.y + 3); x.setAttribute('text-anchor', 'middle'); x.textContent = id;
            t.appendChild(rc); t.appendChild(x); g.appendChild(t);
        }
        function toggle(g, quiet) {
            var id = g.getAttribute('data-id'), on = !g.classList.contains('is-marked');
            g.classList.toggle('is-marked', on);
            g.setAttribute('aria-pressed', String(on));
            tag(g, on);
            marks = marks.filter(function (m) { return m.id !== id; });
            if (on) marks.push({ id: id, label: labelOf(g) });
            if (count) count.textContent = String(marks.length);
            if (!quiet && o.onMark) o.onMark(marks.slice());
        }
        // pele has no pan call: move a node to the middle by the arrow keys its zoom listens for (48px a press)
        function centre(ids) {
            var gs = [].filter.call(nodes(), function (g) { return ids.indexOf(g.getAttribute('data-id')) >= 0; }), svg = pan.firstElementChild;
            if (!gs.length || !ctl || !svg || !w.KeyboardEvent) return;
            var x = 0, y = 0, pr = pan.getBoundingClientRect();
            gs.forEach(function (g) { var q = g.getBoundingClientRect(); x += (q.left + q.width / 2) / gs.length; y += (q.top + q.height / 2) / gs.length; });
            var dx = x - (pr.left + pr.width / 2), dy = y - (pr.top + pr.height / 2);
            var press = function (key, n) { for (var i = 0; i < n; i++) svg.dispatchEvent(new w.KeyboardEvent('keydown', { key: key, bubbles: true })); };
            press(dx > 0 ? 'ArrowRight' : 'ArrowLeft', Math.round(Math.abs(dx) / 48));
            press(dy > 0 ? 'ArrowDown' : 'ArrowUp', Math.round(Math.abs(dy) / 48));
        }

        paint(top);
        // marks a repaint rebuilt: the ids the reader had marked, put back without calling onMark
        (o.marked || []).forEach(function (id) {
            var g = [].filter.call(nodes(), function (n) { return n.getAttribute('data-id') === id; })[0];
            if (g && o.mark) toggle(g, true);
        });
        fig.setAttribute('data-drawn', '1');
        fig.setAttribute('data-view', 'diagram');
        [].forEach.call(fig.querySelectorAll('[data-dg-view]'), function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-dg-view') === 'diagram')); });
        size();
        if (o.mark) fig.setAttribute('data-mark', '1');
        if (flows) fig.setAttribute('data-dg-at', 'top');
        trail();
        // pele falls back to fit whenever its box resizes; put the reader's scale back unless they asked for the whole drawing
        if (w.ResizeObserver) {
            var ro = new w.ResizeObserver(function () {
                // a repaint replaced this figure: stop watching a box nobody sees
                if (fig.isConnected === false) return ro.disconnect();
                w.requestAnimationFrame(function () {
                    try {
                        if (overview || !ctl || ctl.scale >= FLOOR - 0.001) return show();
                        ctl.zoomTo(FLOOR);
                        centre(marks.map(function (m) { return m.id; }));
                        show();
                    } catch (e) { fail(fig, e); }
                });
            });
            ro.observe(pan);
        }
        fig.dgClear = function () {
            [].forEach.call(pan.querySelectorAll('.pele-node.is-marked'), function (n) { toggle(n, true); });
        };
        fig.addEventListener('click', function (e) {
            var t = e && e.target, g, z, v, c, fo, fu, up;
            if (!t || !t.closest) return;
            up = t.closest('[data-dg-go]');
            if (up) { if (!up.disabled) safe(null); return; }
            g = t.closest('.pele-node[data-id]');
            if (g) {
                if (flows && g.getAttribute('data-drill')) safe(g.getAttribute('data-drill'));
                else if (o.mark) toggle(g);
                return;
            }
            fo = t.closest('[data-dg-fold]');
            if (fo) {
                var folded = !fig.getAttribute('data-fold');
                if (folded) fig.setAttribute('data-fold', '1'); else fig.removeAttribute('data-fold');
                if (pan.style) pan.style.height = '';
                fo.setAttribute('aria-pressed', String(folded));
                fo.textContent = folded ? loc('dg.unfold', '展開全部') : loc('dg.fold', '收合');
                fo.title = folded ? loc('dg.unfoldT', '圖框回到圖的高度，整張攤開') : loc('dg.foldT', '收合成一個視窗高，在框裡拖曳平移');
                return;
            }
            fu = t.closest('[data-dg-full]');
            if (fu) { openFull(fu, codeEl.textContent, fig.getAttribute('data-l'), pele, flows); return; }
            z = t.closest('[data-dg-zoom]'); v = t.closest('[data-dg-view]'); c = t.closest('[data-dg-clear]');
            if (z && ctl) {
                var k = z.getAttribute('data-dg-zoom');
                overview = k !== 'in';
                if (k === 'in') ctl.zoomBy(1.25); else if (k === 'out') ctl.zoomBy(0.8); else ctl.reset();
                show();
            }
            if (v) {
                fig.setAttribute('data-view', v.getAttribute('data-dg-view'));
                [].forEach.call(fig.querySelectorAll('[data-dg-view]'), function (x) { x.setAttribute('aria-pressed', String(x === v)); });
            }
            if (c) {
                fig.dgClear();
                if (o.onMark) o.onMark([]);
            }
        });
        fig.addEventListener('keydown', function (e) {
            var g = e && e.target && e.target.closest ? e.target.closest('.pele-node[data-id]') : null, hit = e && (e.key === 'Enter' || e.key === ' ');
            if (g && hit && flows && g.getAttribute('data-drill')) { e.preventDefault(); safe(g.getAttribute('data-drill')); }
            else if (g && hit && o.mark) { e.preventDefault(); toggle(g); }
            else if (e && e.key === 'Escape' && flows && at !== null) {
                // the docs reader is a <dialog>: in a subgraph Esc goes up one level; at the route it closes the reader as before
                e.preventDefault();
                if (e.stopPropagation) e.stopPropagation();
                safe(null);
            }
            if (w.requestAnimationFrame) w.requestAnimationFrame(show);
        });
        ['wheel', 'dblclick', 'pointerup'].forEach(function (t) { pan.addEventListener(t, function () { if (w.requestAnimationFrame) w.requestAnimationFrame(show); }); });
        return function () { return marks.slice(); };
    }
```

8. 在 `assets/station/diagram.js`，把整個 `draw(root, o)`（從註解 `// \`o.pele\` stands in for the vendored library` 到函式結尾的 `}`）換成：

```js
    // `o.pele` stands in for the vendored library (a test's fake); `o.flows` for flows.json (null: no drill).
    function draw(root, o) {
        o = o || {};
        if (!root || !root.querySelectorAll) return;
        var figs = [].filter.call(root.querySelectorAll('[data-mermaid]'), function (f) { return !f.getAttribute('data-drawn') && !f.getAttribute('data-tried'); });
        if (!figs.length) return;
        var go = function (ok, flows) {
            var pele = o.pele || w.pele;
            // one mark line per gate: each onMark carries the marks of every figure drawn here, in figure order
            var reads = [];
            // each mark carries its figure's index, so a repaint puts it back in that figure only: `marked` takes ids (any figure) or {fig, id}
            var onMark = o.onMark && function () {
                o.onMark([].concat.apply([], reads.map(function (r, i) {
                    return r ? r().map(function (m) { return { fig: i, id: m.id, label: m.label }; }) : [];
                })));
            };
            figs.forEach(function (f, i) {
                var each = Object.assign({}, o, { onMark: onMark, flows: flows, marked: (o.marked || []).filter(function (m) { return typeof m === 'string' || m.fig === i; })
                    .map(function (m) { return typeof m === 'string' ? m : m.id; }) });
                if (ok === false || !pele) {
                    var err = f.querySelector('[data-dg-err]');
                    err.textContent = loc('dg.noLoad', '繪圖器沒有載入；按「原始碼」看這張圖。');
                    err.hidden = false;
                    return;
                }
                f.setAttribute('data-tried', '1');
                try { reads[i] = one(f, pele, each); } catch (e) {
                    fail(f, e);
                    if (f.removeAttribute) f.removeAttribute('data-drawn');
                }
            });
        };
        // only a route fence drawn without marks waits for flows.json; every other drawing goes at once
        var start = function (ok) {
            var want = !o.mark && figs.some(function (f) { var c = f.querySelector('code'); return c && isRoute(c.textContent); });
            if (o.flows !== undefined || !want) return go(ok, flowsOk(o.flows));
            loadFlows(function (fl) { go(ok, fl); });
        };
        if (o.pele) start(true); else load(start);
    }
```

9. 跑它，看它綠：

```sh
node --test tests/diagram-drill.test.js
```

預期全部通過。若 `stringsLeft` 報某個 `dg.*` 鍵 `is used nowhere`，就是步驟 7 的 `loc(` 呼叫與步驟 3 的鍵名對不上，照步驟 3 的名字改。

10. Commit：

```sh
git add assets/station/diagram.js tests/diagram-drill.test.js
git commit -m "feat: drill a stage on the route diagram"
```

## Task 2: 麵包屑與可鑽 node 的樣式（diagram.css）

**Files:**
- Modify: `assets/station/diagram.css` — 麵包屑 `.dg-crumbs`/`.dg-trail`/`.dg-crumb`/`.dg-up`/`.dg-crumb-hint`/`.dg-gen`，可鑽 node 的游標與 hover，觸控 44px
- Read: `assets/station/diagram.js` — Task 1 寫進麵包屑的 class 名與 `data-drill`
- Test: `tests/diagram-drill.test.js`

**Interfaces:**
- Consumes: Task 1 的 class 與屬性：`nav.dg-crumbs[data-dg-crumbs][hidden]`、`ol.dg-trail`、`span.dg-sep`、`button.dg-crumb`、`button.btn.dg-up`（最上層 `disabled`）、`p.dg-crumb-hint`、`span.dg-gen`、`.pele-node[data-drill]`。
- Produces: none

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. 寫失敗測試。在 `tests/diagram-drill.test.js` 檔尾加：

```js
test('diagram.css lays out the crumbs: hidden until diagram.js fills them, a pointer on drill nodes, 44px targets on touch', () => {
    const css = fs.readFileSync(path.join(ASSETS, 'diagram.css'), 'utf8');
    assert.match(css, /\.dg-crumbs\{display:flex;/);
    assert.match(css, /\.dg-crumbs\[hidden\],\.dg:not\(\[data-drawn\]\) \.dg-crumbs\{display:none\}/);
    assert.match(css, /\.dg-pan \.pele-node\[data-drill\]\{cursor:pointer\}/);
    assert.match(css, /\.dg-crumb:focus-visible,\.dg-up:focus-visible\{outline:2px solid var\(--keel\)/);
    assert.match(css, /\.dg-pan \.pele-node\[data-drill\]:focus-visible>:is\(rect,path,polygon,circle,ellipse\)\{stroke:var\(--keel\)/);
    assert.match(css, /\.dg-up:disabled\{cursor:not-allowed;opacity:\.5\}/);
    assert.match(css, /\.dg-crumb:active,\.dg-up:active\{transform:scale\(\.97\)/);
    assert.match(css, /@media \(pointer:coarse\)\{\.dg-crumb,\.dg-up\{min-height:44px;height:auto\}\}/);
});
```

2. 跑它，看它紅：

```sh
node --test tests/diagram-drill.test.js
```

預期只有這一條紅（`.dg-crumbs` 規則不存在）。

3. 在 `assets/station/diagram.css`，`.dg-pan svg text:not([fill]){fill:inherit}` 那一列之後加：

```css
/* drill: breadcrumbs over a route diagram lib/flows.js generated; diagram.js fills them and drops [hidden] */
.dg-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:8px 12px;border-bottom:1px solid var(--rule)}
.dg-crumbs[hidden],.dg:not([data-drawn]) .dg-crumbs{display:none}
.dg-trail{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0;padding:0;list-style:none;font-size:13px;line-height:1.4}
.dg-trail li{display:inline-flex;align-items:center;gap:4px}
.dg-sep{color:var(--faint)}
.dg-trail [aria-current]{font:700 13px var(--f-mono);color:var(--ink)}
.dg-crumb{display:inline-flex;align-items:center;min-height:28px;padding:0 4px;border:0;border-radius:var(--r-sm);background:transparent;color:var(--keel-deep);font:inherit;text-decoration:underline;text-decoration-color:var(--keel-mid);text-underline-offset:3px;cursor:pointer;touch-action:manipulation}
.dg-up{margin-inline-start:auto;min-height:28px;height:28px;padding:0 10px;font-size:12px;touch-action:manipulation}
.dg-up:disabled{cursor:not-allowed;opacity:.5}
.dg-crumb:focus-visible,.dg-up:focus-visible{outline:2px solid var(--keel);outline-offset:1px}
.dg-crumb:active,.dg-up:active{transform:scale(.97);transition:transform .12s ease-out}
.dg-crumb-hint{flex-basis:100%;margin:0;font-size:12.5px;line-height:1.5;color:var(--ink2)}
.dg-gen{color:var(--muted);font-size:12px}
.dg-gen code{font:12px var(--f-mono);color:var(--ink2)}
.dg-pan .pele-node[data-drill]{cursor:pointer}
.dg-pan .pele-node[data-drill]:focus-visible>:is(rect,path,polygon,circle,ellipse){stroke:var(--keel);stroke-width:2.5px}
@media (hover:hover) and (pointer:fine){.dg-pan .pele-node[data-drill]:hover>:is(rect,path,polygon,circle,ellipse){stroke:var(--keel)}.dg-crumb:hover{text-decoration-color:var(--keel-deep)}}
@media (pointer:coarse){.dg-crumb,.dg-up{min-height:44px;height:auto}}
```

檔尾既有的 `@media (prefers-reduced-motion:reduce){.dg *,...}` 已涵蓋 `.dg` 內的麵包屑，不必再加。

4. 跑它，看它綠：

```sh
node --test tests/diagram-drill.test.js
```

5. Commit：

```sh
git add assets/station/diagram.css tests/diagram-drill.test.js
git commit -m "style: breadcrumbs and drill nodes on the diagram"
```

## Coverage

| promise | task |
|---|---|
| station 鑽入：沿用 vendored pele 與 assets/station/diagram.js，點路線圖的一站展開該站 hook 與 agent 子圖，附麵包屑；不新增依賴。 | Task 1（`data-drill`、`paint`/`goTo`、`dg-crumbs`、Esc），Task 2（麵包屑與可鑽 node 的樣式）；真瀏覽器檢查在 verify 由使用者做，不是本組任務 |
