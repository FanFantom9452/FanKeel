# B2 plan-lint — notes for the plan session

## 1. `scripts/ledger.js` is needed and is in no group's owns — resolved

Resolved: the index now gives B2 `scripts/ledger.js`, and the plan's Task 3 wires it. `renderNote(root, render, claimed)` passes `renderFileRefusal(render, claimed)`; a new `claimedFlows(root, planOpt, n)` reads the plan file and returns `plantasks.flowsClaimed(text, n)` — Task n's flows for `complete <n>`, Task n's for `fix --task <n>`, every task's for `fix` with no `--task`, and none when the plan file is not on disk (the `bounded`/`spike` route, and `tests/render-walk.test.js`'s missing `p.md`). The tests are appended to `tests/render-walk-claimed.test.js`.

`scripts/task.js stage --render` (`:1147`) has no plan on the no-plan route, so it stays on one argument; the design-19 amend (now in Task 3 step 5) lists that.

## 2. Shape of the `budget:` line (not in 共用介面) — resolved

Resolved: the index's 共用介面 row pins it — one bare `budget: <首屏預算的一句話>` line under `## Situation`, not bold, under no other heading. Task 1's `BUDGET_LINE` is now `/^budget:\s*(\S.*)$/`, matched against the untrimmed line, so listed (`- `, `* `), bold, indented and capitalised forms are not the budget; a test case checks each, and one checks a `budget:` under a `###` heading inside `## Situation`.

## 3. The plan-side claim `**Budget:**` is documented only in the lint message — resolved

Resolved: the 共用介面 row pins `**Budget:** `<test file>``, a file among that task's own `Test:` entries, which is what Task 1's lint checks. `skills/fankeel-plan/SKILL.md` is left alone this round, as asked; the rule lives in the lint line, and the design-19 amend records that the skill does not mention `**Budget:**`.
