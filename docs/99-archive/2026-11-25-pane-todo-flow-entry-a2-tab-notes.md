# A2 notes: for the session that holds the index

For the session that holds the index `2026-11-25-pane-todo-flow-entry-index.md`. `ledger.js lint` on the A2 plan is clean (code lines in fences under LINE_CAP 800).

## 1. Resolved in this revision

- Each task has its own new test file: Task 1 `tests/pane-todo.test.js`, Task 2 `tests/pane-todo-svg.test.js`, Task 3 `tests/pane-todo-press.test.js`. The `written by Tasks 1, 2, 3` finding is gone.
- The assertions in `tests/pane-status.test.js` and `tests/pane-svg.test.js` that the notes→todo change breaks are fixed inside the tasks, as `Test:` entries with the new lines in fences:
  - Task 1 (its `TABS` / `OWN` / summary / `RAILS` change): `tests/pane-status.test.js:30` (`RAIL` gains `survey: SECOND`, because `:52` deep-compares it with `RAILS`), `:749`, `:775-776`, `:816` (now `tasks: [..., 'notes']` and `todo: ['view']`), `:854`, `:856` (now `view({ tab: 'todo', survey: null })` is `[]`), `:952`, `:1037`, `:1062`; `tests/pane-svg.test.js:494`, `:505-507` (press the Tasks pill, `hits[3]`, alt `▸任務`), `:570`.
  - Task 2 (its `cardsOf` change): `tests/pane-svg.test.js:527`, `:532` (the card opens `▸任務`).
  - `tests/pane-status.test.js:952` was missing from the previous notes: it loops over `'notes'` as a tab, and with `OWN.notes` gone `statusRows` would throw there.
  - Between Task 1 and Task 2 one test fails by design: `tests/pane-svg.test.js` `every Client hit layer lies over its Svg row…` (the notes card still opens the old notes tab). Task 1's last step names it.
  - `tests/pane-svg.test.js` is written by Tasks 1 and 2, which is within SHARED_CAP.
- Task 3's `REPORT` now follows A1's grammar: rows under `## Ready` / `## Needs a decision`, do-now titles matched to rows by title, the closing `（…）` or the evidence as the reason, `unknown: none` = 0, `skipped: 3 個…` = 3. The first test in `tests/pane-todo-press.test.js` asserts A1's parse of it (ids, reasons, raw group name, counts) before anything is drawn.
- `hooks/pane-gate.ts` is Read only (`taskDir`, `:9-14`). No group modifies it.

## 2. Points the A2 plan decides, for the reviewer

- **Group names.** A2 groups by verdict, as the mockup (`T_GROUP`, mockup.html:355) and design-2.md:37 (`要你決定 2 · 等 5 · 保留 37`) do. It ignores A1's `## ` headings: `surveyBlock` takes `survey.groups.flatMap(g => g.rows)`, skips `now` rows, and draws one press row per verdict in `GROUP_ORDER` ask → wait → keep → other, with the words `survey.g.ask` 要你決定, `survey.g.wait` 等, `survey.g.keep` 保留 and `survey.g.other` 其他 (EN needs you / waiting / kept / other). **`other` goes last as 其他**, so a row whose verdict A1 could not name is still drawn, not dropped. The press's `arg`, `Act.group` and `todoGroup` hold the verdict key. A1's `Survey` shape does not change.
- **Known edge.** A1 takes the picks out of `groups` (`todosOf`, A1 plan :302-305), so a `now` row is left in a group only when the `- do now：` line does not name it. A2 skips such a row as the reviewer asked, so the tab does not draw it. If it should be drawn, put it under 其他. That is a one-line change to the `rest` filter.
- **A quoted first line as the conclusion.** A1 notes (1): a patrol report's conclusion is its first line, `> fankeel map — …`, because that is how lib/gatereport.js parses it. A2 draws `conclusion` as it is given, so on a patrol report the TODO tab shows that quote. Skipping `> ` lines would have to change lib and A1 together. It is not done here.
- `hooks/pane-svg.ts:277` (`headOf`) needs no edit. The new fold `survey` gets the word `fold.survey` in `hooks/pane-lang.ts`.
- The 讀不到 · 不確定 · 略過 counts are drawn on their own row under `讀了 N 個檔`. Beside it, `fit()` would cut them at 41 columns. The mockup draws them in the head at 72 columns.
- The `pane-todo` page's `src` names `tests/pane-todo-press.test.js`, the file that writes the page, and `hooks/pane-survey.ts`.
