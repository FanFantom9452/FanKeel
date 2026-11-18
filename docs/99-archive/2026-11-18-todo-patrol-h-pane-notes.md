# H pane — notes for the plan stage

Revised at f537ba8e8. Each task now rewrites the old assertions its own change breaks in `tests/pane-status.test.js`, `tests/pane-svg.test.js`, `tests/pane.test.js` and `tests/overview-parity.test.js`, all four in H's owns now, so the pane tests stay green after every task.

## 1. `tests/pane.test.js` and `tests/overview-parity.test.js` (now in H's owns)

The index added both files to row H. Their edits are now in the plan's steps: Task 1 step 1 has the ` 條` labels (`:1439`, `:1444-1445`, `:1452`, `:1465`, `:1482`, `:1500`, `:1529`, `:1550-1553`). Task 2 step 1 has the no-station block (`:1474` title, `:1486` `fold-todo`). Task 3 step 1 has `tests/overview-parity.test.js` `:60` and `:68-69` (`todo` after `summary`), plus `tests/pane-status.test.js` `:817` (the overview order gains `todo`) and `:1020` (`group: false`). None of these edits was run. I read them off the files at f537ba8e8.

Not checked by running: whether a Desktop overview test in `tests/pane.test.js` also moves once Task 3 adds the empty TODO ring and the always-drawn Agents/Shell boxes. The terminal draws pass no tab (`hooks/pane.ts:1110`), so Task 1's `empty` head does not reach them. I found no exact layer or row-count list on a Desktop overview there (`:1391`/`:1395` are tab-less).

## 2. What changed from the first version, and why

- Task split. `tests/pane-svg.test.js` and `hooks/pane-status.ts` would each have had three writers. So the overview keeping the TODO block, the Agents folds and `AGENT_LEVEL` moved from Task 1 into Task 3. Each task has at most three Modify files. The test files have at most three writers: `tests/pane.test.js` (Tasks 1 and 2, and Task 3 runs it), `tests/pane-status.test.js` (Tasks 1 and 3), `tests/pane-svg.test.js` (Tasks 2 and 3).
- `AGENT_LEVEL` is 20, not 40. I measured about 400 characters of Svg per agent row (the tree at `tests/pane-svg.test.js:896`: 74 rows, 29,567 characters). At 40, that tree draws 362 rows, about 145k, which is over `SVG_MAX` (131072). At 20 it draws 222 rows, about 89k. The mockup's 17 agents still all show.
- `tests/pane-svg.test.js:879`, the overview's 32-row bound, becomes 44. I measured 30 rows at HEAD; the design adds 2 + 7 + at most 4. This is an estimate, not a run.
- `spendSvg` keeps the old alt words, so `tests/pane-svg.test.js:704` and `tests/pane.test.js:1871` need no change.
- EN `foot.langShort` is `Both`, not `雙語`: `tests/pane-lang.test.js:21` refuses CJK in EN.
- A Workflow row reads its steps' total in grey, `共 $1.16` / `total $1.16` (Task 3, word in Task 1). Nothing is counted twice.
- Mockup-review polish: the foot cuts a long model name in its middle (to at least 48px) before `思考` drops, and again before `模型` drops (Task 3 step 4 `fits`/`order`). Task 3 has a test for it: at 232px, `claude-opus-5-5[1m]` keeps 模型 and 思考 and reads `clau…[1m]`. I worked that out by hand (161px of row without the name, 71px of room), not by running it.

## 3. Scope choices the design left open (unchanged)

- The terminal text foot (design §2's sentences) is struck. The approved Approach keeps `footSvg` and adds short labels only.
- The spend list's 主對話 row is titled 主對話, not `主對話 · <model> · <effort>`: `spendWho` carries no model.
