# Group D notes

The tick, gate-null, 400/405/500, nonce, `nowMs` into `sessionsOf`/`cardOf`/`tabOf` and gate-returns-last-gate rules are now in the index's "v3 HTTP paths", `sessionsOf`, `cardOf` and `tabOf` rows, so they are no longer open here.

Still open for the plan session:

- **The gate route's 200 `null` after an answer.** Group D's Task 2 test answers the held gate through `POST /answer` and then expects `/gate` to return it with `lastAnswer.text` equal to the label it sent. This depends on C's `gateOf` still finding the question after the answer is written. C reads it from the pending file, which hooks/gate.js removes only once it reads the answer, or from the stage report. In the test no hook runs, so the pending file stays. In real use the answer can come after the pending file is gone. If no stage report exists then, `gateOf` returns null, which contradicts "the last gate". That case is C's to cover.
- **`serve(opts.v3Assets)`** is a new test seam that D adds in `scripts/station.js`, so the `/v3` and nonce tests do not depend on group M's build. It is not in 共用介面 because no other group calls it.
