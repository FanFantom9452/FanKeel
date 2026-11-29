# G2 tasks — notes for the plan session

1. **Test paths differ from `owns`.** Each TODO entry's acceptance runs a new file, so the plan uses those (index line 47):
   - tests/station-v3-task-project.test.js (station-121)
   - tests/station-v3-task-updated.test.js (station-123)
   - tests/thread-gap-agree.test.js (station-124)
   - tests/station-v3-tasks-counts.test.js (station-ui-33)

   `tests/thread-missing.test.js` from `owns` does not exist, and no entry names it. The plan does not use it.

2. **tests/thread.test.js is outside every `owns`, but Task 1 modifies it.** Its four summaryOf tests (:44-69) assert the old Coverage-row gap count, 1/0/0/0. Under one shared count they become 3. No fix to station-124 leaves them green. station-124's 不算完成 says only that touching this file is not enough; it does not forbid touching it. Add it to G2's `owns` in the index.

3. **No group owns station-123's screen half.** That half is:
   - station-ui/src/v3/pm/Tasks.tsx, which should show 「在跑 N 分前」
   - station-ui/src/v3/pm/Tasks-age.test.tsx, which its acceptance runs

   G2 lands only the data half (`updatedAt` on rows), so station-123 cannot close at land from G2 alone. A group needs to own those two files, or the entry stays open naming the screen half.

4. **No group owns station-ui/src/v3/pm/api.ts.** It needs `updatedAt: number` on `TaskRow`, and `counts: { projects: number; reqs: number; commits: number; evidence: number }` on `TasksPage`. station-ui-33 lists api.ts. H2 is the natural owner of both type lines; add it to H2's `owns`.

5. **The `counts` meaning G2 produces. H2 should read this before it labels anything:**
   - `projects` is the number of distinct project names over every task the station shows. A task with no `project` field uses its root folder's name (Task 2's `projectOf`).
   - `reqs`, `commits` and `evidence` equal the rows `/station/v3/threads?kind=req|commit|evidence` gives once walked to the end.
   - So `commits` and `evidence` count threadOf's capped lists, at most 20 per R (lib/thread.js:142). They are not raw totals, and a `no-ids` task's `-` placeholder row counts as one req.
   - All four are global: neither `project=` nor the page changes them.

   The 共用介面 cell could carry this sentence.

6. **Cost not measured.**
   - `summaryOf` now runs git (through threadOf) for each task with R ids and ledger ranges.
   - `counts` reads every task's thread on the first request after a restart. Each finished task is memoized under `v3:count|` after that.

   Neither cost was timed against the real ~900-task registry. lib/station-v3-tasks.js:28-31 records a stall of this kind on /threads. If the first request is slow, a follow-up could cap the builds and mark the counts partial. The plan does not do that.

7. **Index lint flags H1 and H2.** It prints `group H1: threadOf from group G2 is not in 共用介面`, and the same for H2. Task 1 keeps `threadOf(root, stamp)`'s signature and output unchanged. The change is that `summaryOf`'s `gaps` now equals Detail.tsx:113's count, and lib/thread.js exports a new `gapsOf(thread) → number`. If H1 or H2 read either, add a 共用介面 row for them.
