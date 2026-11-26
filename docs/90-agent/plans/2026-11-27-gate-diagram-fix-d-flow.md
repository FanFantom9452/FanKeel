---
status: design-intent
task: task-20261126T160536
date: 2026-11-27
---

# gate 關卡圖修正 D 流程圖與短句 Implementation Plan

**Goal:** verify／design／ask 關卡的流程 view 由 `lib/gateflow.js` 的 `flowBoard` 寫成一份 `.board`，`lib/board.js` 遇到 `"render":"mermaid"` 的 view 在 Node 用 vendored pele 出 SVG（載入失敗退回 renderBoard），菱形的字是 `shortOf` 算出的 20 字以內短句。
**Architecture:** `lib/board.js` 多 `toMermaid`（view → Mermaid `flowchart` 文字）、`loadPele`（`node:vm` 空 context 載入 pele 一次並快取）與 `mermaidSvg`；`renderBoard`、`renderViews` 遇到 `render: mermaid` 的 view 先走 pele，任何例外就照原路畫。`lib/gateflow.js` 是新檔，只產生 board 文字，不碰檔案。`lib/handoff.js` 的 `shapeProblem` 拒絕超過 20 字的 `short`，`gateMatches` 比對時忽略 `short`；`lib/stages.js` 的 `gateReportRule` 多一句 `GATE_SHORT_RULE`。
**Tech Stack:** Node ≥22.13（package.json `engines`）、`node:vm`、`node:test`、vendored Pele 1.10.0（`assets/station/vendor/pele.js`，MIT）、lib/chartroom（ESM，`board.load()` 動態載入）。
**Spec:** [2026-11-27-gate-diagram-fix-design.md](2026-11-27-gate-diagram-fix-design.md)
**Planned at:** b72c389e0

## Global Constraints

- Node `>=22.13`（package.json `engines.node`）；package.json 沒有任何 dependencies，不得新增（CONTRIBUTING.md:41「no new dependency」）。
- `lib/*.js` 是 CommonJS、開頭 `'use strict';`、4 格縮排；`lib/chartroom/` 是 ESM（`{"type":"module"}`），只經 `board.load()` 的動態 `import()` 進來。
- `lib/` 不 require `scripts/` 或 `hooks/`（CONTRIBUTING.md:20）。
- 每個 export 都要有 importer；新檔要先 `git add` 才會被 `tests/source.test.js` 看見（CONTRIBUTING.md:24）。本組新 export：`toMermaid`、`pele`（lib/board.js）、`flowBoard`、`shortOf`（lib/gateflow.js）、`GATE_SHORT_RULE`（lib/stages.js），全由 `tests/gateflow.test.js` 匯入。
- `ALWAYS` 最多 4 條（tests/stages.test.js:60），stage 注入全文上限 2400 字（tests/render.test.js）：本組不動 `ALWAYS` 與任何 stage 的 `rules`。
- `GATE19`（lib/handoff.js:393）與 `MAX_DESCRIPTION = 100`（lib/handoff.js:350）不變。
- 測試用 `node:test` 與 `node:assert/strict`，暫存目錄一律 `require('./tmp.js')`（tests/tmp.js:27）。
- implementer 只跑自己的測試：`node --test tests/gateflow.test.js`；全套由上層 session 跑。
- 共用介面照 index 原樣：`flowBoard({ stage, prev, question, short, options }) → string`、`shortOf(question, short?) → string`、view `"render":"mermaid"`。

## Risks

- pele 這個瀏覽器 bundle 在 Node 載不起來 — Task 1 — 第 1 步先跑探測指令。在 b72c389e0 的 scratch 已探過一次：空 `vm` context 約 20 ms 載完，`pele.render(code, {})` 回 `{ svg, width, height }`，節點是 `<g class="pele-node …" data-id="<mermaid id>">`，`classDef`／`class` 有效，語法錯丟 `PeleError`，`<script>` 不會進 SVG。探測失敗就停下回報，退回路徑的測試必須仍綠。
- AskUserQuestion 可能不收或丟掉 question 上多出的 `short` 欄，hooks/gate.js 拿 `gateMatches` 比對時就會判成被改寫 — Task 2 — `gateMatches` 比對前把兩邊的 `short` 拿掉，測試證明有無 `short` 都算同一份 gate。
- `GATE_SHORT_RULE` 加長了 stage 開場那段 `gateReportRule` — Task 2 — 它不在 `rules` 裡（lib/stages.js:665 的註解），不算 2400 上限；仍跑 `tests/gate-report.test.js` 與 `tests/stages-handover-hands.test.js`（後者要求 `found:` 排在 `refuses a gate with no report there.` 之後，所以新句接在 `FOUND_RULE` 後面）。
- stage agent 控管的 stage（`gateReportRule` 回 `null`）讀不到 `GATE_SHORT_RULE` — Task 2 — 接受：沒有 `short` 時 `shortOf` 的退回規則照樣出短句；不放進 `ALWAYS`，因為上限已滿。
- 站台 gate 頁拿的是 `renderViews` 的 svg，不是 `renderBoard` — Task 1 — 兩者都接 pele 路徑，各有一條測試。
- README 寫的 §3（TB 每排 4 個、往下的線底出頂進）是 B 組的程式 — Task 1 — 文字只照 design §3 原句寫，不寫 B 組內部的常數名；B 組改了數字時 README 一起改。
- design §5 要 `status: superseded` — Task 1 — 本專案的狀態字彙是 `superseded-by <path>`（lib/docs.js:386），寫成它，前綴仍是 `superseded`，也同時指向本設計。

## Task 1: board.js 用 pele 畫 `"render":"mermaid"` 的 view，失敗退回

**Files:**
- Modify: `lib/board.js` — 加 `pele`、`loadPele`、`toMermaid`、`mermaidSvg`；`renderBoard`、`renderViews` 先走 pele；`checkBoard` 不對 view 的 `render: "mermaid"` 給 unknown-key
- Modify: `lib/chartroom/README.md` — 加「Views pele draws」與「TB layout」兩段
- Modify: `docs/90-agent/plans/2026-11-25-board-mermaid-design.md` — frontmatter 改 `superseded-by`，標題下加一段指向 11-27 設計
- Test: `tests/gateflow.test.js`
- Read: `assets/station/vendor/pele.js` — `var pele=(()=>{…})()`，`render(code, opts) → { svg, width, height }`，不改
- Read: `lib/chartroom/core/fields.js` — node／edge 已有 `shape`、`strokeWidth`、`dash`、`arrow`；view 只有 `title`、`dir`
- Read: `tests/tmp.js` — `tmp(prefix) → dir`
- Read: `docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md` — §3 原句（README 用）、§5

**Interfaces:**
- Consumes: none
- Produces: `toMermaid(doc: { recs: object }, viewId: string) → { code: string, ids: Map<string, string> }`（lib/board.js；`ids` 由 `n<i>` 對回 board id）
- Produces: `pele: { file: string, api: object | null }`（lib/board.js；測試把 `file` 指到不存在的檔、`api` 清成 `null` 來走退回路徑）
- Produces: `renderBoard(text)` 與 `renderViews(text)` 對 `"render":"mermaid"` 的 view 回 pele 的 SVG（`<svg … class="pele pele-flowchart"`，每個節點 `data-id="<board id>"`），pele 失敗時回原本的 chartroom SVG

**Dispatch:** implementer, opus — the plan carries the code; transcription plus tests.

1. 探測 pele 在 Node 載得起來（失敗就停下回報，不要往下做）：

```sh
node -e "const fs=require('fs'),vm=require('vm');const c=vm.createContext({});vm.runInContext(fs.readFileSync('assets/station/vendor/pele.js','utf8')+'\n;globalThis.pele=pele;',c);const r=c.pele.render('flowchart TB\n  n0[\"Build\"]\n  n1{\"進 land？\"}\n  n0 ==>|\"Go\"| n1',{});console.log(typeof r.svg, /data-id=\"n1\"/.test(r.svg))"
```

預期輸出 `string true`。

2. 寫失敗的測試。新檔 `tests/gateflow.test.js`：

```js
'use strict';
// lib/gateflow.js and lib/board.js's `"render":"mermaid"` view: the flow board a
// verify, design or ask gate draws, through the vendored pele in Node, with
// renderBoard's own drawing when pele cannot load
// (docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md §4).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const board = require('../lib/board.js');
const tmp = require('./tmp.js');

const line = (o) => JSON.stringify(o) + '\n';
const FLOW = line({ chartroom: 1, title: 'Flow', root: 'flow' })
    + line({ view: 'flow', title: 'Verify 關卡', dir: 'TB', render: 'mermaid' })
    + line({ node: 's-build', in: 'flow', label: 'Build' })
    + line({ node: 's-verify', in: 'flow', label: 'Verify', strokeWidth: 3 })
    + line({ node: 'q', in: 'flow', label: '進 land 還是退回 build', shape: 'diamond' })
    + line({ edge: 'e1', in: 'flow', from: 's-build', to: 's-verify' })
    + line({ edge: 'e2', in: 'flow', from: 's-verify', to: 'q' })
    + line({ edge: 'e3', in: 'flow', from: 'q', to: 's-build', label: 'Back to Build (Recommended)', strokeWidth: 3 })
    + line({ edge: 'e4', in: 'flow', from: 'q', to: 's-verify', label: 'Stay in Verify', dash: true });

test('toMermaid writes a flowchart with one line per node and edge, ids swapped for n<i>', async () => {
    const m = await board.load();
    const { code, ids } = board.toMermaid(m.parse(FLOW), 'flow');
    assert.equal(code.split('\n')[0], 'flowchart TB');
    assert.match(code, /n2\{"進 land 還是退回 build"\}/);
    assert.match(code, /n2 ==>\|"Back to Build \(Recommended\)"\| n0/);
    assert.match(code, /n2 -\.->\|"Stay in Verify"\| n1/);
    assert.match(code, /class n1 here/);
    assert.deepEqual([...ids.entries()], [['n0', 's-build'], ['n1', 's-verify'], ['n2', 'q']]);
});

test('renderBoard draws a "render":"mermaid" root view with pele, one .pele-node per board node', async () => {
    const svg = await board.renderBoard(FLOW);
    assert.match(svg, /^<svg[^>]* class="pele pele-flowchart"/);
    for (const id of ['s-build', 's-verify', 'q']) assert.match(svg, new RegExp('class="pele-node[^"]*" data-id="' + id + '"'));
    assert.match(svg, /進 land 還是退回 build/);
});

test('a label handed to pele cannot put markup into the svg', async () => {
    const svg = await board.renderBoard(FLOW.replace('"label":"Build"', '"label":"a <script>alert(1)</script> & b"'));
    assert.match(svg, /class="pele/);
    assert.doesNotMatch(svg, /<script/);
});

test('renderViews hands the mermaid view pele\'s svg and keeps its counts', async () => {
    const out = await board.renderViews(FLOW);
    assert.equal(out.root, 'flow');
    assert.equal(out.views[0].nodes, 3);
    assert.match(out.views[0].svg, /class="pele pele-flowchart"/);
});

test('when pele cannot load, renderBoard and renderViews draw the same board the ordinary way', async () => {
    const keep = { file: board.pele.file, api: board.pele.api };
    board.pele.file = path.join(tmp('fankeel-gateflow-'), 'missing-pele.js');
    board.pele.api = null;
    try {
        const svg = await board.renderBoard(FLOW);
        assert.doesNotMatch(svg, /class="pele/);
        assert.equal((svg.match(/data-type="node"/g) || []).length, 3);
        const out = await board.renderViews(FLOW);
        assert.doesNotMatch(out.views[0].svg, /class="pele/);
    } finally {
        board.pele.file = keep.file;
        board.pele.api = keep.api;
    }
});

test('checkBoard takes "render":"mermaid" on a view without an unknown-key warning', async () => {
    const r = await board.checkBoard(FLOW);
    assert.equal(r.problems.filter((p) => p.code === 'unknown-key').length, 0);
});
```

3. 跑它，看它失敗（`board.toMermaid is not a function`、SVG 沒有 `class="pele`）：

```sh
node --test tests/gateflow.test.js
```

4. 實作。在 `lib/board.js` 開頭的 require 區，`const path = require('node:path');` 下一行加：

```js
const vm = require('node:vm');
```

5. 在 `lib/board.js` 的 `const viewDir = …` 那行之後、`let loading = null;` 之前加：

```js
// The vendored pele (assets/station/vendor/pele.js, a 709 KB browser bundle
// that draws without a DOM): loaded once into an empty vm context and kept.
// `file` and `api` are open so a test can point it at a missing file
// (design 2026-11-27 gate-diagram-fix §4).
const pele = { file: path.join(__dirname, '..', 'assets', 'station', 'vendor', 'pele.js'), api: null };
function loadPele() {
    if (pele.api) return pele.api;
    const ctx = vm.createContext({});
    vm.runInContext(fs.readFileSync(pele.file, 'utf8') + '\n;globalThis.pele = pele;', ctx, { filename: pele.file });
    if (!ctx.pele || typeof ctx.pele.render !== 'function') throw new Error('pele did not load from ' + pele.file);
    pele.api = ctx.pele;
    return pele.api;
}

// One view as Mermaid `flowchart` text. Board ids become n0, n1… in node
// order — a board id may hold `-` or CJK, which a Mermaid id may not — and
// `ids` maps them back. A node or edge with strokeWidth 3 or more is bold.
const SHAPE_ENDS = { diamond: ['{', '}'], round: ['(', ')'], stadium: ['([', '])'], circle: ['((', '))'], ellipse: ['((', '))'] };
const mmText = (s) => '"' + String(s).replace(/"/g, "'").replace(/\|/g, '／').replace(/\r?\n/g, ' ') + '"';
const bold = (r) => typeof r.strokeWidth === 'number' && r.strokeWidth >= 3;
function toMermaid(doc, viewId) {
    const v = doc.recs[viewId] || {};
    const recs = Object.values(doc.recs);
    const nodes = recs.filter((r) => r.kind === 'node' && r.in === viewId);
    const ids = new Map();
    const of = new Map();
    nodes.forEach((r, i) => {
        ids.set('n' + i, r.id);
        of.set(r.id, 'n' + i);
    });
    const out = ['flowchart ' + (v.dir === 'LR' ? 'LR' : 'TB')];
    for (const r of nodes) {
        const [a, b] = SHAPE_ENDS[r.shape] || ['[', ']'];
        out.push('  ' + of.get(r.id) + a + mmText(typeof r.label === 'string' ? r.label : r.id) + b);
    }
    for (const e of recs.filter((r) => r.kind === 'edge' && r.in === viewId && of.has(r.from) && of.has(r.to))) {
        const link = e.arrow === 'none' ? (e.dash ? '-.-' : '---') : e.dash ? '-.->' : bold(e) ? '==>' : '-->';
        out.push('  ' + of.get(e.from) + ' ' + link + (e.label ? '|' + mmText(e.label) + '|' : '') + ' ' + of.get(e.to));
    }
    const thick = nodes.filter(bold);
    if (thick.length) out.push('  classDef here stroke-width:3px');
    for (const r of thick) out.push('  class ' + of.get(r.id) + ' here');
    return { code: out.join('\n'), ids };
}

// The view drawn by pele, each node's data-id put back to its board id.
// Throws when pele does not load or cannot draw it; callers fall back.
function mermaidSvg(doc, viewId) {
    const { code, ids } = toMermaid(doc, viewId);
    const r = loadPele().render(code, {});
    if (!r || typeof r.svg !== 'string') throw new Error('pele returned no svg');
    return r.svg.replace(/ data-id="(n\d+)"/g, (s, k) => (ids.has(k) ? ' data-id="' + escHtml(ids.get(k)) + '"' : s));
}
const mermaidView = (doc, id) => Boolean(doc && doc.recs && doc.recs[id] && doc.recs[id].render === 'mermaid');
```

6. 把 `lib/board.js` 的 `renderBoard` 整個換成：

```js
async function renderBoard(text) {
    const m = await load();
    const raw = m.parse(String(text));
    const rootId = m.rootOf(raw);
    if (mermaidView(raw, rootId)) {
        try {
            return mermaidSvg(raw, rootId);
        } catch (e) {
            // pele did not load or could not draw it: the board's own drawing below
        }
    }
    const { doc, cats } = look.prepare(flip.normalize(raw));
    const wrapped = wrapDoc(styleLoops(doc));
    const sc = sceneOf(m, wrapped, m.rootOf(wrapped));
    return look.decorate(m.toSVG(sc, look.THEME), sc, cats);
}
```

7. 在 `lib/board.js` 的 `renderViews` 裡，把 `const svg = look.decorate(…)` 到 `.replace(/ data-shape="fork"/g, …);` 那三行換成：

```js
            let svg = look.decorate(m.toSVG(sc, look.THEME), sc, here, { legend: false })
                .replace('<g class="cr-lanes">', '<g class="cr-lanes" data-block="board-lanes">')
                .replace(/ data-shape="fork"/g, ' data-shape="fork" data-block="board-fork"');
            if (mermaidView(raw, id)) {
                try {
                    svg = mermaidSvg(raw, id);
                } catch (e) {
                    // pele did not load or could not draw it: keep the board's own drawing
                }
            }
```

8. 在 `lib/board.js` 的 `checkBoard` 裡，把 `if (rec.kind === 'view' && key === 'flip') continue; // fankeel's own: lib/diagram/flip.js` 換成：

```js
            if (rec.kind === 'view' && key === 'flip') continue; // fankeel's own: lib/diagram/flip.js
            if (rec.kind === 'view' && key === 'render' && rec.render === 'mermaid') continue; // drawn by pele: renderBoard
```

9. 把 `lib/board.js` 最後一行的 exports 換成：

```js
module.exports = { NAME, listBoards, boardFile, renderBoard, renderViews, checkBoard, checkText, boardPage, load, viewDir, toMermaid, pele };
```

10. 跑它，看它通過：

```sh
node --test tests/gateflow.test.js
node --test tests/board.test.js tests/board-views.test.js tests/board-check.test.js
```

11. 文件。在 `lib/chartroom/README.md` 檔尾（Format 範例的圍欄之後）加：

```md

## Views pele draws

A view with `"render":"mermaid"` is drawn by the vendored pele
(`assets/station/vendor/pele.js`) instead of the layout here. `lib/board.js`
`toMermaid` turns the view into a Mermaid `flowchart` — node ids become `n0`,
`n1`… and are put back as each `.pele-node`'s `data-id` — and pele, loaded once
into an empty `node:vm` context, draws it. Shapes `diamond`, `round`,
`stadium`, `circle` and `ellipse` keep their shape, the rest are boxes; a node
or edge with `strokeWidth` 3 or more is bold, `dash` is dashed. When pele does
not load or cannot draw the view, `renderBoard` and `renderViews` draw the same
board with this directory's layout. Only the gate's flow view
(`lib/gateflow.js` `flowBoard`) is written this way; decomposition trees and
change frames stay on this layout
(docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md §4, §5).

## TB layout: rows of four, lines from the bottom

In a TB view, a layer of more than 4 nodes wraps into rows of 4, in order; the
rows belong to the same layer, and the next layer starts under the last row.
Nodes with no edge are laid out 4 to a row. A line whose target sits below its
source leaves the source's bottom edge and enters the target's top; n such
lines from one source share its bottom edge at n evenly spaced points. Lines
inside one row, or going back up, keep the side ports. LR views are unchanged
(geometry/layout.js and geometry/route.js under this directory; design
2026-11-27 §3).
```

12. 在 `docs/90-agent/plans/2026-11-25-board-mermaid-design.md`，把 frontmatter 的 `status: design-intent` 那行換成：

```md
status: superseded-by docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md
```

13. 在 `docs/90-agent/plans/2026-11-25-board-mermaid-design.md`，`# board 存資料、Mermaid 負責顯示（design）` 標題下空一行，加這一段：

```md
> 2026-11-27：本設計被 [2026-11-27-gate-diagram-fix-design.md](2026-11-27-gate-diagram-fix-design.md) §5 取代。「所有 view 都轉 Mermaid＋pele」不做：只有關卡的流程 view（view 帶 `"render":"mermaid"`）由 pele 出圖，拆解樹與變更分區照舊用 renderBoard。下面的內容只當紀錄。
```

14. Commit：

```sh
git add lib/board.js lib/chartroom/README.md docs/90-agent/plans/2026-11-25-board-mermaid-design.md tests/gateflow.test.js
git commit -m "feat: board draws render:mermaid views with pele in Node, falls back to renderBoard"
```

## Task 2: flowBoard、shortOf 與 `short` 的 20 字規則

**Files:**
- Modify: `lib/gateflow.js` — 新檔：`shortOf`、`flowBoard`
- Modify: `lib/handoff.js:345-820` — `MAX_SHORT`；`shapeProblem` 拒絕空的或超過 20 字的 `short`；`gateMatches` 忽略 `short`
- Modify: `lib/stages.js` — `GATE_SHORT_RULE`，接在 `gateReportRule` 的 `FOUND_RULE` 後面，並匯出
- Test: `tests/gateflow.test.js`
- Read: `lib/board.js` — Task 1 的 `renderBoard`，畫 `flowBoard` 的輸出
- Read: `docs/90-agent/records/task-20261126T085711/verify.md` — 真實的 verify json gate，測試資料，不改
- Read: `tests/tmp.js` — `tmp(prefix) → dir`

**Interfaces:**
- Consumes: `renderBoard(text)` 對 `"render":"mermaid"` 的 view 回 pele SVG（Task 1）
- Produces: `shortOf(question: string, short?: string) → string`（lib/gateflow.js；`short` 有值回它的 trim；否則最後一個「，」之後到結尾「？」之前，沒有「，」取 `|` 之後，都沒有取整句；超過 20 字截成 19 字加「…」）
- Produces: `flowBoard({ stage, prev, question, short, options }) → string`（lib/gateflow.js；一份 chartroom 1 的 `.board` 文字，唯一 view `flow` 帶 `"dir":"TB","render":"mermaid"`；節點 id：`s-<stage 小寫>`、菱形 `q`、`pause`、`done`（收工）、其他選項 `x<j>`；邊 id：`e-prev`、`e-here`、`e-o<j>`）
- Produces: `GATE_SHORT_RULE: string`（lib/stages.js）

**Dispatch:** implementer, opus — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。在 `tests/gateflow.test.js` 開頭的 require 區，`const tmp = require('./tmp.js');` 之後加：

```js
const fs = require('node:fs');
const { flowBoard, shortOf } = require('../lib/gateflow.js');
const { readGate, gateMatches } = require('../lib/handoff.js');
const { gateReportRule, GATE_SHORT_RULE } = require('../lib/stages.js');

const VERIFY = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'records', 'task-20261126T085711', 'verify.md'), 'utf8');
const FENCE = '`'.repeat(3);
const gateOf = (text) => JSON.parse([...text.matchAll(/`{3}json gate\r?\n([\s\S]*?)\r?\n`{3}/g)].pop()[1]);
const recsOf = (text) => text.trim().split('\n').map((l) => JSON.parse(l));
```

2. 在 `tests/gateflow.test.js` 檔尾加：

```js
test('shortOf takes the clause between the last ， and the closing ？ of the real verify gate', () => {
    assert.equal(shortOf(gateOf(VERIFY).questions[0].question), '進 land 還是退回 build');
});

test('shortOf prefers short, falls back to after |, and cuts past 20 to 19 plus …', () => {
    assert.equal(shortOf('Verify -> Land | fankeel : x，很長很長？', '自己的短句'), '自己的短句');
    assert.equal(shortOf('Plan -> Build | fankeel : 照計畫做'), 'fankeel : 照計畫做');
    const long = '一二三四五六七八九十一二三四五六七八九十一二';
    const cut = shortOf('Plan -> Build | p : t，' + long + '？');
    assert.equal(Array.from(cut).length, 20);
    assert.equal(cut, long.slice(0, 19) + '…');
    assert.equal(shortOf('Plan -> Build | p : t，' + long.slice(0, 20) + '？'), long.slice(0, 20));
});

test('flowBoard draws the real verify gate: build → verify (bold) → diamond → one line per option', () => {
    const q = gateOf(VERIFY).questions[0];
    const recs = recsOf(flowBoard({ stage: 'verify', prev: 'build', question: q.question, short: q.short, options: q.options }));
    assert.deepEqual(recs[0], { chartroom: 1, title: 'Verify 關卡', root: 'flow' });
    assert.deepEqual(recs[1], { view: 'flow', title: 'Verify 關卡', dir: 'TB', render: 'mermaid' });
    assert.equal(recs.filter((r) => r.view).length, 1);
    const node = (id) => recs.find((r) => r.node === id);
    assert.deepEqual(recs.filter((r) => r.node).map((r) => r.node), ['s-build', 's-verify', 'q', 's-land', 'pause']);
    assert.equal(node('s-verify').strokeWidth, 3);
    assert.deepEqual(node('q'), { node: 'q', in: 'flow', label: '進 land 還是退回 build', shape: 'diamond' });
    assert.equal(node('pause').label, '暫停');
    const edges = recs.filter((r) => r.edge).map((e) => [e.from, e.to, e.label || '', e.strokeWidth || 1]);
    assert.deepEqual(edges, [
        ['s-build', 's-verify', '', 1],
        ['s-verify', 'q', '', 1],
        ['q', 's-land', 'Go to Land', 1],
        ['q', 's-build', 'Back to Build (Recommended)', 3],
        ['q', 's-verify', 'Stay in Verify', 1],
        ['q', 'pause', '暫停 Verify', 1],
    ]);
});

test('flowBoard with no prev starts at this stage, and Wrap up goes to 收工', () => {
    const recs = recsOf(flowBoard({ stage: 'land', prev: null, question: 'Land -> 收工 | p : t，收工嗎？',
        options: [{ label: 'Wrap up — 收工 (Recommended)' }, { label: 'Stay in Land' }, { label: '暫停 Land' }, { label: '別的' }] }));
    assert.deepEqual(recs.filter((r) => r.node).map((r) => r.node), ['s-land', 'q', 'done', 'pause', 'x3']);
    const toDone = recs.find((r) => r.edge && r.to === 'done');
    assert.equal(toDone.strokeWidth, 3);
    assert.equal(recs.find((r) => r.node === 'x3').label, '別的');
});

test('the real verify gate\'s flow board comes out of pele with its diamond text', async () => {
    const q = gateOf(VERIFY).questions[0];
    const svg = await board.renderBoard(flowBoard({ stage: 'verify', prev: 'build', question: q.question, options: q.options }));
    assert.match(svg, /class="pele pele-flowchart"/);
    assert.match(svg, /data-id="q"/);
    assert.match(svg, /進 land 還是退回 build/);
    const r = await board.checkBoard(flowBoard({ stage: 'verify', prev: 'build', question: q.question, options: q.options }));
    assert.equal(r.ok, true);
});

function gateFile(short) {
    const g = gateOf(VERIFY);
    if (short !== undefined) g.questions[0].short = short;
    const file = path.join(tmp('fankeel-gateflow-'), 'verify.md');
    fs.writeFileSync(file, '# verify\n\n' + FENCE + 'json gate\n' + JSON.stringify(g, null, 2) + '\n' + FENCE + '\n');
    return file;
}

test('readGate takes a short of 20 characters and refuses an empty one or one of 21', () => {
    const twenty = '一二三四五六七八九十一二三四五六七八九十';
    assert.equal(readGate(gateFile(twenty)).questions[0].short, twenty);
    assert.equal(readGate(gateFile(twenty + '一')).invalid, 'questions[0].short');
    assert.equal(readGate(gateFile('')).invalid, 'questions[0].short');
    assert.equal(readGate(gateFile()).invalid, undefined);
});

test('gateMatches reads a question with short and the same question without it as one gate', () => {
    const filed = gateOf(VERIFY).questions.map((q) => Object.assign({}, q, { short: '進 land 還是退回', multiSelect: false }));
    const asked = gateOf(VERIFY).questions.map((q) => Object.assign({}, q, { multiSelect: false }));
    assert.equal(gateMatches(asked, filed), true);
    assert.equal(gateMatches(filed, filed), true);
    asked[0].question += '！';
    assert.equal(gateMatches(asked, filed), false);
});

test('gateReportRule tells the gate writer about short and its fallback', () => {
    const rule = gateReportRule('verify', { 'stage.agents': [] }, '.fankeel/build/task-x/verify.md');
    assert.ok(rule.includes(GATE_SHORT_RULE));
    assert.match(GATE_SHORT_RULE, /`short`/);
    assert.match(GATE_SHORT_RULE, /20/);
});
```

3. 跑它，看它失敗（`Cannot find module '../lib/gateflow.js'`）：

```sh
node --test tests/gateflow.test.js
```

4. 實作。新檔 `lib/gateflow.js`：

```js
'use strict';
// The flow board a verify, design or ask gate draws above its report
// (docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md §4): the stage
// before → this stage, bold → a diamond holding the decision in a few words →
// one line per option. Its one view carries "render":"mermaid", so
// lib/board.js draws it with pele and falls back to its own layout.

// The diamond's cap, the same 20 readGate holds `short` to (lib/handoff.js MAX_SHORT).
const MAX_SHORT = 20;
const RECOMMENDED = /\(Recommended\)/;
const word = (s) => {
    const t = String(s);
    return t ? t[0].toUpperCase() + t.slice(1) : t;
};
const idOf = (stage) => 's-' + String(stage).toLowerCase();

function cut(s) {
    const chars = Array.from(s);
    return chars.length > MAX_SHORT ? chars.slice(0, MAX_SHORT - 1).join('') + '…' : s;
}

// `short` when the gate carries one; else the clause between the last ， and
// the closing ？, or what follows `|` when the stem has no ，; past 20
// characters it is cut to 19 and an ellipsis.
function shortOf(question, short) {
    if (typeof short === 'string' && short.trim()) return short.trim();
    const q = String(question || '').trim();
    const comma = q.lastIndexOf('，');
    let s;
    if (comma >= 0) {
        s = q.slice(comma + 1).replace(/？\s*$/, '');
    } else {
        const bar = q.indexOf('|');
        s = bar >= 0 ? q.slice(bar + 1) : q;
    }
    return cut(s.trim());
}

// Where an option's line goes: `Go to X` and `Back to X` to stage X, `Stay in
// X` back to this stage, a pause to 暫停, wrap-up to 收工; null for anything else.
function targetOf(label, stage) {
    if (/^Stay in /.test(label)) return { id: idOf(stage), label: word(stage) };
    const m = /^(?:Go to|Back to) ([A-Z][a-z]+)/.exec(label);
    if (m) return { id: idOf(m[1]), label: m[1] };
    if (/^(暫停|Pause\b)/i.test(label)) return { id: 'pause', label: '暫停' };
    if (/收工/.test(label)) return { id: 'done', label: '收工' };
    return null;
}

function flowBoard({ stage, prev, question, short, options }) {
    const here = idOf(stage);
    const title = word(stage) + ' 關卡';
    const nodes = [];
    const edges = [];
    const seen = new Set();
    const node = (id, rec) => {
        if (seen.has(id)) return;
        seen.add(id);
        nodes.push(Object.assign({ node: id, in: 'flow' }, rec));
    };
    if (prev && idOf(prev) !== here) {
        node(idOf(prev), { label: word(prev) });
        edges.push({ edge: 'e-prev', in: 'flow', from: idOf(prev), to: here });
    }
    node(here, { label: word(stage), strokeWidth: 3 });
    node('q', { label: shortOf(question, short), shape: 'diamond' });
    edges.push({ edge: 'e-here', in: 'flow', from: here, to: 'q' });
    (Array.isArray(options) ? options : []).forEach((o, j) => {
        const label = String((o && o.label) || '');
        const to = targetOf(label, stage) || { id: 'x' + j, label };
        node(to.id, { label: to.label });
        const e = { edge: 'e-o' + j, in: 'flow', from: 'q', to: to.id, label };
        if (RECOMMENDED.test(label)) e.strokeWidth = 3;
        edges.push(e);
    });
    const head = [{ chartroom: 1, title, root: 'flow' }, { view: 'flow', title, dir: 'TB', render: 'mermaid' }];
    return head.concat(nodes, edges).map((r) => JSON.stringify(r)).join('\n') + '\n';
}

module.exports = { flowBoard, shortOf };
```

5. 在 `lib/handoff.js`，`const MAX_DESCRIPTION = 100;`（第 350 行）下一行加：

```js
// design 2026-11-27 gate-diagram-fix §4: a question's `short` is the gate
// board's diamond (lib/gateflow.js shortOf); a CJK character counts one.
const MAX_SHORT = 20;
```

6. 在 `lib/handoff.js` 的 `shapeProblem` 裡，`if (/[\r\n]/.test(q.question)) return { at: at + 'question', … };` 那行之後加：

```js
        if ('short' in q) {
            const n = typeof q.short === 'string' ? Array.from(q.short.trim()).length : 0;
            if (n < 1 || n > MAX_SHORT) {
                return { at: at + 'short', detail: 'short is ' + n + ' characters: write 1 to ' + MAX_SHORT + ' (a CJK character counts one), or leave it out and the gate board takes the clause after the last ，' };
            }
        }
```

7. 把 `lib/handoff.js` 的 `gateMatches` 整個換成：

```js
// `short` is the gate board's and the host may drop it from the call, so it
// is left out on both sides (design 2026-11-27 gate-diagram-fix §4).
const withoutShort = (qs) => qs.map((q) => {
    if (!q || typeof q !== 'object' || !Object.hasOwn(q, 'short')) return q;
    const rest = Object.assign({}, q);
    delete rest.short;
    return rest;
});
function gateMatches(asked, filed) {
    if (!Array.isArray(asked) || !Array.isArray(filed)) return false;
    return isDeepStrictEqual(withoutShort(asked), withoutShort(filed));
}
```

8. 在 `lib/stages.js`，把 `function gateReportRule(stage, values, file) {` 到它的 `}`（第 669–672 行）換成：

```js
// design 2026-11-27 gate-diagram-fix §4: the gate board's diamond. Said once at
// stage entry with GATE_REPORT_RULE, not in ALWAYS, which sits at the 2400 cap
// (tests/render.test.js).
const GATE_SHORT_RULE = 'A question may carry `short`, 1 to 20 characters, the decision the gate board\'s diamond shows; readGate refuses a longer one. Without it the board takes the clause between the last `，` and the closing `？` (after `|` when there is no `，`), cut to 19 plus `…` past 20. AskUserQuestion may leave `short` out.';
function gateReportRule(stage, values, file) {
    if (!file || controlling(stage, values)) return null;
    return (GATE_REPORT_RULE + ' ' + FOUND_RULE + ' ' + GATE_SHORT_RULE).split('{{HANDOFF}}').join(file);
}
```

9. 在 `lib/stages.js` 最後一行的 `module.exports = { gateReportRule, preanswerRule, …` 裡，`gateReportRule, ` 之後插入 `GATE_SHORT_RULE, `，該行變成以下開頭（其餘名字照舊）：

```js
module.exports = { gateReportRule, GATE_SHORT_RULE, preanswerRule, handoverNextLabel, handoverLabels, handoverDeletes, awayRule,PREANSWER_RECOMMENDED,LIST_RULE, ALWAYS, ALWAYS_WHEN, PLUGIN_PATH, holds, INIT, INIT_TEMPLATE, initRules, STAGES, NAMES, TOKENS, SCRIPT_TOKENS, RENDER_TOKENS, FULL_ROUTE, CLASSES, ASK, byName, nextStage, normaliseRoute, positionIn, routeForClass, classForRoute, rulesFor, templateFor, controlFor, controlling, linked, agentsFor };
```

10. 跑它，看它通過：

```sh
node --test tests/gateflow.test.js
node --test tests/handoff.test.js tests/gate-report.test.js tests/stages-handover-hands.test.js tests/stages.test.js
```

11. Commit（新檔要先 add，`tests/source.test.js` 才看得見）：

```sh
git add lib/gateflow.js lib/handoff.js lib/stages.js tests/gateflow.test.js
git commit -m "feat: gateflow draws the gate's flow board, short caps the diamond at 20 characters"
```

## Coverage

| promise | task |
|---|---|
| verify／design／ask 關卡：流程 view，由上往下：上一站（session 的 route 裡這一站的前一站）→ 這一站（粗框）→ 菱形（短句）→ 每個選項一條線。 | Task 2（`flowBoard`；`prev` 由 C 組從 route 取出傳入） |
| 流程 view 由 Mermaid 加 vendored pele 出圖：`lib/board.js` 把它轉成 Mermaid 文字，在 Node 用 vm 載入 assets/station/vendor/pele.js 出 SVG。pele 在 Node 載入失敗時，退回 `renderBoard` 畫同一份 board。 | Task 1 |
| 菱形的短句：gate json 的 question 帶 `short` 就用它，`lib/handoff.js` 的 `readGate` 拒絕超過 20 字的 `short`。 | Task 2 |
| 本設計取代 docs/90-agent/plans/2026-11-25-board-mermaid-design.md 的「所有 view 都走 Mermaid＋pele」 | Task 1 |
