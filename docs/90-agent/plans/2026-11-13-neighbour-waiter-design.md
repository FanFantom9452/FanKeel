---
status: design-intent
---

# A session that waits on a neighbour wakes up

## The problem

Six sessions between 2026-11-09 and 11-13 stopped at land with `next` saying
they waited for a neighbour — a red test it owned on main, its uncommitted
files, its land — and ended their turn. Nothing woke them, and the neighbour
never knew. `scripts/wait.js --path` (2026-11-09) covers a file claim only.
A zombie neighbour (an entry whose liveness cannot be measured, `lib/live.js`
`isLive` "unknown means live") would make any wait endless.

## The approach

1. **`wait.js --for <session-id>`** — a second mode beside `--path`. It
   exits when the neighbour stops being in the way:
   - `0 down` — its entry is inactive or missing;
   - `0 gone` — active, liveness measured, process not running;
   - `0 moved` — `main`'s HEAD (`git rev-parse <--branch, default main>`)
     differs from the one read at start: something landed, rerun the suite.
     This is `--until-green` without running the suite in a loop — a
     neighbour's fix on main can only arrive as a commit.
   - `3 still held` after `--max` (540 s default) — run it again;
   - `4 presumed gone` — `live.presumedGone` is true: prints the
     `task.js clear <id> --force` line and does not treat it as a release.
   - `1` no such session (mine or theirs).
2. **The marker, on the waiter's own entry** (invariant 1 forbids writing the
   holder's). `wait.js --for` writes `waitingFor: { session, why, since, pid }` (`waitersOn` filters on `pid`, `lib/registry.js:1148`) on
   its own entry through `registry.update` at start (`--why <text>`, default
   `red on main`) and removes it on every exit. It is the one write wait.js
   makes; `--path` mode still writes nothing.
3. **The holder sees it.** A helper `waitersOn(root, myId, liveState)` in
   `lib/registry.js` returns the active, live entries whose
   `waitingFor.session` is me. Shown as
   `有 N 個 session 在等你：<id8> <why>` in
   - `hooks/inject.js` — every prompt of the holder;
   - `task.js land` output;
   - `task.js down` — refuses while N > 0, naming them, unless `--force`.
     A holder that stands down mid-fix releases the waiter onto the same red.
4. **`live.presumedGone(state, sessionId, theirConfigDir, data, now)`** —
   true only when liveness *cannot be measured* for that entry (no state,
   `known: false`, or its config dir unreadable) **and** `registry.isStale`
   (12 h). A measured-live session is never presumed gone, however idle —
   the 0.1 h to 268.5 h measurement behind `live.js:8` still stands. Used by
   `wait.js` and the three display readers that must agree
   (`task.js:389` collisions, `task.js:515` show, `hooks/inject.js:258`):
   a presumed-gone entry drops out of "other live sessions" and the clash
   badge. **Not** used by `lib/guard.js` (blocking stays loud) or
   `hooks/carry.js` (adopt stays strict), nor `lib/suite.js` (already
   filters `isStale`).
5. **The land skill's red stop.** After the `通知鄰座` SendMessage, the
   controller runs `node <plugin>/scripts/wait.js --for <id> --why "<test>"
   --session <me>` with Bash `run_in_background` and ends its turn; the exit
   is the task-notification that wakes it. On `0 moved/down/gone` rerun the
   suite; on `3` run it again; on `4` ask the user about `task.js clear`.
   `next`: `等 <id8>（wait.js --for 已在背景）後重跑 suite`.

## Proves it done

- `tests/wait.test.js`: a waiter started `--for` a seeded live neighbour
  stays (exit 3 at a short `--max`), and exits 0 `down` once the neighbour's
  entry is set inactive mid-wait; its own entry carries `waitingFor` while
  waiting and not after.
- `--for` exits 0 `moved` when a commit lands on the branch mid-wait.
- `tests/live.test.js`: `presumedGone` is false for a measured-live idle
  entry, true for an unmeasurable stale one, false for an unmeasurable fresh one.
- `task.js down` refuses with a live waiter, passes with `--force`; inject
  prints `有 1 個 session 在等你`.
- `tests/guard.test.js` "every active claim blocks" still passes unchanged.

## Not done here

Making `readLive`'s self-check fail less often (`lib/live.js:127`, the
child-session marker) — the root of most `known: false` — is a follow-up.
