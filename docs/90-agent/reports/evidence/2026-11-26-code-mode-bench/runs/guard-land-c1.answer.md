guard-20 — lib/guard.js:1515-1526 refuses root `find` without -maxdepth (2ba06157b); tests/guard-search-scope.test.js:123; 3 stall snapshots 11-26 18:45–19:17 +8 list no `find` suspect; hooks/guard.js:190 covers subagents only (entry only says "consider" main); agents/fankeel-reader.md:53 has the rule. Tests not run — already done — keep; close via record.js at patrol land (untracked patrol-index.md:54)

land-21 — scripts/land.js:103-117 closes claude's whole tree; reapLines :181-185 serves down/no-worktree land (be8d689d5, 33e62e270); tests/land-reap-down.test.js:86,102 and land-clean-procs.test.js:113,176 names seen, not run. No PID ledger: non-search orphans outside the tree, without worktree/scratch/tune match, stay. No live tasklist check — already done — keep; same close

guard-21 — lib/guard.js:1458-1555 refuses untimed wide walks (14777041f, on main); lib/stall.js:236-247,575 reaps and logs orphan searches >10 min, only when snap runs; patrol-design.md:53 records the user's pick (untracked); entry still says decision — already done — keep; same close, no new decision
Optional alternatives for the main-thread gap (hooks/guard.js:190):
1. Keep (recommended): matches existing scope; the reaper backs it up, though it hasn't been checked that it runs reliably.
2. Apply the walk refusal to main thread too: prevents orphans, but also blocks main-session commands.
3. Auto-wrap with timeout: less friction, but rewriting shell is fragile.

land-23 — schema landed: lib/taskcard.js:295, docs/90-agent/reference/task-card.md; unlanded card: lib/taskcard.js:312, scripts/task.js:1761-1766, land.js:404-407 (0d660d71e, 6a29a5121). Diagram, evidence, redo count, schema-driven first screen, user approval remain. No lib/board-mermaid.js or its git history; board-mermaid-design.md is design-intent — event not come — waiting on task-20261125T045906 landing; trim landed work at patrol land
Alternatives once it lands:
1. Mock a real card first: diagram + risk-graded evidence + redo count, with schema-set folds (recommended: entry requires draw-first and user approval; timing already chosen).
2. Evidence and redo count now, diagram later: sooner, but changes the chosen timing and may redo layout.
3. Diagram only: smaller, but leaves proof of correctness missing.
4. Stop at current schema: cheapest, but drops the request.