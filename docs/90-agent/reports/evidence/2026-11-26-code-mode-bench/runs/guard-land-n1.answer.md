guard-20 — opened `lib/guard.js:1302-1309,1519-1525`, `hooks/guard.js:190`, `agents/fankeel-{reader:53,implementer:30,verifier:37,render-reviewer:25}.md`; 2ba06157b; no root `find` among cmd fields in two 11-26 snapshots (10:45Z, 11:04Z); main-session cover declined (group C notes) — already done — do now: close, noting guard-21 supersedes the "`find . -name x` allowed" case

land-21 — opened `scripts/land.js:130-186`, `scripts/task.js:1769-1772,2226-2232`, `lib/reap.js:54-76`, `tests/land-reap-down.test.js:86,102,117` (not run); be8d689d5, 33e62e270. A real @slow + shell run wasn't observed; by the code, an orphan cut off from claude's tree isn't tree-reaped — already done — do now: close, as design §4 says

guard-21 — opened `lib/guard.js:1397-1553`, `lib/stall.js:235-258`; 14777041f, 61bfc5815; user picked block + reap. Refusal covers subagents only (`hooks/guard.js:190`); reaper covers find/grep/rg/du only — already done — do now: close
- A (recommended): close as built; matches that pick.
- B: also refuse in the main session; stops untimed walks at source, adds friction.
- C: have PreToolUse add `timeout`; fewer retries, but rewrites commands.
- D: widen the reaper to PowerShell/cmd walks; needs safe process identification.

land-23 — opened `lib/taskcard.js:253-336`, `scripts/task.js:1760-1767`, `scripts/land.js:399-413`, `lib/gatepage.js:170-198`, `station-ui/src/components/Session.tsx:353-396`, the card reference page, the board-mermaid design; 0d660d71e. Schema and down card landed. Diagram, evidence, redo count and real-card approval remain; the card tab doesn't use `shown`. No `lib/board-mermaid.js`; that design is still design-intent — event not come — waiting on board/Mermaid landing (task-20261125T045906)
- A (recommended): wait; keeps the user's recorded timing and draws the card once.
- B: split off evidence + redo count now; earlier data, two format changes.
- C: fold board-mermaid into this task; removes the wait, much larger.
- D: drop the diagram; simpler, but loses a requested feature.

All three closes are pending land: group index line 54 routes them through `record.js write`.