# G station — notes for the index

1. **The `blocks` wiring moved to group L.** The old Task 2 Steps 1–6 are no longer in G. Those were `lib/station-v3-card.js` `changeMapOf`, `types.ts` `blocks?`, the `tests/station-v3-card.test.js` case and its commit. They now belong to `2026-11-28-todo-patrol-6-l-card-wire.md`. G no longer owns or modifies `lib/station-v3-card.js`, `station-ui/src/v3/types.ts` or `tests/station-v3-card.test.js`, and lists them only as `Read:`. G's Task 2 is now the rebuild plus the station-118 close. It has 3 `Modify:` files (`assets/station-v3/app.js`, `app.css`, `docs/90-agent/todo/station-118.md`), which is within FILE_CAP. Step 1 of Task 2 checks that L has landed (`grep -n changeMapOf lib/station-v3-card.js`, `grep -n 'blocks?: Block\[\]' station-ui/src/v3/types.ts`) and stops if it has not.

2. **Rebuild avoids `assets/station-v2/`.** `npm --prefix station-ui run build` also rewrites v2 and the lazy bundles. The working tree already has `M assets/station-v2/app.css` from someone else. So Task 2 builds with `-- --outDir <scratch>/station-v2 --emptyOutDir`, and `v3Out()` writes v3 beside that folder. Only the three v3 files are copied back. Nothing under `assets/station-v2/` is staged.

3. **station-ui-24 cannot close this round.** Its 完成條件 also needs ask-4, pane-21, pane-30, station-ui-21, station-103 and survey-8 closed, and all six are `state: watch` at 878ba5074. Task 3 records the reshoot and the patrol-5 ledger completes with `todo.js amend --append`. It runs `done` and `archive.js` only if those six are no longer watch.

4. **28888 work waits on land.** Task 3 Steps 4–9 need the land release (`version.js`, dist, `claude plugin update fankeel@fankeel`) before 28888 serves this round's bundle. Steps 1–3 (the 28890 fixture shots for station-ui-24 and -27) run during build. Step 5 also checks that the live card carries L's `blocks`.

