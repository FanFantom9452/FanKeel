---
status: design-intent
last_verified: 2026-11-08
---

# D board 好用（station-75）Implementation Plan

**Goal:** 讓使用者重畫 `design-flow.board` 樣本時，連線標籤不壓在節點上、回圈一眼看得出來、在 station 裡加回圈不用手寫 JSON。
**Architecture:** 三處都疊在不動 `lib/chartroom/`（vendored）的位置上：`lib/diagram/` 新增兩個純函式模組 `labels.js`（`scene()` 之後把壓到節點或別的標籤的連線標籤挪到最近的乾淨位置）與 `loops.js`（DFS 找出接回前面步驟的 back edge，沒設樣式就畫成虛線加強調色），由 `lib/board.js` 的 `renderBoard`／`checkBoard` 共用同一個 `sceneOf` 呼叫；編輯端在 `assets/station/board-edit.js` 的 add-edge 工具旁加一個「回圈」開關，新連線帶 `dash: true`。泳道、平行分支語法、icon 分類不在本輪（見 Risks）。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，無第三方依賴；`lib/chartroom/` 是 ESM、由 `lib/board.js` 動態 `import()`，不改。
**Spec:** `../records/task-20261107T175528/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`（HEAD cbe611029）、`CONTRIBUTING.md` 與 `package.json` 取出：

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`。
- 「Core logic: `lib/*.js` — Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/`」；`scripts/*.js` 是薄殼，本計畫不改 `scripts/board.js`。
- 「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」新增的兩個模組與四個測試檔都要 `git add`；每個新 export 都在自己的測試檔被 `require`。
- `lib/chartroom/` 是 vendored 的 Chartroom，不改（`lib/board.js` 檔頭：「nothing under lib/chartroom/ changes」）；`FIELDS`（`lib/chartroom/core/fields.js`）沒有 `loop` 欄位，回圈只能用既有的 `edge.dash`（boolean）與 `edge.stroke`，加新 key 會被 `checkBoard` 報 `unknown-key`。
- 測試：`node --test`；`package.json` 的 `"test"` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`，`"test:fast"` 另加 `--test-skip-pattern=@slow`。implementer 只跑自己的測試檔，不跑整套。
- 無新依賴：`package.json` 沒有 `dependencies`，不得加。
- 程式風格照 `lib/board.js` 與 `assets/station/board-edit.js` 現狀：`lib/` 內 4 空白縮排、單引號、檔頭 `'use strict';`、分號；`assets/station/board-edit.js` 是 ES5 IIFE（`var`、`function`），不用箭頭函式與 `let`／`const`。
- `assets/station/i18n.js` 由別組（A）擁有，本計畫不改；`board-edit.js` 自帶 `EN` 表與 `loc(key, zh)`，新字串加在那裡。
- 讀檔上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js`）；本計畫改的檔都不到 600 行，不需行範圍。
- 版本號只能由 `scripts/version.js` 動，不手改；版本與 commit 由 controller 在 land 處理。
- 一個 `.board` 檔每行一個 JSON 物件，第一行是 `{"chartroom":1,…}` 標頭（`lib/board.js` `FIXES.parse`）；測試裡的 board 用同一格式。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案。

## Risks

- 樣本 `.fankeel/build/task-20261105T235415/design-flow.board` 沒進 git（`git ls-files` 為空），測試不能讀它 — Task 3 — 測試用同拓撲的縮小版內嵌字串（init_i5 的「是」連線跳過 init_i6），並在 Step 5 手動對真樣本跑 `board.js check`。
- `placeLabels` 找不到任何乾淨位置時標籤仍留原處（`verifyScene` 仍會警告）；這是誠實的，不是把警告吞掉 — Task 1 — 測試釘住「都不乾淨就不動」。
- 標籤挪位只看節點與先放好的標籤，不看別條連線的線段；挪到另一條線上算已知限制 — Task 1 — 不在本輪處理。
- `styleLoops` 把所有 back edge 自動畫成虛線強調色，會改變既有 board 的外觀；使用者自己設了 `dash` 或 `stroke` 的連線保持原樣 — Task 2 — 測試釘住「已設的不覆蓋」。DFS 以 record 順序決定哪條是 back edge，順序不同會換邊；環裡只有一條會被標，這是已知的。
- `tests/board-docs.test.js` 與 `docs/90-agent/reference/station.md` 描述白板時，若逐字比對 toolbar，新增按鈕會讓它變紅 — Task 4 — 先跑 `node --test tests/board-docs.test.js`，真的紅才回報，不自己改文件（不在本組 files）。
- 泳道（沒有欄位，要動 vendored 的 `layout.js`）、平行分支（`FIELDS` 沒有 fork／join，只能多條 edge）、icon 分類偏主觀，三項本輪不做：都要動 `lib/chartroom/` 或需要使用者先定分類，留在 station-75 本文，結案時寫進 `--record`。`assets/station/diagram.js`、`diagram.css` 是 mermaid fence 的 pele 畫法，與 `.board` 無關，不動。
- 「實際渲染外觀」程式測不出好不好看 — Task 5 — 交給使用者重畫並判斷；Task 3 只釘結構（無警告、有虛線）。

## Task 1: 連線標籤挪到乾淨位置

**Files:**
- Modify: `lib/diagram/labels.js` — 新檔，`placeLabels(sc)`
- Test: `tests/diagram-labels.test.js`

**Interfaces:**
- Consumes: Chartroom `scene()` 回傳的 scene：`{ bounds, items }`，edge item 有 `points`、`label`、`labelAt: [x, y]`、`labelSize: { w, h }`，node item 有 `x y w h`
- Produces: `placeLabels(sc) → sc`（新物件，輸入不改；只有被挪的 edge item 換成帶新 `labelAt` 的複本）、常數 `CLEAR = 4`、`STEP = 8`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/diagram-labels.test.js`:

  ```js
  'use strict';

  // lib/diagram/labels.js: an edge label that covers a node, or an earlier
  // label, moves to the clear spot nearest the middle of its edge; a clear one
  // stays; with no clear spot nothing moves (verifyScene still reports it).

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const { placeLabels } = require('../lib/diagram/labels.js');
  const { verifyScene } = require('../lib/diagram/verify.js');

  const node = (id, x, y, w, h) => ({ type: 'node', id, shape: 'rect', x, y, w, h, label: id, lines: [id] });
  const edge = (id, points, at, label) => ({ type: 'edge', id, from: 'a', to: 'b', points, label, labelAt: at, labelSize: label ? { w: 12, h: 17 } : null });
  const sc = (items) => ({ bounds: { x: -100, y: -100, w: 600, h: 600 }, items });
  const m = (t, s = 14) => ({ w: String(t).length * s * 0.6, h: s * 1.4 });
  const overlaps = (items) => verifyScene(sc(items), { recs: {} }, m).filter((p) => p.code === 'label-overlap');

  test('a label on a node moves along its edge to the clear spot nearest the middle', () => {
      const items = [node('a', 0, 0, 100, 40), node('c', 40, 100, 100, 40), edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes')];
      assert.equal(overlaps(items).length, 1);
      const out = placeLabels(sc(items));
      assert.deepEqual(out.items[2].labelAt, [50, 160]);
      assert.deepEqual(overlaps(out.items), []);
  });

  test('a clear label stays, the input scene is not changed, a label-less edge is returned as is', () => {
      const e = edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes');
      const bare = edge('e2', [[300, 40], [300, 200]], [300, 120], '');
      const input = sc([node('a', 0, 0, 100, 40), e, bare]);
      const out = placeLabels(input);
      assert.equal(out.items[1], e);
      assert.equal(out.items[2], bare);
      assert.notEqual(out, input);
  });

  test('a second label that covers the first moves clear of it', () => {
      const items = [edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes'), edge('e2', [[50, 40], [50, 200]], [50, 120], 'no')];
      const out = placeLabels(sc(items));
      assert.deepEqual(out.items[0].labelAt, [50, 120]);
      assert.deepEqual(out.items[1].labelAt, [50, 144]);
      assert.deepEqual(overlaps(out.items), []);
  });

  test('with no clear spot on the edge the label stays where scene() put it', () => {
      const items = [node('c', 0, 0, 200, 300), edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes')];
      const out = placeLabels(sc(items));
      assert.deepEqual(out.items[1].labelAt, [50, 120]);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/diagram-labels.test.js
  ```

  預期：`Cannot find module '../lib/diagram/labels.js'`。

- [ ] **Step 3: 寫模組**

  Write `lib/diagram/labels.js`:

  ```js
  'use strict';
  // Edge labels moved off whatever they cover. scene() tries seven spots along an
  // edge (lib/chartroom/geometry/scene.js:10) and, when none is clear, leaves the
  // label at 0.5 — which is how a "yes" lands on the node an edge runs past
  // (docs/90-agent/todo/station-75.md, init_e4). This pass runs after scene(): a
  // label already clear stays, one that is not takes the clear spot nearest the
  // middle of its edge, tried every STEP along the whole polyline. Pure: the
  // scene it is given is not changed.
  const CLEAR = 4; // scene.js LABEL_CLEAR: a label this far from every node and every earlier label
  const STEP = 8;

  // The pill lib/diagram/verify.js checks and shapes.js:192 draws, centred on `at`.
  function pillAt(e, at) {
      const w = e.labelSize.w + 16;
      const h = Math.max(22, e.labelSize.h + 5);
      return { x1: at[0] - w / 2, y1: at[1] - h / 2, x2: at[0] + w / 2, y2: at[1] + h / 2 };
  }

  const apart = (a, b, gap) => a.x1 >= b.x2 + gap || b.x1 >= a.x2 + gap || a.y1 >= b.y2 + gap || b.y1 >= a.y2 + gap;

  // A point every `step` along the polyline, from its first point to its last.
  function along(points, step) {
      const out = [];
      let total = 0;
      for (let k = 1; k < points.length; k++) total += Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]);
      if (!(total > 0)) return [points[0]];
      for (let d = 0; d <= total; d += step) {
          let left = d;
          for (let k = 1; k < points.length; k++) {
              const a = points[k - 1];
              const b = points[k];
              const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
              if (len > 0 && len >= left) {
                  const t = left / len;
                  out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
                  break;
              }
              left -= len;
          }
      }
      return out;
  }

  function placeLabels(sc) {
      const nodes = sc.items.filter((it) => it.type === 'node').map((n) => ({ x1: n.x, y1: n.y, x2: n.x + n.w, y2: n.y + n.h }));
      const placed = [];
      const items = sc.items.map((it) => {
          if (it.type !== 'edge' || !it.label || !it.labelSize || !it.labelAt) return it;
          const clear = (b) => nodes.every((n) => apart(b, n, CLEAR)) && placed.every((p) => apart(b, p, CLEAR));
          let at = it.labelAt;
          if (!clear(pillAt(it, at))) {
              const spots = along(it.points, STEP);
              const middle = spots.length / 2;
              const best = spots.map((p, i) => ({ p, i })).filter((s) => clear(pillAt(it, s.p)))
                  .sort((a, b) => Math.abs(a.i - middle) - Math.abs(b.i - middle))[0];
              if (best) at = best.p;
          }
          placed.push(pillAt(it, at));
          return at === it.labelAt ? it : Object.assign({}, it, { labelAt: at });
      });
      return Object.assign({}, sc, { items });
  }

  module.exports = { placeLabels, CLEAR, STEP };
  ```

- [ ] **Step 4: 跑測試，確認通過**

  ```
  node --test tests/diagram-labels.test.js tests/diagram-verify.test.js
  ```

- [ ] **Step 5: Stage**

  ```
  git add lib/diagram/labels.js tests/diagram-labels.test.js
  ```

## Task 2: 回圈自動畫成虛線

**Files:**
- Modify: `lib/diagram/loops.js` — 新檔，`backEdges(doc)`、`styleLoops(doc)`
- Test: `tests/diagram-loops.test.js`

**Interfaces:**
- Consumes: Chartroom `parse()` 回傳的 doc：`doc.recs` 是 id → rec，rec 有 `kind`（`view`／`node`／`edge`）、`id`，node／edge 有 `in`，edge 有 `from`、`to`、`dash`、`stroke`
- Produces: `backEdges(doc) → Set<string>`（每個 view 內，DFS 時指回仍在路徑上的節點的 edge id，含自環）、`styleLoops(doc) → doc`（沒有 back edge 時回傳同一個 doc；有就回新 doc，back edge 的 `dash` 與 `stroke` 在未設時補上）、常數 `LOOP_STROKE = '#015f98'`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/diagram-loops.test.js`:

  ```js
  'use strict';

  // lib/diagram/loops.js: an edge that closes a cycle is a loop, drawn dashed in
  // the accent colour unless the author already chose dash or stroke.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const { backEdges, styleLoops, LOOP_STROKE } = require('../lib/diagram/loops.js');

  const mk = (...recs) => ({ recs: Object.fromEntries(recs.map((r) => [r.id, r])) });
  const view = (id) => ({ kind: 'view', id });
  const node = (id, v = 'v') => ({ kind: 'node', id, in: v });
  const edge = (id, from, to, v = 'v', extra = {}) => Object.assign({ kind: 'edge', id, in: v, from, to }, extra);

  test('the edge that returns to a step still on the path is the loop; a forward skip is not', () => {
      const doc = mk(view('v'), node('a'), node('b'), node('c'), edge('e1', 'a', 'b'), edge('e2', 'b', 'c'), edge('e3', 'c', 'a'), edge('e4', 'a', 'c'));
      assert.deepEqual([...backEdges(doc)], ['e3']);
  });

  test('a self edge is a loop, and cycles are found per view', () => {
      const doc = mk(view('v'), view('w'), node('a'), node('x', 'w'), node('y', 'w'), edge('s', 'a', 'a'), edge('f', 'x', 'y', 'w'), edge('g', 'y', 'x', 'w'));
      assert.deepEqual([...backEdges(doc)].sort(), ['g', 's']);
  });

  test('a board with no cycle comes back as the same doc', () => {
      const doc = mk(view('v'), node('a'), node('b'), edge('e1', 'a', 'b'));
      assert.equal(styleLoops(doc), doc);
  });

  test('a loop gets dash and the accent stroke; one the author styled keeps its own', () => {
      const doc = mk(view('v'), node('a'), node('b'), node('c'), edge('e1', 'a', 'b'), edge('e2', 'b', 'a'), edge('e3', 'b', 'c'), edge('e4', 'c', 'b', 'v', { dash: false, stroke: '#c00000' }));
      const out = styleLoops(doc);
      assert.equal(out.recs.e2.dash, true);
      assert.equal(out.recs.e2.stroke, LOOP_STROKE);
      assert.equal(out.recs.e4.dash, false);
      assert.equal(out.recs.e4.stroke, '#c00000');
      assert.equal(out.recs.e1, doc.recs.e1);
      assert.equal(doc.recs.e2.dash, undefined);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/diagram-loops.test.js
  ```

  預期：`Cannot find module '../lib/diagram/loops.js'`。

- [ ] **Step 3: 寫模組**

  Write `lib/diagram/loops.js`:

  ```js
  'use strict';
  // A loop is an edge that goes back to a step still on the path that led to it.
  // Chartroom has `dash` but nothing that says "this is a loop"
  // (lib/chartroom/core/fields.js), so a board that returns to an earlier step
  // drew the return like any forward edge (docs/90-agent/todo/station-75.md).
  // This finds those edges, per view, and draws them dashed in the accent
  // colour — unless the author set dash or stroke, which win. Pure: the doc it
  // is given is not changed.
  const LOOP_STROKE = '#015f98'; // lib/board-look.js THEME.accent

  function backEdges(doc) {
      const recs = Object.values(doc.recs);
      const found = new Set();
      for (const view of recs.filter((r) => r.kind === 'view')) {
          const leaving = new Map();
          for (const e of recs) {
              if (e.kind !== 'edge' || e.in !== view.id) continue;
              if (!leaving.has(e.from)) leaving.set(e.from, []);
              leaving.get(e.from).push(e);
          }
          const state = new Map(); // 1: on the current path, 2: done
          const visit = (id) => {
              state.set(id, 1);
              for (const e of leaving.get(id) || []) {
                  if (state.get(e.to) === 1) found.add(e.id);
                  else if (!state.has(e.to)) visit(e.to);
              }
              state.set(id, 2);
          };
          for (const n of recs) if (n.kind === 'node' && n.in === view.id && !state.has(n.id)) visit(n.id);
      }
      return found;
  }

  function styleLoops(doc) {
      const back = backEdges(doc);
      if (!back.size) return doc;
      const recs = Object.create(null);
      for (const [id, rec] of Object.entries(doc.recs)) {
          recs[id] = back.has(id) ? Object.assign({}, rec, { dash: rec.dash ?? true, stroke: rec.stroke ?? LOOP_STROKE }) : rec;
      }
      return Object.assign({}, doc, { recs });
  }

  module.exports = { backEdges, styleLoops, LOOP_STROKE };
  ```

- [ ] **Step 4: 跑測試，確認通過**

  ```
  node --test tests/diagram-loops.test.js
  ```

- [ ] **Step 5: Stage**

  ```
  git add lib/diagram/loops.js tests/diagram-loops.test.js
  ```

## Task 3: 接進 renderBoard／checkBoard，樣本形狀無警告

**Files:**
- Modify: `lib/board.js` — 兩處共用 `sceneOf`，`renderBoard` 與 `checkBoard` 先 `styleLoops`
- Read: `lib/diagram/labels.js` — `placeLabels(sc) → sc`
- Read: `lib/diagram/loops.js` — `styleLoops(doc) → doc`
- Test: `tests/board-readable.test.js`

**Interfaces:**
- Consumes: `placeLabels` from Task 1、`styleLoops` from Task 2（簽名見上）；`lib/board.js` 既有的 `measure`、`wrapDoc`、`fitBounds`、`look.prepare`
- Produces: 模組內 `sceneOf(m, doc, viewId) → scene`（`fitBounds(placeLabels(m.scene(doc, viewId, measure)))`）；`renderBoard`、`checkBoard` 簽名不變，新增行為：回圈連線輸出 `stroke-dasharray="6 4"`，樣本形狀的 fork 不再有 `label-overlap`；不新增 export

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/board-readable.test.js`:

  ```js
  'use strict';

  // station-75: the sample's fork (a yes-branch that skips a node, a no-branch
  // through it) draws with no label on a node, and a back edge draws as a loop.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const fs = require('node:fs');
  const path = require('node:path');
  const { spawnSync } = require('node:child_process');
  const tmp = require('./tmp.js');
  const { checkBoard, renderBoard } = require('../lib/board.js');

  const CLI = path.join(__dirname, '..', 'scripts', 'board.js');

  // design-flow.board's init view, cut to its shape: init_e4 skips init_i6.
  const FORK = [
      '{"chartroom":1,"title":"fork","root":"v"}',
      '{"view":"v","title":"v","dir":"TB"}',
      '{"node":"a","in":"v","label":"start step one","icon":"fk:ui"}',
      '{"node":"b","in":"v","label":"clear task?","shape":"diamond","icon":"fk:service"}',
      '{"node":"c","in":"v","label":"ask which TODO to take, listing every title","icon":"fk:ui"}',
      '{"node":"d","in":"v","label":"write the registry entry","icon":"fk:store"}',
      '{"edge":"e1","in":"v","from":"a","to":"b","arrow":"end"}',
      '{"edge":"e2","in":"v","from":"b","to":"d","label":"yes","arrow":"end"}',
      '{"edge":"e3","in":"v","from":"b","to":"c","label":"no","arrow":"end"}',
      '{"edge":"e4","in":"v","from":"c","to":"d","arrow":"end"}',
  ].join('\n') + '\n';
  const LOOP = FORK + '{"edge":"e5","in":"v","from":"d","to":"a","arrow":"end"}\n';

  test('the fork draws with no label-overlap warning', async () => {
      const r = await checkBoard(FORK);
      assert.equal(r.ok, true);
      assert.deepEqual(r.problems.filter((p) => p.code === 'label-overlap'), []);
  });

  test('the CLI exits 0 and prints no warning for the fork', () => {
      const file = path.join(tmp('fankeel-board-readable-'), 'fork.board');
      fs.writeFileSync(file, FORK);
      const r = spawnSync(process.execPath, [CLI, 'check', file], { encoding: 'utf8' });
      assert.equal(r.status, 0);
      assert.equal(r.stdout.trim(), 'ok: 0 problems');
  });

  test('a back edge is drawn dashed, and a board with no cycle has no dashes', async () => {
      assert.match(await renderBoard(LOOP), /stroke-dasharray="6 4"/);
      assert.doesNotMatch(await renderBoard(FORK), /stroke-dasharray="6 4"/);
  });

  test('a loop keeps the check clean', async () => {
      const r = await checkBoard(LOOP);
      assert.equal(r.ok, true);
      assert.deepEqual(r.problems, []);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/board-readable.test.js
  ```

  預期：第一個 test 失敗於 `label-overlap e2`，第三個失敗於沒有 `stroke-dasharray`。

- [ ] **Step 3: 接線**

  In `lib/board.js`, after the line `const { measure } = require('./diagram/measure.js');`, add:

  ```js
  const { placeLabels } = require('./diagram/labels.js');
  const { styleLoops } = require('./diagram/loops.js');
  ```

  In `lib/board.js`, directly above `let loading = null;`, add:

  ```js
  // One view as the station draws it: Chartroom's scene, each edge label moved
  // off the nodes and labels it covers (lib/diagram/labels.js), the bounds grown
  // to hold them. renderBoard and checkBoard both go through here, so what the
  // check reports is what the drawing shows.
  function sceneOf(m, doc, viewId) {
      return fitBounds(placeLabels(m.scene(doc, viewId, measure)));
  }

  ```

  In `lib/board.js`, in `renderBoard`, replace the two lines `const wrapped = wrapDoc(doc);` and `const sc = fitBounds(m.scene(wrapped, m.rootOf(wrapped), measure));` with:

  ```js
      const wrapped = wrapDoc(styleLoops(doc));
      const sc = sceneOf(m, wrapped, m.rootOf(wrapped));
  ```

  In `lib/board.js`, in `checkBoard`, replace `const wrapped = wrapDoc(look.prepare(doc).doc);` with:

  ```js
          const wrapped = wrapDoc(styleLoops(look.prepare(doc).doc));
  ```

  In `lib/board.js`, in the loop over views in `checkBoard`, replace `const sc = fitBounds(m.scene(wrapped, view.id, measure));` with:

  ```js
              const sc = sceneOf(m, wrapped, view.id);
  ```

- [ ] **Step 4: 跑測試，確認通過，既有 board 測試仍綠**

  ```
  node --test tests/board-readable.test.js tests/board.test.js tests/board-check.test.js tests/diagram-board.test.js tests/board-theme.test.js tests/board-heat.test.js
  ```

- [ ] **Step 5: 對真樣本跑一次**

  ```
  node scripts/board.js check .fankeel/build/task-20261105T235415/design-flow.board
  ```

  預期輸出 `ok: 0 problems`、結束碼 0（改動前是 `warn label-overlap init_e4 (line 118)`）。

- [ ] **Step 6: Stage**

  ```
  git add lib/board.js tests/board-readable.test.js
  ```

## Task 4: 編輯端的回圈開關

**Files:**
- Modify: `assets/station/board-edit.js` — `loop` 狀態、`loopHtml`、add-edge 的 `opFor` 與點擊處理、`EN` 字串
- Modify: `assets/station/board-edit.css` — `.bd-loop`
- Test: `tests/board-edit-loop.test.js`

**Interfaces:**
- Consumes: `board-edit.js` 既有的 `esc`、`loc`、`REPAINT`、`paneHtml` 的 `btn`、`opFor`、`_seed`
- Produces: `opFor('add-edge', { id, view, from, to, loop? })` 在 `loop` 為真時 rec 多 `dash: true`；toolbar 在 add-edge 鈕後多一顆 `<button data-bd-loop aria-pressed>`，非 gate 時 `disabled`；`EN` 多 `bd.loop`、`bd.loopT`、`bd.tAddLoop`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/board-edit-loop.test.js`:

  ```js
  'use strict';

  // station-75: a loop is one toggle on the add-edge tool, written as dash:true.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const B = require('../assets/station/board-edit.js');

  const S = { id: 'bbbbbbbb-2222-4222-8222-222222222222', boards: [{ name: 'flow', updated: 1 }] };
  const SEEDED = (editable) => B._seed(S.id, 'flow', { svg: '<svg xmlns="http://www.w3.org/2000/svg"></svg>', check: { ok: true, problems: [] }, changes: [], editable });

  test('an edge is a plain arrow unless the loop flag is set', () => {
      const base = { id: 'e9', view: 'v', from: 'a', to: 'b' };
      assert.deepEqual(B.opFor('add-edge', base).ops[0].rec, { edge: 'e9', in: 'v', from: 'a', to: 'b', arrow: 'end' });
      assert.deepEqual(B.opFor('add-edge', Object.assign({ loop: true }, base)).ops[0].rec, { edge: 'e9', in: 'v', from: 'a', to: 'b', arrow: 'end', dash: true });
      assert.equal(B.opFor('add-edge', Object.assign({ loop: false }, base)).ops[0].rec.dash, undefined);
  });

  test('the pane has a loop toggle, off, and disabled outside a gate', () => {
      SEEDED(true);
      assert.match(B.paneHtml(S), /data-bd-loop=""[^>]*aria-pressed="false"/);
      SEEDED(false);
      assert.match(B.paneHtml(S), /data-bd-loop=""[^>]*disabled/);
  });

  test('the loop strings are in the English table', () => {
      for (const k of ['bd.loop', 'bd.loopT', 'bd.tAddLoop']) assert.ok(B.EN[k], k);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/board-edit-loop.test.js
  ```

  預期：第一個 test 失敗（rec 沒有 `dash`），其餘失敗於找不到 `data-bd-loop`／`bd.loop`。

- [ ] **Step 3: 改 `board-edit.js`**

  In `assets/station/board-edit.js`, change the state line (line 51, ending `cat = 'service';`) to:

  ```js
      var tool = 'select', sel = null, selBox = null, selK = null, from = null, EDIT = null, cat = 'service', loop = false;
  ```

  In `assets/station/board-edit.js`, in the `EN` table, after the line `'bd.cat': 'Category of a new node',`, add:

  ```js
          'bd.loop': 'Loop (dashed)', 'bd.loopT': 'New edges are drawn as a dashed loop back to an earlier step', 'bd.tAddLoop': 'Add loop {a} → {b}',
  ```

  In `assets/station/board-edit.js`, directly above `function paneHtml(s) {`, add:

  ```js
      // A new edge is a plain arrow unless this is on; then it is written with dash:true, which the drawing keeps as the loop style.
      function loopHtml(st) {
          return '<button type="button" class="bd-loop" data-bd-loop="" aria-pressed="' + (loop ? 'true' : 'false') + '" title="' + esc(loc('bd.loopT', '新連線畫成虛線回圈，接回前面的步驟')) + '"'
              + (st.editable ? '' : ' disabled') + '>' + esc(loc('bd.loop', '回圈（虛線）')) + '</button>';
      }

  ```

  In `assets/station/board-edit.js`, in `paneHtml`'s `btn`, replace the line `+ (t === 'add-node' ? catHtml(st) : '');` with:

  ```js
                  + (t === 'add-node' ? catHtml(st) : '') + (t === 'add-edge' ? loopHtml(st) : '');
  ```

  In `assets/station/board-edit.js`, in `opFor`, replace the `add-edge` line (the one beginning `if (t === 'add-edge') return { ops: [{ op: 'add', rec: { edge: c.id,`) with:

  ```js
          if (t === 'add-edge') {
              var rec = { edge: c.id, in: c.view, from: c.from, to: c.to, arrow: 'end' };
              if (c.loop) rec.dash = true;
              return { ops: [{ op: 'add', rec: rec }] };
          }
  ```

  In `assets/station/board-edit.js`, in `listen`'s click handler, directly above the line `var tb = t.closest('[data-bd-tool]');`, add:

  ```js
              var lb = t.closest('[data-bd-loop]');
              if (lb) { if (!lb.disabled) { loop = !loop; REPAINT(); } return; }
  ```

  In `assets/station/board-edit.js`, in the same handler, replace the `edit(p, nonce, 'add-edge', …)` call (the line beginning `edit(p, nonce, 'add-edge', { id: eid,`) with:

  ```js
                  edit(p, nonce, 'add-edge', { id: eid, view: st.root || '', from: a, to: id, loop: loop },
                      loop ? loc('bd.tAddLoop', '新增回圈 {a} → {b}', { a: a, b: id }) : loc('bd.tAddEdge', '新增連線 {a} → {b}', { a: a, b: id }));
  ```

- [ ] **Step 4: 加樣式**

  In `assets/station/board-edit.css`, after the `.bd-cat:disabled{opacity:.5}` line, add:

  ```css
  .bd-loop{height:30px;padding:0 10px;border:0;border-radius:6px;background:var(--panel);font:12.5px var(--f-ui);color:var(--ink2);box-shadow:inset 0 0 0 1px var(--rule2);cursor:pointer}
  .bd-loop[aria-pressed="true"]{background:var(--keel);color:var(--on-keel);box-shadow:none}
  .bd-loop:focus-visible{outline:2px solid var(--keel);outline-offset:1px}
  .bd-loop:disabled{opacity:.5;cursor:default}
  ```

- [ ] **Step 5: 跑測試，確認通過，既有編輯測試仍綠**

  ```
  node --test tests/board-edit-loop.test.js tests/board-edit-client.test.js tests/station-board-edit.test.js tests/board-docs.test.js
  ```

- [ ] **Step 6: Stage**

  ```
  git add assets/station/board-edit.js assets/station/board-edit.css tests/board-edit-loop.test.js
  ```

## Task 5: 使用者重畫樣本並說好不好用

**Files:**
- Modify: `docs/90-agent/todo/station-75.md` — 使用者說好用就由 controller 以 `todo.js done` 結案，不手改；說還不好用才手改本文，把卡點寫進去留給下一輪（Step 3 的兩個分支）
- Read: `.fankeel/build/task-20261105T235415/design-flow.board` — 樣本，使用者對照重畫

**Interfaces:**
- Consumes: Task 1 到 Task 4 落地後的 station（`node scripts/station.js serve` 起的頁面）
- Produces: 使用者一句「好用」或具體還卡在哪；好用就結案，不好用就把卡點寫進 station-75 本文留下一輪

**Dispatch:** user — 在 station 的 gate 頁開啟樣本旁的白板，自己動手重畫 `design-flow.board` 的 `init` 與 `build` 兩個 view（至少一個含是／否分支、一個含回圈）：用「新增連線」加一條「回圈（虛線）」連線接回前面的步驟，看標籤有沒有壓到節點、虛線回圈看不看得出來，然後回答容不容易用。沒有 subagent 能替你判斷好不好用，也沒有 subagent 看得到你的畫面。

樣本範圍已和使用者約定：只重畫 `init` 與 `build` 兩個 view，不要求重畫全部九個。

- [ ] **Step 1: 確認落地版本**

  ```
  node scripts/board.js check .fankeel/build/task-20261105T235415/design-flow.board
  ```

  預期 `ok: 0 problems`。

- [ ] **Step 2: 使用者重畫並回答**

  使用者回答三件事：標籤有沒有還壓住東西、回圈一眼看不看得出來、新增回圈連線順不順手。三者皆可就算好用。

- [ ] **Step 3: 結案**

  使用者說好用後，由 controller 在 land 處理（commit 與版本號不在本計畫），然後：

  ```
  node F:/ymlab/fankeel-dist/scripts/todo.js done station-75 --sha <sha> --record "標籤挪位、回圈自動虛線、編輯端回圈開關已做；泳道、平行分支語法、icon 分類未做，需要動 lib/chartroom/ 或先定分類"
  ```

  使用者說還不好用：不結案，把卡點寫進 `docs/90-agent/todo/station-75.md` 本文留給下一輪。

## Coverage

| promise | task |
|---|---|
| station-75 .board 很難用 — 完成標準是使用者重畫樣本覺得好用；do now（使用者在場，一起做） | Task 5 |
| 樣本 ... `board.js check` 退出碼 0，但 init_e4 有 label 重疊警告 | Task 1, Task 3 |
| 但沒有迴圈樣式 | Task 2, Task 3, Task 4 |
| 沒有泳道 | struck — 要動 vendored 的 `lib/chartroom/geometry/layout.js` 與 `FIELDS`，不在這組 files；見 Risks |
| 平行分支只能用多條 edge 表達 | struck — `FIELDS` 沒有 fork／join，要動 vendored 的欄位表；見 Risks |
| icon 分類偏主觀 | struck — 分類要使用者先定，程式無從決定；見 Risks |
| 實際渲染外觀尚未檢查 | Task 3（結構）, Task 5（使用者看外觀） |
| 應成為在 station 裡容易撰寫也容易閱讀的 board | Task 4（撰寫）, Task 1, Task 2（閱讀） |
