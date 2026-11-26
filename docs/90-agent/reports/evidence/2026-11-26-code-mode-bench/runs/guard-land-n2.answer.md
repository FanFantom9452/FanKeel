guard-20 — opened lib/guard.js:1519-1525, hooks/guard.js:190; grep: tests/guard-search-scope.test.js:125, agents/fankeel-reader.md:53; landed 2ba06157b, 5b369e73b, 14777041f; main thread declined (c-guard-notes:8); untimed `find .` at the top now refused, superseding one done-clause — already done — waiting on the next /fankeel-stall snapshot showing no orphan `find /`

land-21 — opened scripts/land.js:60-186, scripts/task.js:1769-1773; grep: tests/land-clean-procs.test.js:113,176, tests/land-reap-down.test.js:86,102; landed be8d689d5, 33e62e270. No PID ledger; by code reading, a process cut off from claude's tree is missed unless land.js:137-138 matches it — already done — do now: close at land, noting that limit

guard-21 — opened lib/guard.js:1397-1553, lib/stall.js:184-259,574-575; landed 14777041f, 61bfc5815; subagents only (c-guard.md:24) — already done (user picked (a)+(c)) — do now: close; no new decision
- A (recommended): close; matches the recorded pick and done-clause.
- B: close, file main-thread coverage separately; only if reopening that limit.
- C: add (b), auto-wrapping with timeout; fewer retries, but rewrites commands.

land-23 — opened lib/taskcard.js:289-332, docs/90-agent/reference/task-card.md:1-46, scripts/task.js:1760-1768, scripts/land.js:405-409, lib/gatepage.js:233-236; schema and down card landed (0d660d71e, 6a29a5121). Diagram, evidence, redo count remain (task-card.md:46); real-card approval and schema-driven station folding not seen. No renderSvg in lib, scripts, station-ui/src; task-20261125T045906 records show only surveys — event not come — waiting on board data + Mermaid display landing
- A (recommended): keep waiting, then mock up the card; the user chose this timing.
- B: add the redo count now; the judgement (:198) calls it bounded, though its data source needs a survey and this changes the timing.
- C: do evidence and count now, diagram later; earlier value, but the format may need two approvals.

Notes: the index (todo-patrol-index.md:54) closes land-21 and trims land-23 via `record.js write` at land. These entry files are unmodified; no tests run (read-only).