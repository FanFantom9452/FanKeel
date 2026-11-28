# E1 shell — notes for the plan stage

1. **render.json (group G).** After Task 2, `#/`, `#/task/<id>` (no `?tab=`) and `#/gate/<id>` draw the PM shell. The ready selectors of `v3-home`, `v3-task` and `v3-gate` (`.fankeel/render.json:68`, `:70`, `:76`) wait for `home-rail`, `task-page` and `gate-page`, so those pages would time out. G should repoint them or retire them. The `v3-task-*` pages that carry `?tab=` keep the old task page.
2. **E2's crossings into E1** (route.ts helpers, the rest of pm/api.ts, `TASKS_MS`, fixtures.ts) are listed with proposed 共用介面 rows in `2026-11-28-pm-station-e2-detail-notes.md`.
