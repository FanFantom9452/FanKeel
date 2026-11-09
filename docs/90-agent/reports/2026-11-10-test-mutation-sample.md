---
status: current
---

# Mutation sample of the test suite

This report covers 30 of the suite's test files, picked with seed 20261110, so every number describes this sample and not the whole suite.

Each pick got one change: the first `===` in the module the test requires was flipped to `!==`, the test was run before and after, and the file was restored. A test that fails after the change "killed" the mutation; one that still passes "survived".

kill rate: 6 of 30 (20%)

| test | mutated | kind | result |
|---|---|---|---|
| tests/verify-map-wiring.test.js | lib/docs.js:165 | code | survived |
| tests/station-answer.test.js | lib/registry.js:102 | code | survived |
| tests/live.test.js | lib/live.js:112 | code | killed |
| tests/station-focus-shell-load.test.js | lib/station.js:79 | code | survived |
| tests/skills-refs.test.js | lib/skills.js:29 | code | survived |
| tests/quota-series.test.js | lib/quota.js:29 | code | survived |
| tests/gate-links.test.js | lib/render.js:45 | code | survived |
| tests/mobile-diagrams.test.js | lib/mobile.js:74 | code | survived |
| tests/eval-gate-handoff.test.js | lib/eval.js:69 | code | survived |
| tests/record.test.js | lib/registry.js:102 | code | survived |
| tests/station-gather-cache.test.js | lib/registry.js:102 | code | survived |
| tests/sensitive-path.test.js | lib/sensitive.js:28 | code | killed |
| tests/escape-scan.test.js | lib/cjk.js:32 | code | killed |
| tests/eval.test.js | lib/eval.js:69 | code | killed |
| tests/shelf.test.js | lib/shelf.js:75 | code | killed |
| tests/guard-detach.test.js | lib/guard.js:56 | code | survived |
| tests/dirty.test.js | lib/dirty.js:132 | code | killed |
| tests/eval-replay-nothing-fixture.test.js | lib/eval.js:69 | code | survived |
| tests/render-approval.test.js | lib/stages.js:143 | code | survived |
| tests/gate-plain.test.js | lib/plain.js:105 | code | survived |
| tests/guard-split.test.js | lib/guard.js:56 | code | survived |
| tests/handoff-patrol-split.test.js | lib/handoff.js:40 | code | survived |
| tests/await-pending.test.js | lib/handoff.js:40 | code | survived |
| tests/skill-size.test.js | scripts/input-check.js:92 | code | survived |
| tests/profile-table.test.js | scripts/profile-table.js:28 | code | survived |
| tests/await-stale.test.js | lib/registry.js:102 | code | survived |
| tests/render-skip-gone.test.js | lib/ledger.js:62 | code | survived |
| tests/registry-seen.test.js | lib/registry.js:102 | code | survived |
| tests/context-budget.test.js | lib/context.js:84 | code | survived |
| tests/diagram-board.test.js | lib/board.js:119 | code | survived |

survived: tests/verify-map-wiring.test.js — lib/docs.js:165 (code)
survived: tests/station-answer.test.js — lib/registry.js:102 (code)
survived: tests/station-focus-shell-load.test.js — lib/station.js:79 (code)
survived: tests/skills-refs.test.js — lib/skills.js:29 (code)
survived: tests/quota-series.test.js — lib/quota.js:29 (code)
survived: tests/gate-links.test.js — lib/render.js:45 (code)
survived: tests/mobile-diagrams.test.js — lib/mobile.js:74 (code)
survived: tests/eval-gate-handoff.test.js — lib/eval.js:69 (code)
survived: tests/record.test.js — lib/registry.js:102 (code)
survived: tests/station-gather-cache.test.js — lib/registry.js:102 (code)
survived: tests/guard-detach.test.js — lib/guard.js:56 (code)
survived: tests/eval-replay-nothing-fixture.test.js — lib/eval.js:69 (code)
survived: tests/render-approval.test.js — lib/stages.js:143 (code)
survived: tests/gate-plain.test.js — lib/plain.js:105 (code)
survived: tests/guard-split.test.js — lib/guard.js:56 (code)
survived: tests/handoff-patrol-split.test.js — lib/handoff.js:40 (code)
survived: tests/await-pending.test.js — lib/handoff.js:40 (code)
survived: tests/skill-size.test.js — scripts/input-check.js:92 (code)
survived: tests/profile-table.test.js — scripts/profile-table.js:28 (code)
survived: tests/await-stale.test.js — lib/registry.js:102 (code)
survived: tests/render-skip-gone.test.js — lib/ledger.js:62 (code)
survived: tests/registry-seen.test.js — lib/registry.js:102 (code)
survived: tests/context-budget.test.js — lib/context.js:84 (code)
survived: tests/diagram-board.test.js — lib/board.js:119 (code)

## Reading

6 of 30 mutations were killed (20%); 24 survived. The killed ones are tests/live.test.js, tests/sensitive-path.test.js, tests/escape-scan.test.js, tests/eval.test.js, tests/shelf.test.js and tests/dirty.test.js: each really notices when the line it exercises flips. The other 24 never noticed the flip, which means no test in that file pins that particular line. It does not mean the test is useless.

All 30 picks are `code` kind; this sample has no text-pin test, so there is nothing to classify as deliberate wording pin, replaceable by a behaviour test, or deletable.

## Caveats

- The mutation is only the first `===` of the target module. That is often a defensive type check (`typeof x === 'string'`) which a behaviour test may legitimately never exercise. A survivor means "no test pins this line", not "the test is useless".
- Some lines were picked many times: lib/registry.js:102 five times, lib/eval.js:69 three times, lib/guard.js:56 twice, lib/handoff.js:40 twice. The 30 test files hit only 22 distinct mutated lines.
- A first attempt ran the mutators in git worktrees whose base was older than HEAD and was discarded. These numbers come from the main checkout, run in parallel batches of distinct modules, except the lib/registry.js picks which ran one at a time. A kill in a parallel batch could in principle be caused by another batch member's mutation.
- tests/skill-size.test.js already had 1 failing test before the mutation, so its "survived" only means the counts did not change.
- The sample describes these 30 files, not the whole suite.
- No test was deleted or changed. Deletion waits for the user.
