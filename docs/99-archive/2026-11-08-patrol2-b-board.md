---
status: current
task: task-20261107T230812
---

# Board drill-down, short writing, lanes and forks — Implementation Plan (group B)

**Goal:** A `.board` can be written short (`"to"`, file order kept, no default `arrow`), can carry lanes and fork bars, and the gate page's board pane opens any detail view in place with breadcrumbs, a jump menu and an HTML legend under the canvas.
**Architecture:** The format and layout changes go into fankeel's own copy of Chartroom (`lib/chartroom/core/*`, `lib/chartroom/geometry/*`), which from now on is the current source: a read keeps the file order and expands a node's `to` into edges that a write folds back, layout ranks ties by file order and arranges lanes as bands and forks as bars. `lib/board.js` draws every view (`renderViews`), the station's board JSON carries them, and `assets/station/board-edit.js` keeps a per-pane path of views it navigates without a fetch.
**Tech Stack:** Node `>=22.13` (package.json `engines`), `node --test`, no dependencies; Chartroom ESM under `lib/chartroom` (`{"type":"module"}`), loaded from CommonJS `lib/board.js` with dynamic `import()`; the station page's ES5 IIFE modules.
**Spec:** [2026-11-08-gate-board-design.md](2026-11-08-gate-board-design.md) — §4, §5, §6, §7, §8 and the board lines of `證明做完`. Index: [2026-11-08-patrol2-index.md](2026-11-08-patrol2-index.md), row `B board`. Approved mockup: `.fankeel/build/2026-11-08-board/mockup.html` (source `mockup.src.html`, generator `gen.js`, `gen-design.js`); its review list `.fankeel/build/task-20261107T230812/mockup-review-board.md`. Decided after the mockup: lane headers stick to the canvas edge while panning (LR the left edge, TB the top edge).

## Global Constraints

Generated from `CONTRIBUTING.md` (this repository has no `CLAUDE.md`: `CONTRIBUTING.md:3`), `.fankeel/map.md`, `package.json` and the tests.

- `package.json`: `"engines": {"node": ">=22.13"}`; there is no `dependencies` key, and `CONTRIBUTING.md` (Issue first, Maintenance) allows no new dependency. Test commands: `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only `node --test tests/<its own file>.test.js`.
- `CONTRIBUTING.md:15`: `lib/*.js` are pure functions tested directly; nothing in `lib/` reaches into `scripts/` or `hooks/`. `CONTRIBUTING.md:16`: `scripts/*.js` are thin wrappers over `lib/`.
- `CONTRIBUTING.md:19`: every exported name needs an importer, and a new test file must be staged (`git add`) before `tests/source.test.js` can see it — stage each new test and fixture file in the task that creates it.
- `.gitattributes`: `* text=auto eol=lf`. Byte-identical round trips are measured on LF text.
- `lib/chartroom/package.json` is `{"type":"module"}`: files under `lib/chartroom/` are ESM, 2-space indent, single quotes, semicolons, comments in Traditional Chinese like the code around them. `lib/*.js` and `scripts/*.js` are CommonJS with `'use strict'` and 4-space indent. `assets/station/*.js` are ES5 IIFEs (`var`, `function`, no arrow functions), 4-space indent. CSS rules are one line each, as in `assets/station/board-edit.css`.
- `lib/chartroom/core/fields.js:2`: the key order of `FIELDS` is the serialisation order of every `.board` line, and new fields go after the old ones so that old files stay byte-identical. `lane` and `to` are appended after `strokeWidth`; `fork` is appended to `SHAPES` after `asymmetric`.
- `lib/chartroom/geometry/svg.js:35`: the count of `data-id` attributes in a drawn SVG equals the node, edge and frame items; lanes use `data-lane`, lane heads `data-lane-head`.
- `tests/chartroom-vendor.test.js:13`: `validate.js` `CODES` is exactly `['dup-id', 'no-id', 'bad-field', 'bad-ref', 'cross-view-edge', 'frame-cycle']` — no code is added to `validate.js`; the fork check is fankeel's own in `lib/board.js`. `tests/chartroom-vendor.test.js:22-24`: `lib/chartroom/README.md` must still match `/src\/core\/\{format,fields,util,validate,ops,diff\}\.js/`.
- `tests/board-edit-client.test.js:58`: `stringsLeft('board-edit.js', B.EN)` is `[]` — every CJK literal in `assets/station/board-edit.js` is the Chinese argument of a `loc(key, zh)` call, every key has an English entry in `EN` with no CJK, and every `EN` entry is used.
- `tests/station-board-edit.test.js:55`: the board JSON's `categories` is exactly `Object.entries(CATEGORIES).map(([id, c]) => ({ id, name: c.name }))` — new category fields (`def`) do not go into `categories`; they travel in each view's `legend`.
- `lib/board.js:183`: `checkText` prints `ok: 0 problems` for a board with no problem; `scripts/board.js:28` exits 1 when any problem is an error, 0 otherwise.
- `assets/station/station.css` is 2326 lines and `scripts/station.js` 1668: over `READ_CAP` (1500, `lib/plantasks.js:387`), so they are named with a line range. `FILE_CAP` is 3 `Modify:` entries a task (`lib/plantasks.js:388`).
- Tests may not read `.fankeel/build/`: the 9-view sample is copied to `tests/fixtures/design-flow.board` (Task 1) and every test reads that copy. Scratch directories come from `tests/tmp.js`.
- `.fankeel/map.md` files `lib/chartroom` as a `reference` bucket; the README there is the page Task 2 rewrites.
- Release (memory: release on every fankeel change): this is a feature, so land bumps the minor version with `node scripts/version.js`; no task here edits a version number.

## Risks

- An existing test could assert id-sorted output, id-ordered coordinates or the old SVG markup that Tasks 1, 3 and 4 change — Task 1, Task 3, Task 4 — searched at plan time (`grep` of `tests/` for `serialize`, `recsIn`, `cr-badge`, `data-badge`, `svg text`, `data-type="node"><rect`, exact `.board` text after an edit): none does. `tests/board-edit.test.js:11` writes an id-sorted board and compares bytes only after a refused edit or an undo; `tests/board-direction.test.js:25` and `tests/board.test.js:35` match `data-type="node"><rect class="cr-shape"`, which a non-fork node keeps; every fixture under `tests/fixtures/` is id-sorted, so file order and id order agree on it. So no existing test is in any task's `Modify:`. Still run the baseline `node --test tests/board.test.js tests/board-check.test.js tests/board-direction.test.js tests/board-edit.test.js tests/board-edit-client.test.js tests/board-edit-loop.test.js tests/board-readable.test.js tests/board-theme.test.js tests/chartroom-vendor.test.js tests/diagram-board.test.js tests/station-board-edit.test.js tests/resume-board-changes.test.js tests/requires-affected.test.js` before the change and after; a new failure there is a bug in the change, reported BLOCKED if the fix would edit a test file not in the task's Files.
- `lib/diagram/verify.js` `textFits` (line 64) reports `text-overflow` for a 6-unit fork bar with an empty label — Task 6 — `checkBoard` skips `text-overflow` on `shape: "fork"` nodes; `lib/diagram/*` is not edited.
- `lib/diagram/flip.js` `flipScene` (line 73) mirrors every non-edge item as a box, lanes included, so an RL or BT view's lane box is mirrored — Task 4 — the lane head is drawn at the band's minimum x (axis `x`) or minimum y (axis `y`) of the box it is given, so it stays on the left or top edge after a flip; Task 4's test checks the head sits at the band's own `x`/`y`.
- The board JSON route lives in `scripts/station.js`, which is not in this group's index row; no other group lists it — Task 7 — it changes only `state()` (lines 896-906) and says so in its report.
- `ops.apply` rebuilds the document, and the inverse that undo replays is `diff(after, before)` — Task 2 — derived edges are left out of `diff`, so an undo restores `to` arrays rather than adding explicit edges; Task 2's test replays every inverse and compares bytes.
- An author-written id of the form `a->b` collides with an expanded one — Task 1 — the expanded edge takes `#2`, `#3`…; Task 1's test covers it.
- The geometry warnings `checkBoard` runs on the lanes-and-fork fixture (edge through a node, label overlap) depend on Task 3's layout — Task 6 — if the fixture draws with a warning, the cause is in `layout.js`/`scene.js`: report BLOCKED with the warning rather than weakening the fixture's `to`, `lane` or `fork`.
- Mockup items not in spec §4-§8 are not built here: the glyph moved to the node's left, the canvas sized to the drawing's aspect (`bd-hug`), the `board-text` text version and the `board-source` before/after comparison — none — `board-source` is the mockup's illustration of §5, and its product counterpart is Task 1's `to`/order round trip on the real sample.

## Task 1: Chartroom format — file order, `to`, `lane`, `fork`

**Files:**
- Modify: `lib/chartroom/core/fields.js` — `fork` appended to `SHAPES`; node fields `lane: 'string'` and `to: 'nodes'` appended after `strokeWidth`; `checkValue` case `'nodes'`
- Modify: `lib/chartroom/core/format.js` — `parse` records `order` and expands `to` (`expandTo`); `serialize` writes in file order and leaves expanded edges out; `recsIn` sorts by `fileOrder`
- Modify: `tests/fixtures/design-flow.board` — new: a byte copy of `.fankeel/build/task-20261105T235415/design-flow.board` (196 lines, 9 views, 91 nodes, 95 edges)
- Read: `lib/chartroom/core/util.js` — `put`, `isObject`
- Test: `tests/chartroom-format-order.test.js`

**Interfaces:**
- Consumes: none
- Produces: `parse(text) → { header, recs, unknown, order: string[], derived: Map<edgeId, fromNodeId> }`; `expandTo(recs, order) → Map<edgeId, fromNodeId>` (mutates `recs`, adding one `{ kind: 'edge', id, in, from, to }` per entry of each node's `to`, id `<from>-><to>`, or `<from>-><to>#2`, `#3`… when taken); `serialize(doc)` reads `doc.order` (array or absent) and `doc.derived` (Map or absent); `fileOrder(doc) → (recA, recB) => number` (file position, an expanded edge right after its source node, records not in `order` after them by `compareIds`); `recsIn(doc, viewId, kind)` sorted by `fileOrder(doc)`; `SHAPES` ends with `'fork'`; `fieldOrder('node')` ends with `['strokeWidth', 'lane', 'to']`; `checkValue('nodes', v)` is true for a non-empty array of non-empty strings.

**Dispatch:** implementer, opus

1. Run the baseline from Risks and keep its pass list. Then copy the sample and stage it:

   ```
   cp .fankeel/build/task-20261105T235415/design-flow.board tests/fixtures/design-flow.board
   git add tests/fixtures/design-flow.board
   ```

2. Write the failing test. Create `tests/chartroom-format-order.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §5: a .board keeps the order it was written in, a node's
   // "to" stands for its plain edges, and a read then a write gives the same bytes.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');

   const core = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', 'core', f)).href);
   const SAMPLE = path.join(__dirname, 'fixtures', 'design-flow.board');
   const lines = (...l) => l.join('\n') + '\n';

   test('the 9-view sample reads back to the same bytes', async () => {
       const { parse, serialize } = await core('format.js');
       const text = fs.readFileSync(SAMPLE, 'utf8');
       const doc = parse(text);
       const count = (k) => Object.values(doc.recs).filter((r) => r.kind === k).length;
       assert.deepEqual([count('view'), count('node'), count('edge')], [9, 91, 95]);
       assert.equal(serialize(doc), text);
   });

   test('records are written in the order the author wrote them, not by id', async () => {
       const { parse, serialize, recsIn } = await core('format.js');
       const text = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"z","in":"v"}', '{"node":"a","in":"v"}',
           '{"edge":"e2","in":"v","from":"z","to":"a","label":"x"}', '{"edge":"e1","in":"v","from":"a","to":"z","dash":true}');
       const doc = parse(text);
       assert.equal(serialize(doc), text);
       assert.deepEqual(recsIn(doc, 'v', 'node').map((r) => r.id), ['z', 'a']);
       assert.deepEqual(recsIn(doc, 'v', 'edge').map((r) => r.id), ['e2', 'e1']);
       assert.equal(doc.recs.e2.arrow, undefined, 'no default arrow is added');
   });

   test('a node\'s "to" expands to edges on read and is not written out as edges', async () => {
       const { parse, serialize, recsIn } = await core('format.js');
       const text = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["b","c"]}', '{"node":"b","in":"v"}',
           '{"node":"c","in":"v"}', '{"edge":"x","in":"v","from":"b","to":"c","label":"then"}');
       const doc = parse(text);
       assert.deepEqual(doc.recs['a->b'], { kind: 'edge', id: 'a->b', in: 'v', from: 'a', to: 'b' });
       assert.deepEqual(doc.recs['a->c'], { kind: 'edge', id: 'a->c', in: 'v', from: 'a', to: 'c' });
       assert.deepEqual([...doc.derived], [['a->b', 'a'], ['a->c', 'a']]);
       assert.deepEqual(recsIn(doc, 'v', 'edge').map((r) => r.id), ['a->b', 'a->c', 'x'], 'an expanded edge sits right after its node');
       assert.equal(serialize(doc), text);
   });

   test('an expanded id that is already taken gets #2, #3', async () => {
       const { parse, serialize } = await core('format.js');
       const text = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["b","b"]}', '{"node":"b","in":"v"}',
           '{"edge":"a->b","in":"v","from":"a","to":"b","label":"own"}');
       const doc = parse(text);
       assert.equal(doc.recs['a->b'].label, 'own');
       assert.deepEqual([...doc.derived.keys()], ['a->b#2', 'a->b#3']);
       assert.equal(serialize(doc), text);
   });

   test('fields: fork is a shape; lane and to are node fields after the old ones; to is a list of node ids', async () => {
       const { SHAPES, fieldOrder, checkValue } = await core('fields.js');
       assert.equal(SHAPES[SHAPES.length - 1], 'fork');
       assert.deepEqual(fieldOrder('node').slice(-3), ['strokeWidth', 'lane', 'to']);
       assert.equal(checkValue('nodes', ['a', 'b']), true);
       for (const bad of [[], [''], [1], 'a']) assert.equal(checkValue('nodes', bad), false);
   });

   test('a doc with no file order still writes the root view first, then by id', async () => {
       const { emptyDoc, serialize } = await core('format.js');
       const doc = emptyDoc('t');
       doc.recs.b = { kind: 'node', id: 'b', in: 'root' };
       doc.recs.a = { kind: 'node', id: 'a', in: 'root' };
       assert.equal(serialize(doc), lines('{"chartroom":1,"title":"t","root":"root"}', '{"view":"root","title":"t"}', '{"node":"a","in":"root"}', '{"node":"b","in":"root"}'));
   });
   ```

   Then `git add tests/chartroom-format-order.test.js`.

3. Run it and watch it fail:

   ```
   node --test tests/chartroom-format-order.test.js
   ```

   The sample round trip passes today (the sample is id-sorted); the order, `to`, collision and fields tests fail.

4. Write the fields. In `lib/chartroom/core/fields.js`, end `SHAPES` with `'fork'` and update its comment:

   ```js
   // 前 8 種是原本的；之後是 LevelMark canvas 的圖片，與 mermaid flowchart 每一種節點形狀的對應；
   // fork 是分岔／匯合的細條（docs/90-agent/plans/2026-11-08-gate-board-design.md §6）
   export const SHAPES = Object.freeze([
     'rect', 'round', 'ellipse', 'diamond', 'cylinder', 'note', 'text', 'frame',
     'image', 'stadium', 'subroutine', 'hexagon', 'parallelogram', 'parallelogram-alt',
     'trapezoid', 'trapezoid-alt', 'circle', 'double-circle', 'asymmetric', 'fork',
   ]);
   ```

   In the same file, in `FIELDS.node`, after `strokeWidth: 'number',` add:

   File: `lib/chartroom/core/fields.js`.

   ```js
       lane: 'string', // 泳道名：同名的節點排在同一條帶狀區（geometry/layout.js arrangeView）
       to: 'nodes', // 往這些節點各一條連線；讀檔時展開成 edge（format.js expandTo），寫檔時不另寫
   ```

   And in `checkValue` (same file `lib/chartroom/core/fields.js`), before `case 'points':`, add:

   ```js
       case 'nodes':
         return Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === 'string' && v !== '');
   ```

5. Write the format. In `lib/chartroom/core/format.js`, in `parse`, declare `const order = [];` beside `const unknown = [];`, and after `recs[rec.id] = rec;` add `order.push(rec.id);`. Replace the function's last two lines (`if (header.root === undefined …` and `return { header, recs, unknown };`) with:

   ```js
     if (header.root === undefined && firstView !== undefined) header.root = firstView;
     const derived = expandTo(recs, order);
     return { header, recs, unknown, order, derived };
   }

   // 節點的 "to" 展開成連線：一個目標一條，id 是 `<from>-><to>`，撞到既有 id 時接 `#2`、`#3`…；
   // 依檔案順序展開，在全部行讀完之後，所以作者自己寫的 id 優先。回傳 展開的連線 id → 來源節點 id
   export function expandTo(recs, order) {
     const derived = new Map();
     const seen = new Set(order);
     const ids = order.filter((id) => Object.hasOwn(recs, id)).concat(Object.keys(recs).filter((id) => !seen.has(id)));
     for (const id of ids) {
       const rec = recs[id];
       if (rec.kind !== 'node' || !Array.isArray(rec.to)) continue;
       for (const target of rec.to) {
         if (typeof target !== 'string' || target === '') continue;
         const base = `${id}->${target}`;
         let eid = base;
         for (let n = 2; Object.hasOwn(recs, eid); n++) eid = `${base}#${n}`;
         recs[eid] = { kind: 'edge', id: eid, in: rec.in, from: id, to: target };
         derived.set(eid, id);
       }
     }
     return derived;
   }
   ```

   Replace `serialize` (same file `lib/chartroom/core/format.js`) with:

   ```js
   export function serialize(doc) {
     const out = [JSON.stringify(headerLine(doc.header))];
     const write = (rec) => out.push(JSON.stringify(toLine(rec)));
     // 由 "to" 展開的連線不另寫：它們就在來源節點那一行。其餘依檔案順序
     const done = new Set(doc.derived instanceof Map ? doc.derived.keys() : []);
     for (const id of Array.isArray(doc.order) ? doc.order : []) {
       if (done.has(id) || !Object.hasOwn(doc.recs, id)) continue;
       write(doc.recs[id]);
       done.add(id);
     }
     // 不在檔案順序裡的（新加的，或 emptyDoc 造出來的整份）照舊分組：root view 先，各 view 的 node、edge、stroke 依 id
     const byId = (a, b) => compareIds(a.id, b.id);
     const all = Object.values(doc.recs).filter((rec) => !done.has(rec.id));
     const views = all.filter((rec) => rec.kind === 'view').sort(byId);
     const root = doc.header.root;
     const ordered = views.filter((v) => v.id === root).concat(views.filter((v) => v.id !== root));
     const groups = new Map(ordered.map((v) => [v.id, { node: [], edge: [], stroke: [] }]));
     const orphans = [];
     for (const rec of all) {
       if (rec.kind === 'view') continue;
       const group = typeof rec.in === 'string' ? groups.get(rec.in) : undefined;
       if (group) group[rec.kind].push(rec);
       else orphans.push(rec);
     }
     ordered.forEach(write);
     for (const view of ordered) {
       const group = groups.get(view.id);
       group.node.sort(byId).forEach(write);
       group.edge.sort(byId).forEach(write);
       group.stroke.sort(byId).forEach(write);
     }
     orphans.sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || byId(a, b)).forEach(write);
     for (const raw of doc.unknown) out.push(raw);
     return out.join('\n') + '\n';
   }
   ```

   Replace `recsIn` (same file) with `fileOrder` and the new `recsIn`:

   File: `lib/chartroom/core/format.js`.

   ```js
   // 檔案裡的先後：order 裡的依位置（重複的取第一次），由 "to" 展開的連線緊接在來源節點之後，
   // 不在 order 裡的（新加的）排在最後、依 id。快取掛在 order 陣列上：apply 每次都給新的陣列
   const RANKS = new WeakMap();
   export function fileOrder(doc) {
     const order = Array.isArray(doc.order) ? doc.order : null;
     let rank = order ? RANKS.get(order) : undefined;
     if (order && rank === undefined) {
       const after = new Map();
       for (const [id, from] of doc.derived instanceof Map ? doc.derived : []) {
         if (!after.has(from)) after.set(from, []);
         after.get(from).push(id);
       }
       rank = new Map();
       for (const id of order) {
         if (rank.has(id)) continue;
         rank.set(id, rank.size);
         for (const e of after.get(id) ?? []) if (!rank.has(e)) rank.set(e, rank.size);
       }
       RANKS.set(order, rank);
     }
     return (a, b) => {
       const ra = rank?.get(a.id);
       const rb = rank?.get(b.id);
       if (ra !== undefined && rb !== undefined) return ra - rb;
       if (ra !== undefined) return -1;
       if (rb !== undefined) return 1;
       return compareIds(a.id, b.id);
     };
   }

   export function recsIn(doc, viewId, kind) {
     const out = [];
     for (const rec of Object.values(doc.recs)) {
       if (rec.kind === 'view' || rec.in !== viewId) continue;
       if (kind !== undefined && rec.kind !== kind) continue;
       out.push(rec);
     }
     return out.sort(fileOrder(doc));
   }
   ```

   Change the file's first comment line to say serialize keeps the file order: `// .board 的讀寫：一行一個 JSON 物件。parse 接受 \r\n 與開頭的 BOM；serialize 依檔案順序寫回，正規形式的檔案讀後寫逐位元相同。`

6. Run it and watch it pass:

   ```
   node --test tests/chartroom-format-order.test.js
   ```

   Then rerun the baseline from Risks and report every new failure as Risks says.

7. Commit: `git add lib/chartroom/core/fields.js lib/chartroom/core/format.js tests/chartroom-format-order.test.js tests/fixtures/design-flow.board` and `git commit -m "feat: board format keeps file order and reads a node's to"`.

## Task 2: Chartroom ops and diff on expanded edges; README says this copy is the source

**Files:**
- Modify: `lib/chartroom/core/ops.js` — `apply` carries `order` and `derived`; deleting an expanded edge takes its target out of `to`; setting a field on one makes it its own record; `to` re-expanded after the batch
- Modify: `lib/chartroom/core/diff.js` — `diff` leaves expanded edges out
- Modify: `lib/chartroom/README.md` — rewritten: this copy is the current source, newer than upstream 77bef70; the new fields documented
- Read: `lib/chartroom/core/format.js` — `parse`, `serialize`, `expandTo`, `fromLine`, `toLine`
- Read: `lib/chartroom/core/validate.js` — `validateDoc`, unchanged
- Test: `tests/chartroom-ops-to.test.js`

**Interfaces:**
- Consumes: `expandTo(recs, order)`, `doc.order`, `doc.derived` (Task 1)
- Produces: `apply(doc, batch) → { doc: { header, recs, unknown, order, derived }, inverse, summary }` where `order` is a new array (`doc.order` with added ids appended once) or `null` when `doc.order` was absent, and `derived` is re-expanded; `diff(a, b)` compares only records not in `a.derived`/`b.derived`.

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/chartroom-ops-to.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §5 and §8: an edit on a board written with "to" keeps it
   // written that way, undo gives back the same bytes, and the README says this
   // copy of Chartroom is the one to edit.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');

   const core = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', 'core', f)).href);
   const lines = (...l) => l.join('\n') + '\n';
   const BASE = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"z","in":"v","label":"Z","to":["b","c"]}',
       '{"node":"b","in":"v","to":["c"]}', '{"node":"c","in":"v"}');

   test('deleting an expanded edge takes its target out of "to"; undo puts the bytes back', async () => {
       const { parse, serialize } = await core('format.js');
       const { apply } = await core('ops.js');
       const r = apply(parse(BASE), { ops: [{ op: 'del', id: 'z->b' }] });
       assert.equal(serialize(r.doc), BASE.replace('"to":["b","c"]', '"to":["c"]'));
       assert.equal(serialize(apply(r.doc, r.inverse).doc), BASE);
   });

   test('setting a field on an expanded edge writes it as its own record; undo folds it back', async () => {
       const { parse, serialize } = await core('format.js');
       const { apply } = await core('ops.js');
       const r = apply(parse(BASE), { ops: [{ op: 'set', id: 'z->c', f: { label: 'later' } }] });
       assert.equal(serialize(r.doc), BASE.replace('"to":["b","c"]', '"to":["b"]') + '{"edge":"z->c","in":"v","from":"z","to":"c","label":"later"}\n');
       assert.equal(serialize(apply(r.doc, r.inverse).doc), BASE);
   });

   test('deleting a node takes it out of every "to"; undo restores it in its place', async () => {
       const { parse, serialize } = await core('format.js');
       const { apply } = await core('ops.js');
       const r = apply(parse(BASE), { ops: [{ op: 'del', id: 'c' }] });
       assert.equal(serialize(r.doc), lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"z","in":"v","label":"Z","to":["b"]}', '{"node":"b","in":"v"}'));
       assert.equal(serialize(apply(r.doc, r.inverse).doc), BASE);
   });

   test('an added node goes after the records already there, which keep their order', async () => {
       const { parse, serialize } = await core('format.js');
       const { apply } = await core('ops.js');
       const r = apply(parse(BASE), { ops: [{ op: 'add', rec: { node: 'a', in: 'v' } }] });
       assert.equal(serialize(r.doc), BASE + '{"node":"a","in":"v"}\n');
   });

   test('"to" a missing node is a reference problem, charged to the op that wrote it', async () => {
       const { parse } = await core('format.js');
       const { apply, BatchError } = await core('ops.js');
       assert.throws(() => apply(parse(BASE), { ops: [{ op: 'set', id: 'c', f: { to: ['ghost'] } }] }),
           (e) => e instanceof BatchError && e.errors.some((x) => x.code === 'bad-ref' && x.i === 0));
   });

   test('diff leaves expanded edges out', async () => {
       const { parse } = await core('format.js');
       const { diff } = await core('diff.js');
       const a = parse(BASE);
       const b = parse(BASE.replace('"to":["b","c"]', '"to":["c"]'));
       assert.deepEqual(diff(a, b), [{ op: 'set', id: 'z', f: { to: ['c'] } }]);
   });

   test('the README says this copy is the current source and documents the new fields', () => {
       const text = fs.readFileSync(path.join(__dirname, '..', 'lib', 'chartroom', 'README.md'), 'utf8');
       assert.match(text, /current source/);
       assert.match(text, /F:\/ymlab\/Latex\/production\/Chartroom/);
       assert.match(text, /77bef70/);
       assert.doesNotMatch(text, /Do not edit/);
       assert.match(text, /src\/core\/\{format,fields,util,validate,ops,diff\}\.js/);
       for (const word of ['"to"', '`lane`', '`fork`', '"arrow":"end"']) assert.ok(text.includes(word), word);
   });
   ```

   Then `git add tests/chartroom-ops-to.test.js`.

2. Run it and watch it fail:

   ```
   node --test tests/chartroom-ops-to.test.js
   ```

3. Write the ops. In `lib/chartroom/core/ops.js`, change the format import to `import { fromLine, toLine, rootOf, expandTo } from './format.js';`. In `addRec`, after `work.recs[rec.id] = rec;` add `if (work.order && !work.order.includes(rec.id)) work.order.push(rec.id);`. Above `remove`, add:

   ```js
   // 由節點的 "to" 展開的連線：從來源節點的 to 拿掉它的目標（同名的拿第一個）；to 空了就整個拿掉
   function unlist(work, edge, i) {
     const src = work.recs[work.derived.get(edge.id)];
     work.derived.delete(edge.id);
     if (src === undefined || !Array.isArray(src.to)) return;
     const at = src.to.indexOf(edge.to);
     if (at < 0) return;
     const next = clone(src);
     next.to = src.to.filter((_, k) => k !== at);
     if (next.to.length === 0) delete next.to;
     store(work, src, next, i);
   }

   // 批次之後重新展開 "to"：舊的展開連線先拿掉，再依各節點此刻的 to 重建，id 規則同 parse
   function resync(work) {
     for (const id of work.derived.keys()) delete work.recs[id];
     work.derived = expandTo(work.recs, work.order ?? []);
   }
   ```

   In `remove` (same file `lib/chartroom/core/ops.js`), right after `if (rec === undefined) return;`, add `if (rec.kind === 'edge' && work.derived.has(id)) unlist(work, rec, i);`. In `setRec`, right after the `no-id` check, add:

   ```js
     // 改一條展開出來的連線：它從此是自己的一行，來源節點的 to 不再列它
     if (cur.kind === 'edge' && work.derived.has(cur.id)) unlist(work, cur, i);
   ```

   Replace `apply`'s first lines and its `after` / problem mapping (same file) so the function reads:

   File: `lib/chartroom/core/ops.js`.

   ```js
   export function apply(doc, batch) {
     if (!isObject(batch) || !Array.isArray(batch.ops)) {
       throw new BatchError([{ i: -1, code: 'bad-field', message: 'batch 必須是帶 ops 陣列的物件' }]);
     }
     const work = {
       recs: Object.assign(Object.create(null), doc.recs), touched: new Map(), root: rootOf(doc),
       order: Array.isArray(doc.order) ? doc.order.slice() : null,
       derived: new Map(doc.derived instanceof Map ? doc.derived : []),
     };
     const errors = [];
     batch.ops.forEach((op, i) => {
       const problem = applyOp(work, op, i);
       if (problem !== null) errors.push({ i, code: problem.code, message: problem.message });
     });
     resync(work);
     const after = { header: doc.header, recs: work.recs, unknown: doc.unknown, order: work.order, derived: work.derived };
     const known = new Set(validateDoc(doc).map(problemKey));
     // 失敗的操作不會改動 work，所以這裡只會看到成功的操作造成的問題；操作階段的錯誤排在前面，一起丟。
     // 展開出來的連線沒有自己的操作：記在寫出它的來源節點上
     const opOf = (id) => (work.touched.has(id) ? work.touched.get(id) : work.touched.has(work.derived.get(id)) ? work.touched.get(work.derived.get(id)) : -1);
     for (const p of validateDoc(after)) {
       if (known.has(problemKey(p))) continue;
       errors.push({ i: opOf(p.id), code: p.code, message: `${p.id}：${p.message}` });
     }
     if (errors.length > 0) throw new BatchError(errors);
     const summary = summarize(doc, after);
     return {
       doc: after,
       inverse: { ops: diff(after, doc), by: 'human', note: '復原：' + (batch.note ?? summary.text) },
       summary,
     };
   }
   ```

4. Write the diff. In `lib/chartroom/core/diff.js`, above `diff`, add:

   ```js
   // 由 "to" 展開的連線不比：它們跟著來源節點的 to 走，反操作改 to 就會重新展開
   function own(doc) {
     const derived = doc.derived instanceof Map ? doc.derived : null;
     if (!derived || derived.size === 0) return doc.recs;
     const recs = Object.create(null);
     for (const [id, rec] of Object.entries(doc.recs)) if (!derived.has(id)) recs[id] = rec;
     return recs;
   }
   ```

   and in `diff` (same file) replace every `a.recs` with `ra` and every `b.recs` with `rb` after declaring `const ra = own(a);` and `const rb = own(b);` as its first two lines; rename the loop locals that were `ra`/`rb` to `recA`/`recB`. `summarize` is unchanged.

5. Write the README. Replace `lib/chartroom/README.md` whole with:

   ```md
   # lib/chartroom — fankeel's copy, the current source

   This directory began as a copy of Chartroom (`F:/ymlab/_ext/chartroom`), commit
   `47506de1108a904de3184b8dc007f2034e2af892`: `src/core/{format,fields,util,validate,ops,diff}.js`
   and `src/geometry/{measure,layout,route,lanes,shapes,scene,svg}.js` — the
   render subset plus the check and edit core. ESM under this directory's `{"type":"module"}`;
   `lib/board.js` loads it with a dynamic import. `src/server/` is not copied.

   It is now newer than the upstream at `F:/ymlab/Latex/production/Chartroom`
   (77bef70), and this copy is the current source: a change to the format or the
   layout is made here, with its test under `tests/chartroom-*.test.js`. Porting
   it back upstream is a TODO entry of its own. Design:
   docs/90-agent/plans/2026-11-08-gate-board-design.md §5, §6, §8; first vendored
   by docs/99-archive/2026-10-20-chartroom-board-design.md.

   ## Format

   A `.board` is JSON Lines. The first line is the header; every other line is one
   record whose first key is its kind (`view`, `node`, `edge`, `stroke`) and whose
   value is a unique non-empty id. Required: `node` needs `in` (a view id); `edge`
   needs `in`, `from`, `to` (node ids); `view` needs nothing. Optional: `label`,
   `shape`, `dash`, `arrow` (`none`/`end`/`both`; leave out `"arrow":"end"`, it is
   the default). Leave out `x`/`y`/`w`/`h`.

   A node may carry `"to"`, a list of node ids: each one is an edge from it, with
   the id `<from>-><to>` (`#2`, `#3`… when that id is taken). An edge with a
   `label`, `dash` or any other field is still its own record. `lane` names the
   band a node is laid out in (LR: rows, TB: columns), and shape `fork` is a thin
   bar: one in and many out splits, many in and one out joins, and the branches
   between two bars share a layer. A write keeps the order the file was written in,
   so a read then a write gives back the same bytes.

   ```
   {"chartroom":1,"title":"Flow","root":"main"}
   {"view":"main","title":"Flow","dir":"LR"}
   {"node":"a","in":"main","label":"Input","lane":"user","to":["b"]}
   {"node":"b","in":"main","label":"Output","lane":"system"}
   {"edge":"e1","in":"main","from":"b","to":"a","label":"again","dash":true}
   ```
   ```

6. Run it and watch it pass, then the core neighbours:

   ```
   node --test tests/chartroom-ops-to.test.js
   node --test tests/chartroom-format-order.test.js tests/chartroom-vendor.test.js tests/board-edit.test.js
   ```

7. Commit: `git add lib/chartroom/core/ops.js lib/chartroom/core/diff.js lib/chartroom/README.md tests/chartroom-ops-to.test.js` and `git commit -m "feat: board edits keep to and file order; chartroom copy is the source"`.

## Task 3: Chartroom layout — file-order ties, lanes, fork bars

**Files:**
- Modify: `lib/chartroom/geometry/layout.js` — `arrangeView` (the old body) returns `{ boxes, lanes }`; `layout` returns its `boxes`; ties by `fileOrder`; lane bands; fork branches aligned to one layer; fork bars stretched across their branches
- Modify: `lib/chartroom/geometry/measure.js` — `FORK_T` and a fork's default size
- Read: `lib/chartroom/core/format.js` — `recsIn`, `fileOrder`
- Test: `tests/chartroom-layout-lanes.test.js`

**Interfaces:**
- Consumes: `fileOrder(doc)`, `recsIn` in file order, node fields `lane`, `to`, shape `fork` (Task 1)
- Produces: `arrangeView(doc, viewId, measure = approxMeasure) → { boxes: Map<id, {x, y, w, h}>, lanes: Array<{ name: string, x: number, y: number, w: number, h: number, axis: 'x' | 'y', head: number }> }` — `axis` is the coordinate the lane heading sticks along (`'x'` for LR-family views, heading on the band's left; `'y'` for TB, heading on top), `head` is `LANE_HEAD` (32); `layout(doc, viewId, measure)` unchanged in signature and equal to `arrangeView(...).boxes`; `FORK_T = 6` exported from `measure.js`.

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/chartroom-layout-lanes.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §5, §6: ties go by file order; a lane is a band with a
   // heading; a fork bar spans its branches, and the branches share one layer.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');

   const mod = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
   const board = (dir, rows) => ['{"chartroom":1,"root":"v"}', `{"view":"v","dir":"${dir}"}`, ...rows].join('\n') + '\n';
   const LANED = (dir) => board(dir, [
       '{"node":"a1","in":"v","label":"A one","lane":"A","to":["b1"]}',
       '{"node":"b1","in":"v","label":"B one","lane":"B","to":["a2"]}',
       '{"node":"a2","in":"v","label":"A two","lane":"A"}',
   ]);
   const FORKED = board('TB', [
       '{"node":"s","in":"v","label":"start","to":["f"]}',
       '{"node":"f","in":"v","shape":"fork","to":["r1","r2","r3"]}',
       '{"node":"r1","in":"v","label":"one","to":["j"]}',
       '{"node":"r2","in":"v","label":"two","to":["j"]}',
       '{"node":"r3","in":"v","label":"three","to":["j"]}',
       '{"node":"j","in":"v","shape":"fork","to":["e"]}',
       '{"node":"e","in":"v","label":"end"}',
   ]);
   const inside = (b, band) => b.x >= band.x && b.y >= band.y && b.x + b.w <= band.x + band.w && b.y + b.h <= band.y + band.h;

   test('TB: each lane is a column band, heading on top, its nodes inside it', async () => {
       const { parse } = await mod('core/format.js');
       const { arrangeView } = await mod('geometry/layout.js');
       const { boxes, lanes } = arrangeView(parse(LANED('TB')), 'v');
       assert.deepEqual(lanes.map((l) => [l.name, l.axis, l.head]), [['A', 'y', 32], ['B', 'y', 32]]);
       const [A, B] = lanes;
       for (const id of ['a1', 'a2']) assert.ok(inside(boxes.get(id), A), id + ' in lane A');
       assert.ok(inside(boxes.get('b1'), B), 'b1 in lane B');
       assert.ok(A.x + A.w <= B.x, 'the bands do not overlap');
       for (const id of ['a1', 'b1', 'a2']) assert.ok(boxes.get(id).y >= A.y + A.head, id + ' sits below the heading');
   });

   test('LR: each lane is a row band, heading on the left', async () => {
       const { parse } = await mod('core/format.js');
       const { arrangeView } = await mod('geometry/layout.js');
       const { boxes, lanes } = arrangeView(parse(LANED('LR')), 'v');
       assert.deepEqual(lanes.map((l) => [l.name, l.axis]), [['A', 'x'], ['B', 'x']]);
       const [A, B] = lanes;
       for (const id of ['a1', 'a2']) assert.ok(inside(boxes.get(id), A), id + ' in lane A');
       assert.ok(inside(boxes.get('b1'), B), 'b1 in lane B');
       assert.ok(A.y + A.h <= B.y, 'the bands do not overlap');
       for (const id of ['a1', 'b1', 'a2']) assert.ok(boxes.get(id).x >= A.x + A.head, id + ' sits right of the heading');
   });

   test('a fork bar is thin, spans its branches, and the branches share one layer', async () => {
       const { parse } = await mod('core/format.js');
       const { arrangeView } = await mod('geometry/layout.js');
       const { FORK_T } = await mod('geometry/measure.js');
       const { boxes, lanes } = arrangeView(parse(FORKED), 'v');
       assert.deepEqual(lanes, []);
       const rs = ['r1', 'r2', 'r3'].map((id) => boxes.get(id));
       assert.equal(new Set(rs.map((b) => b.y)).size, 1);
       for (const id of ['f', 'j']) {
           const bar = boxes.get(id);
           assert.equal(bar.h, FORK_T, id + ' is a bar');
           assert.ok(bar.x <= Math.min(...rs.map((b) => b.x)) && bar.x + bar.w >= Math.max(...rs.map((b) => b.x + b.w)), id + ' spans the branches');
       }
       assert.ok(boxes.get('f').y < rs[0].y && boxes.get('j').y > rs[0].y);
   });

   test('a branch with a longer way in is still in the same layer as its siblings', async () => {
       const { parse } = await mod('core/format.js');
       const { arrangeView } = await mod('geometry/layout.js');
       const { boxes } = arrangeView(parse(board('TB', [
           '{"node":"s","in":"v","label":"start","to":["f","x"]}',
           '{"node":"x","in":"v","label":"extra","to":["y"]}',
           '{"node":"y","in":"v","label":"more","to":["r2"]}',
           '{"node":"f","in":"v","shape":"fork","to":["r1","r2"]}',
           '{"node":"r1","in":"v","label":"one"}',
           '{"node":"r2","in":"v","label":"two"}',
       ])), 'v');
       assert.equal(boxes.get('r1').y, boxes.get('r2').y);
   });

   test('ties go by file order, not by id', async () => {
       const { parse } = await mod('core/format.js');
       const { layout } = await mod('geometry/layout.js');
       const boxes = layout(parse(board('LR', ['{"node":"s","in":"v","label":"s","to":["b","a"]}', '{"node":"b","in":"v","label":"b"}', '{"node":"a","in":"v","label":"a"}'])), 'v');
       assert.ok(boxes.get('b').y < boxes.get('a').y, 'b was written first');
   });

   test('a view with no lane lays out as layout always did', async () => {
       const { parse } = await mod('core/format.js');
       const { layout, arrangeView } = await mod('geometry/layout.js');
       const doc = parse(board('TB', ['{"node":"a","in":"v","to":["b","c"]}', '{"node":"b","in":"v"}', '{"node":"c","in":"v"}']));
       assert.deepEqual(arrangeView(doc, 'v'), { boxes: layout(doc, 'v'), lanes: [] });
   });
   ```

   Then `git add tests/chartroom-layout-lanes.test.js`.

2. Run it and watch it fail:

   ```
   node --test tests/chartroom-layout-lanes.test.js
   ```

3. Write the fork size. In `lib/chartroom/geometry/measure.js`, after `const BADGE_ROOM = 34;` add:

   ```js
   // 分岔／匯合條的粗細；長度由 layout.js 拉到橫跨它那一組分支
   export const FORK_T = 6;
   ```

   and in `nodeSize` (same file `lib/chartroom/geometry/measure.js`), right after `if (hasW && hasH) return { w: rec.w, h: rec.h };`, add `if (rec.shape === 'fork') return { w: hasW ? rec.w : FORK_T, h: hasH ? rec.h : FORK_T };`.

4. Write the layout. In `lib/chartroom/geometry/layout.js`, change the imports to `import { recsIn, fileOrder } from '../core/format.js';` and `import { approxMeasure, nodeSize, isPlaced, FORK_T } from './measure.js';`; after `const SWEEPS = 4;` add:

   ```js
   const LANE_HEAD = 32; // 泳道標題列（LR 在帶的左邊、TB 在上面）的寬
   const LANE_PAD = 16; // 泳道帶的內距
   const FORK_OVER = 8; // 分岔條超出分支外緣的長度
   ```

   Rename `export function layout(doc, viewId, measure = approxMeasure) {` to `export function arrangeView(doc, viewId, measure = approxMeasure) {`, change the `kids` comment `// nodes 已依 id 排序，kids 也是` to `// nodes 依檔案順序，kids 也是`, and add above it:

   File: `lib/chartroom/geometry/layout.js`.

   ```js
   export function layout(doc, viewId, measure = approxMeasure) {
     return arrangeView(doc, viewId, measure).boxes;
   }

   // 同 layout，另回傳泳道帶：{ name, x, y, w, h, axis, head }，axis 是標題貼著的座標軸（LR 'x'、TB 'y'）
   ```

   Replace the block from `const free = tops.filter(...)` through the end of `cols.forEach(...)` (old lines 122-155) with:

   File: `lib/chartroom/geometry/layout.js`.

   ```js
     const free = tops.filter((r) => !isPlaced(r)).map((r) => r.id);
     const topOf = (id) => {
       let cur = id;
       while (parent.has(cur)) cur = parent.get(cur);
       return cur;
     };
     const edges = recsIn(doc, viewId, 'edge');
     const byFile = fileOrder(doc);
     const cmp = (a, b) => byFile(byId.get(a) ?? { id: a }, byId.get(b) ?? { id: b });
     const isFork = (id) => byId.get(id)?.shape === 'fork';
     const cols = columns(free, edges, topOf, cmp, isFork);
     const gaps = channelGaps(cols, edges, topOf, measure, tb);
     // 泳道：頂層未擺放、不是分岔條、lane 是字串的節點；名字依檔案裡第一次出現的順序，沒有泳道的接在最後一帶
     const laneOf = (id) => (!isFork(id) && typeof byId.get(id).lane === 'string' ? byId.get(id).lane : null);
     const names = [...new Set(free.map(laneOf).filter((l) => l !== null))];
     const ext = (id) => (tb ? foot.get(id).x2 - foot.get(id).x1 : foot.get(id).y2 - foot.get(id).y1); // 在欄裡佔的長（TB 是在列裡佔的寬）
     const thick = (id) => (tb ? foot.get(id).y2 - foot.get(id).y1 : foot.get(id).x2 - foot.get(id).x1);
     const stack = (ids) => ids.reduce((sum, id) => sum + ext(id) + ROW_GAP, -ROW_GAP);
     const bands = new Map(); // 泳道名（null 是沒有泳道的）→ { start, size }：在欄裡的起點與內容長
     if (names.length > 0) {
       let at = 0;
       for (const name of [...names, null]) {
         const size = Math.max(0, ...cols.map((col) => stack(col.filter((id) => !isFork(id) && laneOf(id) === name))));
         if (name === null && size === 0) continue;
         bands.set(name, { start: at, size });
         at += size + 2 * LANE_PAD;
       }
     }
     const base = tb ? startX : startY; // 欄裡（TB 是列裡）的起點
     let x = startX + (!tb && bands.size ? LANE_HEAD : 0);
     let y = startY + (tb && bands.size ? LANE_HEAD : 0);
     // TB：每一列依最寬的一列的中線置中，單節點的列中心 x 一致，列間的直線不折
     const rowWidth = (col) => col.reduce((sum, id) => sum + foot.get(id).x2 - foot.get(id).x1 + ROW_GAP, -ROW_GAP);
     const widest = tb ? Math.max(0, ...cols.map(rowWidth)) : 0;
     const place = (id, along, flow) => {
       const f = foot.get(id);
       rel.set(id, tb ? { x: along - f.x1, y: flow - f.y1 } : { x: flow - f.x1, y: along - f.y1 });
     };
     const colAt = []; // 每一欄（TB 是每一列）在前進方向上的起點與粗細
     cols.forEach((col, k) => {
       const flow = tb ? y : x;
       const across = Math.max(0, ...col.map(thick));
       colAt[k] = { flow, across };
       if (bands.size > 0) {
         // 每條泳道在這一欄的節點，在自己的帶裡置中往下（TB 往右）堆
         for (const [name, band] of bands) {
           const ids = col.filter((id) => !isFork(id) && laneOf(id) === name);
           let along = base + band.start + LANE_PAD + (band.size - stack(ids)) / 2;
           for (const id of ids) {
             place(id, along, flow);
             along += ext(id) + ROW_GAP;
           }
         }
         for (const id of col.filter(isFork)) place(id, base, flow);
       } else {
         let along = tb ? startX + (widest - rowWidth(col)) / 2 : startY;
         for (const id of col) {
           place(id, along, flow);
           along += ext(id) + ROW_GAP;
         }
       }
       if (tb) y += across + gaps[k];
       else x += across + gaps[k];
     });

     // 分岔條：橫跨它那一組分支（後繼與前驅取多的一邊），放在自己那一欄的正中，粗 FORK_T
     const colOf = new Map();
     cols.forEach((col, k) => col.forEach((id) => colOf.set(id, k)));
     for (const id of free) {
       if (!isFork(id)) continue;
       const outs = edges.filter((e) => topOf(e.from) === id && topOf(e.to) !== id).map((e) => topOf(e.to));
       const ins = edges.filter((e) => topOf(e.to) === id && topOf(e.from) !== id).map((e) => topOf(e.from));
       const group = (outs.length >= ins.length ? outs : ins).filter((g) => rel.has(g));
       if (group.length === 0) continue;
       const lo = Math.min(...group.map((g) => (tb ? rel.get(g).x + foot.get(g).x1 : rel.get(g).y + foot.get(g).y1)));
       const hi = Math.max(...group.map((g) => (tb ? rel.get(g).x + foot.get(g).x2 : rel.get(g).y + foot.get(g).y2)));
       const c = colAt[colOf.get(id)];
       const mid = c.flow + c.across / 2;
       const span = hi - lo + 2 * FORK_OVER;
       size.set(id, tb ? { w: span, h: FORK_T } : { w: FORK_T, h: span });
       rel.set(id, tb ? { x: lo - FORK_OVER, y: mid - FORK_T / 2 } : { x: mid - FORK_T / 2, y: lo - FORK_OVER });
     }

     // 泳道帶：橫跨全部欄，前端留標題列；沒有泳道的那一帶不畫
     const lanes = [];
     if (bands.size > 0 && cols.length > 0) {
       const flow0 = (tb ? startY : startX) - LANE_PAD;
       const last = colAt[cols.length - 1];
       const flow1 = last.flow + last.across + LANE_PAD;
       for (const [name, band] of bands) {
         if (name === null) continue;
         const a0 = base + band.start;
         const a = band.size + 2 * LANE_PAD;
         lanes.push(tb ? { name, x: a0, y: flow0, w: a, h: flow1 - flow0, axis: 'y', head: LANE_HEAD }
           : { name, x: flow0, y: a0, w: flow1 - flow0, h: a, axis: 'x', head: LANE_HEAD });
       }
     }
   ```

   Delete the old `let x = startX;` / `let y = startY;` lines this replaces, and change the function's `return out;` to `return { boxes: out, lanes };`.

   In `columns` (same file `lib/chartroom/geometry/layout.js`), change the signature to `function columns(ids, edges, topOf, cmp, isFork) {`, change `for (const list of succ.values()) list.sort(compareIds);` to `for (const list of succ.values()) list.sort(cmp);`, change the comment line `// （由右到左依後繼、…，起始順序是 id）。` to end `起始順序是檔案順序）。` and `// 和其他未擺放頂層節點都沒有連線的：依 id 接在後面` to `依檔案順序接在後面`. Replace the `layer` / `layerOf` / `cols` block (old lines 239-252) with:

   ```js
     const floor = new Map(); // 分岔對齊後，一個節點最淺能在第幾層
     const layer = new Map();
     const layerOf = (id) => {
       if (layer.has(id)) return layer.get(id);
       let l = floor.get(id) ?? 0;
       for (const p of preds.get(id)) l = Math.max(l, layerOf(p) + 1);
       layer.set(id, l);
       return l;
     };
     // 分岔的後繼、匯合的前驅排在同一層：都推到其中最深的一層再重算；層只往深處走，所以會停
     const forks = ranked.filter(isFork);
     for (let pass = 0; pass <= ranked.length; pass++) {
       let moved = false;
       for (const f of forks) {
         for (const group of [next.get(f), preds.get(f)]) {
           if (group.length < 2) continue;
           const deepest = Math.max(...group.map(layerOf));
           for (const id of group) {
             if (layerOf(id) < deepest) {
               floor.set(id, deepest);
               moved = true;
             }
           }
         }
       }
       if (!moved) break;
       layer.clear();
     }
     const cols = [];
     for (const id of ranked) {
       const l = layerOf(id);
       if (!cols[l]) cols[l] = [];
       cols[l].push(id);
     }
     for (let k = 0; k < cols.length; k++) if (!cols[k]) cols[k] = []; // 對齊後可能空出一層
   ```

5. Run it and watch it pass:

   ```
   node --test tests/chartroom-layout-lanes.test.js
   ```

   Then rerun the baseline from Risks and report every new failure as Risks says.

6. Commit: `git add lib/chartroom/geometry/layout.js lib/chartroom/geometry/measure.js tests/chartroom-layout-lanes.test.js` and `git commit -m "feat: board layout ties by file order, lays out lanes and fork bars"`.

## Task 4: Chartroom scene and SVG — lane bands and heads, fork bars, a focusable "›" badge

**Files:**
- Modify: `lib/chartroom/geometry/scene.js` — uses `arrangeView`; lane items first; fork nodes carry no text; node items carry `detailTitle`
- Modify: `lib/chartroom/geometry/shapes.js` — `laneElements`, `laneHeadElements`, the fork bar, lane theme keys, the badge's `data-view`/`tabindex`/`role`/`aria-label` and 16-unit hit circle
- Modify: `lib/chartroom/geometry/svg.js` — lanes in `<g class="cr-lanes">` under everything, heads in `<g class="cr-lane-heads">` over everything, `data-shape="fork"` on fork nodes
- Read: `lib/chartroom/core/format.js` — `parse`
- Test: `tests/chartroom-scene-lanes.test.js`

**Interfaces:**
- Consumes: `arrangeView(doc, viewId, measure) → { boxes, lanes }` (Task 3); `parse` with `to` (Task 1)
- Produces: scene items `{ type: 'lane', id: 'lane:<name>', name, index, x, y, w, h, axis, head }` before frames; node items gain `detailTitle` (the detail view's `title`, else its id, else `null`); `toSVG` output contains `<g class="cr-lanes"><g data-lane="<name>" data-type="lane">…` and, last, `<g class="cr-lane-heads"><g class="cr-lane-head" data-lane-head="<name>" data-stick="x|y" data-at="<band x or y>" data-max="<band length − head>">…` — the attribute order is a contract Task 9's regex reads; fork nodes are `<g data-id="<id>" data-type="node" data-shape="fork">` holding one `rect.cr-shape.cr-fork` and no `<text>`; the badge is `<g class="cr-badge" data-badge="<node>" data-view="<view>" tabindex="0" role="button" aria-label="<title> ›" transform="…"><ellipse class="cr-badge-hit" cx="0" cy="0" rx="16" ry="16" fill="transparent"/>…`; `DEFAULT_THEME` gains `laneFill`, `laneFill2`, `laneHead`, `laneHead2`, `laneRule`.

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/chartroom-scene-lanes.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §4, §5, §6: lanes draw as bands under everything with their
   // heads over everything, a fork is a bar with no text, the "›" badge is a
   // control, and an edge with no "arrow" still ends in one.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');

   const mod = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
   const board = (dir, rows) => ['{"chartroom":1,"root":"v"}', `{"view":"v","dir":"${dir}"}`, ...rows].join('\n') + '\n';
   const LANED = board('TB', [
       '{"node":"a1","in":"v","label":"A one","lane":"A","to":["b1"]}',
       '{"node":"b1","in":"v","label":"B one","lane":"B","to":["a2"]}',
       '{"node":"a2","in":"v","label":"A two","lane":"A"}',
   ]);

   async function draw(text, view = 'v') {
       const { parse } = await mod('core/format.js');
       const { scene } = await mod('geometry/scene.js');
       const { toSVG } = await mod('geometry/svg.js');
       const sc = scene(parse(text), view);
       return { sc, svg: toSVG(sc) };
   }

   test('lanes are items before everything, inside the bounds, and carry no data-id', async () => {
       const { sc, svg } = await draw(LANED);
       const lanes = sc.items.filter((it) => it.type === 'lane');
       assert.deepEqual(lanes.map((l) => [l.id, l.name, l.index, l.axis]), [['lane:A', 'A', 0, 'y'], ['lane:B', 'B', 1, 'y']]);
       assert.equal(sc.items[0].type, 'lane');
       const b = sc.bounds;
       for (const l of lanes) assert.ok(l.x >= b.x && l.y >= b.y && l.x + l.w <= b.x + b.w + 0.01 && l.y + l.h <= b.y + b.h + 0.01, l.id);
       assert.match(svg, /<g class="cr-lanes"><g data-lane="A" data-type="lane"><rect class="cr-lane" /);
       assert.equal((svg.match(/data-id="/g) || []).length, 3 + 2, 'three nodes and two edges');
   });

   test('lane heads come last, at the band edge, with what the station needs to stick them', async () => {
       const { sc, svg } = await draw(LANED);
       const A = sc.items.find((it) => it.id === 'lane:A');
       const head = new RegExp('<g class="cr-lane-head" data-lane-head="A" data-stick="y" data-at="' + (Math.round(A.y * 100) / 100) + '" data-max="' + (Math.round((A.h - A.head) * 100) / 100) + '"><rect x="' + (Math.round(A.x * 100) / 100) + '" y="' + (Math.round(A.y * 100) / 100) + '"');
       assert.match(svg, head);
       assert.ok(svg.indexOf('<g class="cr-lane-heads">') > svg.lastIndexOf('data-type="node"'), 'the heads are drawn over the nodes');
       const lr = await draw(LANED.replace('"dir":"TB"', '"dir":"LR"'));
       assert.match(lr.svg, /data-lane-head="A" data-stick="x" /);
       assert.match(lr.svg, /class="cr-lane-label"[^>]*transform="rotate\(-90 /);
   });

   test('a fork is a bar with no text', async () => {
       const { svg } = await draw(board('TB', ['{"node":"s","in":"v","to":["f"]}', '{"node":"f","in":"v","shape":"fork","to":["a","b"]}', '{"node":"a","in":"v"}', '{"node":"b","in":"v"}']));
       const g = /<g data-id="f" data-type="node" data-shape="fork">(.*?)<\/g>/.exec(svg);
       assert.ok(g, 'the fork group is marked');
       assert.match(g[1], /class="cr-shape cr-fork"/);
       assert.doesNotMatch(g[1], /<text/);
   });

   test('the "›" badge names the view it opens and takes the focus', async () => {
       const { svg } = await draw('{"chartroom":1,"root":"v"}\n{"view":"v"}\n{"view":"sub","title":"Sub view"}\n{"node":"a","in":"v","label":"A","detail":"sub"}\n{"node":"b","in":"sub","label":"B"}\n');
       assert.match(svg, /<g class="cr-badge" data-badge="a" data-view="sub" tabindex="0" role="button" aria-label="Sub view ›" transform="translate\([^)]*\)"><ellipse class="cr-badge-hit" cx="0" cy="0" rx="16" ry="16" fill="transparent"\/>/);
   });

   test('an edge with no "arrow" ends in an arrow', async () => {
       const { sc, svg } = await draw(board('LR', ['{"node":"a","in":"v","to":["b"]}', '{"node":"b","in":"v"}']));
       assert.equal(sc.items.find((it) => it.type === 'edge').arrow, 'end');
       assert.match(svg, /class="cr-arrow"/);
   });
   ```

   Then `git add tests/chartroom-scene-lanes.test.js`.

2. Run it and watch it fail:

   ```
   node --test tests/chartroom-scene-lanes.test.js
   ```

3. Write the shapes. In `lib/chartroom/geometry/shapes.js`, in `DEFAULT_THEME` after `frameIcon: '#888888', …` add:

   ```js
     // 泳道帶與標題列，取自 .fankeel/build/2026-11-08-board/gen-design.js 的 lanesUnder
     laneFill: '#FBFCFC',
     laneFill2: '#F2F4F6',
     laneHead: '#EEF1F4',
     laneHead2: '#E6EAEF',
     laneRule: '#CBD2DA',
   ```

   In `nodeElements` (same file `lib/chartroom/geometry/shapes.js`), right after `const { x, y, w, h } = item;`, add:

   ```js
     if (item.shape === 'fork') {
       // 分岔／匯合條：實心細條，不寫字（docs/90-agent/plans/2026-11-08-gate-board-design.md §6）
       return [{ tag: 'rect', attrs: { class: 'cr-shape cr-fork', x, y, width: w, height: h, rx: Math.min(w, h) / 2, fill: item.fill ?? theme.edge, stroke: 'none' } }];
     }
   ```

   Replace `badgeElements` (same file) with:

   File: `lib/chartroom/geometry/shapes.js`.

   ```js
   // 鑽入標記：可以拿焦點的按鈕，說出它打開哪一個 view；透明的 16 半徑圓是點擊範圍
   export function badgeElements(item, theme = DEFAULT_THEME) {
     if (!item.detail) return [];
     return [
       {
         tag: 'g',
         attrs: {
           class: 'cr-badge', 'data-badge': item.id, 'data-view': item.detail, tabindex: 0, role: 'button',
           'aria-label': `${item.detailTitle ?? item.detail} ›`, transform: `translate(${pt(item.x + item.w - 20, item.y + 20)})`,
         },
         children: [
           { tag: 'ellipse', attrs: { class: 'cr-badge-hit', cx: 0, cy: 0, rx: 16, ry: 16, fill: 'transparent' } },
           { tag: 'ellipse', attrs: { cx: 0, cy: 0, rx: 10, ry: 10, fill: theme.accent } },
           {
             tag: 'path',
             attrs: { d: 'M -2 -4.5 L 2.5 0 L -2 4.5', fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
           },
         ],
       },
     ];
   }

   const LANE_TEXT = 13;
   const pick = (theme, key) => theme[key] ?? DEFAULT_THEME[key];

   // 泳道帶：一個矩形，單雙數交替兩種底色
   export function laneElements(item, theme = DEFAULT_THEME) {
     const odd = item.index % 2 === 1;
     return [{ tag: 'rect', attrs: { class: 'cr-lane', x: n(item.x), y: n(item.y), width: n(item.w), height: n(item.h), fill: pick(theme, odd ? 'laneFill2' : 'laneFill'), stroke: pick(theme, 'laneRule'), 'stroke-width': 1 } }];
   }

   // 泳道標題：axis 'y'（TB）是帶頂端的一列、字靠左；'x'（LR）是帶左端的一欄、字轉 -90°。
   // 畫在盒子的最小 x 或 y，所以鏡射過的 view 標題仍在左或上。data-stick、data-at、data-max 給站台平移時把它貼在畫布邊緣
   export function laneHeadElements(item, theme = DEFAULT_THEME) {
     const top = item.axis === 'y';
     const odd = item.index % 2 === 1;
     const w = top ? item.w : item.head;
     const h = top ? item.head : item.h;
     const cx = item.x + w / 2;
     const cy = item.y + h / 2;
     const font = { 'font-size': LANE_TEXT, 'font-weight': 700, fill: theme.text, 'font-family': theme.font };
     const text = top
       ? { tag: 'text', attrs: { class: 'cr-lane-label', x: n(item.x + 16), y: n(cy + LANE_TEXT * 0.35), ...font }, text: item.name }
       : { tag: 'text', attrs: { class: 'cr-lane-label', x: n(cx), y: n(cy + LANE_TEXT * 0.35), 'text-anchor': 'middle', transform: `rotate(-90 ${pt(cx, cy)})`, ...font }, text: item.name };
     return [{
       tag: 'g',
       attrs: { class: 'cr-lane-head', 'data-lane-head': item.name, 'data-stick': top ? 'y' : 'x', 'data-at': n(top ? item.y : item.x), 'data-max': n(Math.max(0, (top ? item.h : item.w) - item.head)) },
       children: [{ tag: 'rect', attrs: { x: n(item.x), y: n(item.y), width: n(w), height: n(h), fill: pick(theme, odd ? 'laneHead2' : 'laneHead'), stroke: pick(theme, 'laneRule'), 'stroke-width': 1 } }, text],
     }];
   }
   ```

   In `itemElements` (same file), add as its first line `if (item.type === 'lane') return laneElements(item, theme);`.

4. Write the scene. In `lib/chartroom/geometry/scene.js`, change `import { layout } from './layout.js';` to `import { arrangeView } from './layout.js';`, and in `scene` replace `const boxes = layout(doc, viewId, measure);` with `const { boxes, lanes } = arrangeView(doc, viewId, measure);`. In the node loop, replace `const label = typeof r.label === 'string' ? r.label : r.id;` with:

   ```js
       const fork = r.shape === 'fork';
       const label = fork ? '' : typeof r.label === 'string' ? r.label : r.id;
   ```

   and in the pushed node item (same file `lib/chartroom/geometry/scene.js`) change `lines: label.split('\n'),` to `lines: fork ? [] : label.split('\n'),` and `detail: r.detail ?? null,` to `detail: r.detail ?? null, detailTitle: titleOf(doc, r.detail),`. Replace `const items = [...frames, ...edges, ...shapes];` with:

   ```js
     // 泳道：最底下的帶狀區；標題由 svg.js 另外畫在最上層
     const laneItems = lanes.map((l, index) => ({ type: 'lane', id: 'lane:' + l.name, name: l.name, index, x: l.x, y: l.y, w: l.w, h: l.h, axis: l.axis, head: l.head }));
     const items = [...laneItems, ...frames, ...edges, ...shapes];
   ```

   and below `scene` add:

   File: `lib/chartroom/geometry/scene.js`.

   ```js
   // 鑽入標記要說的名字：detail view 的 title，沒有就用它的 id
   function titleOf(doc, id) {
     if (typeof id !== 'string') return null;
     const view = doc.recs[id];
     return view && typeof view.title === 'string' ? view.title : id;
   }
   ```

5. Write the SVG. In `lib/chartroom/geometry/svg.js`, change the import to `import { DEFAULT_THEME, itemElements, edgeLabelElements, strokeElements, laneElements, laneHeadElements } from './shapes.js';` and replace the body of `toSVG` from `const items = sc.items.map(...)` through `out.push(...items.slice(0, at), …);` with:

   ```js
     // 泳道帶在最底下、標題在最上層；用 data-lane 不用 data-id，data-id 的數量不變
     const lanes = sc.items.filter((it) => it.type === 'lane');
     const drawn = sc.items.filter((it) => it.type !== 'lane');
     const bands = lanes.length
       ? [`<g class="cr-lanes">${lanes.map((it) => `<g data-lane="${esc(it.name)}" data-type="lane">${laneElements(it, theme).map(elString).join('')}</g>`).join('')}</g>`]
       : [];
     const heads = lanes.length ? [`<g class="cr-lane-heads">${lanes.map((it) => laneHeadElements(it, theme).map(elString).join('')).join('')}</g>`] : [];
     const items = drawn.map((it) => {
       const els = itemElements(it, theme, resolve(it));
       const shape = it.type === 'node' && it.shape === 'fork' ? ' data-shape="fork"' : '';
       return `<g data-id="${esc(it.id)}" data-type="${esc(it.type)}"${shape}>${els.map(elString).join('')}</g>`;
     });
     // 標籤畫在所有線之上、節點之下（scene 的順序是框、線、形狀，所以插在最後一條線後面）；
     // data-label-for 不是 data-id，一個項目在檔案裡仍只有一個 data-id
     const labels = [];
     for (const it of drawn) {
       if (it.type !== 'edge') continue;
       const els = edgeLabelElements(it, theme);
       if (els.length) labels.push(`<g data-label-for="${esc(it.id)}">${els.map(elString).join('')}</g>`);
     }
     // 筆畫畫在最上層；用 data-stroke 不用 data-id，data-id 的數量仍等於 node 加 edge 紀錄數
     const strokes = (sc.strokes ?? []).map((s) => `<g data-stroke="${esc(s.id)}">${strokeElements(s, theme).map(elString).join('')}</g>`);
     const at = drawn.findLastIndex((it) => it.type === 'edge') + 1;
     out.push(...bands, ...items.slice(0, at), ...labels, ...items.slice(at), ...strokes, ...heads);
   ```

6. Run it and watch it pass:

   ```
   node --test tests/chartroom-scene-lanes.test.js
   ```

   Then rerun the baseline from Risks and report every new failure as Risks says.

7. Commit: `git add lib/chartroom/geometry/scene.js lib/chartroom/geometry/shapes.js lib/chartroom/geometry/svg.js tests/chartroom-scene-lanes.test.js` and `git commit -m "feat: board draws lanes, fork bars and a focusable detail badge"`.

## Task 5: board-look — fk:step, fk:gate, definitions, one view's legend

**Files:**
- Modify: `lib/board-look.js` — `step` and `gate` ahead of the five; a `def` sentence on each; `legendOf(cats, nodes)`; `decorate(svg, sc, cats, { legend })`; the lane keys in `THEME`
- Test: `tests/board-look-legend.test.js`

**Interfaces:**
- Consumes: none
- Produces: `CATEGORIES` keys in the order `['step', 'gate', 'ui', 'service', 'store', 'queue', 'external']`, each `{ name, def, color, tint, glyph }`; `legendOf(cats: Map<nodeId, catId>, nodes: Array<{ id, shape? }>) → { rows: Array<{ id, name, def, color, tint, glyph, n }>, uncategorized: number, forks: number, nodes: number }` with `sum(rows.n) + uncategorized + forks === nodes`; `decorate(svg, sc, cats, opts = {})` — `opts.legend === false` adds only the glyphs and leaves the viewBox alone; `THEME` gains `laneFill`, `laneFill2`, `laneHead`, `laneHead2`, `laneRule`.

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/board-look-legend.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §7: two flow categories beside the five, a sentence for
   // each, and a legend whose counts add up to the view's nodes.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const look = require('../lib/board-look.js');

   const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="100" height="50">\n<rect x="0" y="0" width="100" height="50" fill="#ffffff"/>\n</svg>\n';
   const SC = { items: [{ type: 'node', id: 'a', x: 10, y: 10, w: 80, h: 30 }], bounds: { x: 24, y: 24, w: 52, h: 2 } };

   test('step and gate stand first, beside the five, each with a sentence', () => {
       assert.deepEqual(Object.keys(look.CATEGORIES), ['step', 'gate', 'ui', 'service', 'store', 'queue', 'external']);
       assert.equal(look.CATEGORIES.step.name, '步驟');
       assert.equal(look.CATEGORIES.gate.name, '關卡');
       for (const [id, c] of Object.entries(look.CATEGORIES)) assert.ok(typeof c.def === 'string' && c.def.length > 4, id);
       assert.equal(look.categoryOf({ kind: 'node', icon: 'fk:gate' }), 'gate');
   });

   test('a legend counts each category, the uncategorised and the fork bars, adding up to the nodes', () => {
       const cats = new Map([['a', 'step'], ['b', 'gate'], ['c', 'step']]);
       const nodes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'f', shape: 'fork' }];
       const lg = look.legendOf(cats, nodes);
       assert.deepEqual(lg.rows.map((r) => [r.id, r.n]), [['step', 2], ['gate', 1], ['ui', 0], ['service', 0], ['store', 0], ['queue', 0], ['external', 0]]);
       assert.equal(lg.uncategorized, 1);
       assert.equal(lg.forks, 1);
       assert.equal(lg.nodes, 5);
       assert.equal(lg.rows.reduce((s, r) => s + r.n, 0) + lg.uncategorized + lg.forks, lg.nodes);
       assert.deepEqual(Object.keys(lg.rows[0]), ['id', 'name', 'def', 'color', 'tint', 'glyph', 'n']);
   });

   test('decorate with legend:false draws the glyphs and leaves the viewBox and the SVG legend out', () => {
       const cats = new Map([['a', 'store']]);
       const bare = look.decorate(SVG, SC, cats, { legend: false });
       assert.match(bare, /data-glyph-for="a"/);
       assert.doesNotMatch(bare, /data-legend/);
       assert.match(bare, /viewBox="0 0 100 50"/);
       assert.match(look.decorate(SVG, SC, cats), /data-legend/, 'the default still draws it, for the cards');
   });

   test('the theme carries the lane colours', () => {
       for (const k of ['laneFill', 'laneFill2', 'laneHead', 'laneHead2', 'laneRule']) assert.match(look.THEME[k], /^#[0-9a-f]{6}$/, k);
   });
   ```

   Then `git add tests/board-look-legend.test.js`.

2. Run it and watch it fail:

   ```
   node --test tests/board-look-legend.test.js
   ```

3. Write the categories. In `lib/board-look.js`, replace `CATEGORIES` with (the five keep their colours and glyphs; the two new ones and every `def` are the approved mockup's, `.fankeel/build/2026-11-08-board/gen.js:22-23, :136-142`):

   ```js
   // Glyphs are 24×24 stroke paths, drawn in the category's colour. `def` is the
   // legend's sentence (docs/90-agent/plans/2026-11-08-gate-board-design.md §7).
   const CATEGORIES = Object.freeze({
       step: { name: '步驟', def: '某個人或某支程式做的一步', color: '#4a5451', tint: '#f5f6f2', glyph: '<circle cx="12" cy="12" r="10"/><path d="m12 16 4-4-4-4"/><path d="M8 12h8"/>' },
       gate: { name: '關卡', def: '要等一個人決定才往下走', color: '#a68a12', tint: '#faf5e0', glyph: '<path d="m16 11 2 2 4-4"/><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' },
       ui: { name: '介面', def: '使用者看得到、會操作的畫面', color: '#cd5d8e', tint: '#faeef3', glyph: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>' },
       service: { name: '服務', def: '一直在跑、接請求的程式', color: '#14938d', tint: '#e7f4f4', glyph: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>' },
       store: { name: '儲存', def: '寫下來留著的東西：檔案、資料庫', color: '#6959ae', tint: '#efedf7', glyph: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>' },
       queue: { name: '佇列', def: '排著隊等人處理的工作', color: '#015f98', tint: '#e5eff5', glyph: '<path d="M4 6h16M4 12h16M4 18h10"/>' },
       external: { name: '外部', def: '這個專案以外的系統或代理', color: '#8d9793', tint: '#f3f4f4', glyph: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/>' },
   });
   ```

   In `THEME` (same file `lib/board-look.js`), after `frameIcon: '#8d9793',` add `laneFill: '#fbfcfc', laneFill2: '#f2f4f6', laneHead: '#eef1f4', laneHead2: '#e6eaef', laneRule: '#cbd2da',`.

4. Write the legend. In `lib/board-look.js`, after `legend(cats, x, y)`, add:

   ```js
   // One view's legend for the gate page's HTML strip (design 2026-11-08 §7):
   // every category in CATEGORIES order with its count among `nodes`, then the
   // nodes with no category and the fork bars, so the counts add up to the
   // view's node count. `cats` is prepare()'s map; `nodes` the view's records.
   function legendOf(cats, nodes) {
       const forks = nodes.filter((n) => n.shape === 'fork' && !cats.has(n.id)).length;
       const uncategorized = nodes.filter((n) => n.shape !== 'fork' && !cats.has(n.id)).length;
       const rows = Object.entries(CATEGORIES).map(([id, c]) => ({
           id, name: c.name, def: c.def, color: c.color, tint: c.tint, glyph: c.glyph,
           n: nodes.filter((n) => cats.get(n.id) === id).length,
       }));
       return { rows, uncategorized, forks, nodes: nodes.length };
   }
   ```

   Change `decorate`'s signature (same file) to `function decorate(svg, sc, cats, opts = {}) {` and, right after its glyphs are built, add:

   File: `lib/board-look.js`.

   ```js
       // The gate page draws the legend in HTML (legendOf): only the glyphs here.
       if (opts.legend === false) return glyphs.length ? svg.replace(/<\/svg>\n$/, glyphs.join('\n') + '\n</svg>\n') : svg;
   ```

   Add `legendOf` to `module.exports`.

5. Run it and watch it pass, then the look's neighbours:

   ```
   node --test tests/board-look-legend.test.js
   node --test tests/board-theme.test.js tests/station-board-edit.test.js
   ```

6. Commit: `git add lib/board-look.js tests/board-look-legend.test.js` and `git commit -m "feat: board categories step and gate, and a per-view legend"`.

## Task 6: lib/board.js — every view drawn, fork and lane checks

**Files:**
- Modify: `lib/board.js` — `renderViews(text)`; `checkBoard` gains `fork-ends`, puts an expanded edge's problem on its node's line, skips `text-overflow` on fork bars; `FIXES` gains `fork-ends` and names all seven categories
- Modify: `tests/fixtures/lanes-fork.board` — new: a board with `to`, three lanes and a fork/join pair
- Read: `lib/chartroom/geometry/scene.js` — the scene `renderViews` draws, through `load()`
- Read: `lib/board-look.js` — `prepare`, `decorate(…, { legend: false })`, `legendOf`, `CATEGORIES`
- Read: `scripts/board.js` — the CLI the test runs, unchanged
- Read: `tests/fixtures/design-flow.board` — the 9-view sample
- Test: `tests/board-views.test.js`

**Interfaces:**
- Consumes: `parse` with `order`/`derived` (Task 1); `scene` with lane items and fork bars, `toSVG` with `cr-lanes` and `data-shape="fork"` (Task 4); `legendOf`, `decorate(…, { legend: false })`, the seven `CATEGORIES` (Task 5)
- Produces: `renderViews(text) → Promise<{ root: string, views: Array<{ id, title, dir: 'LR'|'RL'|'TB'|'BT', nodes, lanes, forks, details, legend, svg }> }>` — root first, then views in file order; `svg` has no SVG legend, its lane wrapper is `<g class="cr-lanes" data-block="board-lanes">` and each fork node carries `data-block="board-fork"`; `legend` is `legendOf`'s shape; rejects with `ParseError` on a malformed board. `checkBoard` problem code `fork-ends` (level `error`); `node scripts/board.js check tests/fixtures/lanes-fork.board` prints `ok: 0 problems` and exits 0.

**Dispatch:** implementer, opus

1. Write the fixture. Create `tests/fixtures/lanes-fork.board` (canonical field order: a node's `icon` before `lane` before `to`):

   ```json
   {"chartroom":1,"title":"lanes and a fork","root":"flow"}
   {"view":"flow","title":"Flow","dir":"TB"}
   {"node":"ask","in":"flow","label":"ask one question","icon":"fk:gate","lane":"user","to":["plan"]}
   {"node":"plan","in":"flow","label":"one approach","icon":"fk:step","lane":"main","to":["split"]}
   {"node":"split","in":"flow","shape":"fork","to":["r1","r2","r3"]}
   {"node":"r1","in":"flow","label":"review operate","icon":"fk:external","lane":"agent","to":["join"]}
   {"node":"r2","in":"flow","label":"review a11y","icon":"fk:external","lane":"agent","to":["join"]}
   {"node":"r3","in":"flow","label":"review data","icon":"fk:external","lane":"agent","to":["join"]}
   {"node":"join","in":"flow","shape":"fork","to":["write"]}
   {"node":"write","in":"flow","label":"write the spec","icon":"fk:store","lane":"main"}
   {"edge":"skip","in":"flow","from":"plan","to":"write","label":"no review","dash":true}
   ```

   Then `git add tests/fixtures/lanes-fork.board`.

2. Write the failing test. Create `tests/board-views.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §4, §6, §7 and 證明做完: every view drawn for the pane,
   // a board with "to", lanes and forks checks clean and reads back to its bytes,
   // and every legend adds up to its view's nodes.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const { pathToFileURL } = require('node:url');
   const { renderViews, checkBoard, load } = require('../lib/board.js');

   const SAMPLE = path.join(__dirname, 'fixtures', 'design-flow.board');
   const FORKS = path.join(__dirname, 'fixtures', 'lanes-fork.board');
   const CLI = path.join(__dirname, '..', 'scripts', 'board.js');
   const lines = (...l) => l.join('\n') + '\n';

   test('the sample: nine views, root first, each drawn without the SVG legend, each legend adding up', async () => {
       const r = await renderViews(fs.readFileSync(SAMPLE, 'utf8'));
       assert.equal(r.root, 'overview');
       assert.equal(r.views.length, 9);
       assert.equal(r.views[0].id, 'overview');
       assert.equal(r.views.reduce((s, v) => s + v.nodes, 0), 91);
       assert.equal(r.views[0].details, 8);
       for (const v of r.views) {
           assert.match(v.svg, /^<svg /, v.id);
           assert.doesNotMatch(v.svg, /data-legend/, v.id);
           const lg = v.legend;
           assert.equal(lg.rows.reduce((s, x) => s + x.n, 0) + lg.uncategorized + lg.forks, v.nodes, v.id);
       }
       for (const v of r.views.slice(1)) assert.match(r.views[0].svg, new RegExp('data-view="' + v.id + '"'), 'the overview has a › into ' + v.id);
   });

   test('lanes and forks: the check is clean and the CLI prints ok and exits 0', async () => {
       const r = await checkBoard(fs.readFileSync(FORKS, 'utf8'));
       assert.deepEqual(r.problems, []);
       assert.equal(r.ok, true);
       const cli = spawnSync(process.execPath, [CLI, 'check', FORKS], { encoding: 'utf8' });
       assert.equal(cli.status, 0);
       assert.equal(cli.stdout, 'ok: 0 problems\n');
   });

   test('lanes and forks: same bytes back, same lane in one band, the branches after the fork in one layer', async () => {
       const text = fs.readFileSync(FORKS, 'utf8');
       const m = await load();
       const { serialize } = await import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', 'core', 'format.js')).href);
       const doc = m.parse(text);
       assert.equal(serialize(doc), text);
       const sc = m.scene(doc, 'flow');
       const band = (name) => sc.items.find((it) => it.type === 'lane' && it.name === name);
       for (const it of sc.items.filter((x) => x.type === 'node' && typeof doc.recs[x.id].lane === 'string')) {
           const b = band(doc.recs[it.id].lane);
           assert.ok(it.x >= b.x && it.x + it.w <= b.x + b.w && it.y >= b.y && it.y + it.h <= b.y + b.h, it.id + ' in lane ' + b.name);
       }
       assert.equal(new Set(['r1', 'r2', 'r3'].map((id) => sc.boxes.get(id).y)).size, 1);
   });

   test('lanes and forks: the view counts them and marks the mockup blocks', async () => {
       const v = (await renderViews(fs.readFileSync(FORKS, 'utf8'))).views[0];
       assert.deepEqual([v.nodes, v.lanes, v.forks, v.details, v.dir], [9, 3, 2, 0, 'TB']);
       assert.equal((v.svg.match(/data-block="board-lanes"/g) || []).length, 1);
       assert.equal((v.svg.match(/data-block="board-fork"/g) || []).length, 2);
   });

   test('a fork with no edge out, and a lane that is not a string, are errors on their lines', async () => {
       const r = await checkBoard(lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["f"]}', '{"node":"f","in":"v","shape":"fork"}', '{"node":"b","in":"v","lane":3}'));
       assert.equal(r.ok, false);
       const fork = r.problems.find((p) => p.code === 'fork-ends');
       assert.deepEqual([fork.id, fork.line, fork.level], ['f', 4, 'error']);
       assert.ok(fork.fix.length > 0);
       assert.ok(r.problems.some((p) => p.code === 'bad-field' && p.id === 'b' && p.line === 5));
   });

   test('"to" a missing node is a bad-ref on the node\'s own line', async () => {
       const r = await checkBoard(lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["ghost"]}'));
       const p = r.problems.find((x) => x.code === 'bad-ref');
       assert.deepEqual([p.id, p.line], ['a->ghost', 3]);
   });

   test('fk:step and fk:gate are known; the unknown-category fix names all seven', async () => {
       const r = await checkBoard(lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","icon":"fk:step"}', '{"node":"b","in":"v","icon":"fk:gate"}', '{"node":"c","in":"v","icon":"fk:robot"}'));
       const bad = r.problems.filter((p) => p.code === 'unknown-category');
       assert.deepEqual(bad.map((p) => p.id), ['c']);
       assert.match(bad[0].fix, /fk:step, fk:gate, fk:ui, fk:service, fk:store, fk:queue, fk:external/);
   });
   ```

   Then `git add tests/board-views.test.js`.

3. Run it and watch it fail:

   ```
   node --test tests/board-views.test.js
   ```

4. Write `renderViews`. In `lib/board.js`, after `renderBoard`, add:

   ```js
   // Every view as the gate page's board pane draws it (docs/90-agent/plans/
   // 2026-11-08-gate-board-design.md §4, §7): the root first, then the views in
   // file order, each with its counts, its legend (lib/board-look.js legendOf)
   // and its svg — no SVG legend, the pane draws the HTML one — with the lane
   // bands and fork bars named by the mockup's data-blocks. A malformed board
   // rejects with Chartroom's ParseError.
   async function renderViews(text) {
       const m = await load();
       const raw = m.parse(String(text));
       const { doc, cats } = look.prepare(flip.normalize(raw));
       const wrapped = wrapDoc(styleLoops(doc));
       const root = m.rootOf(wrapped);
       const all = Object.values(wrapped.recs);
       const ids = (Array.isArray(wrapped.order) ? wrapped.order : []).filter((id) => wrapped.recs[id] && wrapped.recs[id].kind === 'view');
       for (const r of all) if (r.kind === 'view' && !ids.includes(r.id)) ids.push(r.id);
       const order = [root].concat(ids.filter((id) => id !== root)).filter((id) => wrapped.recs[id]);
       return {
           root,
           views: order.map((id) => {
               const v = wrapped.recs[id];
               const nodes = all.filter((r) => r.kind === 'node' && r.in === id);
               const here = new Map(nodes.filter((r) => cats.has(r.id)).map((r) => [r.id, cats.get(r.id)]));
               const sc = sceneOf(m, wrapped, id);
               const svg = look.decorate(m.toSVG(sc, look.THEME), sc, here, { legend: false })
                   .replace('<g class="cr-lanes">', '<g class="cr-lanes" data-block="board-lanes">')
                   .replace(/ data-shape="fork"/g, ' data-shape="fork" data-block="board-fork"');
               const lanes = new Set(nodes.filter((r) => r.shape !== 'fork' && typeof r.lane === 'string').map((r) => r.lane));
               return {
                   id, title: typeof v.title === 'string' ? v.title : id, dir: viewDir(raw, id),
                   nodes: nodes.length, lanes: lanes.size, forks: nodes.filter((r) => r.shape === 'fork').length,
                   details: nodes.filter((r) => typeof r.detail === 'string').length, legend: look.legendOf(here, nodes), svg,
               };
           }),
       };
   }
   ```

5. Write the checks. In `lib/board.js`, in `FIXES`, replace the `'unknown-category'` entry and add `'fork-ends'`:

   ```js
       'unknown-category': 'Use one of ' + Object.keys(look.CATEGORIES).map((c) => look.PREFIX + c).join(', ') + ', or drop the fk: prefix.',
       'fork-ends': 'Give the fork bar an edge in and an edge out: one in and many out splits, many in and one out joins.',
   ```

   In `checkBoard` (same file `lib/board.js`), after `const at = linesOf(text);` add:

   ```js
       // An edge a node's "to" expanded has no line of its own: it is on its node's.
       const lineOf = (id) => at.get(id) || (doc.derived instanceof Map && doc.derived.has(id) ? at.get(doc.derived.get(id)) : null) || null;
   ```

   and replace every `at.get(<x>) || null` in the function with `lineOf(<x>)`. After the `for (const rec of Object.values(doc.recs))` loop that reports unknown keys and categories, add:

   File: `lib/board.js`.

   ```js
       // A fork bar splits one flow into many or joins many into one (design 2026-11-08 §6).
       const edges = Object.values(doc.recs).filter((r) => r.kind === 'edge');
       for (const rec of Object.values(doc.recs)) {
           if (rec.kind !== 'node' || rec.shape !== 'fork') continue;
           const ins = edges.filter((e) => e.to === rec.id).length;
           const outs = edges.filter((e) => e.from === rec.id).length;
           if (!ins || !outs) problems.push(problem('fork-ends', rec.id, lineOf(rec.id), `fork ${rec.id} has ${ins} edge(s) in and ${outs} out`, 'error'));
       }
   ```

   In the geometry loop, replace `for (const g of verifyScene(sc, wrapped, measure)) problems.push(...)` with:

   File: `lib/board.js`.

   ```js
               for (const g of verifyScene(sc, wrapped, measure)) {
                   // a fork bar carries no text, so it cannot overflow
                   if (g.code === 'text-overflow' && wrapped.recs[g.id] && wrapped.recs[g.id].shape === 'fork') continue;
                   problems.push(problem(g.code, g.id, lineOf(g.id), g.message, 'warn'));
               }
   ```

   Add `renderViews` to `module.exports`.

6. Run it and watch it pass, then the board neighbours:

   ```
   node --test tests/board-views.test.js
   node --test tests/board.test.js tests/board-check.test.js tests/board-readable.test.js tests/board-theme.test.js tests/diagram-board.test.js
   ```

7. Commit: `git add lib/board.js tests/board-views.test.js tests/fixtures/lanes-fork.board` and `git commit -m "feat: board renders every view and checks fork bars and lanes"`.

## Task 7: the station's board JSON carries every view

**Files:**
- Modify: `scripts/station.js:896-906` — `state()` adds `views` from `board.renderViews` when the check passes, else `null`
- Read: `tests/fixtures/design-flow.board` — the 9-view sample the test serves
- Test: `tests/board-views-serve.test.js`

**Interfaces:**
- Consumes: `renderViews(text)` (Task 6)
- Produces: `GET /station/board/<id>/<name>.json` and every `POST /station/board/<id>/<name>` answer carry `views: Array<view> | null` (Task 6's view shape) beside the existing `svg`, `check`, `changes`, `editable`, `root`, `dir`, `categories`.

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/board-views-serve.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §4: the gate page's board JSON carries every view, so the
   // pane opens a detail view in place, and an edit in a detail view comes back in it.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const SID = 'cccccccc-3333-4333-8333-333333333333';
   const T0 = '2026-11-08T10:00:00.000Z';
   const SAMPLE = fs.readFileSync(path.join(__dirname, 'fixtures', 'design-flow.board'), 'utf8');

   function fixture(text) {
       const base = tmp('fankeel-board-views-serve-');
       const cfg = path.join(base, 'cfg');
       const root = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(root);
       registry.writeSession(root, SID, { task: 't', started: T0, stage: 'design', route: ['design'], active: true, claims: [], updated: new Date().toISOString(), configDir: cfg, gateAt: Date.now() });
       const dir = path.join(root, '.fankeel', 'build', 'task-20261108T100000');
       fs.mkdirSync(dir, { recursive: true });
       fs.writeFileSync(path.join(dir, 'flow.board'), text);
       fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
       fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: T0 }) + '\n');
       return { cfg, root };
   }

   async function served(f, fn) {
       const { serve } = require('../scripts/station.js');
       const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
       try {
           const data = await (await fetch(s.url + 'station/station-data.js')).text();
           const nonce = JSON.parse(data.replace(/^window\.STATION = /, '').replace(/;\n$/, '')).nonce;
           await fn(s.url, nonce);
       } finally {
           s.close();
       }
   }

   test('GET .json carries the nine views, the root first, each drawn', async () => {
       await served(fixture(SAMPLE), async (url) => {
           const j = await (await fetch(url + 'station/board/' + SID + '/flow.json')).json();
           assert.equal(j.root, 'overview');
           assert.equal(j.views.length, 9);
           assert.equal(j.views[0].id, 'overview');
           for (const v of j.views) assert.match(v.svg, /^<svg /, v.id);
       });
   });

   test('a node added in a detail view comes back in that view', async () => {
       await served(fixture(SAMPLE), async (url, nonce) => {
           const before = (await (await fetch(url + 'station/board/' + SID + '/flow.json')).json()).views.find((v) => v.id === 'design').nodes;
           const r = await fetch(url + 'station/board/' + SID + '/flow', { method: 'POST', body: new URLSearchParams({ nonce, op: 'edit', text: 'add',
               batch: JSON.stringify({ ops: [{ op: 'add', rec: { node: 'n1', in: 'design', label: 'new', x: 0, y: 0, w: 160, h: 64 } }] }) }) });
           assert.equal(r.status, 200);
           assert.equal((await r.json()).views.find((v) => v.id === 'design').nodes, before + 1);
       });
   });

   test('a board whose check fails has no views', async () => {
       await served(fixture('{"chartroom":1,"root":"v"}\n{"view":"v"}\n{"node":"a","in":"v","to":["ghost"]}\n'), async (url) => {
           const j = await (await fetch(url + 'station/board/' + SID + '/flow.json')).json();
           assert.equal(j.check.ok, false);
           assert.equal(j.views, null);
       });
   });
   ```

   Then `git add tests/board-views-serve.test.js`.

2. Run it and watch it fail:

   ```
   node --test tests/board-views-serve.test.js
   ```

3. Write it. In `scripts/station.js`, in `state()` (lines 896-906), replace its `return { svg: drawn, … categories };` line with:

   ```js
                   // Every view, for the pane's breadcrumbs, jump menu and legend
                   // (lib/board.js renderViews); only a board that passes its check.
                   let views = null;
                   if (check.ok) {
                       try { views = (await board.renderViews(text)).views; } catch (e) { views = null; }
                   }
                   return { svg: drawn, check, changes: boardEdit.readChanges(file), editable, root, dir, categories, views };
   ```

4. Run it and watch it pass, then the route's own test:

   ```
   node --test tests/board-views-serve.test.js
   node --test tests/station-board-edit.test.js
   ```

5. Commit: `git add scripts/station.js tests/board-views-serve.test.js` and `git commit -m "feat: station board JSON carries every view"`. Say in the report that `scripts/station.js` is outside the index row and only `state()` changed.

## Task 8: board pane — drill down, breadcrumbs, jump menu; board text keeps its own size

**Files:**
- Modify: `assets/station/board-edit.js` — a path of views per pane (`CUR`); the "›" badge opens its view on click or Enter, Enter on the board opens a selected node's view, Esc goes back; `board-crumbs` with counts and a jump `<select>`; edits, the direction menu and new ids aim at the view shown
- Modify: `assets/station/board-edit.css` — `board-crumbs` and the badge focus ring, from the mockup
- Modify: `assets/station/station.css:189-189` — the `svg text` rule no longer reaches the board's SVG
- Read: `lib/board.js` — `renderViews`, for the 9-view drill test
- Read: `tests/fixtures/design-flow.board` — the 9-view sample
- Read: `tests/station-module.js` — `page`, `stringsLeft`
- Test: `tests/board-edit-drill.test.js`

**Interfaces:**
- Consumes: the board JSON's `views` (Task 7) in Task 6's view shape; the badge's `data-badge`/`data-view` (Task 4)
- Produces: in `board-edit.js`, `pathOf(k, st) → string[]` and `viewNow(k, st) → view | null` (module-level, used by Task 9); `go(k, path)` resets the pane's zoom and selection and repaints; markup `<nav class="bd-crumbs" data-block="board-crumbs">` with `button.bd-crumb[data-bd-crumb="<index>"]`, `span.bd-here[aria-current="page"]`, `p.bd-vmeta` and `select[data-bd-jump]`; `EN` keys `bd.overview`, `bd.crumbs`, `bd.nNodes`, `bd.nLanes`, `bd.nForks`, `bd.nDetails`, `bd.enterOpen`, `bd.escBack`, `bd.jump`, `bd.jumpL`.

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/board-edit-drill.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §4 and 證明做完: the board pane opens a detail view in place
   // from its "›" badge, by click or Enter, goes back with Esc or a breadcrumb,
   // jumps from a menu, and edits the view it shows.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { page, stringsLeft } = require('./station-module.js');
   const { renderViews } = require('../lib/board.js');

   const S = { id: 'bbbbbbbb-2222-4222-8222-222222222222', boards: [{ name: 'flow', updated: 1 }] };
   const ROOT_SVG = '<svg viewBox="0 0 400 300"><g data-id="a" data-type="node"><rect class="cr-shape"/><g class="cr-badge" data-badge="a" data-view="d" tabindex="0" role="button" aria-label="Detail ›"></g></g></svg>';
   const D_SVG = '<svg viewBox="0 0 200 100"><g data-id="x" data-type="node"><rect class="cr-shape"/></g></svg>';
   const VIEWS = [
       { id: 'v', title: 'Root', dir: 'LR', nodes: 1, lanes: 0, forks: 0, details: 1, svg: ROOT_SVG, legend: null },
       { id: 'd', title: 'Detail', dir: 'TB', nodes: 1, lanes: 2, forks: 1, details: 0, svg: D_SVG, legend: null },
   ];
   const state = (editable, views) => ({ svg: (views || VIEWS)[0].svg, check: { ok: true, problems: [] }, changes: [], editable, root: (views || VIEWS)[0].id, dir: 'LR', views: views || VIEWS });

   function rig(editable, views) {
       const { M, win } = page(['board-edit.js']);
       const P = M['board-edit.js'];
       const sent = [];
       win.fetch = (url, opts) => {
           sent.push({ url, form: opts && opts.body });
           return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(state(editable, views))) });
       };
       P._seed(S.id, 'flow', state(editable, views));
       const on = {};
       P.listen({ addEventListener: (t, f) => { on[t] = f; } }, 'N1');
       const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null) };
       const view = { getAttribute: (k) => (k === 'data-bd-view' ? '' : null), querySelector: () => null, querySelectorAll: () => [],
           getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }), focus() {} };
       view.closest = (s) => (s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null);
       const badge = (to, id) => { const b = { getAttribute: (k) => (k === 'data-view' ? to : k === 'data-badge' ? id || 'a' : null) };
           b.closest = (s) => (s === '[data-badge]' ? b : s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null); return b; };
       const crumb = (i) => { const b = { getAttribute: (k) => (k === 'data-bd-crumb' ? String(i) : null) };
           b.closest = (s) => (s === '[data-bd-crumb]' ? b : s === '[data-bd]' ? pane : null); return b; };
       const jump = (value) => { const j = { value }; j.closest = (s) => (s === '[data-bd-jump]' ? j : s === '[data-bd]' ? pane : null); return j; };
       const dirSel = (value) => { const d = { value }; d.closest = (s) => (s === '[data-bd-dir]' ? d : s === '[data-bd]' ? pane : null); return d; };
       const svg = { createSVGPoint: () => ({ x: 0, y: 0, matrixTransform() { return { x: 5, y: 6 }; } }), getScreenCTM: () => ({ inverse: () => ({}) }), querySelectorAll: () => [] };
       const onSvg = { closest: (s) => (s === '[data-bd]' ? pane : s === 'svg' ? svg : null) };
       const toolBtn = (name) => { const b = { getAttribute: (k) => (k === 'data-bd-tool' ? name : null) };
           b.closest = (s) => (s === '[data-bd]' ? pane : s === '[data-bd-tool]' ? b : null); return b; };
       const key = (target, k) => on.keydown({ target, key: k, preventDefault() {} });
       return { P, on, sent, view, badge, crumb, jump, dirSel, onSvg, toolBtn, key, html: () => P.paneHtml(S) };
   }

   test('at the root: breadcrumbs, the view\'s counts, a jump menu', () => {
       const r = rig(false);
       const html = r.html();
       assert.match(html, /<nav class="bd-crumbs" data-block="board-crumbs"/);
       assert.match(html, /<span class="bd-here" aria-current="page">總覽<\/span>/);
       assert.match(html, /<b>1<\/b> 個節點/);
       assert.match(html, /<b>1<\/b> 個細節 view/);
       assert.match(html, /<select class="bd-cat" data-bd-jump=""[^>]*><option value="v" selected>總覽 · 1<\/option><option value="d">Detail · 1<\/option>/);
       assert.match(html, /data-badge="a"/);
   });

   test('a click on "›" opens its view in place, even read-only; a breadcrumb goes back', () => {
       const r = rig(false);
       r.on.click({ target: r.badge('d') });
       let html = r.html();
       assert.match(html, /data-id="x"/);
       assert.doesNotMatch(html, /data-badge="a"/);
       assert.match(html, /<button type="button" class="bd-crumb" data-bd-crumb="0">總覽<\/button>/);
       assert.match(html, /aria-current="page">Detail</);
       assert.match(html, /<b>2<\/b> 條泳道/);
       assert.match(html, /<b>1<\/b> 個分岔條/);
       r.on.click({ target: r.crumb(0) });
       assert.match(r.html(), /data-badge="a"/);
   });

   test('Enter on "›" opens; Esc on the board goes back a level', () => {
       const r = rig(false);
       r.key(r.badge('d'), 'Enter');
       assert.match(r.html(), /data-id="x"/);
       r.key(r.view, 'Escape');
       assert.match(r.html(), /data-badge="a"/);
       r.key(r.view, 'Escape');
       assert.match(r.html(), /data-badge="a"/, 'Esc at the root stays');
   });

   test('the jump menu goes to any view and back to the root', () => {
       const r = rig(false);
       r.on.change({ target: r.jump('d') });
       assert.match(r.html(), /data-id="x"/);
       r.on.change({ target: r.jump('v') });
       assert.match(r.html(), /data-badge="a"/);
   });

   test('in a detail view a new node and the direction go to that view', () => {
       const r = rig(true);
       r.on.click({ target: r.badge('d') });
       r.on.click({ target: r.toolBtn('add-node') });
       r.on.click({ target: r.onSvg });
       assert.equal(JSON.parse(r.sent[0].form.get('batch')).ops[0].rec.in, 'd');
       r.on.change({ target: r.dirSel('LR') });
       assert.deepEqual(JSON.parse(r.sent[1].form.get('batch')), { ops: [{ op: 'set', id: 'd', f: { dir: 'LR', flip: false } }] });
   });

   test('design-flow.board: every one of the nine views is reachable from the overview', async () => {
       const views = (await renderViews(fs.readFileSync(path.join(__dirname, 'fixtures', 'design-flow.board'), 'utf8'))).views;
       const r = rig(false, views);
       const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
       const reached = new Set([views[0].id]);
       for (const v of views.slice(1)) {
           const m = new RegExp('data-badge="([^"]+)" data-view="' + v.id + '"').exec(views[0].svg);
           assert.ok(m, 'a › into ' + v.id);
           r.on.click({ target: r.badge(v.id, m[1]) });
           assert.ok(r.html().includes('aria-current="page">' + esc(v.title) + '<'), v.id);
           reached.add(v.id);
           r.on.click({ target: r.crumb(0) });
       }
       assert.equal(reached.size, 9);
   });

   test('every Chinese string goes through loc() with an English entry', () => {
       assert.deepEqual(stringsLeft('board-edit.js', require('../assets/station/board-edit.js').EN), []);
   });

   test('station.css no longer sets the board\'s SVG text to 11px muted', () => {
       const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'station.css'), 'utf8');
       assert.match(css, /^:where\(:not\(\.bd-svg\)\)>svg text\{font-family:var\(--f-ui\);fill:var\(--muted\);font-size:11px\}$/m);
       assert.doesNotMatch(css, /^svg text\{/m);
   });
   ```

   Then `git add tests/board-edit-drill.test.js`.

2. Run it and watch it fail:

   ```
   node --test tests/board-edit-drill.test.js
   ```

3. Write the view path. In `assets/station/board-edit.js`, add to `EN` after the `'bd.unread'` line:

   ```js
           'bd.overview': 'Overview', 'bd.crumbs': "The board's views", 'bd.nNodes': 'nodes', 'bd.nLanes': 'lanes', 'bd.nForks': 'fork bars', 'bd.nDetails': 'detail views',
           'bd.enterOpen': 'Select › and press Enter to open', 'bd.escBack': 'Esc goes back a level', 'bd.jump': 'Jump to', 'bd.jumpL': 'Jump to another view',
   ```

   After the `var tool = 'select', …` line (same file `assets/station/board-edit.js`), add:

   ```js
       // The views each pane shows, as the path from the root: CUR[k] = [root, …, the view on screen].
       // The board JSON's `views` (lib/board.js renderViews) holds every view's drawing, so moving needs no fetch.
       var CUR = {};
       function viewsOf(st) { return st && Array.isArray(st.views) ? st.views : []; }
       function findView(st, id) { return viewsOf(st).filter(function (v) { return v.id === id; })[0] || null; }
       function pathOf(k, st) {
           var p = (CUR[k] || []).filter(function (id) { return findView(st, id); });
           return p.length ? p : [(st && st.root) || ''];
       }
       function viewNow(k, st) { var p = pathOf(k, st); return findView(st, p[p.length - 1]); }
       function go(k, path) {
           CUR[k] = path; VB[k] = null; sel = null; selBox = null; from = null; EDIT = null;
           REPAINT();
           var v = doc && doc.querySelector ? doc.querySelector('[data-bd="' + k + '"] [data-bd-view]') : null;
           if (v && v.focus) v.focus();
       }
       function detailOf(v, id) {
           var bs = v && v.querySelectorAll ? v.querySelectorAll('[data-badge]') : [];
           var b = [].filter.call(bs, function (x) { return x.getAttribute('data-badge') === id; })[0];
           return b ? b.getAttribute('data-view') : null;
       }
   ```

   `VB` and `REPAINT` are declared further down with `var`; both are hoisted, and `go` runs only from listeners, after both are set.

   In `svgOf` (same file), replace `var svg = st.svg || '';` with `var now = viewNow(k, st), svg = (now && now.svg) || st.svg || '';`. Replace `newId` with:

   File: `assets/station/board-edit.js`.

   ```js
       // ids are board-wide: look through every view's drawing, not only the one on screen
       function newId(prefix, st) {
           var all = viewsOf(st).map(function (v) { return v.svg || ''; }).join('') + (st.svg || ''), ids = all.match(/data-id="([^"]+)"/g) || [], n;
           do { n = prefix + (++seq); } while (ids.indexOf('data-id="' + n + '"') >= 0);
           return n;
       }
   ```

   Change `dirHtml(st)` (same file) to `dirHtml(st, k)` and its first line to `var v = viewNow(k, st), d = v ? v.dir : st.dir, now = DIRS.indexOf(d) >= 0 ? d : 'LR';`. In `paneHtml`, call `dirHtml(st, k)`. After `dirHtml`, add:

   File: `assets/station/board-edit.js`.

   ```js
       // board-crumbs (mockup .fankeel/build/2026-11-08-board/mockup.src.html:177-181): the path back to
       // the root, the counts of the view on screen, and a menu to jump to any view.
       function crumbsHtml(k, st) {
           var vs = viewsOf(st);
           if (!vs.length) return '';
           var p = pathOf(k, st), now = viewNow(k, st) || vs[0];
           function titleOf(id) { var v = findView(st, id); return id === st.root ? loc('bd.overview', '總覽') : v ? v.title : id; }
           var items = p.map(function (id, i) {
               return '<li>' + (i === p.length - 1 ? '<span class="bd-here" aria-current="page">' + esc(titleOf(id)) + '</span>'
                   : '<button type="button" class="bd-crumb" data-bd-crumb="' + i + '">' + esc(titleOf(id)) + '</button>') + '</li>';
           }).join('');
           var meta = [];
           if (now.id === st.root && now.title) meta.push('<span>' + esc(now.title) + '</span>');
           meta.push('<span><b>' + now.nodes + '</b> ' + esc(loc('bd.nNodes', '個節點')) + '</span>');
           if (now.lanes) meta.push('<span><b>' + now.lanes + '</b> ' + esc(loc('bd.nLanes', '條泳道')) + '</span>');
           if (now.forks) meta.push('<span><b>' + now.forks + '</b> ' + esc(loc('bd.nForks', '個分岔條')) + '</span>');
           if (now.details) meta.push('<span><b>' + now.details + '</b> ' + esc(loc('bd.nDetails', '個細節 view')) + '</span>');
           meta.push('<span>' + esc(p.length > 1 ? loc('bd.escBack', 'Esc 回上一層') : loc('bd.enterOpen', '選 › 按 Enter 打開')) + '</span>');
           var jump = vs.length < 2 ? '' : '<label class="bd-jump">' + esc(loc('bd.jump', '跳到')) + '<select class="bd-cat" data-bd-jump="" aria-label="' + esc(loc('bd.jumpL', '跳到另一個 view')) + '">'
               + vs.map(function (v) { return '<option value="' + esc(v.id) + '"' + (v.id === now.id ? ' selected' : '') + '>' + esc(titleOf(v.id) + ' · ' + v.nodes) + '</option>'; }).join('')
               + '</select></label>';
           return '<nav class="bd-crumbs" data-block="board-crumbs" aria-label="' + esc(loc('bd.crumbs', '白板的 view')) + '"><ol>' + items + '</ol><p class="bd-vmeta">'
               + meta.join('<span class="sep" aria-hidden="true">·</span>') + '</p>' + jump + '</nav>';
       }
   ```

   In `paneHtml` (same file `assets/station/board-edit.js`), insert `+ crumbsHtml(k, st)` right after the `(ERR[k] ? … : '')` term, before the `'<div class="bd-svg bd-view"'` string. In `post`, after `if (j.svg == null && CACHE[k]) j.svg = CACHE[k].svg;` add `if (j.views == null && CACHE[k]) j.views = CACHE[k].views;`.

4. Write the listeners. In `listen` (same file), add above `viewKey`:

   ```js
           // Enter on a "›" badge, or on the board with a node that has one selected, opens that view; Esc goes back a level.
           function drillKey(e, k) {
               var st = CACHE[k] || {}, v = viewOf(e.target), b = e.target && e.target.closest ? e.target.closest('[data-badge]') : null, to = null;
               if (!v) return false;
               if (e.key === 'Enter') {
                   if (b) to = b.getAttribute('data-view');
                   else if (e.target === v && sel && selK === k) to = detailOf(v, sel);
                   if (!to) return false;
                   go(k, pathOf(k, st).concat([to]));
               } else if (e.key === 'Escape' && pathOf(k, st).length > 1) go(k, pathOf(k, st).slice(0, -1));
               else return false;
               if (e.preventDefault) e.preventDefault();
               return true;
           }
   ```

   In the `click` listener, right after `var k = key(p[0], p[1]), st = CACHE[k] || {};`, add:

   File: `assets/station/board-edit.js`.

   ```js
               var crumb = t.closest('[data-bd-crumb]');
               if (crumb) { go(k, pathOf(k, st).slice(0, Number(crumb.getAttribute('data-bd-crumb')) + 1)); return; }
               // the "›" badge opens its view in every tool, read-only too
               var badge = t.closest('[data-badge]');
               if (badge && badge.getAttribute('data-view')) { go(k, pathOf(k, st).concat([badge.getAttribute('data-view')])); return; }
               var here = (viewNow(k, st) || {}).id || st.root || '';
   ```

   and in the same listener change both `view: st.root || ''` (the add-node and add-edge calls) to `view: here`. In the `change` listener, replace the direction branch's `if (dst.editable && dst.root && d !== dst.dir) edit(dp, nonce, 'dir', { id: dst.root, dir: d }, …);` with:

   File: `assets/station/board-edit.js`.

   ```js
                   var dk = key(dp[0], dp[1]), dv = viewNow(dk, dst), vid = dv ? dv.id : dst.root, vdir = dv ? dv.dir : dst.dir;
                   if (dst.editable && vid && d !== vdir) edit(dp, nonce, 'dir', { id: vid, dir: d }, loc('bd.tDir', '排版改成{d}', { d: dirName(d) }));
   ```

   and add as the listener's first branch:

   File: `assets/station/board-edit.js`.

   ```js
               var jsel = e.target && e.target.closest ? e.target.closest('[data-bd-jump]') : null, jp = jsel ? paneOf(jsel) : null;
               if (jsel && jp) {
                   var jk = key(jp[0], jp[1]), jst = CACHE[jk] || {}, to = String(jsel.value || '');
                   go(jk, to === jst.root ? [to] : [jst.root, to]);
                   return;
               }
   ```

   In the `keydown` listener, before `if (vp && viewKey(e, key(vp[0], vp[1]))) return;`, add `if (vp && !EDIT && drillKey(e, key(vp[0], vp[1]))) return;`.

5. Write the styles. In `assets/station/station.css:189`, replace `svg text{font-family:var(--f-ui);fill:var(--muted);font-size:11px}` with (`:where` keeps the specificity of `svg text`, so `.ovsvg text` and `.qsvg text` in days-page.css still win):

   ```css
   :where(:not(.bd-svg))>svg text{font-family:var(--f-ui);fill:var(--muted);font-size:11px}
   ```

   Append to `assets/station/board-edit.css` (from `.fankeel/build/2026-11-08-board/mockup.src.html:24-29, :67-88`, and its review list's shared focus ring):

   ```css
   /* design 2026-11-08 §4: breadcrumbs, the view's counts and the jump menu above the canvas
      (mockup .fankeel/build/2026-11-08-board/mockup.html, data-block="board-crumbs") */
   .bd-crumbs{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;min-height:52px;box-sizing:border-box;padding:8px 16px;border-bottom:1px solid var(--rule);background:var(--panel)}
   .bd-crumbs ol{display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin:0;padding:0;list-style:none;min-width:0}
   .bd-crumbs li{display:inline-flex;align-items:center;min-width:0}
   .bd-crumbs li+li::before{content:"›";display:inline-block;padding-inline:4px;font-size:16px;color:var(--muted)}
   [dir="rtl"] .bd-crumbs li+li::before{transform:scaleX(-1)}
   .bd-crumb{position:relative;display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 8px;border:0;border-radius:6px;background:transparent;font:600 14px var(--f-ui);color:var(--keel);cursor:pointer;touch-action:manipulation;user-select:none;transition:background-color .16s ease-out}
   .bd-crumb::after{content:"";position:absolute;inset:-4px}
   .bd-crumb:active{background:var(--keel-tint)}
   .bd-here{padding:0 8px;font:700 15px/1.4 var(--f-ui);color:var(--ink);overflow-wrap:anywhere}
   .bd-vmeta{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:0;min-width:0;font-size:13px;line-height:1.5;color:var(--muted)}
   .bd-vmeta b{font-weight:700;color:var(--ink2);font-variant-numeric:tabular-nums}
   .bd-vmeta .sep{color:var(--muted)}
   .bd-jump{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin-block:-4px;margin-inline-start:auto;font-size:13px;color:var(--muted);cursor:pointer}
   .bd-jump .bd-cat{height:36px;min-width:0;max-width:100%;font-size:13px}
   @media (hover:hover) and (pointer:fine){.bd-crumb:hover{background:var(--inset)}}
   .bd-crumb:focus-visible,.bd-tool:focus-visible,.bd-zb:focus-visible,.bd-pct:focus-visible,.bd-cat:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
   /* the "›" badge is a control: a ring when it has the focus */
   .bd-view .cr-badge{cursor:pointer;outline:none}
   .bd-view .cr-badge:focus-visible .cr-badge-hit{stroke:var(--keel);stroke-width:2.5}
   @media (max-width:640px){.bd-crumbs{padding:8px}.bd-jump{margin-inline-start:0;width:100%}.bd-jump .bd-cat{flex:1}}
   @media (prefers-reduced-motion:reduce){.bd-crumb{transition:none}}
   ```

6. Run it and watch it pass, then the pane's own test:

   ```
   node --test tests/board-edit-drill.test.js
   node --test tests/board-edit-client.test.js
   ```

7. Commit: `git add assets/station/board-edit.js assets/station/board-edit.css assets/station/station.css tests/board-edit-drill.test.js` and `git commit -m "feat: board pane opens detail views in place with breadcrumbs"`.

## Task 9: board pane — the HTML legend and lane headings that stick to the canvas edge

**Files:**
- Modify: `assets/station/board-edit.js` — `board-legend` under the canvas from the view's `legend`; lane heads shifted to the canvas edge on every pan, zoom and repaint
- Modify: `assets/station/board-edit.css` — `board-legend` and its marks, from the mockup
- Read: `lib/board.js` — `renderViews`, for the real lane-head markup
- Read: `tests/fixtures/lanes-fork.board` — the lanes fixture
- Read: `tests/fixtures/design-flow.board` — the 9-view sample
- Read: `tests/station-module.js` — `page`, `stringsLeft`
- Test: `tests/board-edit-legend.test.js`

**Interfaces:**
- Consumes: `pathOf`, `viewNow`, `go`, `select[data-bd-jump]` (Task 8); each view's `legend` — `{ rows: [{ id, name, def, color, tint, glyph, n }], uncategorized, forks, nodes }` (Task 5, through Task 6); the lane head markup `<g class="cr-lane-head" data-lane-head="…" data-stick="x|y" data-at="…" data-max="…">` (Task 4)
- Produces: markup `<div class="bd-legend" data-block="board-legend">` with one `li[data-cat]` per category (and `li[data-cat=""]` for the uncategorised when any) and five `li[data-mark]` (`solid`, `dash`, `badge`, `lane`, `fork`, the last carrying the fork count in `.lg-n`); `api._stick(svg, vb) → svg` and `api._stickHeads(svgEl, vb)`; `EN` keys `bd.lgCats`, `bd.lgScope`, `bd.lgMarks`, `bd.lgNone`, `bd.lgNoneD`, `bd.lgSolid`, `bd.lgSolidD`, `bd.lgDash`, `bd.lgDashD`, `bd.lgBadge`, `bd.lgBadgeD`, `bd.lgLane`, `bd.lgLaneD`, `bd.lgFork`, `bd.lgForkD`.

**Dispatch:** implementer, opus

1. Write the failing test. Create `tests/board-edit-legend.test.js`:

   ```js
   'use strict';
   // design 2026-11-08 §6, §7 and 證明做完: the legend is an HTML strip under the
   // canvas whose counts add up to the view's nodes, and lane headings stay at
   // the canvas edge while the board pans (LR the left edge, TB the top).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { page, stringsLeft } = require('./station-module.js');
   const { renderViews } = require('../lib/board.js');

   const S = { id: 'dddddddd-4444-4444-8444-444444444444', boards: [{ name: 'flow', updated: 1 }] };
   const fixture = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');

   function rig(views) {
       const { M } = page(['board-edit.js']);
       const P = M['board-edit.js'];
       P._seed(S.id, 'flow', { svg: views[0].svg, check: { ok: true, problems: [] }, changes: [], editable: false, root: views[0].id, dir: views[0].dir, views });
       const on = {};
       P.listen({ addEventListener: (t, f) => { on[t] = f; } }, 'N1');
       const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null) };
       const jump = (value) => { const j = { value }; j.closest = (s) => (s === '[data-bd-jump]' ? j : s === '[data-bd]' ? pane : null); return j; };
       return { P, on, pane, jump, html: () => P.paneHtml(S) };
   }

   // The legend's numbers: each category, the uncategorised, and the fork bars.
   function counted(html) {
       const legend = /<div class="bd-legend" data-block="board-legend">([\s\S]*?)<\/div><\/div>/.exec(html)[1];
       const n = (re) => [...legend.matchAll(re)].reduce((s, m) => s + Number(m[1]), 0);
       return n(/<li data-cat="[^"]*"[^>]*>(?:(?!<\/li>).)*?<span class="lg-n">(\d+)<\/span>/g) + n(/<li data-mark="fork">(?:(?!<\/li>).)*?<span class="lg-n">(\d+)<\/span>/g);
   }

   test('every view of the sample: the legend adds up to its nodes, with the five marks', async () => {
       const views = (await renderViews(fixture('design-flow.board'))).views;
       const r = rig(views);
       for (const v of views) {
           r.on.change({ target: r.jump(v.id) });
           const html = r.html();
           assert.match(html, /data-block="board-legend"/, v.id);
           assert.equal(counted(html), v.nodes, v.id);
           for (const m of ['solid', 'dash', 'badge', 'lane', 'fork']) assert.match(html, new RegExp('<li data-mark="' + m + '">'), v.id + ' ' + m);
           assert.ok(html.indexOf('data-block="board-legend"') > html.indexOf('data-block="board"'), 'under the canvas');
       }
   });

   test('the lanes fixture: seven categories, two fork bars, every count in its row', async () => {
       const views = (await renderViews(fixture('lanes-fork.board'))).views;
       const html = rig(views).html();
       assert.equal((html.match(/<li data-cat="[a-z]+"/g) || []).length, 7);
       assert.match(html, /<li data-cat="external"><span class="lg-chip"[^>]*>.*?<span class="lg-n">3<\/span>/);
       assert.match(html, /<li data-mark="fork">.*?<span class="lg-n">2<\/span>/);
       assert.equal(counted(html), 9);
   });

   test('a lane heading in the drawn SVG is moved to the edge the view has panned past, no further than its band', async () => {
       const svg = (await renderViews(fixture('lanes-fork.board'))).views[0].svg;
       const P = rig([{ id: 'v', svg, nodes: 0, legend: null }]).P;
       const m = /<g class="cr-lane-head" data-lane-head="user" data-stick="y" data-at="(-?[\d.]+)" data-max="([\d.]+)"/.exec(svg);
       assert.ok(m, 'TB lane heads stick along y');
       const at = Number(m[1]), max = Number(m[2]);
       assert.match(P._stick(svg, { x: 0, y: at + 50, w: 400, h: 300, s: 1 }), new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' transform="translate\\(0 50\\)"'));
       assert.match(P._stick(svg, { x: 0, y: at + 1e6, w: 400, h: 300, s: 1 }), new RegExp('transform="translate\\(0 ' + max + '\\)"'));
       assert.doesNotMatch(P._stick(svg, { x: 0, y: at - 10, w: 400, h: 300, s: 1 }), /cr-lane-head[^>]*transform=/);
       assert.equal(P._stick(svg, null), svg, 'a fitted view moves nothing');
   });

   test('an LR heading moves along x; a pan on the live board moves the heading with it', () => {
       const { M } = page(['board-edit.js']);
       const P = M['board-edit.js'];
       const head = { attrs: { 'data-stick': 'x', 'data-at': '10', 'data-max': '500' }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
       const svgEl = { querySelectorAll: (s) => (s === '[data-lane-head]' ? [head] : []) };
       P._stickHeads(svgEl, { x: 30, y: 0, w: 400, h: 300, s: 1 });
       assert.equal(head.attrs.transform, 'translate(20 0)');
       P._stickHeads(svgEl, { x: 0, y: 0, w: 400, h: 300, s: 1 });
       assert.equal(head.attrs.transform, undefined);

       // ArrowDown pans the focused board by 40 units at 100%; the TB heading follows.
       const yHead = { attrs: { 'data-stick': 'y', 'data-at': '0', 'data-max': '500' }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
       P._seed(S.id, 'flow', { svg: '<svg viewBox="0 0 400 300"></svg>', check: { ok: true, problems: [] }, changes: [], editable: false, root: 'v' });
       const on = {};
       P.listen({ addEventListener: (t, f) => { on[t] = f; } }, 'N1');
       const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null) };
       const live = { getAttribute: (k) => (k === 'viewBox' ? '0 0 400 300' : null), setAttribute() {}, querySelectorAll: (s) => (s === '[data-lane-head]' ? [yHead] : []) };
       const view = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }), classList: { add() {}, remove() {} },
           querySelector: (s) => (s === 'svg' ? live : null), getAttribute: (k) => (k === 'data-bd-view' ? '' : null), focus() {} };
       view.closest = (s) => (s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null);
       on.keydown({ target: view, key: 'ArrowDown', preventDefault() {} });
       assert.equal(yHead.attrs.transform, 'translate(0 40)');
   });

   test('every Chinese string goes through loc() with an English entry', () => {
       assert.deepEqual(stringsLeft('board-edit.js', require('../assets/station/board-edit.js').EN), []);
   });
   ```

   Then `git add tests/board-edit-legend.test.js`.

2. Run it and watch it fail:

   ```
   node --test tests/board-edit-legend.test.js
   ```

3. Write the legend. In `assets/station/board-edit.js`, add to `EN` after the `'bd.jumpL'` entry:

   ```js
           'bd.lgCats': 'Categories', 'bd.lgScope': 'This view · {n} nodes', 'bd.lgMarks': 'Lines and marks', 'bd.lgNone': 'No category', 'bd.lgNoneD': 'Nodes with no fk: category',
           'bd.lgSolid': 'Solid line', 'bd.lgSolidD': 'On to the next step', 'bd.lgDash': 'Dashed line', 'bd.lgDashD': 'A loop back, or a path that skips ahead',
           'bd.lgBadge': '› mark', 'bd.lgBadgeD': 'This node has a detail view: click it, or select it and press Enter',
           'bd.lgLane': 'Lane', 'bd.lgLaneD': 'The nodes in one lane are done by one role',
           'bd.lgFork': 'Fork / join', 'bd.lgForkD': 'One in and many out, or many in and one out; the branches between run at once',
   ```

   After `crumbsHtml` (same file `assets/station/board-edit.js`), add (the mark drawings are the approved mockup's):

   ```js
       // board-legend (design 2026-11-08 §7): the view's categories, each with its sentence and count,
       // then what each line and mark means. The counts plus the fork bars add up to the view's nodes.
       var MARKS = [
           ['solid', '<path d="M4 12h20" stroke="var(--lg-edge)" stroke-width="1.5"/><path d="M28 12l-6 3.5v-7z" fill="var(--lg-edge)"/>'],
           ['dash', '<path d="M4 12h20" stroke="var(--lg-edge)" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M28 12l-6 3.5v-7z" fill="var(--lg-edge)"/>'],
           ['badge', '<circle cx="16" cy="12" r="8" fill="var(--lg-badge)"/><path d="M14.4 8.4l3.6 3.6-3.6 3.6" fill="none" stroke="#fbfcfc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'],
           ['lane', '<rect x="2" y="2" width="14" height="20" fill="var(--lg-lane)"/><rect x="16" y="2" width="14" height="20" fill="var(--lg-lane2)"/><path d="M16 2v20" stroke="var(--lg-rule)"/>'],
           ['fork', '<rect x="4" y="5" width="24" height="3" rx="1.5" fill="var(--lg-bar)"/><path d="M8 8v10M16 8v10M24 8v10" stroke="var(--lg-edge)" stroke-width="1.5"/>'],
       ];
       function markText(m) {
           if (m === 'solid') return [loc('bd.lgSolid', '實線'), loc('bd.lgSolidD', '往下一步')];
           if (m === 'dash') return [loc('bd.lgDash', '虛線'), loc('bd.lgDashD', '回頭重做，或跳過一段的路')];
           if (m === 'badge') return [loc('bd.lgBadge', '› 標記'), loc('bd.lgBadgeD', '這個節點有細節 view；點它，或選取後按 Enter')];
           if (m === 'lane') return [loc('bd.lgLane', '泳道'), loc('bd.lgLaneD', '同一條泳道的節點由同一個角色做')];
           return [loc('bd.lgFork', '分岔 / 匯合'), loc('bd.lgForkD', '一進多出、多進一出；中間的分支同時跑')];
       }
       function legendHtml(k, st) {
           var v = viewNow(k, st), lg = v && v.legend;
           if (!lg || !Array.isArray(lg.rows)) return '';
           // r.glyph is lib/board-look.js's own constant, not text from the board
           var cats = lg.rows.map(function (r) {
               return '<li data-cat="' + esc(r.id) + '"' + (r.n ? '' : ' class="zero"') + '><span class="lg-chip" style="--c:' + esc(r.color) + ';--t:' + esc(r.tint) + '" aria-hidden="true"><svg viewBox="0 0 24 24">' + (r.glyph || '') + '</svg></span>'
                   + '<span class="lg-name">' + esc(r.name) + '<code>fk:' + esc(r.id) + '</code></span><span class="lg-n">' + Number(r.n || 0) + '</span><p class="lg-d">' + esc(r.def || '') + '</p></li>';
           }).join('');
           if (lg.uncategorized) cats += '<li data-cat=""><span class="lg-chip" style="--c:var(--rule2);--t:var(--panel)" aria-hidden="true"></span><span class="lg-name">' + esc(loc('bd.lgNone', '未分類'))
               + '</span><span class="lg-n">' + Number(lg.uncategorized) + '</span><p class="lg-d">' + esc(loc('bd.lgNoneD', '沒寫 fk: 類別的節點')) + '</p></li>';
           var marks = MARKS.map(function (m) {
               var t = markText(m[0]);
               return '<li data-mark="' + m[0] + '"><svg class="lg-mk" viewBox="0 0 32 24" aria-hidden="true">' + m[1] + '</svg><span class="lg-name">' + esc(t[0]) + '</span><span class="lg-n">'
                   + (m[0] === 'fork' ? Number(lg.forks || 0) : '') + '</span><p class="lg-d">' + esc(t[1]) + '</p></li>';
           }).join('');
           return '<div class="bd-legend" data-block="board-legend"><div><h3>' + esc(loc('bd.lgCats', '類別')) + '<span>' + esc(loc('bd.lgScope', '這個 view · {n} 個節點', { n: v.nodes })) + '</span></h3><ul class="lg-list">' + cats + '</ul></div>'
               + '<div><h3>' + esc(loc('bd.lgMarks', '線與記號')) + '</h3><ul class="lg-list">' + marks + '</ul></div></div>';
       }
   ```

   In `paneHtml` (same file), change `+ svgOf(k, st) + zoom + '</div>' + checkHtml(st.check)` to `+ svgOf(k, st) + zoom + '</div>' + legendHtml(k, st) + checkHtml(st.check)`.

4. Write the sticky headings. After `withView` (same file `assets/station/board-edit.js`), add:

   ```js
       // Lane headings keep to the canvas edge while the board pans (design 2026-11-08 §6): data-stick="x"
       // (LR) to the left edge, "y" (TB) to the top, never past the end of their band (data-max).
       function headShift(stick, at, max, vb) { return vb ? Math.min(max, Math.max(0, (stick === 'x' ? vb.x : vb.y) - at)) : 0; }
       function shiftOf(stick, d) { return stick === 'x' ? 'translate(' + d + ' 0)' : 'translate(0 ' + d + ')'; }
       function stickString(svg, vb) {
           if (!vb) return svg;
           return svg.replace(/<g class="cr-lane-head" data-lane-head="[^"]*" data-stick="([xy])" data-at="(-?[\d.]+)" data-max="([\d.]+)"/g, function (m, s, at, max) {
               var d = headShift(s, Number(at), Number(max), vb);
               return d ? m + ' transform="' + shiftOf(s, d) + '"' : m;
           });
       }
       function stickHeads(svg, vb) {
           if (!svg || !svg.querySelectorAll) return;
           [].forEach.call(svg.querySelectorAll('[data-lane-head]'), function (h) {
               var s = h.getAttribute('data-stick'), d = headShift(s, Number(h.getAttribute('data-at')), Number(h.getAttribute('data-max')), vb);
               if (d) h.setAttribute('transform', shiftOf(s, d)); else h.removeAttribute('transform');
           });
       }
   ```

   In `svgOf`, change `svg = withView(svg, VB[k]);` to `svg = stickString(withView(svg, VB[k]), VB[k]);`. In `listen`'s `show`, after the `if (vb) { svg.setAttribute('viewBox', …); … }` line, add `stickHeads(svg, vb);`. In `api`, add `_stick: stickString, _stickHeads: stickHeads`.

5. Write the styles. Append to `assets/station/board-edit.css` (from `.fankeel/build/2026-11-08-board/mockup.src.html:16-19, :129-142, :148, :157`):

   ```css
   /* design 2026-11-08 §7: the legend, an HTML strip under the canvas (data-block="board-legend") */
   :root{--lg-edge:#5b6461;--lg-badge:#015f98;--lg-bar:#3a4454;--lg-paper:#fbfcfc;--lg-lane:#eef1f4;--lg-lane2:#e6eaef;--lg-rule:#cbd2da}
   .bd-legend{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:16px 32px;padding:16px;border-top:1px solid var(--rule);background:var(--panel)}
   .bd-legend>*{min-width:0}
   .bd-legend h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;margin:0 0 8px;font-size:13px;font-weight:700;color:var(--ink)}
   .bd-legend h3 span{font-size:12px;font-weight:400;color:var(--muted)}
   .lg-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:8px 24px}
   .lg-list li{display:grid;grid-template-columns:32px minmax(0,1fr) auto;column-gap:8px;align-items:center;min-width:0}
   .lg-chip{grid-row:span 2;align-self:start;display:grid;place-items:center;width:32px;height:24px;border-radius:6px;background:var(--t);box-shadow:inset 0 0 0 1.5px var(--c);color:var(--c);flex-shrink:0}
   .lg-chip svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
   .lg-mk{grid-row:span 2;align-self:start;display:block;width:32px;height:24px;border-radius:6px;background:var(--lg-paper);box-shadow:inset 0 0 0 1px var(--lg-rule)}
   .lg-name{font-size:13px;font-weight:700;line-height:1.5;color:var(--ink);overflow-wrap:anywhere}
   .lg-name code{margin-inline-start:4px;font:12px var(--f-mono);font-weight:400;color:var(--muted)}
   .lg-n{font:700 13px var(--f-ui);color:var(--ink);font-variant-numeric:tabular-nums;text-align:end}
   .lg-d{grid-column:2/-1;margin:0;font-size:13px;line-height:1.6;color:var(--muted)}
   .lg-list li.zero .lg-n{font-weight:400;color:var(--muted)}
   @media (max-width:900px){.bd-legend{grid-template-columns:minmax(0,1fr)}}
   @media (max-width:640px){.bd-legend{padding:16px 8px}}
   ```

6. Run it and watch it pass, then the pane's other tests:

   ```
   node --test tests/board-edit-legend.test.js
   node --test tests/board-edit-drill.test.js tests/board-edit-client.test.js
   ```

7. Commit: `git add assets/station/board-edit.js assets/station/board-edit.css tests/board-edit-legend.test.js` and `git commit -m "feat: board pane legend strip and sticky lane headings"`.

## Coverage

| promise | task |
|---|---|
| `assets/station/board-edit.js` 接上 `›` badge：點擊或焦點在節點上按 Enter，就地打開該 detail view；Esc 回上一層。 | Task 8 (Task 4 makes the badge focusable and names its view) |
| 畫布上方的麵包屑 `總覽 › <view>` 可點回任一層，旁邊列出目前 view 的 node、lane、fork 數；一個「跳到」選單可到任一 view。 | Task 8 (counts from Task 6, carried by Task 7) |
| `station.css:189` 對所有 `svg text` 的 11px 淡色覆寫不再套到 board 的 SVG。 | Task 8 |
| node 可帶 `"to":["b","c"]`；讀檔時展開成 edge，id 自動產生；有 label、dash 等屬性的 edge 仍寫成獨立 record。 | Task 1 (edits on them: Task 2) |
| 寫檔保留作者的順序，不再按 id 排序；layout 平手時依檔案順序而非 id（`lib/chartroom/core/format.js:123-141`、`geometry/layout.js:218`）。 | Task 1 (write), Task 3 (layout ties) |
| 讀後寫仍逐位元組相同（Chartroom 設計的往返要求）。 | Task 1 (read/write), Task 2 (after an edit and its undo) |
| `edge` 的預設 `"arrow":"end"` 不必寫。 | Task 1 (no arrow added on write), Task 4 (drawn with an arrow), Task 2 (README) |
| node 新欄位 `lane`：同 lane 的 node 排在同一條帶狀區（LR 是橫帶、TB 是直欄），帶有標題。 | Task 3 (bands), Task 4 (drawn with a heading) |
| 新 `shape:"fork"`：細橫條，一進多出為分叉、多進一出為匯合；兩條橫條之間的分支排在同一層。 | Task 3 (layer and bar), Task 4 (drawn) |
| `scripts/board.js check` 檢查 `lane` 為字串、fork 至少一進一出。 | Task 6 (`lane` through Task 1's field type) |
| 泳道標題固定在畫布邊緣（LR 貼左緣、TB 貼上緣），平移時不捲走。 | Task 9 (Task 4 emits `data-stick`/`data-at`/`data-max`) |
| `lib/board-look.js` 加 `fk:step`（某人或某物執行的一步）與 `fk:gate`（等人決定的關卡），與既有五類並列。 | Task 5 |
| 圖例改成畫布下方的 HTML 條：每類一句定義與數量，另列實線、虛線（回圈）、`›`（有 detail）、泳道、分叉條的意思。 | Task 9 (data from Task 5 and Task 6) |
| `lib/chartroom/README.md` 改寫：這份比 `F:/ymlab/Latex/production/Chartroom`（77bef70）新，是現行來源；第 5、6 節的改動直接在這裡做。 | Task 2 |
| 補回 upstream 記一筆 TODO，不在本輪做。 | struck — the TODO entry is group D's (index row `D docs and TODO`); this group only says in the README that the port-back is a TODO of its own |
| 一份帶 `"to"` 與 `lane`、`fork` 的 board：`board.js check` 結束碼 0；讀後寫逐位元組相同；同 lane 的 node 落在同一帶；fork 後的分支同層。 | Task 6 |
| board-edit 在 `design-flow.board` 上可從總覽下鑽到 9 個 view 中的任一個（今日 1 個）。 | Task 8 |
| 產物自檢：圖例的各類數量相加等於該 view 的 node 數。 | Task 6 (data), Task 9 (the drawn legend) |
| `lib/handoff.js` `formatProblems` 要求題幹在 `This -> Next \| project : task` 之後帶 `，<決定>？`；沒有決定句的新 gate 被拒（今日 151/214 沒有）。 | not this group — group A, [2026-11-08-patrol2-a-gate.md](2026-11-08-patrol2-a-gate.md) |
| station gate 頁把前綴拆成一列小字 meta（`Audit → Land · project · task`），決定句是 h2；舊紀錄沒有決定句時，h2 退回 task 標題。 | not this group — group A |
| `lib/stages.js` ALWAYS 的 prose 規則同步寫出決定句的要求。 | not this group — group A |
| 每個選項的 description 不超過 100 字（CJK 計一字）；`formatProblems` 拒絕超過的新 gate（今日 p50 99、p90 156、max 232）。 | not this group — group A |
| 說明分兩層：第一個 `；` 或 `。` 之前是選了的後果，正文色；其餘淡色、超過約 60 字時收在「細節」後面。 | not this group — group A |
| 選項一原本塞的檔案清單移到報告正文，gate 頁在報告欄顯示。 | not this group — group A |
| `assets/station/gate-frame.js` 畫出 `questions` 的每一題（今日只畫 `questions[0]`，14 題從未顯示），每題標 `n / N`、已答 / 還沒答。 | not this group — group A |
| multiSelect 題用勾選框。 | not this group — group A |
| 整個 gate 只有一顆 `gate-send`；每題都答了才可按，未答的題在失敗送出時被標出；自由回答併入同一顆送出鈕。 | not this group — group A |
| 手機 `#gate-card`（`assets/station/mobile.js`、`mobile.css`）用同一套層次。 | not this group — group A |
| gate 頁改成單欄：gate 在上、報告在下全寬，讓報告裡的 Mermaid 與 board 拿到整個寬度；長報告時有一條固定列讓決定隨時可回到。 | not this group — group A |
| gate-frame 以 `task-20261107T032623/survey.md` 的 4 題 gate 為 fixture，畫出 4 張題卡（今日 1 張）。 | not this group — group A |
| `formatProblem` 對沒有決定句的題幹、101 字的說明報錯（今日放行）。 | not this group — group A |
| mockup `board-source` (the view's source before and after the short form) | struck — a design-time comparison with nothing to compare once built; the short form is proved on the real sample by Task 1 and Task 2 |
