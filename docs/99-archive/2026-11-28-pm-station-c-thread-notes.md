# C thread — notes for the plan session

Choices made inside the index's fixed `threadOf` shape that groups D and E read; none changes a field.

1. Split plans number tasks from 1 in every group, and `tasks: [{ n, name, why }]` has no group field. A task read through an index gets `name: '<group>: <name>'` (`A: retry loop`); a plain plan's name is unprefixed. If D/E want a separate field, it has to be added to 共用介面.
2. A struck `R` (`reqsOf` `struck: true`) is left out of `reqs` — the shape has no struck flag. The Coverage `struck — <why>` row stays visible only in the plan.
3. `commits[].files` holds at most 20 `path:line` per commit (first changed line of each file, from `git log -U0`), so one bundle commit cannot blow D's 50 KB thread budget. The shape has no count of the dropped paths.
4. `state: 'legacy'` also covers a stamp with no `.fankeel/build/task-<stamp>/` directory and a malformed stamp; `before-design` is a directory with neither a design nor a plan report.
5. For the `no-ids` state the single row's `id` is `'-'`.
6. `summaryOf` gaps = id-carrying, unstruck Coverage rows whose task is missing or not `complete` in the ledger — a git-free stand-in for threadOf's per-R gaps, so the task table's 缺 n can differ from the panel's count of R rows with a gap (no commit / no evidence are not visible without git and evidence files).
7. A commit with no `Fankeel-Req` trailer is attributed to every id its ledger task covers.
