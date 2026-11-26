guard-20 — Opened `lib/guard.js:1458` (root `find` refusal near `:1522`, ahead of `s.scoped` at `:1545`), `tests/guard-search-scope.test.js:125`, 4 agent files with the "no root find" sentence; landed in 2ba06157b and two follow-up fixes. Main thread is excluded (`hooks/guard.js:190`; plan C: declined by user). Close note: guard-21 now refuses untimed `find . -name x` at repo top. Left: no `find /` orphan in next stall snapshot (not checked) — already done — waiting on next `/fankeel-stall` snapshot

guard-21 — Opened `lib/guard.js:1405` (timeout rules), `lib/stall.js:236` (orphan reaper, called at `:575`), `tests/guard-search-time.test.js:41`, `tests/stall-orphan-search.test.js:64`; 14777041f, 61bfc5815. Plan C records the user's pick 擋下加回收 (a+c). `state: decision` is stale. Tests not run; I didn't check that the watchdog is installed — already done — do now (close)
No decision is pending. Alternatives, if reopened:
1. (Recommended) Close as built: it follows the recorded pick.
2. Also refuse untimed walks on the main thread: closes that gap, but reverses the accepted subagent-only limit.
3. Also auto-wrap with timeout (b): fewer retries, but silently rewrites commands.

land-21 — Opened `scripts/land.js:130` (tree reap), `:178` (`reapLines`), `scripts/task.js:1769` (down), `:2229` (no-worktree land), `tests/land-reap-down.test.js:86,102`, `tests/land-clean-procs.test.js:113,176`; be8d689d5, 221adcd9d, 33e62e270. Tests not run. Not covered by this tree walk: processes no longer linked to claude, unless path matching or the search reaper catches them; I saw no launch ledger — already done — do now (close; plan D agrees)

land-23 — Opened `lib/taskcard.js:290` (schema), `docs/90-agent/reference/task-card.md`, `scripts/task.js:1763` (down card), board design §1–5, judgement §1. Schema and missing-card fix landed (0d660d71e, 6a29a5121). Diagram, evidence, redo count and real-card approval remain; the page says so. No `renderSvg` hit in lib, scripts, hooks or `station-ui/src`; task-20261125T045906 shows only a survey commit in `--grep` — event not come — waiting on task-20261125T045906 landing (plan D: trim body to the remainder)
Alternatives:
1. (Recommended) Keep waiting, then show a card sketch in design: the user's recorded choice, and avoids a second diagram format.
2. Build evidence and redo count now, diagram later: earlier value, but the layout gets approved twice.
3. Drop the diagram dependency and ship a text-only card: unblocks it, but misses the requested diagram.

No uncommitted change to `lib/`, `scripts/` or `agents/` bears on these. Untracked patrol plans C and D do (work in progress); untracked `hooks/pane-band.ts` doesn't appear related by name (unopened).