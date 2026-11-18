# A guard — notes for the plan holder

1. ~~`lib/guard.js` is in no row's owns.~~ Resolved 2026-11-18: row A now owns `lib/guard.js` and `tests/guard-recursive.test.js`. Task 1 puts pick (1) and (2) in `lib/guard.js` (`searchOf` returns `patterns`, `walledOf(t, top)`, `recursiveSearchReason`); the hook-local copy `searchScopeReason` is gone and Task 1 no longer touches `hooks/guard.js`, so only Task 2 writes it.
2. ~~Dispatch floor.~~ Resolved: both tasks read `implementer, opus, high — class architectural floor`.
