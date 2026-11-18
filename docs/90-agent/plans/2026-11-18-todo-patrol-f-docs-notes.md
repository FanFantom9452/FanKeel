# F docs — notes for the plan session

## Owns: `tests/init-docs.test.js:22`, `:46`, `:47`

The coordinator assigned these three lines to F (2026-11-18): they quote "seventeen" / "Fifteen of the seventeen" from `docs/90-agent/reference/subagents.md`, which F rewrites. A Task 3 changes only `:32` (17→18). The index row F's `owns` cell does not yet list `tests/init-docs.test.js`; add it (lines `:22`, `:46`, `:47`) so the path is not shared without a record. Task 2 edits them in the same commit as subagents.md.

`tests/init-docs.test.js:33` (every `agents/` file named in subagents.md) is red from A Task 3 landing until F Task 2 lands; the full suite is red on that one test in between.

## model-3.md moved to Task 1

With `tests/init-docs.test.js` in Task 2, Task 2 would hold four files. The TODO-folder half of docs-19 (`docs/90-agent/todo/model-3.md:12`) moved to Task 1, which now holds foreign-1, station-103 and model-3. Each task is at three files.

## Closes run at land

phone-qr-1, phone-qr-2, security-1, agent-2, away-6 and every do-now entry are closed at land with `todo.js done` (Coverage row). F runs no `todo.js done`.

## Lint line from another group

`flow F3 (tell accounts apart on spend): no task claims it`. F3 is the spend account name, which belongs to group I's `station-ui/src/lib/spend.ts`.

## Not closed here

docs-19 is closed at land with `todo.js done docs-19 --record ...`, per skills/fankeel-land/SKILL.md:162.
