---
status: design-intent
last_verified: 2026-11-12
---

# ERD：board 的 table 形狀與結構圖 Implementation Plan

**Goal:** board 語法加 `table` 形狀（標題列加欄位列）與接到欄位的邊，並由 `lib/erd.js` 把 `parseSnapshot` 的 `tables` 一次一個 schema 畫成 SVG，80 表在 A* `maxExpand` 內排得出來，排不出時退成無連線的格線並標示。
**Architecture:** 欄位列的幾何只在 `lib/chartroom/geometry/measure.js` 定一次（`tableRowY`），`shapes.js` 畫列、`scene.js` 把帶 `fromCol`／`toCol` 的邊的線端釘在列中線，`route.js` 的 A* 放棄時回報給 `scene()` 的 `fallbacks`。`lib/erd.js` 自己把表擺成欄寬一致的格線（x 對齊讓 A* 的格點少），寫成 board 文字後走 board 既有的 parse → scene → toSVG；有任何一條外鍵排不出就整張改畫無連線的版本。快照沒有外鍵資訊，外鍵由欄名 `<x>_id` 推得。
**Tech Stack:** Node `>=22.13`，`node:test`；`lib/chartroom/` 是 ESM（兩格縮排），`lib/board.js` 以 dynamic `import()` 載入；不加依賴。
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

- `tests/chartroom-format-order.test.js:58-59` 釘住 `SHAPES` 最後一個是 `fork`、node 欄位最後三個是 `strokeWidth`、`lane`、`to`；那個檔不在本組 owns — Task 1 — `table` 插在 `fork` 前、`columns` 插在 `weight` 之後 `strokeWidth` 之前（沒用到 `columns` 的舊檔序列化逐位元不變），先跑 `node --test tests/chartroom-format-order.test.js` 確認仍綠。
- 快照（共用介面表的 `parseSnapshot` 形狀）不帶外鍵，ERD 的「接到欄位的邊」只能由欄名推 — Task 3 — 規則固定為 `<x>_id` 指向同 schema 裡名為 `<x>`、`<x>s` 或 `<x>es` 且有 `id` 欄的表；推不到就沒有邊，不猜。H 組只讀 `renderErd` 的回傳，不依賴這條規則。
- 80 表若排成 layout.js 的分層欄（72 張葉表擠在一欄），每條線要沿一條很長的走道找路，A* 可能超過 5000 次展開而整張退化 — Task 3 — `lib/erd.js` 自己給每張表 `x`/`y`/`w`/`h`，欄寬一致所以 x 格線只有約 2×欄數條；80 表測試斷言 `fallback === false`，沒過時先在 scratch 用 `routeEdge` 的 `onFallback` 印出是哪幾條、各展開幾次，再調 `GAP_X`／`GAP_Y`，不動 `maxExpand`。
- `scene()` 回傳多一個 `fallbacks` 鍵，`routeAll` 多吃 `fallbacks` 選項、edge 多帶 `port` — Task 2 — 現有呼叫端（`lib/board.js`、`lib/diagram/labels.js`）都不解構未知鍵，先跑 `node --test tests/board.test.js tests/chartroom-scene-lanes.test.js` 確認不變。
- `lib/diagram/verify.js` 的幾何檢查不認得 `table`，`checkBoard` 對 table 板可能多出 warn — 不擋任何任務：checkBoard 的幾何檢查本來只出 warn（`lib/board.js:214-217`），ERD 不經 checkBoard。

## Task 1: board 的 `table` 形狀：欄位列的欄位、尺寸與畫法

**Files:**
- Modify: `lib/chartroom/core/fields.js` — `SHAPES` 加 `table`、node 加 `columns`、edge 加 `fromCol`／`toCol`、`checkValue` 認 `columns`
- Modify: `lib/chartroom/geometry/measure.js` — `TABLE_HEAD`、`TABLE_TEXT`、`TABLE_PAD`、`tableRowY`，`nodeSize` 的 table 分支
- Modify: `lib/chartroom/geometry/shapes.js` — `nodeElements` 遇 `table` 改走 `tableElements`
- Read: `lib/chartroom/core/validate.js` — `checkFields` 用 `checkValue` 驗每個欄位，不改
- Read: `lib/chartroom/core/format.js` — 測試用 `parse`，不改
- Read: `tests/chartroom-format-order.test.js` — 釘住 `SHAPES` 尾與 node 欄位尾三個，不改
- Test: `tests/board-table-shape.test.js`

**Interfaces:**
- Consumes: none
- Produces: `SHAPES` 含 `'table'`（在 `'fork'` 前）；`FIELDS.node.columns === 'columns'`，值是 `[{ name: string（非空）, type: string }]`；`FIELDS.edge.fromCol`、`FIELDS.edge.toCol` 都是 `'string'`；`checkValue('columns', value) → boolean`；measure.js 的 `TABLE_HEAD = 32`、`TABLE_TEXT = 12`、`TABLE_PAD = 12`、`tableRowY(box: {x,y,w,h}, index: number) → number`（第 index 列的中線 y = `box.y + 32 + index * 22 + 11`）；`nodeSize` 對 `shape: 'table'` 回 `{ w: max(160, 標題寬 + 24, 最寬一列的欄名寬 + 型別寬 + 24 + 24), h: 32 + 列數 * 22 + 6 }`；`nodeElements(item)` 對 `item.shape === 'table'` 回 `[外框 rect（class "cr-shape cr-table"）, 標題下的線（class "cr-table-rule"）, 標題 text, 每欄一個 g（class "cr-col"、`data-col` 是欄名，children 是欄名 text 與靠右的型別 text）]`，外框用 `item.stroke`／`item.strokeWidth`（高亮由呼叫端給）

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。新檔 `tests/board-table-shape.test.js`（四個空白縮排）：

   In `tests/board-table-shape.test.js`, write:

   ```js
   'use strict';
   // board 的 table 形狀（docs/90-agent/plans/2026-11-12-todo-batch-design.md §5 第四個 bullet）：
   // 標題列加欄位列。列的高與位置只在 lib/chartroom/geometry/measure.js 定一次（tableRowY），
   // 畫列的 shapes.js 與把邊接到列上的 scene.js 都讀它。
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');

   const cr = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
   const COLS = [{ name: 'id', type: 'bigint' }, { name: 'user_id', type: 'bigint' }, { name: 'total', type: 'numeric(12,2)' }];

   test('fields: table is a shape before fork; columns is a node field; fromCol and toCol are edge fields', async () => {
       const { SHAPES, FIELDS, checkValue } = await cr('core/fields.js');
       assert.ok(SHAPES.includes('table'));
       assert.equal(SHAPES[SHAPES.length - 1], 'fork', 'tests/chartroom-format-order.test.js:58 still holds');
       assert.equal(FIELDS.node.columns, 'columns');
       assert.deepEqual([FIELDS.edge.fromCol, FIELDS.edge.toCol], ['string', 'string']);
       assert.equal(checkValue('columns', COLS), true);
       assert.equal(checkValue('columns', []), true);
       for (const bad of [[{ name: '', type: 'x' }], [{ name: 'a' }], [{ name: 'a', type: 1 }], ['id'], [null], 'id']) {
           assert.equal(checkValue('columns', bad), false, JSON.stringify(bad));
       }
   });

   test('validateDoc reports a malformed columns list as bad-field', async () => {
       const { parse } = await cr('core/format.js');
       const { validateDoc } = await cr('core/validate.js');
       const doc = parse('{"chartroom":1,"root":"v"}\n{"view":"v"}\n{"node":"t","in":"v","shape":"table","columns":[{"name":"id"}]}\n');
       assert.deepEqual(validateDoc(doc).map((p) => [p.id, p.code]), [['t', 'bad-field']]);
   });

   test('nodeSize: a table is a title row of 32, 22 per column and a foot of 6, at least 160 wide', async () => {
       const { nodeSize, tableRowY, TABLE_HEAD } = await cr('geometry/measure.js');
       assert.equal(TABLE_HEAD, 32);
       const s = nodeSize({ kind: 'node', id: 'orders', label: 'orders', shape: 'table', columns: COLS });
       assert.equal(s.h, 32 + 3 * 22 + 6);
       assert.ok(s.w >= 160);
       assert.equal(nodeSize({ kind: 'node', id: 'x', shape: 'table' }).h, 38, 'no columns: the title row and the foot');
       assert.deepEqual(nodeSize({ kind: 'node', id: 'x', shape: 'table', columns: COLS, w: 300, h: 50 }), { w: 300, h: 50 });
       assert.equal(tableRowY({ x: 0, y: 100, w: 200, h: 104 }, 1), 100 + 32 + 22 + 11);
   });

   test('nodeElements draws a table: one frame, a rule under the title, one group per column', async () => {
       const { nodeElements, DEFAULT_THEME } = await cr('geometry/shapes.js');
       const item = { type: 'node', id: 'orders', shape: 'table', x: 0, y: 0, w: 220, h: 104, label: 'orders', columns: COLS };
       const els = nodeElements(item);
       assert.equal(els[0].attrs.class, 'cr-shape cr-table');
       assert.equal(els[0].attrs.stroke, DEFAULT_THEME.nodeStroke);
       assert.equal(els[1].attrs.class, 'cr-table-rule');
       assert.equal(els[2].text, 'orders');
       const cols = els.filter((e) => e.attrs.class === 'cr-col');
       assert.deepEqual(cols.map((g) => g.attrs['data-col']), ['id', 'user_id', 'total']);
       assert.deepEqual(cols[2].children.map((c) => c.text), ['total', 'numeric(12,2)']);
       assert.equal(cols[2].children[1].attrs['text-anchor'], 'end');
       assert.equal(cols[1].children[0].attrs.y, 69.2, 'row 1 centre 65 plus 0.35 of the 12px text');
       const hot = nodeElements({ ...item, stroke: '#015f98', strokeWidth: 2 });
       assert.deepEqual([hot[0].attrs.stroke, hot[0].attrs['stroke-width']], ['#015f98', 2]);
   });
   ```

2. Run it and watch it fail：

   ```
   node --test tests/board-table-shape.test.js
   ```

   四個 test 都失敗（`SHAPES` 沒有 `table`、`tableRowY` 不存在）。

3. Write the minimal implementation — fields。

   In `lib/chartroom/core/fields.js`, replace the `SHAPES` block (第 6-12 行) with:

   ```js
   // 前 8 種是原本的；之後是 LevelMark canvas 的圖片，與 mermaid flowchart 每一種節點形狀的對應；
   // table 是 ERD 的表：標題列加欄位列（lib/erd.js）；fork 是分岔／匯合的細條（docs/99-archive/2026-11-08-gate-board-design.md §6），
   // 仍排最後（tests/chartroom-format-order.test.js:58）
   export const SHAPES = Object.freeze([
     'rect', 'round', 'ellipse', 'diamond', 'cylinder', 'note', 'text', 'frame',
     'image', 'stadium', 'subroutine', 'hexagon', 'parallelogram', 'parallelogram-alt',
     'trapezoid', 'trapezoid-alt', 'circle', 'double-circle', 'asymmetric', 'table', 'fork',
   ]);
   ```

   In `lib/chartroom/core/fields.js`, in `FIELDS.node`, replace the line `weight: 'weight', // shape:'text' 的字重` with:

   ```js
       weight: 'weight', // shape:'text' 的字重
       // shape:'table' 的欄位列 [{ name, type }]，依序一欄一列。排在 strokeWidth 前：最後三個由
       // tests/chartroom-format-order.test.js:59 釘住；沒寫 columns 的舊檔序列化仍逐位元不變
       columns: 'columns',
   ```

   In `lib/chartroom/core/fields.js`, in `FIELDS.edge`, replace the line `points: 'points', // 使用者拖出的折點 [[x,y],…]，座標系同所在 view` with:

   ```js
       points: 'points', // 使用者拖出的折點 [[x,y],…]，座標系同所在 view
       fromCol: 'string', // 起點是 table 時的欄名：線端落在那一列的中線（geometry/scene.js portOf）
       toCol: 'string', // 終點是 table 時的欄名
   ```

   In `lib/chartroom/core/fields.js`, in `checkValue`, insert before `case 'path':`:

   ```js
       case 'columns':
         return Array.isArray(value) && value.every((c) => c !== null && typeof c === 'object' && !Array.isArray(c)
           && typeof c.name === 'string' && c.name !== '' && typeof c.type === 'string');
   ```

4. Write the minimal implementation — measure。

   In `lib/chartroom/geometry/measure.js`, after the `FORK_T` line (`export const FORK_T = 6;`), add:

   ```js
   // shape:'table'：標題列 TABLE_HEAD，之後每欄一列 TABLE_ROW，底下留 TABLE_FOOT；欄名與型別用 TABLE_TEXT 字級，
   // 欄名靠左、型別靠右，各離框邊 TABLE_PAD，兩者之間至少 TABLE_GAP。shapes.js 畫列、scene.js 把接到欄位的邊
   // 接在列中線，都讀 tableRowY，兩邊不會各算各的
   export const TABLE_HEAD = 32;
   const TABLE_ROW = 22;
   const TABLE_FOOT = 6;
   export const TABLE_TEXT = 12;
   export const TABLE_PAD = 12;
   const TABLE_GAP = 24;
   const TABLE_MIN_W = 160;

   export function tableRowY(box, index) {
     return box.y + TABLE_HEAD + index * TABLE_ROW + TABLE_ROW / 2;
   }
   ```

   In `lib/chartroom/geometry/measure.js`, in `nodeSize`, after the line `if (rec.shape === 'image') return { w: hasW ? rec.w : IMAGE_SIZE.w, h: hasH ? rec.h : IMAGE_SIZE.h };`, add:

   ```js
     if (rec.shape === 'table') {
       const cols = Array.isArray(rec.columns) ? rec.columns : [];
       const title = measure(typeof rec.label === 'string' ? rec.label.split('\n')[0] : rec.id, FONT_SIZE).w + 2 * TABLE_PAD;
       const row = Math.max(0, ...cols.map((c) => measure(String(c.name), TABLE_TEXT).w + measure(String(c.type), TABLE_TEXT).w + TABLE_GAP + 2 * TABLE_PAD));
       return { w: hasW ? rec.w : Math.max(TABLE_MIN_W, title, row), h: hasH ? rec.h : TABLE_HEAD + cols.length * TABLE_ROW + TABLE_FOOT };
     }
   ```

5. Write the minimal implementation — shapes。

   In `lib/chartroom/geometry/shapes.js`, replace the import line (第 5 行) with:

   ```js
   import { FONT_SIZE, LINE_HEIGHT, ICON_BOX, ICON_ROOM, TABLE_HEAD, TABLE_TEXT, TABLE_PAD, approxMeasure, tableRowY } from './measure.js';
   ```

   In `lib/chartroom/geometry/shapes.js`, in `nodeElements`, right after the `if (item.shape === 'fork') { … }` block closes, add:

   ```js
     if (item.shape === 'table') return tableElements(item, theme);
   ```

   In `lib/chartroom/geometry/shapes.js`, after `frameElements` (before the `// 線與箭頭加上標籤` comment), add:

   ```js
   // ERD 的表（lib/erd.js）：外框、標題列（字靠左）、標題下一條線，之後每欄一列：欄名靠左、型別靠右淡色。
   // 列的中線取 measure.js 的 tableRowY，接到欄位的邊（scene.js）落在同一條線上。外框的 stroke／strokeWidth 是
   // 呼叫端的高亮（被改的表），沒給就用主題
   function tableElements(item, theme) {
     const { x, y, w, h } = item;
     const cols = Array.isArray(item.columns) ? item.columns : [];
     const font = { 'font-family': theme.font };
     const out = [
       { tag: 'rect', attrs: { class: 'cr-shape cr-table', x, y, width: w, height: h, rx: 6, fill: item.fill ?? theme.nodeFill, stroke: item.stroke ?? theme.nodeStroke, 'stroke-width': item.strokeWidth ?? 1.25 } },
       { tag: 'path', attrs: { class: 'cr-table-rule', d: `M ${pt(x, y + TABLE_HEAD)} H ${n(x + w)}`, fill: 'none', stroke: theme.frameStroke, 'stroke-width': 1 } },
       {
         tag: 'text',
         attrs: { class: 'cr-label cr-table-title', x: n(x + TABLE_PAD), y: n(y + TABLE_HEAD / 2 + FONT_SIZE * 0.35), 'font-size': FONT_SIZE, 'font-weight': 600, fill: item.color ?? theme.text, ...font },
         text: String(item.label ?? '').split('\n')[0],
       },
     ];
     cols.forEach((c, k) => {
       const base = n(tableRowY(item, k) + TABLE_TEXT * 0.35);
       out.push({
         tag: 'g',
         attrs: { class: 'cr-col', 'data-col': String(c.name) },
         children: [
           { tag: 'text', attrs: { x: n(x + TABLE_PAD), y: base, 'font-size': TABLE_TEXT, 'font-weight': 500, fill: theme.text, ...font }, text: String(c.name) },
           { tag: 'text', attrs: { x: n(x + w - TABLE_PAD), y: base, 'text-anchor': 'end', 'font-size': TABLE_TEXT, 'font-weight': 400, fill: theme.mutedText, ...font }, text: String(c.type) },
         ],
       });
     });
     return out;
   }
   ```

6. Run it and watch it pass：

   ```
   node --test tests/board-table-shape.test.js tests/chartroom-format-order.test.js tests/chartroom-vendor.test.js
   ```

7. Commit：

   ```
   git add tests/board-table-shape.test.js lib/chartroom/core/fields.js lib/chartroom/geometry/measure.js lib/chartroom/geometry/shapes.js
   git commit -m "feat: board table shape with column rows"
   ```

## Task 2: 接到欄位的邊與 A* 放棄的回報

**Files:**
- Modify: `lib/chartroom/geometry/scene.js` — node 項目帶 `columns`；邊帶 `port`（`portOf`）交給 `routeAll`；收 `fallbacks` 並回傳；第四個參數 `{ maxExpand }`
- Modify: `lib/chartroom/geometry/route.js` — `routeEdge` 的 `onFallback`；`routeAll` 的 `fallbacks` 選項與 edge 的 `port`
- Read: `lib/chartroom/geometry/measure.js` — Task 1 的 `tableRowY`，不改
- Read: `lib/chartroom/geometry/lanes.js` — `separateLanes` 只動中段、頭尾連接點不變，所以列上的線端不會被分軌移走，不改
- Read: `lib/board.js` — 測試用 `renderBoard`，不改
- Read: `lib/chartroom/core/format.js` — 測試用 `parse`，不改
- Test: `tests/board-table-shape.test.js`

**Interfaces:**
- Consumes: Task 1 的 `tableRowY(box, index)`、`FIELDS.edge.fromCol`／`FIELDS.edge.toCol`、`FIELDS.node.columns`
- Produces: `routeEdge(from, to, obstacles, { …, onFallback })`：A* 放棄（起訖點被擋，或展開超過 `maxExpand`，或堆空了）而回 L 形時呼叫 `onFallback()` 一次；`routeAll(boxes, edges, { frames, fallbacks, ...opts })`：`fallbacks` 是 `Set`，放棄的 edge id 加進去；edge 物件可帶 `port: { p0?, dir0?, p1?, dir1? }`，蓋過 `assignPorts` 的結果且不參與同邊錯開；`scene(doc, viewId, measure, { maxExpand })` 回傳多一個 `fallbacks: string[]`（依 `compareIds` 排序），`maxExpand` 只在是數字時傳給 `routeAll`；node 項目多 `columns`（table 才有，其餘 `null`）

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。

   In `tests/board-table-shape.test.js`, append at the end of the file:

   ```js
   const board = require('../lib/board.js');
   const line = (o) => JSON.stringify(o) + '\n';
   const TWO = line({ chartroom: 1, root: 'v' }) + line({ view: 'v' })
       + line({ node: 'orders', in: 'v', shape: 'table', label: 'orders', columns: COLS, x: 0, y: 0, w: 220, h: 104 })
       + line({ node: 'users', in: 'v', shape: 'table', label: 'users', columns: [{ name: 'id', type: 'bigint' }, { name: 'email', type: 'text' }], x: 400, y: 200, w: 200, h: 82 })
       + line({ edge: 'fk', in: 'v', from: 'orders', to: 'users', fromCol: 'user_id', toCol: 'id' });
   const pathOf = (svg, id) => {
       const d = new RegExp('data-id="' + id.replace(/[.]/g, '\\.') + '" data-type="edge"><path class="cr-edge" d="([^"]+)"').exec(svg)[1];
       return d.replace(/^M /, '').split(' L ').map((p) => p.split(' ').map(Number));
   };

   test('renderBoard draws the columns and starts and ends a column edge on its rows', async () => {
       const svg = await board.renderBoard(TWO);
       assert.match(svg, /data-col="user_id"/);
       assert.match(svg, /data-col="email"/);
       const pts = pathOf(svg, 'fk');
       assert.deepEqual(pts[0], [220, 65], 'leaves orders.user_id (row 1) on the east side');
       assert.deepEqual(pts[pts.length - 1], [400, 243], 'enters users.id (row 0) on the west side');
   });

   test('two tables stacked in one column: both ends of a column edge sit on the east side', async () => {
       const { parse } = await cr('core/format.js');
       const { scene } = await cr('geometry/scene.js');
       const text = TWO.replace('"x":400,"y":200', '"x":0,"y":200');
       const pts = scene(parse(text), 'v').items.find((it) => it.id === 'fk').points;
       assert.deepEqual(pts[0], [220, 65]);
       assert.deepEqual(pts[pts.length - 1], [200, 243]);
   });

   test('routeEdge reports when it gives up and draws the L shape; routeAll collects the edge ids', async () => {
       const { routeEdge, routeAll } = await cr('geometry/route.js');
       const a = { x: 0, y: 0, w: 80, h: 40 };
       const b = { x: 300, y: 200, w: 80, h: 40 };
       let gaveUp = 0;
       routeEdge(a, b, [], { onFallback: () => gaveUp++ });
       assert.equal(gaveUp, 0, 'routes within the default maxExpand');
       routeEdge(a, b, [], { maxExpand: 1, onFallback: () => gaveUp++ });
       assert.equal(gaveUp, 1);
       const fallbacks = new Set();
       routeAll(new Map([['a', a], ['b', b]]), [{ id: 'e', from: 'a', to: 'b' }], { maxExpand: 1, fallbacks });
       assert.deepEqual([...fallbacks], ['e']);
   });

   test('scene lists the edges that fell back, and none on a board that routes', async () => {
       const { parse } = await cr('core/format.js');
       const { scene } = await cr('geometry/scene.js');
       const doc = parse(TWO);
       const sc = scene(doc, 'v');
       assert.deepEqual(sc.fallbacks, []);
       assert.deepEqual(sc.items.find((it) => it.id === 'orders').columns, COLS);
       assert.deepEqual(scene(doc, 'v', undefined, { maxExpand: 1 }).fallbacks, ['fk']);
   });
   ```

2. Run it and watch it fail：

   ```
   node --test tests/board-table-shape.test.js
   ```

   新加的四個 test 失敗（邊從框邊中點出發、`fallbacks` 是 `undefined`）；Task 1 的四個仍過。

3. Write the minimal implementation — route。

   In `lib/chartroom/geometry/route.js`, replace the comment line 7 (`// 狀態 = 格點 + 進入方向，成本 = 長度 + 每次轉彎 bend；展開超過 maxExpand 就退回 L 形。`) with:

   ```js
   // 狀態 = 格點 + 進入方向，成本 = 長度 + 每次轉彎 bend；展開超過 maxExpand 就退回 L 形，並呼叫 opts.onFallback
   // （routeAll 的 fallbacks 由它收集，scene 回傳給呼叫端判斷要不要整張改畫，lib/erd.js）。
   ```

   In `lib/chartroom/geometry/route.js`, in `routeEdge`, replace the line `const { margin = 12, bend = 40, maxExpand = 5000 } = opts;` with:

   ```js
     const { margin = 12, bend = 40, maxExpand = 5000, onFallback = null } = opts;
   ```

   In `lib/chartroom/geometry/route.js`, in `routeEdge`, replace the line `const fallback = () => simplify([p0, [p1[0], p0[1]], p1]);` with:

   ```js
     const fallback = () => {
       if (onFallback) onFallback();
       return simplify([p0, [p1[0], p0[1]], p1]);
     };
   ```

   In `lib/chartroom/geometry/route.js`, replace the head of `routeAll` up to and including the `const spread = …` line with:

   ```js
   // fallbacks：給了 Set 就把 A* 放棄、退回 L 形的 edge id 加進去。edge 的 port（{ p0?, dir0?, p1?, dir1? }，
   // scene.js 對接到欄位的邊算的）蓋過 assignPorts，這種線也不參與同邊錯開：它的端點由欄位決定
   export function routeAll(boxes, edges, { frames = new Set(), fallbacks = null, ...opts } = {}) {
     const out = new Map();
     const skip = new Set(); // 有折點的線與自環不分軌
     // 有折點的線由使用者決定路徑，不參與同邊錯開，其餘的線也不必為它讓位
     const spread = assignPorts(boxes, edges.filter((e) => !checkValue('points', e.points) && !e.port), opts.margin);
   ```

   In `lib/chartroom/geometry/route.js`, in `routeAll`, replace the line `out.set(e.id, routeEdge(a, b, obstacles, { ...opts, ...spread.get(e.id) }));` with:

   ```js
       const onFallback = fallbacks ? () => fallbacks.add(e.id) : null;
       out.set(e.id, routeEdge(a, b, obstacles, { ...opts, ...spread.get(e.id), ...(e.port ?? {}), onFallback }));
   ```

4. Write the minimal implementation — scene。

   In `lib/chartroom/geometry/scene.js`, replace the line `import { approxMeasure, isPlaced } from './measure.js';` with:

   ```js
   import { approxMeasure, isPlaced, tableRowY } from './measure.js';
   ```

   In `lib/chartroom/geometry/scene.js`, replace the line `export function scene(doc, viewId, measure = approxMeasure) {` with:

   ```js
   // maxExpand：給了數字就交給 routeAll 當 A* 的展開上限（lib/erd.js 的測試用它逼出退化）；回傳的 fallbacks 是 A* 放棄的 edge id
   export function scene(doc, viewId, measure = approxMeasure, { maxExpand } = {}) {
   ```

   In `lib/chartroom/geometry/scene.js`, in the `shapes.push({ … })` object, replace the line `titleRows: typeof r.titleRows === 'number' ? r.titleRows : null,` with:

   ```js
           titleRows: typeof r.titleRows === 'number' ? r.titleRows : null,
           columns: r.shape === 'table' && Array.isArray(r.columns) ? r.columns : null,
   ```

   In `lib/chartroom/geometry/scene.js`, replace the `const routes = routeAll( … );` statement (four lines) with:

   ```js
     const fallbacks = new Set();
     const routes = routeAll(
       boxes,
       edgeRecs.map((e) => ({ id: e.id, from: e.from, to: e.to, points: e.points, port: portOf(e, byId, boxes) })),
       { frames: new Set(frames.map((f) => f.id)), fallbacks, ...(typeof maxExpand === 'number' ? { maxExpand } : {}) },
     );
   ```

   In `lib/chartroom/geometry/scene.js`, replace the line `return { viewId, bounds: boundsOf(items, strokes), items, boxes, strokes };` with:

   ```js
     return { viewId, bounds: boundsOf(items, strokes), items, boxes, strokes, fallbacks: [...fallbacks].sort(compareIds) };
   ```

   In `lib/chartroom/geometry/scene.js`, after the `titleOf` function, add:

   ```js
   // 接到欄位的邊（fromCol／toCol 指向 shape:'table' 的欄名）：線端落在那一列的中線，從左右兩邊出入。
   // 兩框在 x 上重疊（同一欄上下排）時兩端都走東邊；否則起點走面向終點的那一邊、終點走面向起點的那一邊。
   // 兩端都沒對到欄位回 null，交回 assignPorts
   function portOf(e, byId, boxes) {
     const a = boxes.get(e.from);
     const b = boxes.get(e.to);
     const row = (id, col) => {
       const rec = byId.get(id);
       const cols = rec && rec.shape === 'table' && Array.isArray(rec.columns) ? rec.columns : null;
       return cols && typeof col === 'string' ? cols.findIndex((c) => c && c.name === col) : -1;
     };
     const ia = row(e.from, e.fromCol);
     const ib = row(e.to, e.toCol);
     if (ia < 0 && ib < 0) return null;
     const stacked = a.x < b.x + b.w && b.x < a.x + a.w;
     const east = stacked || b.x + b.w / 2 >= a.x + a.w / 2; // 起點從東邊出
     const port = {};
     if (ia >= 0) {
       port.p0 = [east ? a.x + a.w : a.x, tableRowY(a, ia)];
       port.dir0 = east ? 0 : 2;
     }
     if (ib >= 0) {
       const inEast = stacked || !east; // 從終點的東邊進，進去時往西走
       port.p1 = [inEast ? b.x + b.w : b.x, tableRowY(b, ib)];
       port.dir1 = inEast ? 2 : 0;
     }
     return port;
   }
   ```

5. Run it and watch it pass：

   ```
   node --test tests/board-table-shape.test.js tests/board.test.js tests/chartroom-scene-lanes.test.js tests/chartroom-layout-lanes.test.js
   ```

6. Commit：

   ```
   git add lib/chartroom/geometry/scene.js lib/chartroom/geometry/route.js tests/board-table-shape.test.js
   git commit -m "feat: board edges land on table columns"
   ```

## Task 3: `lib/erd.js`：一次一個 schema 的結構圖與退化格線

**Files:**
- Modify: `lib/erd.js` — 新檔：`schemasOf`、`renderErd`、組內的 `foreignKeys`
- Read: `lib/board.js` — `load()` 給 `parse`、`scene`、`toSVG`、`approxMeasure`，不改
- Read: `lib/board-look.js` — `THEME`（`accent` 是高亮色 `#015f98`，`mutedText` 是說明字色），不改
- Read: `lib/chartroom/geometry/measure.js` — Task 1 的 `nodeSize` table 分支，用來先算每張表的高，不改
- Test: `tests/erd.test.js`
- Test: `tests/fixtures/erd/shop.json`

**Interfaces:**
- Consumes: Task 1 的 `nodeSize`（`shape: 'table'` 分支）與 `columns`、`fromCol`、`toCol` 欄位；Task 2 的 `scene(doc, viewId, measure, { maxExpand })` 與它回傳的 `fallbacks`；共用介面表 F 組 `parseSnapshot` 的 `tables` 形狀（只用形狀，不 require `lib/schema-redline.js`）
- Produces: 共用介面表的 `schemasOf(tables) → string[]`（排序後的 schema 名）與 `renderErd(tables, { schema: string, highlight: string[] }) → Promise<{ svg: string, schema: string, schemas: string[], fallback: boolean, tables: number }>`。組內補充（H 組不用）：`schema` 不在 `schemas` 裡時取 `schemas[0]`；`tables` 是空的時回 `{ svg: '', schema: '', schemas: [], fallback: false, tables: 0 }`；每張表在 svg 裡是 `<g data-id="<table>" data-type="node">`，被 `highlight` 點名的表外框 `stroke="#015f98" stroke-width="2"` 且排在格線最前；外鍵邊的 id 是 `fk:<table>.<column>`；`opts.maxExpand` 是測試用的展開上限，原樣交給 `scene`

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the fixture。快照的 `tables` 形狀，兩個 schema；`public` 有三條由欄名推得到的外鍵，`billing.invoices.order_id` 在自己的 schema 裡找不到 `orders`，所以沒有邊。

   In `tests/fixtures/erd/shop.json`, write:

   ```json
   {
     "public.users": { "schema": "public", "table": "users", "columns": {
       "id": { "type": "bigint", "nullable": false, "default": null },
       "email": { "type": "text", "nullable": false, "default": null } } },
     "public.orders": { "schema": "public", "table": "orders", "columns": {
       "id": { "type": "bigint", "nullable": false, "default": null },
       "user_id": { "type": "bigint", "nullable": false, "default": null },
       "total": { "type": "numeric(12,2)", "nullable": false, "default": "0" } } },
     "public.order_items": { "schema": "public", "table": "order_items", "columns": {
       "id": { "type": "bigint", "nullable": false, "default": null },
       "order_id": { "type": "bigint", "nullable": false, "default": null },
       "product_id": { "type": "bigint", "nullable": false, "default": null },
       "qty": { "type": "integer", "nullable": false, "default": "1" } } },
     "public.products": { "schema": "public", "table": "products", "columns": {
       "id": { "type": "bigint", "nullable": false, "default": null },
       "name": { "type": "text", "nullable": false, "default": null },
       "price": { "type": "numeric(12,2)", "nullable": true, "default": null } } },
     "billing.invoices": { "schema": "billing", "table": "invoices", "columns": {
       "id": { "type": "bigint", "nullable": false, "default": null },
       "order_id": { "type": "bigint", "nullable": false, "default": null },
       "amount": { "type": "numeric(12,2)", "nullable": false, "default": null } } }
   }
   ```

2. Write the failing test。80 表的時間上限定為 `LIMIT_MS = 4000`（毫秒，從呼叫 `renderErd` 到 promise 落定，含第一次 dynamic import）：目前小板一張在 100 ms 內畫完，4 秒留給 Windows 上整套並行時的慢機器，同時仍抓得到 A* 在大圖上逐條撞滿 5000 次展開的退化。

   In `tests/erd.test.js`, write:

   ```js
   'use strict';
   // lib/erd.js（docs/90-agent/plans/2026-11-12-todo-batch-design.md §5 第四個 bullet 與測試 bullet 的 80 表一項）：
   // parseSnapshot 的 tables 一次畫一個 schema，被改的表高亮，外鍵從欄位連到它參照的欄位；
   // 80 表在 A* maxExpand 內排得出來，排不出時整張退成無連線的格線並標示。
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { schemasOf, renderErd } = require('../lib/erd.js');

   const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));
   const LIMIT_MS = 4000;
   const count = (svg, type) => (svg.match(new RegExp('data-type="' + type + '"', 'g')) || []).length;
   const boxOf = (svg, id) => {
       const m = new RegExp('data-id="' + id + '" data-type="node"><rect class="cr-shape cr-table" x="(-?[\\d.]+)" y="(-?[\\d.]+)" width="([\\d.]+)"').exec(svg);
       return { x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) };
   };
   const firstPoint = (svg, id) => {
       const m = new RegExp('data-id="' + id.replace(/[.]/g, '\\.') + '" data-type="edge"><path class="cr-edge" d="M (-?[\\d.]+) (-?[\\d.]+)').exec(svg);
       return [Number(m[1]), Number(m[2])];
   };

   // 8 群、每群一張 hub 與 9 張各以 c<k>_hub_id 參照它的表：80 表、72 條外鍵
   function eighty() {
       const tables = {};
       const add = (table, cols) => {
           tables['app.' + table] = { schema: 'app', table, columns: Object.fromEntries(cols.map((c) => [c, { type: c === 'id' || c.endsWith('_id') ? 'bigint' : 'text', nullable: c !== 'id', default: null }])) };
       };
       for (let k = 0; k < 8; k++) {
           add('c' + k + '_hub', ['id', 'name', 'created_at']);
           for (let j = 1; j <= 9; j++) add('c' + k + '_t' + j, ['id', 'c' + k + '_hub_id', 'note', 'updated_at']);
       }
       return tables;
   }

   test('schemasOf lists each schema once, sorted', () => {
       assert.deepEqual(schemasOf(SHOP), ['billing', 'public']);
       assert.deepEqual(schemasOf({}), []);
   });

   test('renderErd draws one schema: its tables, the foreign keys read off *_id columns, the changed table highlighted', async () => {
       const r = await renderErd(SHOP, { schema: 'public', highlight: ['public.orders'] });
       assert.deepEqual([r.schema, r.schemas, r.tables, r.fallback], ['public', ['billing', 'public'], 4, false]);
       assert.match(r.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
       assert.equal(count(r.svg, 'node'), 4);
       assert.equal(count(r.svg, 'edge'), 3);
       for (const id of ['fk:orders.user_id', 'fk:order_items.order_id', 'fk:order_items.product_id']) assert.ok(r.svg.includes('data-id="' + id + '"'), id);
       assert.doesNotMatch(r.svg, /invoices/, 'another schema is not drawn');
       assert.match(r.svg, /data-id="orders" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke="#015f98" stroke-width="2"/);
       assert.doesNotMatch(r.svg, /data-id="users" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke="#015f98"/);
       const orders = boxOf(r.svg, 'orders');
       assert.deepEqual([orders.x, orders.y], [0, 0], 'the changed table comes first in the grid');
       assert.equal(firstPoint(r.svg, 'fk:orders.user_id')[1], orders.y + 32 + 22 + 11, 'the edge leaves the user_id row');
   });

   test('renderErd falls back to the first schema, and to nothing on an empty snapshot', async () => {
       const r = await renderErd(SHOP, { schema: 'nope', highlight: [] });
       assert.deepEqual([r.schema, r.tables, count(r.svg, 'edge')], ['billing', 1, 0]);
       assert.deepEqual(await renderErd({}, { schema: 'public', highlight: [] }), { svg: '', schema: '', schemas: [], fallback: false, tables: 0 });
   });

   // H 組把 svg 原樣插進 gate 頁，所以表名與欄名裡的 < & " 必須在這裡就跳脫
   test('a table and a column named with < & " come out escaped in the svg', async () => {
       const odd = { 'odd.a<b&"c': { schema: 'odd', table: 'a<b&"c', columns: {
           id: { type: 'bigint', nullable: false, default: null },
           'x<y&"z': { type: 'text', nullable: true, default: null } } } };
       const r = await renderErd(odd, { schema: 'odd', highlight: ['odd.a<b&"c'] });
       assert.equal(r.tables, 1);
       assert.ok(r.svg.includes('data-id="a&lt;b&amp;&quot;c" data-type="node"'), 'table id escaped');
       assert.ok(r.svg.includes('>a&lt;b&amp;&quot;c</text>'), 'table title escaped');
       assert.ok(r.svg.includes('data-col="x&lt;y&amp;&quot;z"'), 'column attribute escaped');
       assert.ok(r.svg.includes('>x&lt;y&amp;&quot;z</text>'), 'column text escaped');
       for (const raw of ['a<b', 'x<y', 'b&"', 'y&"']) assert.ok(!r.svg.includes(raw), 'raw ' + raw + ' left in the svg');
   });

   test('when an edge cannot be routed the whole schema is drawn as a grid with no edges, and says so', async () => {
       const r = await renderErd(SHOP, { schema: 'public', highlight: [], maxExpand: 1 });
       assert.equal(r.fallback, true);
       assert.equal(count(r.svg, 'node'), 4);
       assert.equal(count(r.svg, 'edge'), 0);
       assert.equal((r.svg.match(/data-block="erd-fallback"/g) || []).length, 1);
       assert.match(r.svg, /<\/text>\n<\/svg>\n$/);
   });

   test('an 80-table schema routes every foreign key within maxExpand, inside ' + LIMIT_MS + ' ms', async () => {
       const t0 = performance.now();
       const r = await renderErd(eighty(), { schema: 'app', highlight: ['app.c3_t4'] });
       const ms = performance.now() - t0;
       assert.ok(ms < LIMIT_MS, 'took ' + Math.round(ms) + ' ms');
       assert.equal(r.tables, 80);
       assert.equal(r.fallback, false);
       assert.equal(count(r.svg, 'node'), 80);
       assert.equal(count(r.svg, 'edge'), 72);
   });
   ```

3. Run it and watch it fail：

   ```
   node --test tests/erd.test.js
   ```

   `Cannot find module '../lib/erd.js'`。

4. Write the minimal implementation。

   In `lib/erd.js`, write:

   ```js
   'use strict';
   // 結構圖（ERD）：lib/schema-redline.js parseSnapshot 的 `tables`，一次畫一個 schema
   // （docs/90-agent/plans/2026-11-12-todo-batch-design.md §5 第四個 bullet）。每張表是 board 的 `table`
   // 形狀，排成欄寬一致的格線：x 對齊讓 A* 的格點少，80 表也在 route.js 的 maxExpand 內排得出來。
   // 外鍵從欄位連到它參照的欄位；有任何一條排不出時整張改畫無連線的格線，圖上留一行
   // data-block="erd-fallback" 的說明。快照沒有外鍵資訊，外鍵由欄名推得（foreignKeys）。
   const board = require('./board.js');
   const look = require('./board-look.js');

   const VIEW = 'erd';
   const GAP_X = 64; // 欄與欄之間：大於兩倍的繞線 margin（12），線走得過
   const GAP_Y = 48; // 列與列之間

   let sizing = null;
   const measureModule = () => sizing || (sizing = import('./chartroom/geometry/measure.js').catch((e) => {
       sizing = null;
       throw e;
   }));

   const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
   const keyOf = (t) => t.schema + '.' + t.table;
   const line = (o) => JSON.stringify(o) + '\n';
   const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
   const num = (v) => String(Math.round(v * 100) / 100);

   function schemasOf(tables) {
       const set = new Set();
       for (const t of Object.values(tables || {})) if (t && typeof t.schema === 'string') set.add(t.schema);
       return [...set].sort(byName);
   }

   // `<x>_id` 指向同 schema 裡名為 `<x>`、`<x>s` 或 `<x>es` 且有 `id` 欄的表；推不到就沒有邊，不猜
   function foreignKeys(list) {
       const named = new Map(list.map((t) => [t.table, t]));
       const out = [];
       for (const t of list) {
           for (const col of Object.keys(t.columns || {})) {
               const m = /^(.+)_id$/.exec(col);
               if (!m) continue;
               const target = [m[1], m[1] + 's', m[1] + 'es'].map((n) => named.get(n)).find((x) => x && Object.hasOwn(x.columns || {}, 'id'));
               if (target) out.push({ from: t.table, fromCol: col, to: target.table, toCol: 'id' });
           }
       }
       return out;
   }

   async function renderErd(tables, opts = {}) {
       const schemas = schemasOf(tables);
       if (!schemas.length) return { svg: '', schema: '', schemas, fallback: false, tables: 0 };
       const schema = schemas.includes(opts.schema) ? opts.schema : schemas[0];
       const hot = new Set(Array.isArray(opts.highlight) ? opts.highlight : []);
       // 被改的表排最前，其餘依表名
       const list = Object.values(tables).filter((t) => t && t.schema === schema && typeof t.table === 'string' && t.table !== '')
           .sort((a, b) => (hot.has(keyOf(b)) - hot.has(keyOf(a))) || byName(a.table, b.table));
       const [m, { nodeSize }] = await Promise.all([board.load(), measureModule()]);
       const nodes = list.map((t) => {
           const rec = {
               node: t.table, in: VIEW, label: t.table, shape: 'table',
               columns: Object.entries(t.columns || {}).map(([name, c]) => ({ name, type: String((c && c.type) || '') })),
           };
           if (hot.has(keyOf(t))) Object.assign(rec, { stroke: look.THEME.accent, strokeWidth: 2 });
           return rec;
       });
       // 格線：每列 ceil(√n) 張，欄寬取最寬的表；列高取該列最高的表
       const sizes = nodes.map((r) => nodeSize(Object.assign({ kind: 'node', id: r.node }, r), m.approxMeasure));
       const colW = Math.max(...sizes.map((s) => s.w));
       const per = Math.ceil(Math.sqrt(nodes.length));
       let y = 0;
       for (let i = 0; i < nodes.length; i += per) {
           const row = sizes.slice(i, i + per);
           row.forEach((s, k) => Object.assign(nodes[i + k], { x: k * (colW + GAP_X), y, w: colW, h: s.h }));
           y += Math.max(...row.map((s) => s.h)) + GAP_Y;
       }
       const fks = foreignKeys(list);
       const draw = (withEdges) => {
           const text = line({ chartroom: 1, title: schema, root: VIEW }) + line({ view: VIEW, title: schema })
               + nodes.map((r) => line(r)).join('')
               + (withEdges ? fks.map((f) => line({ edge: 'fk:' + f.from + '.' + f.fromCol, in: VIEW, from: f.from, to: f.to, fromCol: f.fromCol, toCol: f.toCol })).join('') : '');
           return m.scene(m.parse(text), VIEW, m.approxMeasure, typeof opts.maxExpand === 'number' ? { maxExpand: opts.maxExpand } : {});
       };
       const routed = draw(true);
       const fallback = routed.fallbacks.length > 0;
       const sc = fallback ? draw(false) : routed;
       let svg = m.toSVG(sc, look.THEME);
       if (fallback) {
           const note = '外鍵連線排不出來（' + fks.length + ' 條裡有 ' + routed.fallbacks.length + ' 條超過繞線上限），改畫無連線的表格格線。';
           svg = svg.replace(/<\/svg>\n$/, '<text data-block="erd-fallback" x="' + num(sc.bounds.x) + '" y="' + num(sc.bounds.y - 8)
               + '" font-size="12" fill="' + look.THEME.mutedText + '">' + esc(note) + '</text>\n</svg>\n');
       }
       return { svg, schema, schemas, fallback, tables: list.length };
   }

   module.exports = { schemasOf, renderErd };
   ```

5. Run it and watch it pass：

   ```
   node --test tests/erd.test.js tests/board-table-shape.test.js
   ```

   80 表那一條若 `fallback` 是 `true`：照 Risks 第三條，在 scratch 寫一支探針對 `eighty()` 逐條呼叫 `routeEdge` 並記 `onFallback`，找出撞上限的邊再調 `GAP_X`／`GAP_Y`；不改 `maxExpand`，也不放寬斷言。

6. Commit：

   ```
   git add lib/erd.js tests/erd.test.js tests/fixtures/erd/shop.json
   git commit -m "feat: lib/erd.js draws one schema as an ERD"
   ```

## Coverage

| promise | task |
|---|---|
| ERD：board 加 `table` 形狀（標題列加欄位列）與接到欄位的邊；同一份 git 快照生成 ERD，一次一個 schema，附切換器，被改的表高亮。 | Task 1（形狀、欄位、尺寸與畫法）、Task 2（接到欄位的邊） |
| ERD：……同一份 git 快照生成 ERD，一次一個 schema，附切換器，被改的表高亮 | Task 3（`renderErd` 一次一個 schema、`highlight` 高亮、回傳 `schemas` 供切換器）；切換器的畫面在 H 組 |
| ERD：……大 schema（80 表）要在 A* `maxExpand` 內排得出來，排不出時退成無連線的表格格線並標示 | Task 2（`fallbacks` 回報）、Task 3（格線排版、退化與 `data-block="erd-fallback"`） |
| 測試：一個 fixture 快照改一欄、加一表，gate 報告列出兩項；快照落後 fixture 標「落後」；80 表 fixture 在時間上限內產出 SVG | Task 3 只負責「80 表 fixture 在時間上限內產出 SVG」（`LIMIT_MS = 4000`）；其餘三項屬 F、H 組 |
