# A pane-replay — notes for the index

Both earlier asks were granted: A owns the four VERSION tests and `hooks/pane-status.ts`, `hooks/pane-lang.ts`, `tests/pane-status-groups.test.js`. The plan now has three tasks, and Task 3 closes pane-31. Three things remain for the session.

## 1. The index's A row `owns` cell does not list the new paths yet

In `2026-11-21-todo-patrol-index.md` at 3dfa3bc99, the Groups table's A row `owns` still lists five paths. The seven added paths turn up in the `## 共用介面` row for `hooks/pane.ts` 的多組進度, as extra cells (`| | undefined, \`tests/agent-type.test.js\`, … | 480`). Rows 19, 20 and 22 of that table have the same stray `undefined` / extra cells. Index lint passes, but the plan's `Modify:`/`Test:` lines are outside the A row's owns cell as written. Move the seven paths into the A row's `owns` cell, and remove the stray cells.

## 2. The four VERSION tests are under `Test:`, not `Modify:`

Under `Modify:`, Task 1 had six entries and lint reported `Task 1: 6 Modify: files, over FILE_CAP (3)`. The four edited test files are now `Test:` entries. fankeel-plan defines `Test:` as "the test files this task writes", so the edits are the same and only the verb differs. `lib/detail.js` is ranged `:740-750` so that Task 1 stays under READ_CAP.

## 3. Outside A's owns: Desktop tab pill count

`hooks/pane-svg.ts:863` `tabCounts` reads only `input.plan`. A multi-group build with no plan claimed therefore shows no count on the 任務 pill. The tasks tab itself draws from `statusRows` rows (`hooks/pane-svg.ts:1013`), so the group rows and the total row do show on Desktop. To get the pill count too, `tabCounts` should prefer `input.total` (`${total.done}/${total.total}`) when `input.groups` has two or more groups. That file is not in any row's owns.
