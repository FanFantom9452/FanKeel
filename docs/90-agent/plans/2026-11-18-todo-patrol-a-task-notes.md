# A task — notes for the plan stage

## Owns: resolved

The index now gives A `.claude-plugin/plugin.json`, `tests/agents.test.js` and `tests/init-docs.test.js`, with the `fankeel-todo-writer` row in `## 共用介面`. Registration sits in Task 3 (agent file + manifest + `NAMES`/`EFFORT` + 17→18). Task 2 would have had four `Modify:` files (FILE_CAP 3, `lib/plantasks.js:446`), so the found: check (task.js, record.js) and the agent are separate tasks.

## One test stays red until F

`tests/init-docs.test.js:33` asserts every file in `agents/` is named in `docs/90-agent/reference/subagents.md`. That file is F's; until F adds the `fankeel-todo-writer` row, that one test fails after A's Task 3. `:22`, `:46`, `:47` still match "seventeen" and stay green until F changes the wording — F has to change those three assertions too when it writes "eighteen", and `tests/init-docs.test.js` is A's, not F's. Either F's row also owns `tests/init-docs.test.js` for that edit, or A's Task 3 is run after F and updates `:22`/`:46`/`:47` (the counts "Fifteen of the seventeen … `Bash`" become "Sixteen of the eighteen"). The plan does not write those three lines because the wording is F's to choose.

## Stage rule

The sentence telling stages to write `found:` belongs to D (`lib/stages.js`); A does not write it.
