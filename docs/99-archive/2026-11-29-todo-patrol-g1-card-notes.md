# G1 card — notes

- station-119's entry points at scripts/station.js:987 for the `/card` branch. At a6c1576db line 987 is the `tasks` route; the card is served at scripts/station.js:1020-1022 (inside the try at 964-1026 that answers 500). The plan reads it there and does not modify it.
- station-119's 完成條件 asks to remove "the blocks option" from that branch and watch the test go red. The route has no blocks option: it returns `cardOf`'s whole object. The plan's endpoint test asserts the literal `blocks` in the HTTP body, so a route that drops or replaces blocks goes red. No implementer edits scripts/station.js for a mutation run, because the file is not G1's.
- Task 1 reads `worktreeOf` from lib/guard.js, a file no group owns. No cross-group interface is needed.
