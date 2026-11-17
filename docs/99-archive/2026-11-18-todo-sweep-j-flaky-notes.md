# J flaky — notes for the plan stage

1. **A name from P1 that 共用介面 does not list.** Task 2 rewrites the agent-end test that `require`s `lib/agentends.js` and calls `markEnded(root, sessionId, agentId, at)` and `readEnds(root, sessionId) → { [agentId]: ms }`. Both are there today and the test already calls them; J only reads them and lists `lib/agentends.js` under `Read:`. P1 owns that file (it adds `STALL_MS`). The index lint does not flag it today, probably because P1's plan has not been written yet. Either add a 共用介面 row (`markEnded`, `readEnds`, unchanged signatures, P1 → J), or have J wait for P1. Nothing in J depends on `STALL_MS`.

2. **Causes in the source code, which J records but does not fix.** These are listed in the plan's 「原始碼裡的原因」 table, and land should open one TODO for each:
   - `lib/serve.js:153`/`:175`: when the hook starts late, the probe falls to its 250 ms floor, and a station on a loaded machine reads as busy.
   - `lib/agentends.js:39-41`: with `LOCK_MS` at 3000, a lock holder that stalls past 3 s is cleared as stale, and the two writers' updates overlap.
   - `lib/registry.js:340-355`: `renameRetrying` gives up after 50 × 5 ms of EPERM/EBUSY, and `markEnded` then throws.

3. **What I could not check.** The red output from flaky-9 (task-20261116T202620's suite.tap) is no longer under `.fankeel/build/`, so every cause was inferred from the code. flaky-9's "flow 2" was deleted by 9a3a33446 after 0.236.0 shipped.
