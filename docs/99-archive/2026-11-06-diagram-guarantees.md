---
status: current
last_verified: 2026-11-06
---

# 自有圖引擎 Phase 1：量測、換行、不重疊驗證 Implementation Plan

**Goal:** `.board` 畫圖前先把長標籤換行並用保守字表量字，畫完以 I1–I6 檢查，`checkBoard` 把違反回報成 warn，真 Chrome 能量出 SVG 內字框溢出與節點互疊。
**Architecture:** 新增 CJS 的 `lib/diagram/{measure,wrap,verify}.js`，包在 vendored `lib/chartroom/geometry/scene.js` 外：`wrapDoc` → `scene(doc, view, measure)` → `fitBounds` → `verifyScene`。`lib/board.js` 的 `renderBoard`、`checkBoard` 改走這條路；`lib/layout.js` 的 in-page `collect` 多收 `g[data-type="node"]` 的形狀與字框，`classify` 只在頁面有畫好的板時多出 `svgText`、`svgOverlap` 兩欄。vendored 檔不改。
**Tech Stack:** Node >= 22.13（`package.json` engines）、`node:test`、零 dependency；`lib/` 是 CJS（`'use strict'`、4 空格縮排），vendored `lib/chartroom/` 是 ESM、由 `lib/board.js` 動態 import。
**Spec:** [../../../.fankeel/build/task-20261105T165851/design.md](../../../.fankeel/build/task-20261105T165851/design.md)

## Global Constraints

- 不改 `lib/chartroom/**`（`lib/chartroom/README.md:9`「Do not edit these files」）。
- 不改 `assets/station/diagram.js`、`assets/station/diagram.css`（隔壁 session task-20261105T145652 正在改）。
- 不加 dependency（`package.json` 無 `dependencies`；`docs/03-decisions/2026-10-24-station-vanilla-modules.md`）。
- vendored 常數照抄，不重新定義意義：`FONT_SIZE = 14`、`LINE_HEIGHT = 1.4`、`ICON_ROOM = 32`、`BADGE_ROOM = 34`（`lib/chartroom/geometry/measure.js:4-15`）；nodeSize 的寬度內距 24、高度內距 16、有 detail 時寬度內距 `2 * BADGE_ROOM`（同檔 `:46-47`）；frame 標題列 `HEAD = 24`、`ROW_GAP = 24`、frame 內 `GAP = 24`（`lib/chartroom/geometry/layout.js:9-12`）；連線標籤底框 `{ w: t.w + 16, h: Math.max(22, t.h + 5) }`（`lib/chartroom/geometry/shapes.js:192-195`）。
- `scene()` 的 items 是絕對座標；`.board` 裡子節點的 x/y 相對父 frame（`lib/chartroom/geometry/layout.js:30`）；frame 必須寫 w、h（`lib/chartroom/core/validate.js:24`）。
- 已擺放的子節點伸出 frame 不會撐大 frame（`lib/chartroom/geometry/layout.js:45`），I2 只能由 verify 抓。
- `checkBoard` 的幾何問題一律 `level: 'warn'`：`scripts/station.js:879` 以它決定收不收編輯，Phase 1 不擋寫入。
- `lib/layout.js` 既有的 `classify` 輸出鍵 `{overflow, clipped, overlap, largest, firstScreen}` 在 `tests/render-layout.test.js` 以 `deepEqual` 斷言，沒有畫好的板時不得多出鍵。
- 測試命名 `tests/<name>.test.js`，用 `node:test` 與 `node:assert/strict`；需要瀏覽器的測試以 `findBrowser()` 決定 skip、標題結尾 `@slow`（`tests/render-layout.test.js:51`）。

## Risks

- `tests/fixtures/levelmark.board` 是手擺的板（全部 pinned），在真 Chrome 可能真的有字超框或節點相交 — Task 4 — 先單獨跑 levelmark 一次看 `svgText`／`svgOverlap`；若非空，期望值改成實測值並在決定頁記一行，不改 fixture。
- 新字表讓自動排版的節點變寬，既有測試若寫死尺寸會紅 — Task 3 — 先跑 `node --test tests/board*.test.js tests/station-board*.test.js tests/judge-page.test.js tests/weekly-modules.test.js` 看基準；design 已 grep 過，未見寫死 SVG 尺寸。
- 真字型比字表寬（粗體標題 600） — Task 4 — 真 Chrome 測試就是這個風險的檢查；若 `long-label` 的 `svgText` 非空，調高 `lib/diagram/measure.js` 的係數而不是放寬測試。

## Task 1: 保守字表與長標籤換行

**Files:**
- Modify: `lib/diagram/measure.js` — 新檔：`measure`、`lineWidth`
- Modify: `lib/diagram/wrap.js` — 新檔：`wrapLine`、`wrapDoc`
- Read: `lib/chartroom/geometry/measure.js` — `approxMeasure` 的介面與 CJK 範圍
- Test: `tests/diagram-wrap.test.js`

**Interfaces:**
- Consumes: none
- Produces: `measure(text: string, fontSize = 14) → { w: number, h: number }`；`lineWidth(line: string, fontSize = 14) → number`；`FONT_SIZE = 14`；`LINE_HEIGHT = 1.4`；`MAX = 240`；`wrapLine(line: string, max: number, size = 14) → string[]`；`wrapDoc(doc: {header, recs, unknown}, max = 240) → doc`（新物件，不改輸入）

**Dispatch:** implementer, opus — 計畫附完整程式碼，照抄加測試；opus 是 architectural 的下限。

1. Write the failing test. In `tests/diagram-wrap.test.js`:

```js
'use strict';
// lib/diagram/measure.js and wrap.js: a conservative per-class text width, and
// node labels broken into lines no wider than 240px before scene() sizes them
// (docs/90-agent/plans/2026-11-06-diagram-guarantees.md Task 1).
const test = require('node:test');
const assert = require('node:assert/strict');
const { measure, lineWidth } = require('../lib/diagram/measure.js');
const { wrapLine, wrapDoc, MAX } = require('../lib/diagram/wrap.js');

test('measure: CJK is 1em, lines stack at 1.4, the widest line wins', () => {
    assert.deepEqual(measure('中'), { w: 14, h: 14 * 1.4 });
    const two = measure('ab\n中文字');
    assert.equal(two.w, 42);
    assert.equal(two.h, 2 * 14 * 1.4);
});

test('measure: wide Latin letters count wider than narrow ones, and at least the 0.6em estimate for capitals', () => {
    assert.ok(lineWidth('WWW') > lineWidth('nnn'));
    assert.ok(lineWidth('ABC') >= 3 * 14 * 0.6);
});

test('wrapLine: an English sentence breaks at spaces, every line within max, no word lost', () => {
    const line = Array(40).fill('station draws boards').join(' ');
    const out = wrapLine(line, MAX);
    assert.ok(out.length > 1);
    for (const l of out) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.join(' '), line);
});

test('wrapLine: CJK breaks between any two characters', () => {
    const line = '長標籤要換行而不是被裁掉'.repeat(6);
    const out = wrapLine(line, MAX);
    for (const l of out) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.join(''), line);
});

test('wrapLine: one word longer than a line is cut by characters', () => {
    const word = 'x'.repeat(80);
    const out = wrapLine(word, MAX);
    assert.ok(out.length > 1);
    for (const l of out) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.join(''), word);
});

test('wrapLine: a limit narrower than one character still moves forward', () => {
    assert.deepEqual(wrapLine('中文', 1), ['中', '文']);
});

const doc = (recs) => ({ header: { chartroom: 1, root: 'v' }, recs: Object.fromEntries(recs.map((r) => [r.id, r])), unknown: [] });

test('wrapDoc: long node labels wrap; frames, short labels and edges are the same objects; the input is untouched', () => {
    const long = 'word '.repeat(80).trim();
    const d = doc([
        { kind: 'view', id: 'v' },
        { kind: 'node', id: 'f', in: 'v', shape: 'frame', label: long, w: 100, h: 100 },
        { kind: 'node', id: 'a', in: 'v', label: long },
        { kind: 'node', id: 'b', in: 'v', label: 'short' },
        { kind: 'edge', id: 'e', in: 'v', from: 'a', to: 'b', label: long },
    ]);
    const out = wrapDoc(d);
    assert.equal(d.recs.a.label, long, 'input untouched');
    assert.ok(out.recs.a.label.includes('\n'));
    for (const l of out.recs.a.label.split('\n')) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.recs.f, d.recs.f);
    assert.equal(out.recs.b, d.recs.b);
    assert.equal(out.recs.e, d.recs.e);
});

test('wrapDoc: a node with a fixed w wraps to w - 24, a drill-down node to w - 68, a diamond to half', () => {
    const label = 'abcdefghij '.repeat(10).trim();
    const out = wrapDoc(doc([
        { kind: 'node', id: 'w', in: 'v', label, w: 120, h: 40 },
        { kind: 'node', id: 'd', in: 'v', label, w: 168, h: 40, detail: 'sub' },
        { kind: 'node', id: 'k', in: 'v', label, shape: 'diamond', w: 224, h: 80 },
    ]));
    for (const l of out.recs.w.label.split('\n')) assert.ok(lineWidth(l) <= 96, l);
    for (const l of out.recs.d.label.split('\n')) assert.ok(lineWidth(l) <= 100, l);
    for (const l of out.recs.k.label.split('\n')) assert.ok(lineWidth(l) <= 100, l);
});

test('wrapDoc: a node with no label wraps its id, the text scene() would draw', () => {
    const id = 'n'.repeat(60);
    const out = wrapDoc(doc([{ kind: 'node', id, in: 'v' }]));
    assert.ok(out.recs[id].label.includes('\n'));
});
```

2. Run it and watch it fail.

```
node --test tests/diagram-wrap.test.js
```

Expect `Cannot find module '../lib/diagram/measure.js'`.

3. Write the minimal implementation. In `lib/diagram/measure.js`:

```js
'use strict';
// A conservative text width for lib/chartroom's scene(): the same contract as
// approxMeasure (lib/chartroom/geometry/measure.js:17) — (text, fontSize) →
// {w, h} — but per character class and on the wide side, so a real font set in
// the station's theme (600 weight on the title line) still fits the box nodeSize
// draws around it (docs/90-agent/judgements/2026-11-05-own-diagram-engine.md).
const FONT_SIZE = 14;
const LINE_HEIGHT = 1.4;
const CJK = /[⺀-鿿가-힯豈-﫿＀-￯]/;

function em(ch) {
    if (CJK.test(ch)) return 1;
    if (/[MW@%]/.test(ch)) return 1;
    if (/[mw]/.test(ch)) return 0.9;
    if (/[A-Z]/.test(ch)) return 0.74;
    if (/[0-9]/.test(ch)) return 0.62;
    if (/[a-z]/.test(ch)) return 0.58;
    if (/[\s.,:;'"`!|()[\]{}\-]/.test(ch)) return 0.36;
    return 0.66;
}

function lineWidth(line, fontSize = FONT_SIZE) {
    let w = 0;
    for (const ch of String(line)) w += em(ch) * fontSize;
    return w;
}

function measure(text, fontSize = FONT_SIZE) {
    const lines = String(text).split('\n');
    let w = 0;
    for (const line of lines) w = Math.max(w, lineWidth(line, fontSize));
    return { w, h: lines.length * fontSize * LINE_HEIGHT };
}

module.exports = { measure, lineWidth, FONT_SIZE, LINE_HEIGHT };
```

In `lib/diagram/wrap.js`:

```js
'use strict';
// Node labels broken into lines no wider than MAX before scene() sizes the node,
// so a 300-character label grows a tall node instead of a 2000px-wide one
// (docs/90-agent/judgements/2026-11-05-own-diagram-engine.md, Phase 1).
// Latin breaks at spaces, CJK between any two characters, and one word longer
// than a line is cut by characters. Frames and images keep their labels.
const { lineWidth, FONT_SIZE } = require('./measure.js');

const MAX = 240;
// nodeSize's width padding (lib/chartroom/geometry/measure.js:46): 24, or both
// drill-down badges, 2 * BADGE_ROOM, when the node has `detail`.
const PAD = 24;
const BADGE_PAD = 68;
const TOKEN = /[⺀-鿿가-힯豈-﫿＀-￯]|\s+|[^\s⺀-鿿가-힯豈-﫿＀-￯]+/g;

function cut(word, max, size) {
    const out = [];
    let piece = '';
    for (const ch of word) {
        if (piece !== '' && lineWidth(piece + ch, size) > max) {
            out.push(piece);
            piece = '';
        }
        piece += ch;
    }
    return { full: out, rest: piece };
}

function wrapLine(line, max, size = FONT_SIZE) {
    if (lineWidth(line, size) <= max) return [line];
    const out = [];
    let cur = '';
    for (const tok of line.match(TOKEN) || []) {
        if (/^\s+$/.test(tok)) {
            if (cur !== '') cur += ' ';
            continue;
        }
        if (lineWidth(cur + tok, size) <= max) {
            cur += tok;
            continue;
        }
        if (cur.trim() !== '') out.push(cur.trimEnd());
        const { full, rest } = cut(tok, max, size);
        out.push(...full);
        cur = rest;
    }
    if (cur.trim() !== '') out.push(cur.trimEnd());
    return out.length ? out : [line];
}

function limitOf(rec, max) {
    if (typeof rec.w !== 'number') return max;
    const pad = rec.detail ? BADGE_PAD : PAD;
    const inner = rec.shape === 'diamond' ? (rec.w - PAD) / 2 : rec.w - pad;
    return Math.min(max, inner);
}

function wrapDoc(doc, max = MAX) {
    const recs = Object.create(null);
    for (const [id, rec] of Object.entries(doc.recs)) {
        if (rec.kind !== 'node' || rec.shape === 'frame' || rec.shape === 'image') {
            recs[id] = rec;
            continue;
        }
        const size = rec.shape === 'text' && typeof rec.size === 'number' && rec.size > 0 ? rec.size : FONT_SIZE;
        const text = typeof rec.label === 'string' ? rec.label : rec.id;
        const wrapped = text.split('\n').flatMap((l) => wrapLine(l, limitOf(rec, max), size)).join('\n');
        recs[id] = wrapped === text ? rec : Object.assign({}, rec, { label: wrapped });
    }
    return Object.assign({}, doc, { recs });
}

module.exports = { wrapLine, wrapDoc, MAX };
```

4. Run it and watch it pass.

```
node --test tests/diagram-wrap.test.js
```

5. Commit: `feat: lib/diagram measure and wrap — conservative widths, labels wrapped at 240px`.

## Task 2: I1–I6 驗證

**Files:**
- Modify: `lib/diagram/verify.js` — 新檔：`verifyScene`、`fitBounds`、`crosses`
- Read: `lib/chartroom/geometry/scene.js` — items 的形狀（node／frame／edge 的欄位）
- Test: `tests/diagram-verify.test.js`

**Interfaces:**
- Consumes: none — the measure is a parameter, so nothing here waits on lib/diagram/measure.js
- Produces: `verifyScene(sc: {bounds, items}, doc: {recs}, measure: (text, fontSize) => {w, h}) → Array<{ code: 'node-overlap'|'outside-frame'|'edge-through-node'|'label-overlap'|'text-overflow'|'outside-bounds', id: string, message: string }>`；`fitBounds(sc) → sc`（新物件，bounds 擴到含每個連線標籤底框）；`crosses(p: [x,y], q: [x,y], b: {x1,y1,x2,y2}) → boolean`；`CODES: string[]`

**Dispatch:** implementer, opus — 計畫附完整程式碼，照抄加測試；opus 是 architectural 的下限。

1. Write the failing test. In `tests/diagram-verify.test.js`:

```js
'use strict';
// lib/diagram/verify.js: the invariants of
// docs/90-agent/judgements/2026-11-05-own-diagram-engine.md checked on a scene's
// items, one problem per break (docs/90-agent/plans/2026-11-06-diagram-guarantees.md Task 2).
const test = require('node:test');
const assert = require('node:assert/strict');
const { verifyScene, fitBounds, crosses, CODES } = require('../lib/diagram/verify.js');

const node = (id, x, y, w, h, o = {}) => Object.assign({ type: 'node', id, shape: 'rect', x, y, w, h, label: id, lines: [id] }, o);
const frame = (id, x, y, w, h) => ({ type: 'frame', id, x, y, w, h, label: id, depth: 0 });
const edge = (id, from, to, points, o = {}) => Object.assign({ type: 'edge', id, from, to, points, label: '', labelAt: points[0], labelSize: null }, o);
const sc = (items, bounds = { x: -1000, y: -1000, w: 3000, h: 3000 }) => ({ bounds, items });
const doc = (frames = {}) => ({ recs: Object.fromEntries(Object.entries(frames).map(([id, f]) => [id, { kind: 'node', id, frame: f }])) });
const codes = (ps) => ps.map((p) => p.code + ':' + p.id);
// 0.6em a character, 1.4 a line: the vendored estimate, enough for these boxes.
const m = (t, s = 14) => { const ls = String(t).split('\n'); return { w: Math.max(...ls.map((l) => l.length * s * 0.6)), h: ls.length * s * 1.4 }; };

test('CODES names the six checks', () => {
    assert.deepEqual(CODES, ['node-overlap', 'outside-frame', 'edge-through-node', 'label-overlap', 'text-overflow', 'outside-bounds']);
});

test('I1: two nodes closer than 8 overlap; 8 apart is clean', () => {
    assert.deepEqual(codes(verifyScene(sc([node('a', 0, 0, 100, 40), node('b', 50, 20, 100, 40)]), doc(), m)), ['node-overlap:a']);
    assert.deepEqual(verifyScene(sc([node('a', 0, 0, 100, 40), node('b', 108, 0, 100, 40)]), doc(), m), []);
});

test('I2: a child outside its frame, or up in its title row, is reported; one inside is not', () => {
    const items = [frame('f', 0, 0, 300, 200), node('in', 16, 40, 100, 40), node('out', 240, 40, 100, 40), node('head', 16, 4, 100, 40)];
    assert.deepEqual(codes(verifyScene(sc(items), doc({ in: 'f', out: 'f', head: 'f' }), m)).filter((c) => c.startsWith('outside-frame')),
        ['outside-frame:out', 'outside-frame:head']);
});

test('I3: an edge through a third node is reported; touching a border or ending in its own nodes is not', () => {
    const items = [node('a', 0, 0, 40, 40), node('b', 200, 0, 40, 40), node('mid', 100, -20, 40, 80),
        edge('e', 'a', 'b', [[40, 20], [200, 20]]), edge('ok', 'a', 'b', [[40, -21], [200, -21]])];
    assert.deepEqual(codes(verifyScene(sc(items), doc(), m)).filter((c) => c.startsWith('edge-')), ['edge-through-node:e']);
    assert.equal(crosses([0, 0], [10, 0], { x1: 0, y1: 0, x2: 10, y2: 10 }), false, 'along the border');
    assert.equal(crosses([-5, 5], [15, 5], { x1: 0, y1: 0, x2: 10, y2: 10 }), true);
});

test('I4: an edge label on top of a node, or of another label, is reported', () => {
    const items = [node('a', 0, 0, 100, 40), node('b', 300, 0, 100, 40),
        edge('e', 'a', 'b', [[100, 20], [300, 20]], { label: 'calls', labelAt: [80, 20], labelSize: { w: 40, h: 16 } }),
        edge('f', 'a', 'b', [[100, 30], [300, 30]], { label: 'more', labelAt: [200, 25], labelSize: { w: 40, h: 16 } }),
        edge('g', 'a', 'b', [[100, 35], [300, 35]], { label: 'again', labelAt: [205, 28], labelSize: { w: 40, h: 16 } })];
    assert.deepEqual(codes(verifyScene(sc(items), doc(), m)).filter((c) => c.startsWith('label-')), ['label-overlap:e', 'label-overlap:g']);
});

test('I5: a label wider than the node less 24, or taller than it less 16, overflows', () => {
    const items = [node('wide', 0, 0, 80, 40, { label: 'a label far too long for eighty', lines: ['a label far too long for eighty'] }),
        node('tall', 200, 0, 200, 40, { label: 'one\ntwo\nthree', lines: ['one', 'two', 'three'] }),
        node('fine', 500, 0, 200, 60, { label: 'one\ntwo', lines: ['one', 'two'] })];
    assert.deepEqual(codes(verifyScene(sc(items), doc(), m)), ['text-overflow:wide', 'text-overflow:tall']);
});

test('I6: anything outside the bounds is reported, and fitBounds takes edge labels in', () => {
    assert.deepEqual(codes(verifyScene(sc([node('a', 0, 0, 100, 40)], { x: 0, y: 0, w: 50, h: 40 }), doc(), m)), ['outside-bounds:a']);
    const items = [node('a', 0, 0, 100, 40), node('b', 0, 200, 100, 40),
        edge('e', 'a', 'b', [[50, 40], [50, 200]], { label: 'a long edge label', labelAt: [50, 120], labelSize: { w: 200, h: 16 } })];
    const tight = sc(items, { x: 0, y: 0, w: 100, h: 240 });
    assert.deepEqual(codes(verifyScene(tight, doc(), m)), ['outside-bounds:e']);
    const fit = fitBounds(tight);
    assert.notEqual(fit, tight);
    assert.deepEqual(fit.bounds, { x: -58, y: 0, w: 216, h: 240 });
    assert.deepEqual(verifyScene(fit, doc(), m), []);
});
```

2. Run it and watch it fail.

```
node --test tests/diagram-verify.test.js
```

Expect `Cannot find module '../lib/diagram/verify.js'`.

3. Write the minimal implementation. In `lib/diagram/verify.js`:

```js
'use strict';
// The invariants of docs/90-agent/judgements/2026-11-05-own-diagram-engine.md
// (Summary, 推論到 pick §2), checked on what lib/chartroom's scene() returned.
// scene() reports nothing — a label with no clear slot stays at 0.5
// (scene.js:109), a pinned node is never checked against another, a pinned
// child sticking out of its frame does not grow it (layout.js:45) — so each
// broken invariant becomes one {code, id, message} here. I7 (same input, same
// SVG) is a test, not a check.
// The measure is the caller's — lib/board.js passes lib/diagram/measure.js,
// the same one scene() sized the nodes with.

const CODES = ['node-overlap', 'outside-frame', 'edge-through-node', 'label-overlap', 'text-overflow', 'outside-bounds'];
const SLACK = 0.5;
const NODE_GAP = 8; // I1: under layout.js's ROW_GAP and GAP (24), so auto layout passes
const HEAD = 24; // I2: a frame's title row, layout.js:11
const PAD = 24; // I5: nodeSize's width padding, measure.js:46
const VPAD = 16; // I5: nodeSize's height padding, measure.js:47
const BADGE_PAD = 68; // I5: 2 * BADGE_ROOM with `detail`
const ICON_ROOM = 32; // I5: measure.js ICON_ROOM
const FONT_SIZE = 14; // measure.js FONT_SIZE

const boxOf = (it) => ({ x1: it.x, y1: it.y, x2: it.x + it.w, y2: it.y + it.h });
function apart(a, b, gap) {
    return a.x1 >= b.x2 + gap || b.x1 >= a.x2 + gap || a.y1 >= b.y2 + gap || b.y1 >= a.y2 + gap;
}

// The pill shapes.js:192 draws around an edge label, centred on labelAt.
function labelBox(e) {
    const w = e.labelSize.w + 16;
    const h = Math.max(22, e.labelSize.h + 5);
    return { x1: e.labelAt[0] - w / 2, y1: e.labelAt[1] - h / 2, x2: e.labelAt[0] + w / 2, y2: e.labelAt[1] + h / 2 };
}
const labelled = (it) => it.type === 'edge' && it.label && it.labelSize && it.labelAt;

// Liang–Barsky: does the segment p→q pass through b's interior (b shrunk by 1,
// so running along a border or ending on it does not count)?
function crosses(p, q, b) {
    const x1 = b.x1 + 1;
    const y1 = b.y1 + 1;
    const x2 = b.x2 - 1;
    const y2 = b.y2 - 1;
    if (x2 <= x1 || y2 <= y1) return false;
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    let t0 = 0;
    let t1 = 1;
    for (const [pp, qq] of [[-dx, p[0] - x1], [dx, x2 - p[0]], [-dy, p[1] - y1], [dy, y2 - p[1]]]) {
        if (pp === 0) {
            if (qq < 0) return false;
            continue;
        }
        const r = qq / pp;
        if (pp < 0) {
            if (r > t1) return false;
            if (r > t0) t0 = r;
        } else {
            if (r < t0) return false;
            if (r < t1) t1 = r;
        }
    }
    return t1 - t0 > 1e-9;
}

function textFits(n, measure) {
    if (n.shape === 'image') return true;
    const size = n.shape === 'text' && typeof n.size === 'number' && n.size > 0 ? n.size : FONT_SIZE;
    const t = measure(n.label, size);
    let w = n.w - (n.detail ? BADGE_PAD : PAD);
    let h = n.h - VPAD - (n.icon ? ICON_ROOM : 0);
    if (n.shape === 'diamond') {
        w = (n.w - PAD) / 2;
        h = (n.h - VPAD) / 2;
    }
    return t.w <= w + SLACK && t.h <= h + SLACK;
}

// bounds grown to hold every edge label's pill: scene's boundsOf (scene.js:120)
// leaves them out, so a label near the edge of a drawing falls off the SVG.
function fitBounds(sc) {
    let { x, y, w, h } = sc.bounds;
    let x2 = x + w;
    let y2 = y + h;
    for (const it of sc.items) {
        if (!labelled(it)) continue;
        const b = labelBox(it);
        x = Math.min(x, b.x1);
        y = Math.min(y, b.y1);
        x2 = Math.max(x2, b.x2);
        y2 = Math.max(y2, b.y2);
    }
    return Object.assign({}, sc, { bounds: { x, y, w: x2 - x, h: y2 - y } });
}

function verifyScene(sc, doc, measure) {
    const out = [];
    const say = (code, id, message) => out.push({ code, id, message });
    const nodes = sc.items.filter((it) => it.type === 'node');
    const frames = new Map(sc.items.filter((it) => it.type === 'frame').map((f) => [f.id, f]));
    const edges = sc.items.filter((it) => it.type === 'edge');

    for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
            if (!apart(boxOf(nodes[i]), boxOf(nodes[j]), NODE_GAP - SLACK)) say('node-overlap', nodes[i].id, `${nodes[i].id} is within ${NODE_GAP} of ${nodes[j].id}`);
        }
    }
    for (const it of sc.items) {
        if (it.type === 'edge') continue;
        const rec = doc.recs[it.id];
        const f = rec && frames.get(rec.frame);
        if (!f) continue;
        const inside = it.x >= f.x - SLACK && it.x + it.w <= f.x + f.w + SLACK && it.y >= f.y + HEAD - SLACK && it.y + it.h <= f.y + f.h + SLACK;
        if (!inside) say('outside-frame', it.id, `${it.id} is not inside frame ${f.id} below its title row`);
    }
    for (const e of edges) {
        const hit = nodes.find((n) => n.id !== e.from && n.id !== e.to && e.points.some((p, k) => k > 0 && crosses(e.points[k - 1], p, boxOf(n))));
        if (hit) say('edge-through-node', e.id, `${e.id} runs through ${hit.id}`);
    }
    const pills = edges.filter(labelled).map((e) => ({ id: e.id, b: labelBox(e) }));
    for (let i = 0; i < pills.length; i++) {
        const onNode = nodes.find((n) => !apart(pills[i].b, boxOf(n), -SLACK));
        const onLabel = pills.slice(0, i).find((q) => !apart(pills[i].b, q.b, -SLACK));
        if (onNode) say('label-overlap', pills[i].id, `the label of ${pills[i].id} covers ${onNode.id}`);
        else if (onLabel) say('label-overlap', pills[i].id, `the label of ${pills[i].id} covers the label of ${onLabel.id}`);
    }
    for (const n of nodes) {
        if (!textFits(n, measure)) say('text-overflow', n.id, `the label of ${n.id} does not fit its ${Math.round(n.w)}×${Math.round(n.h)} box`);
    }
    const B = { x1: sc.bounds.x - SLACK, y1: sc.bounds.y - SLACK, x2: sc.bounds.x + sc.bounds.w + SLACK, y2: sc.bounds.y + sc.bounds.h + SLACK };
    const within = (b) => b.x1 >= B.x1 && b.y1 >= B.y1 && b.x2 <= B.x2 && b.y2 <= B.y2;
    for (const it of sc.items) {
        const boxes = it.type === 'edge'
            ? it.points.map((p) => ({ x1: p[0], y1: p[1], x2: p[0], y2: p[1] })).concat(labelled(it) ? [labelBox(it)] : [])
            : [boxOf(it)];
        if (!boxes.every(within)) say('outside-bounds', it.id, `${it.id} reaches past the drawing's bounds`);
    }
    return out;
}

module.exports = { verifyScene, fitBounds, crosses, CODES };
```

4. Run it and watch it pass.

```
node --test tests/diagram-verify.test.js
```

5. Commit: `feat: lib/diagram verify — I1–I6 reported, edge labels inside the bounds`.

## Task 3: board.js 接線、兩個 fixture、決定頁

**Files:**
- Modify: `lib/board.js` — `renderBoard` 換行＋保守字表＋`fitBounds`；`checkBoard` 加幾何 warn；`FIXES` 加六行
- Modify: `docs/03-decisions/2026-11-06-diagram-guarantees.md` — 新決定頁
- Modify: `docs/99-archive/2026-10-20-chartroom-board-design.md` — H1 下補 superseded 註記
- Read: `lib/diagram/wrap.js` — `wrapDoc`
- Read: `lib/diagram/verify.js` — `verifyScene`、`fitBounds`
- Read: `lib/diagram/measure.js` — `measure`、`lineWidth`
- Read: `lib/board-look.js` — `prepare` 回 `{doc, cats}`
- Read: `tests/fixtures/levelmark.board` — I7 與 `checkBoard` 的既有板
- Test: `tests/diagram-board.test.js`
- Test: `tests/fixtures/long-label.board`
- Test: `tests/fixtures/pinned-overlap.board`

**Interfaces:**
- Consumes: `wrapDoc(doc, max = 240) → doc`（Task 1）；`measure(text, fontSize) → {w, h}`、`lineWidth(line, fontSize) → number`（Task 1）；`verifyScene(sc, doc, measure) → [{code, id, message}]`、`fitBounds(sc) → sc`（Task 2）
- Produces: `renderBoard(text) → Promise<string>`（簽名不變，輸出換了量測與換行）；`checkBoard(text) → Promise<{ok, problems}>`（簽名不變，多出 `level: 'warn'` 的六種幾何 code）

**Dispatch:** implementer, opus — 計畫附完整程式碼，照抄加測試；opus 是 architectural 的下限。

1. Run the board tests that already exist, before any change, and keep the pass/fail line as the baseline:

```
node --test tests/board.test.js tests/board-check.test.js tests/board-page.test.js tests/board-theme.test.js tests/board-heat.test.js tests/board-edit.test.js tests/station-board-edit.test.js tests/judge-page.test.js tests/weekly-modules.test.js
```

2. Write the fixtures and the failing test.

In `tests/fixtures/long-label.board`:

```json
{"chartroom":1,"title":"long label","root":"v"}
{"view":"v","title":"v"}
{"node":"long","in":"v","label":"Station renders the gate page and every diagram fence through one engine so that long labels wrap instead of being cut 長標籤要換行而不是被裁掉，節點會跟著長高，連線繞開節點，標籤不壓到別人。Station renders the gate page and every diagram fence through one engine so that long labels wrap instead of being cut 長標籤要換行而不是被裁掉，節點會跟著長高，連線繞開節點，標籤不壓到別人。"}
{"node":"short","in":"v","label":"short"}
{"edge":"e1","in":"v","from":"long","to":"short","label":"calls","arrow":"end"}
```

In `tests/fixtures/pinned-overlap.board`:

```json
{"chartroom":1,"title":"pinned overlap","root":"v"}
{"view":"v","title":"v"}
{"node":"box","in":"v","label":"Box","shape":"frame","x":0,"y":0,"w":300,"h":200}
{"node":"a","in":"v","label":"A","x":40,"y":60,"w":120,"h":60,"frame":"box"}
{"node":"b","in":"v","label":"B","x":100,"y":80,"w":120,"h":60,"frame":"box"}
{"node":"c","in":"v","label":"C","x":240,"y":120,"w":120,"h":60,"frame":"box"}
```

In `tests/diagram-board.test.js`:

```js
'use strict';
// lib/board.js through lib/diagram: labels wrapped and measured wide before
// scene(), geometry problems reported as warnings, and the same board drawn the
// same way twice (docs/90-agent/plans/2026-11-06-diagram-guarantees.md Task 3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const board = require('../lib/board.js');
const { lineWidth } = require('../lib/diagram/measure.js');

const fx = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
const line = (o) => JSON.stringify(o) + '\n';
const geometry = ['node-overlap', 'outside-frame', 'edge-through-node', 'label-overlap', 'text-overflow', 'outside-bounds'];

test('checkBoard: a pinned pair on top of each other and a child out of its frame are warnings, not errors', async () => {
    const r = await board.checkBoard(fx('pinned-overlap.board'));
    assert.equal(r.ok, true);
    const got = r.problems.filter((p) => geometry.includes(p.code)).map((p) => p.code + ':' + p.id + ':' + p.level);
    assert.ok(got.includes('node-overlap:a:warn'), got.join(' '));
    assert.ok(got.includes('outside-frame:c:warn'), got.join(' '));
    for (const p of r.problems.filter((q) => geometry.includes(q.code))) {
        assert.ok(p.fix.length > 0, p.code + ' has a fix');
        assert.equal(typeof p.line, 'number', p.code + ' points at a line');
    }
});

test('checkBoard: a board with no coordinates lays out with no geometry problem', async () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    const text = line({ chartroom: 1, title: 't', root: 'v' }) + line({ view: 'v', title: 'v' })
        + ids.map((id) => line({ node: id, in: 'v', label: id + '\n第二行' })).join('')
        + [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'e']].map(([from, to], i) => line({ edge: 'e' + i, in: 'v', from, to })).join('');
    const r = await board.checkBoard(text);
    assert.deepEqual(r.problems, []);
});

test('renderBoard: a 300-character label is drawn as several lines, none wider than 240', async () => {
    const label = fx('long-label.board').split(/\r?\n/).map((l) => (l.trim() ? JSON.parse(l) : {})).find((o) => o.node === 'long').label;
    assert.ok(label.length >= 300);
    const svg = await board.renderBoard(fx('long-label.board'));
    const group = svg.match(/<g data-id="long" data-type="node">(.*?)<\/g>/)[1];
    const lines = [...group.matchAll(/<text class="cr-label"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
    assert.ok(lines.length > 1, lines.join(' | '));
    for (const l of lines) assert.ok(lineWidth(l) <= 240, l);
    const r = await board.checkBoard(fx('long-label.board'));
    assert.deepEqual(r.problems.filter((p) => p.code === 'text-overflow'), []);
});

test('renderBoard: the same board twice is the same SVG string (I7)', async () => {
    for (const name of ['levelmark.board', 'long-label.board', 'pinned-overlap.board']) {
        assert.equal(await board.renderBoard(fx(name)), await board.renderBoard(fx(name)), name);
    }
});

test('checkBoard: levelmark.board, the copied board, has no error-level problem', async () => {
    const r = await board.checkBoard(fx('levelmark.board'));
    assert.equal(r.ok, true, JSON.stringify(r.problems));
});
```

3. Run it and watch it fail.

```
node --test tests/diagram-board.test.js
```

Expect the first and third tests to fail: no `node-overlap` problem, and the long label drawn as one line wider than 240.

4. Write the minimal implementation. In `lib/board.js`, add beside the other requires at the top of the file:

```js
const { measure } = require('./diagram/measure.js');
const { wrapDoc } = require('./diagram/wrap.js');
const { verifyScene, fitBounds } = require('./diagram/verify.js');
```

In `lib/board.js`, replace `renderBoard` with:

```js
// bin/chartroom.js:211-218's recipe, on the board's root view, in fankeel's
// look (lib/board-look.js), with labels wrapped and measured on the wide side
// (lib/diagram/) and the bounds grown to hold every edge label.
// A malformed board rejects with Chartroom's ParseError.
async function renderBoard(text) {
    const m = await load();
    const { doc, cats } = look.prepare(m.parse(String(text)));
    const wrapped = wrapDoc(doc);
    const sc = fitBounds(m.scene(wrapped, m.rootOf(wrapped), measure));
    return look.decorate(m.toSVG(sc, look.THEME), sc, cats);
}
```

In `lib/board.js`, add to the end of `FIXES`, after `'unknown-category'`:

```js
    'node-overlap': 'Move one of the two nodes apart, or drop its x/y so layout places it.',
    'outside-frame': 'Move the node inside its frame and below its title, or give the frame a larger w/h.',
    'edge-through-node': 'Add or move the edge\'s points so it goes around the node, or drop its points.',
    'label-overlap': 'Shorten the edge label, or move the nodes so the edge is longer.',
    'text-overflow': 'Give the node a larger w/h, or drop w/h so it sizes to its label.',
    'outside-bounds': 'Drop the x/y that put this far from the rest of the board.',
```

In `lib/board.js`, in `checkBoard`, replace the final `return` line with:

```js
    // Geometry (lib/diagram/verify.js), drawn the way renderBoard draws it, on
    // every view. Warnings only: scripts/station.js uses ok to take an edit,
    // and Phase 1 reports without refusing.
    if (!problems.some((p) => p.level === 'error')) {
        const wrapped = wrapDoc(look.prepare(doc).doc);
        for (const view of Object.values(wrapped.recs).filter((r) => r.kind === 'view')) {
            const sc = fitBounds(m.scene(wrapped, view.id, measure));
            for (const g of verifyScene(sc, wrapped, measure)) problems.push(problem(g.code, g.id, at.get(g.id) || null, g.message, 'warn'));
        }
    }
    return { ok: !problems.some((p) => p.level === 'error'), problems };
```

In `docs/03-decisions/2026-11-06-diagram-guarantees.md`:

```md
---
status: decision
last_verified: 2026-11-06
---

# 板的幾何由 lib/diagram 把關：換行、保守字寬、I1–I6 回報（11-06）

一句話：`.board` 畫圖前先把節點標籤換行到 240px 內、用偏寬的字表量字，畫完把六條不重疊不變式逐條檢查，違反就在 `checkBoard` 回報成警告；vendored 的 Chartroom 檔一行不改。

判斷記錄在 [../90-agent/judgements/2026-11-05-own-diagram-engine.md](../90-agent/judgements/2026-11-05-own-diagram-engine.md) 與 [../90-agent/judgements/2026-11-05-own-diagram-syntax.md](../90-agent/judgements/2026-11-05-own-diagram-syntax.md)（Phase 1）。

## 決定

- `lib/diagram/measure.js`：依字元種類給寬度（中日韓與全形 1em、M／W 1em、m／w 0.9、其他大寫 0.74、數字 0.62、小寫 0.58、空白與標點 0.36、其他 0.66），取代 vendored 的 0.6em／1em 估算，注入 `scene()`。
- `lib/diagram/wrap.js`：非 frame、非圖片的節點，標籤某行量起來超過 240px（有固定 w 時是 w 減內距）就換行；英文在空白處斷、中日韓逐字可斷、太長的單字硬切。
- `lib/diagram/verify.js`：I1 節點互距不足 8、I2 子節點不在 frame 內或壓到標題列、I3 連線穿過別的節點、I4 連線標籤壓到節點或別的標籤、I5 標籤超出節點、I6 東西超出圖的邊界；`fitBounds` 把連線標籤納入邊界。
- `lib/board.js`：`renderBoard` 走換行 → 量字 → `scene()` → `fitBounds`；`checkBoard` 在 schema 沒有錯誤時對每個 view 跑一次 `verifyScene`，結果是 `level: 'warn'`。
- `lib/layout.js`：真瀏覽器量每個 `g[data-type="node"]` 的形狀與字框，頁面上有畫好的板時多回 `svgText`（字超出形狀）與 `svgOverlap`（兩個節點相交）。

## 為什麼

使用者要「先用數學避免重疊」。vendored 的佈局在自動擺放時本來就不重疊，但有六個地方會默默出錯：標籤不換行、字寬估得偏窄、標籤找不到空位就停在中間、手擺的節點互不檢查、手擺的子節點伸出 frame 不算、邊界不含連線標籤。這一層把它們全部變成看得到的回報，並寫成測試。

## 放棄了什麼

- 幾何違反不擋寫入：`scripts/station.js` 用 `checkBoard` 的 `ok` 決定收不收編輯，Phase 1 只回報；紅框與擋寫在 Phase 3。
- 瀏覽器字型校準表不做：server 沒有 canvas，保守字表加真 Chrome 測試先頂著。
- 連線標籤不自動換行：由 I4 回報。
- I2 只查子節點在 frame 內、且在 24 的標題列之下，不再內縮 16：手擺的子節點貼著 frame 邊放是常見的，內距是自動排版的習慣，不是不重疊的條件。
- I4 用「相交」而不是判決寫的「互距 4」：`scene()` 自己放標籤時已以 4 為目標，放不下時真正要回報的是蓋住。
```

In `docs/99-archive/2026-10-20-chartroom-board-design.md`, change the frontmatter line `status: current` to `status: superseded`, and insert after the line `# Chartroom 第一步：station 把任務的 .board 畫成 SVG — design`:

```md

> 已被取代（2026-11-06）：「step 1 never edits a board」與「no coordinates」已不成立——`assets/station/board-edit.js` 可拖動並寫回 x/y/w/h，座標即 pin；板的幾何檢查見 [../03-decisions/2026-11-06-diagram-guarantees.md](../03-decisions/2026-11-06-diagram-guarantees.md)。
```

5. Run it and watch it pass, then the board tests that already existed; any test that passed in step 1 and fails now is a regression to fix, not an expectation to update unless it asserted a node size:

```
node --test tests/diagram-board.test.js
node --test tests/board.test.js tests/board-check.test.js tests/board-page.test.js tests/board-theme.test.js tests/board-heat.test.js tests/board-edit.test.js tests/station-board-edit.test.js tests/judge-page.test.js tests/weekly-modules.test.js
```

6. Commit: `feat: board.js draws and checks through lib/diagram — wrapped labels, geometry warnings`.

## Task 4: 真瀏覽器量 SVG 字框與節點相交

**Files:**
- Modify: `lib/layout.js` — `collect` 多收 `svg`；`classify` 在有板時多出 `svgText`、`svgOverlap`
- Read: `lib/board.js` — 測試以 `renderBoard` 產生頁面
- Read: `tests/fixtures/long-label.board` — 真 Chrome 案例的 fixture
- Read: `tests/fixtures/pinned-overlap.board` — 同上
- Read: `tests/fixtures/levelmark.board` — 同上
- Modify: `docs/02-architecture/layout.md` — 目錄樹 `lib/` 下加 `diagram/` 一列
- Test: `tests/render-layout.test.js`

**Interfaces:**
- Consumes: `renderBoard(text) → Promise<string>`（Task 3）；fixtures `long-label.board`、`pinned-overlap.board`（Task 3）
- Produces: `collect()` 的回傳多一欄 `svg: Array<{ sv: number, id: string, shape: [x, y, w, h] | null, texts: Array<[x, y, w, h]> }>`；`classify(raw)` 在 `raw.svg` 有任何 `shape` 不為 null 的節點時多出 `svgText: string[]`（節點 id）與 `svgOverlap: string[]`（`'<id>|<id>'`），否則輸出與今天相同

**Dispatch:** implementer, opus — 計畫附完整程式碼，照抄加測試；opus 是 architectural 的下限。

1. Write the failing test. In `tests/render-layout.test.js`, add `const board = require('../lib/board.js');` beside the other requires, then append:

```js
test('classify: a drawn board adds svgText for a label past its shape and svgOverlap for two shapes that cross, per svg', () => {
    const got = classify({ page: fit, blocks: [], svg: [
        { sv: 0, id: 'a', shape: [0, 0, 100, 40], texts: [[10, 10, 80, 16]] },
        { sv: 0, id: 'b', shape: [50, 20, 100, 40], texts: [[40, 30, 200, 16]] },
        { sv: 1, id: 'c', shape: [0, 0, 100, 40], texts: [] },
        { sv: 0, id: 'img', shape: null, texts: [] },
    ] });
    assert.deepEqual([got.svgText, got.svgOverlap], [['b'], ['a|b']]);
});

test('classify: a page with no drawn board keeps the old five keys', () => {
    assert.deepEqual(Object.keys(classify({ page: fit, blocks: [], svg: [] })).sort(), ['clipped', 'firstScreen', 'largest', 'overflow', 'overlap']);
});

test('--layout on drawn boards: no label spills its node, and only the pinned pair crosses @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, async () => {
    const dir = tmp('fankeel-render-board-');
    const want = { 'levelmark.board': [], 'long-label.board': [], 'pinned-overlap.board': ['a|b'] };
    for (const [name, overlap] of Object.entries(want)) {
        const page = path.join(dir, name + '.html');
        const svg = await board.renderBoard(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));
        fs.writeFileSync(page, '<!doctype html><html><body style="margin:0">' + svg + '</body></html>');
        const out = path.join(dir, name + '-out');
        const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', out], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
        assert.equal(r.status, 0, r.stderr);
        const got = JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8'));
        assert.deepEqual([got.svgText, got.svgOverlap], [[], overlap], name);
    }
});
```

2. Run it and watch it fail.

```
node --test tests/render-layout.test.js
```

Expect the first new test to fail with `svgText` undefined; with a browser present, the `@slow` one fails the same way.

3. Write the minimal implementation. In `lib/layout.js`, in `collect()`, add a `svg` key to the returned object, after `blocks: …`:

```js
        // Every node of every drawn board (lib/chartroom's svg.js wraps each in
        // <g data-type="node">): its shape's box and each label line's box, in
        // that svg's own units; `sv` says which svg, so two boards are not compared.
        svg: Array.from(document.querySelectorAll('g[data-type="node"]')).map((g) => {
            const s = g.querySelector('.cr-shape');
            const r = s ? s.getBBox() : null;
            return {
                sv: Array.prototype.indexOf.call(document.querySelectorAll('svg'), g.ownerSVGElement),
                id: g.getAttribute('data-id'),
                shape: r ? [r.x, r.y, r.width, r.height] : null,
                texts: Array.from(g.querySelectorAll('text.cr-label')).map((t) => { const b = t.getBBox(); return [b.x, b.y, b.width, b.height]; }),
            };
        }),
```

In `lib/layout.js`, in `classify`, before `return out;`, add:

```js
    // A drawn board, when the page holds one: a label line whose box leaves its
    // node's shape, and two node shapes that cross, within the same svg.
    const nodes = (raw.svg || []).filter((n) => n.shape);
    if (nodes.length) {
        out.svgText = [];
        out.svgOverlap = [];
        for (const n of nodes) {
            const [x, y, w, h] = n.shape;
            const spills = n.texts.some(([tx, ty, tw, th]) => tx < x - SLACK || ty < y - SLACK || tx + tw > x + w + SLACK || ty + th > y + h + SLACK);
            if (spills) out.svgText.push(n.id);
        }
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                if (nodes[i].sv !== nodes[j].sv) continue;
                const a = nodes[i].shape;
                const c = nodes[j].shape;
                const w = Math.min(a[0] + a[2], c[0] + c[2]) - Math.max(a[0], c[0]);
                const h = Math.min(a[1] + a[3], c[1] + c[3]) - Math.max(a[1], c[1]);
                if (w > SLACK && h > SLACK) out.svgOverlap.push(nodes[i].id + '|' + nodes[j].id);
            }
        }
    }
```

In `docs/02-architecture/layout.md`, insert after the `│   ├── station.js` row under `lib/`:

```md
│   ├── diagram/       the guarantees around the vendored chartroom/ render: measure.js (a conservative per-class text width), wrap.js (node labels broken at 240px), verify.js (I1–I6 checked on a scene, reported by board.js's checkBoard as warnings)
```

4. Run it and watch it pass.

```
node --test tests/render-layout.test.js
```

With Chrome at the path in `FANKEEL_BROWSER`, the `@slow` case runs; if `levelmark.board` reports anything, follow the first line of `## Risks`.

5. Commit: `feat: render --layout measures drawn boards — label spill and node overlap in a real browser`.

## Coverage

| promise | task |
|---|---|
| `lib/diagram/measure.js` 新增。`measure(text, fontSize)`，介面同 vendored `approxMeasure` | Task 1 |
| `lib/diagram/wrap.js` 新增。`wrapDoc(doc, measure, max=240)` 回新 doc | Task 1 |
| `lib/diagram/verify.js` 新增。`verifyScene(sc, doc, measure)` 回 `[{code, id, message}]` | Task 2 |
| `lib/board.js` `renderBoard`：parse → `wrapDoc` → `scene(…, measure)` → bounds 擴到含標籤框 | Task 3 |
| `lib/layout.js` `collect` 多收每個 `<svg>` 內 `.cr-shape` 與 `.cr-label` 的 `getBBox` | Task 4 |
| `tests/fixtures/long-label.board`、`tests/fixtures/pinned-overlap.board` 新增 | Task 3 |
| `tests/diagram-wrap.test.js`、`tests/diagram-verify.test.js`、`tests/diagram-board.test.js` 新增。measure／wrap／verify 單元測試、render 兩次 SVG 相同 | Task 1, Task 2, Task 3 |
| `tests/render-layout.test.js` 加一個真 Chrome 案例 | Task 4 |
| `docs/03-decisions/2026-11-06-diagram-guarantees.md`、`docs/99-archive/2026-10-20-chartroom-board-design.md` 決定頁一頁；archive 頁補 superseded 註記 | Task 3 |
| 幾何問題在 `checkBoard` 是 warn 不是 error | Task 3 |
| 量測仍是估算（server 沒有 canvas），保守是靠字表偏寬 | Task 1, Task 4 |
| 換行只處理節點標籤；連線標籤過長由 I4 回報 | Task 1, Task 2 |
| 換行與新字表會讓所有板的節點尺寸變大 | Task 3 |
| I2：子節點在 frame 內、標題列之下（不內縮 16，理由記在決定頁） | Task 2, Task 3 |
| I4：標籤框與節點或其他標籤相交才報（不是互距 4，理由記在決定頁） | Task 2, Task 3 |
| 三個 fixture 在真 Chrome：`svgText` 皆空；`svgOverlap` 只有 `pinned-overlap.board` 的 `a\|b` | Task 4 |
| `docs/02-architecture/layout.md` 的目錄樹加 `lib/diagram/` 一列 | Task 4 |
| 既有 board 測試先跑一次當基準 | Task 3 |
| `pinned-overlap.board` 跑 `checkBoard` 今天回 `ok:true, problems:[]`，之後必含 `node-overlap` 與 `outside-frame` | Task 3 |
