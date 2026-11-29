# F small — notes for the plan stage

1. Paths outside the row's `owns` that the plan writes. No other row owns any of them.
   - `lib/upstream.js` — the negation check lives here (`negations`, `quotedLines`), not in scripts/upstream.js. scripts/upstream.js stays unchanged and is only `Read:`; the new test runs it as the CLI.
   - `tests/upstream-negation.test.js` — its two regression lists assert the old 8 and 10 lines. upstream-1's 要做的 names it.
   - `hooks/pane-status.ts:740-775` — the label is chosen at :770 (`say(lang, 'survey.done')`), not in hooks/pane-lang.ts. It is a one-line-for-one edit, so :1239 and :1243, which Task 3 cites, do not move.
   - `tests/pane-todo-press.test.js` — :121 asserts `完成條件：run: node scripts/a.js` for a three-section entry. pane-39's 要做的 names it.
   - `tests/pane-todo-accept-label.test.js`, `tests/users-doc-lines.test.js` — the new test files that the pane-39 and docs-24 驗收 lines name.

2. The owns cell lists `tests/upstream-negation-lines.test.js`; the plan writes it as given.

3. init-5's `user:` acceptance (Trovara re-runs init and approves the task draft) has no task here. It is the user's own run in another project, and the group's three tasks are full. At land, init-5 closes only if the user confirms that run. Otherwise the land record names it as the one open item.

4. await-30 has no task (index line 46). It is closed by `record.js write` at land.

5. `tests/users-doc-lines.test.js` carries `@docs` because it reads the live docs tree (suite-8), so it leaves `suite.js --fast`. Adding it to `.fankeel/suite.json`'s `docs` tier is outside this row's `owns` and is not done. The whole `npm test` still runs it.

6. upstream-1's rule, as measured against the plan's arithmetic. These numbers were not run on a changed lib.
   - workflow-users-first drops :19, :33, :34 and :35, whose negations are all inside 「…」. :23, :121, :150 and :209 stay.
   - todo-skill-injection drops :54 and :63 (TODO list rows) and :122 and :135 (`pro:` and `option:`). :90, :91, :162, :228, :238 and :271 stay.
   - :271 is a 人類的回答 table row. Table rows stay scanned by design (tests/upstream-negation.test.js:54), so it is left in.
