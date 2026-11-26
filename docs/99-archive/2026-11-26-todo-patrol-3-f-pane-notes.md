# F pane — notes for the plan holder

## pane-33 cannot reach its completion condition inside F's `owns`

pane-33's 完成條件 is "render reviewer 回 ship". The three findings left
(`docs/90-agent/reports/2026-11-26-patrol-shots.md:22-25`) come from the page,
not from the Pane:

1. `reflow page: scrolls sideways at width 305 (344 wide)` — the page writer
   `tests/pane-todo-press.test.js:190` lays each open-todo `<button>` with
   `left/top/width/height` in px straight from the hit (`width:328px`), while the
   SVG under it shrinks (`div>svg{max-width:100%}`, `:166`). 16 px body padding
   + 328 px button = 344. Fix: place the buttons in percent of the drawing
   (`left: h.x / W * 100%`, `width: h.w / W * 100%`, the same for y/h against
   the SVG height), or scale `.hit` with the SVG.
2. `tap-target button 328x16` — a Pane row is 16 px (`hooks/pane-svg.ts:189`);
   F's Task 2 makes a pick one 32 px target, still under the 44 floor
   (`lib/probes/a11y.js:12`). A 44 px Pane row would break the 41-column
   terminal grid, so the remaining step is an exemption for terminal-row
   drawings, which needs `.fankeel/render.json` or `lib/probes/a11y.js` —
   group D's files.
3. `overflow pane-todo x` under `--stress` — the `<pre>` rows
   (`white-space:pre`, `:166`) grow with the font; also in the page writer.

`tests/pane-todo-press.test.js` is in no group's `owns`. Either add it to F's
row (one more task, about 40 lines, after Task 2, plus a reshoot of
`pane-todo` / `pane-todo-412`), or leave pane-33 open with an `--append` from
group J and file the exemption under D. F's plan leaves pane-33 open as written.

## Name used that the index does not list

None. `handed` is produced and consumed inside F (Task 1 → Task 2).
