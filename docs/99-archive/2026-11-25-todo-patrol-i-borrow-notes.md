# group I borrow — notes for the plan session

## 1. Paths folded in (closed)

The index's `owns` cell for I now holds `lib/stall-report.js`, `skills/fankeel-stall/SKILL.md`, `tests/stall-snap.test.js` and `scripts/eval.js`. The work these notes used to ask for now sits in the plan:
- Task 1 steps 3, 7 and 9: `'suspects'` in tests/stall-snap.test.js KEYS (plus `allProcs: () => []` in its `fake()`, so no snap test lists the real machine), the `## 可疑的長命程序` report section, and the three skill edits.
- Task 1 step 10: the 完成條件 rerun, on the copy at `.fankeel/build/task-20261125T124742/scratch/stall-2026-11-24.jsonl` (the original is pruned at 2026-11-27T00:00Z).
- Task 3 step 6: scripts/eval.js:220 sends `ev.inputOf(c)`.

At plan time all of Task 1 and the Task 3 scripts/eval.js step were applied to a trial copy under `.fankeel/build/task-20261125T124742/scratch/i-try/`. tests/stall-report.test.js, stall-snap.test.js, stall-parent.test.js (43 tests), eval.test.js and skill-size.test.js passed. The rerun on the 11-24 copy listed the three orphan find.exe first (pids 52488, 52244, 9200), each with 「parent 不在」.

## 2. Still open for whoever reads the first real report

On win32 a whole-image listing holds many long-lived processes whose launcher has exited, for example explorer.exe. `orphan` alone may fill the ten slots below the root scans. That is accepted in Risks; if the first real report is all such noise, it becomes a new TODO.

## 3. compact-9, observed at plan time (not a path request)

Of 99 `isCompactSummary` lines in this project's transcripts:
- all 99 carry the built-in summary sections;
- 78 also carry fankeel's `--session <id>` line.

So `$.session.compact({ instructions })` (hooks/compact.ts:143) looks like it appends to the built-in prompt rather than replacing it. Task 2 still measures real corrections before deciding. The likely outcome is `measured-no-change`, which flips the judgement and puts retro-3 first.
