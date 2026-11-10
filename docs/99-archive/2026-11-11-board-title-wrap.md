---
status: current
last_verified: 2026-11-11
---

# 標題換行不變副標 Implementation Plan

**Goal:** `.board` 節點的長標題被自動換行後，續行仍畫成標題（14px、600）；作者手寫的第二行起仍是副標（12px、400）；節點有自己的 `color` 時，副標用那個顏色（淡一點），不再固定用主題淡色。
**Architecture:** `lib/diagram/wrap.js` 的 `wrapDoc` 換行時記下第一行寫的字被折成幾行（`titleRows`），只在大於 1 時加到節點上；`lib/chartroom/geometry/scene.js` 把 `titleRows` 帶進 node item；`lib/chartroom/geometry/shapes.js` 的 `titleSubLines` 讓前 `titleRows` 行用標題樣式，副標顏色在 `item.color` 有值時跟它並加 `fill-opacity` 0.75。沒換行的圖畫出來與現在完全相同。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，零 dependency；`lib/chartroom/` 是 ESM、2 空格縮排，`lib/diagram/` 是 CJS、4 空格縮排。
**Spec:** [../judgements/2026-11-10-homelab-diagram-polish-rejudge.md](../judgements/2026-11-10-homelab-diagram-polish-rejudge.md)

## Global Constraints

- Node `>=22.13`（`package.json:7-9`）；不得新增 dependency。
- `lib/chartroom/` 就地修改（`lib/chartroom/README.md:9-12` 「this copy is the current source」）；`tests/chartroom-vendor.test.js:11-25` 不鎖內容。
- `lib/chartroom/` 是 ESM、2 空格縮排、中文註解（`lib/chartroom/geometry/shapes.js:34-36`）；`lib/diagram/` 是 CJS、`'use strict';`、4 空格縮排（`lib/diagram/wrap.js`）。
- `wrapDoc` 對沒換行的節點回傳同一個物件（`tests/diagram-wrap.test.js:59` 斷言 "short labels and edges are the same objects"）。
- `nodeSize` 把每一行都當 14px × 1.4 量高（`lib/chartroom/geometry/measure.js:48`，`measure.js:29`），所以續行改回 14px 放得下，不必改量尺寸。
- 測試用 `node:test`、`node:assert/strict`，一個主題一個 `tests/<name>.test.js`；`npm run test:fast` 是 `node --test ... --test-skip-pattern=@slow`（`package.json:12`）。
- 這台機器跑完整 suite 要設 `FANKEEL_BROWSER` 為 chrome.exe 的完整路徑。
- commit 訊息第一行符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（profile `commit.format`）。

## Risks

- 站台或 gate 頁在瀏覽器裡改名後重畫，不經過 `wrapDoc`，節點就沒有 `titleRows` — Task 1 — 沒有 `titleRows` 時 `titleSubLines` 預設 1，畫法與現在相同，只是瀏覽器裡那張不修；在報告裡寫明，不擴大範圍。
- 週報熱度圖的節點帶 `color`（`.fankeel/build/2026-10-27-weekly-skill/Trovara.board:4-6`），副標會改成那個顏色 — Task 1 — 這正是判決要的（深色底副標看得見）；跑 `tests/board-heat.test.js` 確認沒有斷言舊顏色。

## Task 1: 續行留在標題、副標跟節點字色

**Files:**
- Modify: `lib/diagram/wrap.js:59-72` — `wrapDoc` 記下 `titleRows`
- Modify: `lib/chartroom/geometry/scene.js:29-33` — node item 帶 `titleRows`
- Modify: `lib/chartroom/geometry/shapes.js` — `SUB_OPACITY` 常數、呼叫處的條件、`titleSubLines`
- Read: `lib/board.js` — `renderBoard` 的流程（`prepare` → `wrapDoc` → `scene` → `toSVG`）
- Test: `tests/board-title-wrap.test.js`

**Interfaces:**
- Consumes: none
- Produces: 節點紀錄上的 `titleRows`（number，>1 才有）；scene node item 的 `titleRows`（number 或 null）；`titleSubLines(lines, cx, cy, titleAttrs, theme, titleRows = 1, color = null)`

**Dispatch:** implementer, sonnet — plan 帶齊全部程式碼，照抄加跑測試。

1. Write the failing test.

In `tests/board-title-wrap.test.js`, write:

```js
'use strict';
// Judgement 2026-11-10-homelab-diagram-polish-rejudge item 2: a title the
// wrapper broke stays a title, and a written second line is a subtitle, in
// the node's own colour when it has one.
const test = require('node:test');
const assert = require('node:assert/strict');
const { renderBoard } = require('../lib/board.js');
const { wrapDoc } = require('../lib/diagram/wrap.js');

const LONG = '這是一個非常非常長的標題會被自動換行成兩行甚至三行的那種';
const board = (...nodes) => [{ chartroom: 1, title: 't', root: 'v' }, { view: 'v', title: 't' }, ...nodes]
    .map((r) => JSON.stringify(r)).join('\n');
const texts = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({
    size: Number(/font-size="([^"]+)"/.exec(m[1])[1]),
    fill: (/ fill="([^"]+)"/.exec(m[1]) || [])[1],
    opacity: (/fill-opacity="([^"]+)"/.exec(m[1]) || [])[1],
    text: m[2],
}));

test('wrapDoc records how many lines the first written line wrapped into', () => {
    const out = wrapDoc({ recs: { a: { kind: 'node', id: 'a', label: LONG + '\n副標' } } });
    const lines = out.recs.a.label.split('\n');
    assert.ok(out.recs.a.titleRows >= 2, 'titleRows ' + out.recs.a.titleRows);
    assert.equal(lines[lines.length - 1], '副標');
    assert.equal(lines.length, out.recs.a.titleRows + 1);
    const short = { kind: 'node', id: 'b', label: '標題\n副標' };
    assert.equal(wrapDoc({ recs: { b: short } }).recs.b, short, 'a label that did not wrap is the same object, with no titleRows');
});

test('a wrapped title draws every line at the title size', async () => {
    const t = texts(await renderBoard(board({ node: 'a', in: 'v', label: LONG })));
    assert.ok(t.length >= 2, 'it wrapped into ' + t.length + ' lines');
    for (const x of t) assert.equal(x.size, 14, x.text);
});

test('a wrapped title keeps its written subtitle small', async () => {
    const t = texts(await renderBoard(board({ node: 'a', in: 'v', label: LONG + '\n副標' })));
    assert.equal(t[t.length - 1].text, '副標');
    assert.equal(t[t.length - 1].size, 12);
    for (const x of t.slice(0, -1)) assert.equal(x.size, 14, x.text);
});

test('a written second line is a subtitle in the theme\'s muted colour when the node sets none', async () => {
    const t = texts(await renderBoard(board({ node: 'a', in: 'v', label: '標題\n副標' })));
    assert.deepEqual(t.map((x) => x.size), [14, 12]);
    assert.equal(t[1].fill, '#5b6461');
    assert.equal(t[1].opacity, undefined);
});

test('a node with its own colour draws its subtitle in that colour, a little lighter', async () => {
    const t = texts(await renderBoard(board({ node: 'b', in: 'v', label: '標題\n副標', fill: '#223344', color: '#ffffff' })));
    assert.equal(t[1].fill, '#ffffff');
    assert.equal(t[1].opacity, '0.75');
});
```

2. Run it and watch it fail:

```
node --test tests/board-title-wrap.test.js
```

The first, second, third and fifth tests fail (no `titleRows`; continuation lines are 12px; subtitle fill is `#5b6461`); the fourth passes.

3. Record `titleRows` in the wrapper.

In `lib/diagram/wrap.js`, replace the body of `wrapDoc` (lines 59-72):

```js
function wrapDoc(doc, max = MAX) {
    const recs = Object.create(null);
    for (const [id, rec] of Object.entries(doc.recs)) {
        if (rec.kind !== 'node' || rec.shape === 'frame' || rec.shape === 'image') {
            recs[id] = rec;
            continue;
        }
        const size = rec.shape === 'text' && typeof rec.size === 'number' && rec.size > 0 ? rec.size : FONT_SIZE;
        const text = typeof rec.label === 'string' ? rec.label : rec.id;
        const rows = text.split('\n').map((l) => wrapLine(l, limitOf(rec, max), size));
        const wrapped = rows.flat().join('\n');
        // titleRows: how many drawn lines the first written line became, so
        // shapes.js draws them all as the title rather than the continuation
        // as a subtitle (judgement 2026-11-10-homelab-diagram-polish-rejudge, item 2).
        recs[id] = wrapped === text ? rec
            : Object.assign({}, rec, { label: wrapped }, rows[0].length > 1 ? { titleRows: rows[0].length } : {});
    }
    return Object.assign({}, doc, { recs });
}
```

4. Carry it into the scene.

In `lib/chartroom/geometry/scene.js`, in the node item (lines 29-33), replace:

```js
        icon: r.icon ?? null, src: r.src ?? null, size: r.size ?? null, weight: r.weight ?? null,
```

with, in `lib/chartroom/geometry/scene.js`:

```js
        icon: r.icon ?? null, src: r.src ?? null, size: r.size ?? null, weight: r.weight ?? null,
        titleRows: typeof r.titleRows === 'number' ? r.titleRows : null,
```

5. Draw the title rows as title.

In `lib/chartroom/geometry/shapes.js`, after line 36 (`const TITLE_DROP = 6; …`), add:

```js
const SUB_OPACITY = 0.75; // 節點自己有 color 時，副標用同色再淡一點，深色底也看得見
```

In `lib/chartroom/geometry/shapes.js`, replace the two lines that end the node drawing (lines 145-146 before the constant above was added, 146-147 after):

```js
  if (bare || lines.length < 2) out.push(...textLines(lines, x + w / 2, cy, bare && item.size > 0 ? item.size : FONT_SIZE, font));
  else out.push(...titleSubLines(lines, x + w / 2, cy, font, theme));
```

with, in `lib/chartroom/geometry/shapes.js`:

```js
  // titleRows：自動換行把第一行折成幾行（lib/diagram/wrap.js），這幾行都是標題
  const titleRows = typeof item.titleRows === 'number' && item.titleRows > 1 ? item.titleRows : 1;
  if (bare || lines.length <= titleRows) out.push(...textLines(lines, x + w / 2, cy, bare && item.size > 0 ? item.size : FONT_SIZE, font));
  else out.push(...titleSubLines(lines, x + w / 2, cy, font, theme, titleRows, item.color ?? null));
```

In `lib/chartroom/geometry/shapes.js`, replace `titleSubLines` and its comment (lines 294-307 before this task's edits):

```js
// 標題加副標：第一行 14px/600，其餘 12px/400 淡色；基線距離與整塊的垂直置中取自 mockup
function titleSubLines(lines, cx, cy, titleAttrs, theme) {
  const sub = { fill: theme.mutedText, 'font-weight': 400, 'font-family': theme.font };
  let y = cy - (SUB_AFTER_TITLE + (lines.length - 2) * SUB_SIZE * LINE_HEIGHT) / 2 + TITLE_DROP;
  return lines.map((line, k) => {
    if (k === 1) y += SUB_AFTER_TITLE;
    else if (k > 1) y += SUB_SIZE * LINE_HEIGHT;
    return {
      tag: 'text',
      attrs: { class: 'cr-label', x: n(cx), y: n(y), 'text-anchor': 'middle', 'font-size': k ? SUB_SIZE : FONT_SIZE, ...(k ? sub : titleAttrs) },
      text: line,
    };
  });
}
```

with, in `lib/chartroom/geometry/shapes.js`:

```js
// 標題加副標：前 titleRows 行是標題 14px/600（自動換行的續行仍是標題），其餘 12px/400；
// 副標在節點有自己的 color 時跟它（淡一點），沒有就用主題淡色。基線距離與整塊的垂直置中取自 mockup
function titleSubLines(lines, cx, cy, titleAttrs, theme, titleRows = 1, color = null) {
  const sub = color
    ? { fill: color, 'fill-opacity': SUB_OPACITY, 'font-weight': 400, 'font-family': theme.font }
    : { fill: theme.mutedText, 'font-weight': 400, 'font-family': theme.font };
  const titleStep = FONT_SIZE * LINE_HEIGHT;
  const subStep = SUB_SIZE * LINE_HEIGHT;
  const subs = lines.length - titleRows;
  let y = cy - ((titleRows - 1) * titleStep + SUB_AFTER_TITLE + (subs - 1) * subStep) / 2 + TITLE_DROP;
  return lines.map((line, k) => {
    if (k > 0 && k < titleRows) y += titleStep;
    else if (k === titleRows) y += SUB_AFTER_TITLE;
    else if (k > titleRows) y += subStep;
    const isSub = k >= titleRows;
    return {
      tag: 'text',
      attrs: { class: 'cr-label', x: n(cx), y: n(y), 'text-anchor': 'middle', 'font-size': isSub ? SUB_SIZE : FONT_SIZE, ...(isSub ? sub : titleAttrs) },
      text: line,
    };
  });
}
```

With `titleRows` 1 the offsets are exactly today's: `y` starts at `cy - (SUB_AFTER_TITLE + (lines.length - 2) * subStep) / 2 + TITLE_DROP` and steps the same.

6. Run it and watch it pass:

```
node --test tests/board-title-wrap.test.js tests/diagram-wrap.test.js tests/board-heat.test.js tests/board-theme.test.js tests/chartroom-badge-room.test.js
```

All pass.

7. Run the fast suite, then commit `lib/diagram/wrap.js`, `lib/chartroom/geometry/scene.js`, `lib/chartroom/geometry/shapes.js` and `tests/board-title-wrap.test.js`:

```
npm run test:fast
```

## Coverage

| promise | task |
|---|---|
| 標題換行不變副標；副標顏色跟節點自己的字色 | Task 1 |
| 其餘 10 項（圓角加粗、主題暗色、`<img>` 暗色、卡片、字母方塊、框免座標、框淡色、等寬吸附、折行、拖動收尾） | struck — 這個任務只做第 2 項；第 1 項已在 0.202.1 落地，其餘各自開任務 |
