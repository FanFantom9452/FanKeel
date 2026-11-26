guard-20 — opened lib/guard.js:1224-1229, :1509-1527, :1563-1566, hooks/guard.js:190; 2ba06157b, 5ba302a40 landed; agent sentence present (agents/fankeel-reader.md:53); main thread stays unguarded, declined per untracked c-guard-notes.md:8; `find . -name` at the top is now refused unless timed — already done; the stall-snapshot clause is open — waiting on the next /fankeel-stall snapshot

guard-21 — opened lib/guard.js:1405-1456, :1489-1544, lib/stall.js:184-259, tests/guard-search-time.test.js:125-130; 14777041f, 61bfc5815 landed refuse-plus-reap, your pick per todo-patrol-design.md:53 (untracked); log test at tests/stall-orphan-search.test.js:64; subagents only — already done (entry still `decision`) — do now (close)
Alternatives if reopened:
1. Close as built (recommended): it records your pick, and test names cover the done-when.
2. Also refuse untimed walks on the main thread: covers more, but interrupts your own session, and the pick excluded it.
3. Also auto-wrap commands in `timeout`: fewer retries, but silently changes commands.

land-21 — opened scripts/land.js:55-188, scripts/task.js:1759-1773, :2226-2234; be8d689d5, 33e62e270 close the claude process tree (replacing the PID ledger); tests at tests/land-reap-down.test.js:86, :102 and land-clean-procs.test.js:113, :176; untracked d-card-notes.md:11 says it closes with that commit. Limit: the tree walk isn't shown to catch orphans whose parent chain is gone; stall.js reaps only searches. I saw no real @slow Chrome run followed by `tasklist` — already done in code; real-run check unverified — do now (close, noting both)

land-23 — opened lib/taskcard.js:286-340, scripts/task.js:1759-1767, scripts/land.js:404-409, lib/gatepage.js:225-253, docs/90-agent/reference/task-card.md, judgement :198-209; 0d660d71e, 6a29a5121 landed the missing-card fix and schema; diagram, evidence section and redo count remain, as does your approval of a real card; I saw no station use of `shown`. A lib/scripts grep found no `renderSvg` — event not come — waiting on board-Mermaid (task-20261125T045906); needs the user afterwards. Cut the body to what remains (todo-patrol-design.md:64)
Alternatives:
1. Keep waiting, then mock up the card (recommended): your recorded timing; avoids a second diagram format.
2. Ship redo count and evidence now: the judgement calls the count bounded; its data source needs a survey.
3. Use the current board renderer now: earlier diagram, likely rework.
4. Stop at the schema: cheapest, but drops the diagram and evidence.

Tests were not run.