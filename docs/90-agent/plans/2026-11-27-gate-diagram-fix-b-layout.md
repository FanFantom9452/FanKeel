---
status: design-intent
task: task-20261126T160536
date: 2026-11-27
---

# gate 關卡圖修正 B：折行與接線 Implementation Plan

**Goal:** TB view 裡同一層超過 4 個節點就折成每排 4 個的子排、沒有連線的節點每排 4 個；TB 裡往下的線從來源底邊等距出、從目標頂邊進，讓 11 組的 plan 總覽畫在 760px 以內且 0 個問題。
**Architecture:** `layout.js` 的 `columns()` 多收一個 `tb` 旗標，分層與重心排序照舊，最後把每一層切成 `TB_ROW`（4）個一段的子排；`arrangeView` 在回傳的 boxes Map 掛一個不可列舉的 `dir`。`route.js` 的 `routeAll` 從 `boxes.dir` 讀出 `tb`，傳給 `ports()`、`assignPorts()` 與 `routeEdge()`：TB 裡目標整個在來源下方的線一律走底邊→頂邊，且不被搬去側邊，同一邊多條時沿邊等距錯開（沿用現有 `(i+1)/(k+1)`）。
**Tech Stack:** Node >=22.13（package.json `engines`），`node:test` + `node:assert/strict`；lib/chartroom 是 ESM（目錄自己的 `{"type":"module"}`），測試是 CommonJS，用 `import(pathToFileURL(...))` 載入。不加任何依賴。
**Spec:** [2026-11-27-gate-diagram-fix-design.md](2026-11-27-gate-diagram-fix-design.md)
**Planned at:** b72c389e0

## Global Constraints

- lib/chartroom 是現行來源，直接改；測試放 `tests/chartroom-*.test.js`（lib/chartroom/README.md:9-12）。
- `lib/chartroom/geometry/*.js` 是純函式：不 import React、不碰 DOM（layout.js:1-2、route.js:1）。結果固定：同輸入同輸出，layout 絕不移動已擺放的節點（layout.js:1）。
- 縮排兩格、單引號、分號，註解用繁體中文，照 layout.js／route.js 現有寫法；測試檔照 tests/chartroom-layout-lanes.test.js 的四格縮排與 `'use strict'` 開頭。
- LR view 的排版不變：`LOOSE_ROWS = 6` 留給 LR（design §3「LR view 不變」）。
- 現有斷言不得放寬：tests/chartroom-layout-lanes.test.js:99-104 用 `assert.deepEqual(arrangeView(doc,'v'), { boxes: layout(doc,'v'), lanes: [] })`，所以 `dir` 必須不可列舉；tests/board-readable.test.js:31-54 要求 TB 分岔板 `label-overlap` 為空、加回邊後 `problems` 為 `[]`。
- 測試指令：`node --test tests/chartroom-wrap.test.js`。實作者只跑自己的測試檔與 Task 2 步驟裡點名的鄰近檔；整套 fast suite 由上層在 commit 前跑。
- `lib/board.js` 的 `renderBoard(text) → Promise<string>`、`checkBoard(text) → Promise<{ ok, problems }>`（lib/board.js:98、180、283）只讀不改，屬 D 組。`lib/chartroom/geometry/scene.js` 不屬於任何組，不改：它在 scene.js:44-48 把 `arrangeView` 的 boxes 原樣交給 `routeAll`，方向就靠 boxes 上的 `dir` 帶過去。

## Risks

- TB 裡往下的線改走底邊後，菱形節點的多條出線會落在外接框底邊的 1/3、2/3 處，而不是菱形頂點 — Task 2 — 先跑 tests/board-readable.test.js（TB 菱形分岔）與 tests/board-views.test.js、tests/chartroom-badge-room.test.js（design-flow.board 的 TB view）；在 scratch 原型上這些都過（54 pass），若實作後有 `label-overlap` 或 `edge-through-node`，回報，不改斷言。
- 固定測資的寬度取決於標籤：用 make.js 那種單行長標籤（`A 發版：2 個（含你的手 1）`）每排 4 個仍有約 880px，超過 760 — Task 1 — 測資用 §4 的兩行標籤（第一行 `name`，第二行 task 數與順序標記），scratch 原型量得 viewBox 寬 723.12；改前 1033.76。C 組產生的標籤若是單行長句，寬度會超過，已寫進 notes。
- `separateLanes`（lanes.js:9）只移中段，頭尾連接點不變，所以 Task 2 的測試可以斷言出口正好在底邊 1/3、2/3 — Task 2 — 若斷言失敗先看 lanes.js:9-12 是否被別人改過。
- 子排之間沿用列與列之間的 `COL_GAP`（60），不另設較小的間距；跨子排的有標籤連線照 `channelGaps` 放寬 — Task 1 — 無需另查。

## Task 1: TB 一層與散置節點每排 4 個，boxes 帶方向

**Files:**
- Modify: `lib/chartroom/geometry/layout.js` — 新增 `TB_ROW`、`chunk()`；`columns()` 多收 `tb` 並折子排、散置節點 TB 每排 4 個；`arrangeView` 在回傳的 Map 上定義不可列舉的 `dir`
- Modify: `tests/fixtures/plan-11-groups.board` — 新檔：task-20261126T085711 的 11 組總覽，E2、G 等 E1
- Test: `tests/chartroom-wrap.test.js`
- Read: `lib/board.js` — `renderBoard`、`checkBoard` 的形狀（98、180 行）
- Read: `lib/chartroom/core/format.js` — 測試用的 `parse`
- Read: `tests/chartroom-layout-lanes.test.js` — 載入 ESM 的寫法與必須維持的 deepEqual 斷言

**Interfaces:**
- Consumes: none
- Produces: `layout(doc, viewId, measure?) → Map<string, {x,y,w,h}>` 與 `arrangeView(...).boxes` 帶不可列舉屬性 `dir: 'TB' | 'LR'`；`tests/fixtures/plan-11-groups.board`（root view `o`、dir TB、節點 `gA` `gB` `gC` `gD` `gE1` `gE2` `gF` `gG` `gH` `gI` `gJ`、edge `o1` gE1→gE2、`o2` gE1→gG）

**Dispatch:** implementer, opus — 程式碼都在計畫裡，照抄加跑測試。

1. Write the fixture. In `tests/fixtures/plan-11-groups.board`, write exactly (task 數與「先做／最後／等 E1」取自 docs/90-agent/records/task-20261126T085711/plan.md 與它的 gate「A 先發版，E2、G 等 E1，B 最後拍圖」；A、E2 含使用者親手做的 task，所以 icon 是 `fk:external`):

```json
{"chartroom":1,"title":"plan 關卡（總覽）：11 組，點組看 task","root":"o"}
{"view":"o","title":"拆成哪幾組、誰等誰","dir":"TB"}
{"node":"gA","in":"o","label":"A 發版\n2 個 task・先做","icon":"fk:external"}
{"node":"gB","in":"o","label":"B 補拍畫面\n2 個 task・最後","icon":"fk:step"}
{"node":"gC","in":"o","label":"C 擋整棵樹搜尋\n3 個 task","icon":"fk:step"}
{"node":"gD","in":"o","label":"D 任務卡\n3 個 task","icon":"fk:step"}
{"node":"gE1","in":"o","label":"E1 Web Push 程式庫\n2 個 task","icon":"fk:step"}
{"node":"gE2","in":"o","label":"E2 站台推播\n2 個 task・等 E1","icon":"fk:external"}
{"node":"gF","in":"o","label":"F 濃縮與規則\n3 個 task","icon":"fk:step"}
{"node":"gG","in":"o","label":"G bench 外部模型\n2 個 task・等 E1","icon":"fk:step"}
{"node":"gH","in":"o","label":"H 禁用表\n3 個 task","icon":"fk:step"}
{"node":"gI","in":"o","label":"I 量測報告\n2 個 task","icon":"fk:step"}
{"node":"gJ","in":"o","label":"J 判決對照頁\n2 個 task","icon":"fk:step"}
{"edge":"o1","in":"o","from":"gE1","to":"gE2","label":"等 E1"}
{"edge":"o2","in":"o","from":"gE1","to":"gG","label":"等 E1"}
```

2. Write the failing test. Create `tests/chartroom-wrap.test.js`:

```js
'use strict';
// design 2026-11-27-gate-diagram-fix §3: in a TB view a layer wider than four
// wraps into sub-rows of four, loose nodes go four to a row, LR is unchanged;
// a TB line to a node below leaves the bottom, spread evenly, and enters the top.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { renderBoard, checkBoard } = require('../lib/board.js');

const mod = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
const FIXTURE = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-11-groups.board'), 'utf8');
const board = (dir, rows) => ['{"chartroom":1,"root":"v"}', `{"view":"v","dir":"${dir}"}`, ...rows].join('\n') + '\n';
const ids = (n, p) => Array.from({ length: n }, (_, i) => p + (i + 1));
// s → n1..n6, n1 → z: one layer of six, and a layer after it
const fan = (dir) => board(dir, [
    `{"node":"s","in":"v","label":"s","to":${JSON.stringify(ids(6, 'n'))}}`,
    ...ids(6, 'n').map((id) => `{"node":"${id}","in":"v","label":"${id}"${id === 'n1' ? ',"to":["z"]' : ''}}`),
    '{"node":"z","in":"v","label":"z"}',
]);
const loose = (dir, n) => board(dir, ids(n, 'm').map((id) => `{"node":"${id}","in":"v","label":"${id}"}`));
// the ids grouped by one coordinate, in order: rows by y, columns by x
const groupsBy = (boxes, list, key) => [...new Set(list.map((id) => boxes.get(id)[key]))]
    .sort((a, b) => a - b).map((v) => list.filter((id) => boxes.get(id)[key] === v));

test('TB: a layer of six wraps into four and two, the next layer below the last sub-row', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const boxes = layout(parse(fan('TB')), 'v');
    const rows = groupsBy(boxes, ids(6, 'n'), 'y');
    assert.deepEqual(rows.map((r) => r.length), [4, 2]);
    const s = boxes.get('s');
    assert.ok(s.y + s.h <= boxes.get(rows[0][0]).y, 's sits above the first sub-row');
    const last = boxes.get(rows[1][0]);
    assert.ok(boxes.get('z').y >= last.y + last.h, 'z sits below the last sub-row');
});

test('TB: nodes with no line go four to a row', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const boxes = layout(parse(loose('TB', 9)), 'v');
    assert.deepEqual(groupsBy(boxes, ids(9, 'm'), 'y').map((r) => r.length), [4, 4, 1]);
});

test('LR: a layer of six stays one column, and loose nodes still go six to a column', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const fanned = layout(parse(fan('LR')), 'v');
    assert.deepEqual(groupsBy(fanned, ids(6, 'n'), 'x').map((c) => c.length), [6]);
    const spread = layout(parse(loose('LR', 7)), 'v');
    assert.deepEqual(groupsBy(spread, ids(7, 'm'), 'x').map((c) => c.length), [6, 1]);
});

test('layout tells the router which way the view runs, without changing what the map holds', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const tb = layout(parse(fan('TB')), 'v');
    assert.equal(tb.dir, 'TB');
    assert.equal(layout(parse(fan('LR')), 'v').dir, 'LR');
    assert.ok(!Object.keys(tb).includes('dir'), 'dir is not enumerable');
});

test('the 11-group overview draws at most 760 wide, with no problems', async () => {
    const svg = await renderBoard(FIXTURE);
    const m = /viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/.exec(svg);
    assert.ok(m, 'the svg has a viewBox');
    assert.ok(Number(m[1]) <= 760, 'width ' + m[1]);
    const c = await checkBoard(FIXTURE);
    assert.deepEqual(c.problems, []);
});
```

3. Run it and watch it fail:

```
node --test tests/chartroom-wrap.test.js
```

Expected: the first, second, fourth and fifth tests fail (`[6]` for `[4, 2]`, `[6, 3]` for `[4, 4, 1]`, `tb.dir` undefined, `width 1033.76`); the LR test passes.

4. Write the implementation. In `lib/chartroom/geometry/layout.js`, replace line 14

```js
const LOOSE_ROWS = 6; // 和其他未擺放頂層節點都沒有連線的，每欄最多幾個
```

with, in `lib/chartroom/geometry/layout.js`:

```js
const LOOSE_ROWS = 6; // LR：和其他未擺放頂層節點都沒有連線的，每欄最多幾個
const TB_ROW = 4; // TB：同一層、或沒有連線的節點，每排最多幾個；多的依序折成下一個子排
```

5. In `lib/chartroom/geometry/layout.js`, `arrangeView`, line 140, pass the direction (`tb` is already defined at line 110):

```js
  const cols = columns(free, edges, topOf, cmp, isFork, tb);
```

6. In `lib/chartroom/geometry/layout.js`, at the end of `arrangeView` (lines 242-248), replace

```js
  const out = new Map();
  for (const r of nodes) {
    const a = absOf(r.id);
    const s = size.get(r.id);
    out.set(r.id, { x: a.x, y: a.y, w: s.w, h: s.h });
  }
  return { boxes: out, lanes };
```

with, in `lib/chartroom/geometry/layout.js`:

```js
  const out = new Map();
  for (const r of nodes) {
    const a = absOf(r.id);
    const s = size.get(r.id);
    out.set(r.id, { x: a.x, y: a.y, w: s.w, h: s.h });
  }
  // routeAll（route.js）讀它：TB 往下的線走上下邊。不可列舉，Map 的內容與相等比較都不受影響
  Object.defineProperty(out, 'dir', { value: tb ? 'TB' : 'LR' });
  return { boxes: out, lanes };
```

7. In `lib/chartroom/geometry/layout.js`, replace the comment line 279 and the signature line 280

```js
// 和其他未擺放頂層節點都沒有連線的：依檔案順序接在後面，每欄最多 LOOSE_ROWS 個
function columns(ids, edges, topOf, cmp, isFork) {
```

with, in `lib/chartroom/geometry/layout.js`:

```js
// TB 時一層超過 TB_ROW 個就依序折成每排 TB_ROW 個的子排，子排屬於同一層，下一層接在最後一個子排之後。
// 和其他未擺放頂層節點都沒有連線的：依檔案順序接在後面，LR 每欄最多 LOOSE_ROWS 個、TB 每排最多 TB_ROW 個
function columns(ids, edges, topOf, cmp, isFork, tb = false) {
```

8. In `lib/chartroom/geometry/layout.js`, replace the end of `columns()` (lines 362-365)

```js
  const loose = ids.filter((id) => !linked.has(id));
  for (let k = 0; k < loose.length; k += LOOSE_ROWS) cols.push(loose.slice(k, k + LOOSE_ROWS));
  return cols;
}
```

with, in `lib/chartroom/geometry/layout.js`:

```js
  const rows = tb ? cols.flatMap((col) => chunk(col, TB_ROW)) : cols;
  const loose = ids.filter((id) => !linked.has(id));
  const per = tb ? TB_ROW : LOOSE_ROWS;
  for (let k = 0; k < loose.length; k += per) rows.push(loose.slice(k, k + per));
  return rows;
}

// 依序切成每段最多 n 個；不超過 n 的（含空的一層）原樣當一段
function chunk(list, n) {
  if (list.length <= n) return [list];
  const out = [];
  for (let k = 0; k < list.length; k += n) out.push(list.slice(k, k + n));
  return out;
}
```

9. Run it and watch it pass, then run the layout test it must keep green:

```
node --test tests/chartroom-wrap.test.js tests/chartroom-layout-lanes.test.js
```

Expected: the width tests pass and the overview's viewBox width is 723.12. The scratch run (notes) applied Tasks 1 and 2 together, so the `checkBoard` problems `[]` test may still report the old side-entry routing here; if it does, note it in the task's return and leave it for Task 2 step to turn green — do not change `route.js` in this task.

10. Commit: `feat: chartroom TB layers wrap four to a row`, with `lib/chartroom/geometry/layout.js`, `tests/fixtures/plan-11-groups.board`, `tests/chartroom-wrap.test.js`.

## Task 2: TB 往下的線走底邊出、頂邊進，同源多條等距

**Files:**
- Modify: `lib/chartroom/geometry/route.js` — `ports()` 多收 `tb`；`routeEdge` 讀 `opts.tb`；`routeAll` 從 `boxes.dir` 取 `tb` 傳下去；`assignPorts` 多收 `tb`，往下的線端不搬去側邊
- Test: `tests/chartroom-wrap.test.js` — 加兩個測試
- Read: `lib/chartroom/geometry/scene.js` — 44-48 行把 boxes 原樣交給 `routeAll`，不改
- Read: `lib/chartroom/geometry/lanes.js` — `separateLanes` 只移中段，頭尾連接點不變（9-12 行）

**Interfaces:**
- Consumes: `arrangeView(...).boxes.dir: 'TB' | 'LR'`（Task 1，不可列舉）；`tests/fixtures/plan-11-groups.board`（Task 1）
- Produces: `routeEdge(from, to, obstacles, opts)` 的 `opts.tb: boolean`；`routeAll(boxes, edges, { tb = boxes.dir === 'TB', ... })`；`assignPorts(boxes, edges, margin = 12, tb = boxes.dir === 'TB')`

**Dispatch:** implementer, opus — 程式碼都在計畫裡，照抄加跑測試。

1. Write the failing tests. Append to `tests/chartroom-wrap.test.js` (it already defines `test`, `assert`, `mod`, `FIXTURE`):

```js

test('TB: lines to a node below leave the bottom at even points and enter the top', async () => {
    const { parse } = await mod('core/format.js');
    const { scene } = await mod('geometry/scene.js');
    const sc = scene(parse(FIXTURE), 'o');
    const src = sc.boxes.get('gE1');
    const edges = sc.items.filter((i) => i.type === 'edge')
        .sort((a, b) => sc.boxes.get(a.to).x - sc.boxes.get(b.to).x);
    assert.deepEqual(edges.map((e) => e.to), ['gE2', 'gG']);
    edges.forEach((e, i) => {
        const first = e.points[0];
        const last = e.points[e.points.length - 1];
        const to = sc.boxes.get(e.to);
        assert.equal(first[1], src.y + src.h, e.id + ' leaves the bottom');
        assert.ok(Math.abs(first[0] - (src.x + (src.w * (i + 1)) / 3)) < 0.01, e.id + ' leaves at ' + (i + 1) + '/3');
        assert.equal(last[1], to.y, e.id + ' enters the top');
        assert.ok(last[0] > to.x && last[0] < to.x + to.w, e.id + ' enters inside the top edge');
    });
});

test('TB: a line back up or along a row keeps the side ports; a line down takes bottom and top', async () => {
    const { routeEdge } = await mod('geometry/route.js');
    const low = { x: 0, y: 200, w: 100, h: 40 };
    const highRight = { x: 400, y: 0, w: 100, h: 40 };
    const up = routeEdge(low, highRight, [], { tb: true });
    assert.deepEqual(up, routeEdge(low, highRight, []));
    assert.deepEqual(up[0], [100, 220]);
    const top = { x: 0, y: 0, w: 100, h: 40 };
    const lowRight = { x: 400, y: 200, w: 100, h: 40 };
    const down = routeEdge(top, lowRight, [], { tb: true });
    assert.deepEqual(down[0], [50, 40]);
    assert.deepEqual(down[down.length - 1], [450, 200]);
    assert.deepEqual(routeEdge(top, lowRight, [])[0], [100, 20], 'without tb it leaves the right side as before');
    const beside = { x: 300, y: 0, w: 100, h: 40 };
    assert.deepEqual(routeEdge(top, beside, [], { tb: true })[0], [100, 20], 'same row: right side');
});
```

2. Run it and watch it fail:

```
node --test tests/chartroom-wrap.test.js
```

Expected: the two new tests fail (`gE1 leaves the bottom`: the line leaves E1's side; `down[0]` is `[100, 20]`); the five from Task 1 still pass.

3. Write the implementation. In `lib/chartroom/geometry/route.js`, `routeEdge`, line 17, replace `const side = ports(from, to);` with:

```js
  const side = ports(from, to, opts.tb === true);
```

4. In `lib/chartroom/geometry/route.js`, replace the `routeAll` signature (line 121)

```js
export function routeAll(boxes, edges, { frames = new Set(), fallbacks = null, ...opts } = {}) {
```

with, in `lib/chartroom/geometry/route.js` (the TB flag comes from the non-enumerable dir that layout puts on the boxes, because scene.js hands its boxes over unchanged):

```js
export function routeAll(boxes, edges, { frames = new Set(), fallbacks = null, tb = boxes.dir === 'TB', ...opts } = {}) {
```

5. In `lib/chartroom/geometry/route.js`, `routeAll`, line 125, pass `tb` to `assignPorts`:

```js
  const spread = assignPorts(boxes, edges.filter((e) => !checkValue('points', e.points) && !e.port), opts.margin, tb);
```

and in `lib/chartroom/geometry/route.js` line 145, pass it to `routeEdge` ahead of the spread ports:

```js
    out.set(e.id, routeEdge(a, b, obstacles, { ...opts, tb, ...spread.get(e.id), ...(e.port ?? {}), onFallback }));
```

6. In `lib/chartroom/geometry/route.js`, `assignPorts`: replace the signature line 180 with

```js
export function assignPorts(boxes, edges, margin = 12, tb = boxes.dir === 'TB') {
```

in `lib/chartroom/geometry/route.js` replace lines 186-188

```js
    const { p0, p1, dir } = ports(a, b);
    ends.push({ id: e.id, end: 'p0', node: e.from, box: a, other: b, far: p1, side: dir, home: dir });
    ends.push({ id: e.id, end: 'p1', node: e.to, box: b, other: a, far: p0, side: (dir + 2) % 4, home: (dir + 2) % 4 });
```

with, in `lib/chartroom/geometry/route.js`:

```js
    const { p0, p1, dir, down = false } = ports(a, b, tb);
    ends.push({ id: e.id, end: 'p0', node: e.from, box: a, other: b, far: p1, side: dir, home: dir, down });
    ends.push({ id: e.id, end: 'p1', node: e.to, box: b, other: a, far: p0, side: (dir + 2) % 4, home: (dir + 2) % 4, down });
```

and in `lib/chartroom/geometry/route.js` replace line 206 `movers.push(...list.slice(1));` with:

```js
    movers.push(...list.slice(1).filter((s) => !s.down)); // TB 往下的線留在底邊／頂邊，沿邊等距錯開
```

The spread loop below it (lines 219-233) is unchanged: n ends on one bottom edge sort by the other end's centre x and sit at `(i + 1) / (n + 1)` of the edge.

7. In `lib/chartroom/geometry/route.js`, replace the comment and first line of `ports()` (lines 247-248)

```js
// 依兩框中心的位移決定出入的邊：水平位移較大就走左右兩邊，否則走上下兩邊
function ports(a, b) {
```

with, in `lib/chartroom/geometry/route.js`:

```js
// 依兩框中心的位移決定出入的邊：水平位移較大就走左右兩邊，否則走上下兩邊。
// tb（TB view）且目標整個在來源下方：一律從來源底邊中點出、從目標頂邊中點進，標 down（assignPorts 不把它搬去側邊）
function ports(a, b, tb = false) {
  if (tb && b.y >= a.y + a.h) return { p0: [a.x + a.w / 2, a.y + a.h], p1: [b.x + b.w / 2, b.y], dir: 1, down: true };
```

The rest of `ports()` stays: a line within one sub-row or back up keeps the side ports.

8. Run it and watch it pass, then the neighbours that draw TB boards (scratch prototype: 54 pass):

```
node --test tests/chartroom-wrap.test.js
node --test --test-force-exit tests/board-readable.test.js tests/board-direction.test.js tests/chartroom-badge-room.test.js tests/chartroom-layout-lanes.test.js tests/chartroom-scene-lanes.test.js tests/board-table-shape.test.js tests/board-views.test.js
```

Expected: all pass. A failure in the second line is a finding to report, not an assertion to loosen.

9. Commit: `feat: chartroom TB lines down leave the bottom and enter the top`, with `lib/chartroom/geometry/route.js`, `tests/chartroom-wrap.test.js`.

## Coverage

| promise | task |
|---|---|
| `lib/chartroom/geometry/layout.js`：TB view 裡同一層超過 4 個節點，就依序折成每排 4 個的子排；子排屬於同一層，下一層排在最後一個子排之下。沒有連線的節點照每排 4 個排（取代 `LOOSE_ROWS`=6）。LR view 不變。 | Task 1 |
| `lib/chartroom/geometry/route.js` 的 `ports()`：TB view 裡目標在來源下方的線，一律從來源底部出、從目標頂部進；同一個來源有 n 條這種線時，出口沿底邊等距分成 n 點。其他線（同一子排、往上回頭）維持現在的左右接法。 | Task 2 |
| 固定測資 `tests/fixtures/plan-11-groups.board`（task-20261126T085711 的 11 組與 E2、G 等 E1）用 `renderBoard` 畫出來寬度不超過 760px（目前 1266px），而且 `checkBoard` 0 個問題。 | Task 1 |
