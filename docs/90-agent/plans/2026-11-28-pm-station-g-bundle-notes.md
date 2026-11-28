# G bundle — notes for the plan session

- G does not own a test file. The `pm-tasks` and `pm-tasks-305` rows are checked by an inline `node -e` in Task 1 step 4, not by a committed test. A test like the v3 rows' (`tests/station-v3-budget.test.js:249-275`) would need a new path such as `tests/station-pm-render.test.js` added to G's `owns` cell.
- Task 1's `ready` selector assumes group E draws `data-block="task-table"`, the mockup's name, at both 1440 and 305. That name is not in `## 共用介面`. If E or F's plan names the 任務 table's block, add it there so G's selector is pinned. Until then, Task 1 step 2 checks the built `app.js` and adapts.
- Task 2 measures the Scale row through `serve()` from `scripts/station.js` (group D owns that file). It uses only the existing `serve(opts) → { url, close }` and the `GET /station/v3/tasks` route, which is in `共用介面`. The plan names it through `tests/station-v3-budget.test.js` rather than a `Read:` of D's file, so the index lint stays clean.
- `npm run build` rewrites `assets/station-v2/` too, and G does not own it. Task 1 stops if v2 comes out changed.
- The index's own lint line `station-ui/src/v3/pm/: owned by E and F` is the E/F directory carve-out. It is not G's.
