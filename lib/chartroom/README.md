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
docs/99-archive/2026-11-08-gate-board-design.md §5, §6, §8; first vendored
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
