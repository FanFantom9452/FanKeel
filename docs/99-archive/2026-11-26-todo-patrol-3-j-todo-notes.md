# J todo — notes for the plan session

1. **FILE_CAP, cleared.** The row now owns 9 entry files. test-19 moved to group I. agent-4, audit-1, build-17 and chartroom-1 dropped out because they already carry `stamp: 2026-11-26` at cf4e5fd27. The plan has three tasks of three `Modify:` files each.

2. **No state verb in todo.js.** `scripts/todo.js` has `new`, `done`, `amend`, `list` and `migrate`. `amend` takes only `--timing`, `--group`, `--stamp` and `--append` (`lib/todo.js:607-663`). So each task changes the `state:` line by hand and then uses `amend` for everything else. A `todo.js move <id> --state <s>` would remove the hand edit, but J does not own `scripts/todo.js` or `lib/todo.js`.

3. **Blocked or Watch, against the gate text.** The gate option said the entries left only for acceptance go to Blocked. The plan follows `docs/90-agent/reference/todo.md:78-79` instead:
   - Watch: ask-4, compact-9, pane-34, pane-35 and survey-8. Each waits on something the user, or one particular compaction, runs into.
   - Blocked: station-ui-12, -24 and -27 (a recapture a session can do), and verify-11 (`on: 12-25`).
   If the plan gate wants all of them under Blocked, the plan's Risks section gives the edit to make.
