# Group C notes — for the index

Settled on 11-27 and dropped from this file: C depends on A and B, B keys session rows on the session id, `GateSummary.root`, and C's Row comes from `sessionsOf(model, { q: id })`.

1. **`cardOf` and `tabOf` take no `nowMs` in 共用介面, but the Tick row says every relative time is measured from `nowMs`.** D calls them with `{ model, memo }` (d-routes Task 1, `with3`). C's `tickOf` reads an optional `opts.nowMs` and falls back to `Date.parse(model.generatedAt)`, so no body reads `Date.now()` and one model gives one body.
   - Proposed fix: add `nowMs?: number` to both opts in 共用介面.
   - D would then pass `with3 = { model, memo, nowMs }`.
   - Without that change, C's bodies stay stable within one model, and D's 304 still holds.
2. **Settled 11-27 (review fix): answered gates.** `gateOf` keeps a filed gate after its answer; a hook-held question with no gate block is `null` once answered (hooks/gate.js removes the pending file). G reads `null` or `lastAnswer.at > askedAt` as answered and draws the receipt. C's constraints, code comment and two Task 2 tests say so.
3. **Measured for the spec's unverified line (11-27, this machine):**
   - Of 503 transcripts, the most chat messages in one is 329. That file is 36.2 MB; its messages are 148,717 B as `{ who, at, text }`, and the last 300 are 138,321 B.
   - The most-claimed task has 60 files, 1,057,113 B in all, so the 200 KB diff cap cuts real tasks.
   - The 4,000-message extreme in design-2's data table has not occurred yet. The 300-message cap holds it.
