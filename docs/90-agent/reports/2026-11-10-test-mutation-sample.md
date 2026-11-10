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

## Second sample and combined result

A second batch of 30 test files was picked with seed 20261111, excluding every test file of the first batch and every mutated line already used, and run one pick at a time in a separate git worktree of the same HEAD, so no kill can come from another pick's mutation. A code target had its first `===` flipped to `!==` as in the first batch; a markdown target (a text-pin test) had one line blanked, because it has no `===` to flip. Each pick ran `node --test <file>` before and after and was restored each time. Two picks, tests/render-expect.test.js and tests/render-stress.test.js, were already red before any mutation and were dropped for the next spare.

second batch kill rate: 12 of 30 (40%)
combined kill rate: 18 of 60 (30%)

The first batch killed 6 of 30 (20%). The two samples disagree, so 20% is not a stable figure: the second batch is above the 35% line fixed before the run, and the combined 30% is itself only the pooled rate of two different draws.

Of the second batch, 24 picks were code and 6 were text-pin. The code picks killed 12 of 24 (50%); all 6 text-pin picks survived (chartroom-vendor, plan-skill-caps, init-auto-mode, design-rules-motion, explain-dispatch, design-rules-a11y), which is the first sign that tests pinning wording do not notice a deleted line. So the first batch's "all code" sample missed the group that kills least.

The six text-pin survivors, read one by one (2026-11-10, land), sort as follows. Every blanked line was an introductory sentence that none of the tests pins (a skill's `Produces …` or `Puts …` line, a rules module's `Loaded by …` line, the README's provenance line). So each survival says the sample hit an unpinned line, not that the test is empty.

| test | what it pins | class |
|---|---|---|
| chartroom-vendor | the README's list of re-copied core files; its other test runs `validate.js` | deliberate wording pin |
| plan-skill-caps | the plan skill's cap, Dispatch and split rules, which an agent reads as instructions | deliberate wording pin |
| init-auto-mode | init's `/auto-mode-setup` and idle-compaction sentences, tied to init-4 and compact-8 | deliberate wording pin |
| design-rules-motion | the module's Draw and Review sections, a tag on every rule, the settled numbers | deliberate wording pin |
| design-rules-a11y | the same structure for a11y, with its settled targets | deliberate wording pin |
| explain-dispatch | that the report section names fankeel-writer and fankeel-implementer | deliberate wording pin |

None of the six can be replaced by a behaviour test, because what each one guards is prose that a model reads, and no code executes it. None is a deletion candidate. The user decides on any deletion; this sort proposes none.

Nobody has checked which of the 18 survivors are equivalent mutations (a flip that changes no behaviour, so no test could catch it) and which are real gaps; "survived" here only means the test stayed green.

Tests of the second batch whose mutation survived:

- `tests/plantasks-levels.test.js — lib/plantasks.js:97`
- `tests/commit-trailer.test.js — scripts/commit.js:130`
- `tests/chartroom-vendor.test.js — lib/chartroom/README.md:3`
- `tests/station-mobile-others.test.js — lib/profile.js:151`
- `tests/detail-cache.test.js — lib/detail.js:63`
- `tests/plan-skill-caps.test.js — skills/fankeel-plan/SKILL.md:12`
- `tests/suite-tap.test.js — lib/suite.js:84`
- `tests/hook.test.js — lib/hook.js:54`
- `tests/refs.test.js — lib/refs.js:56`
- `tests/init-auto-mode.test.js — skills/fankeel-init/SKILL.md:12`
- `tests/mobile-sources.test.js — lib/mobile.js:75`
- `tests/source.test.js — scripts/docs-check.js:61`
- `tests/gate-check-patrol.test.js — lib/todo.js:122`
- `tests/station-jsqr-served.test.js — scripts/station.js:145`
- `tests/design-rules-motion.test.js — skills/fankeel-design/rules/motion.md:9`
- `tests/explain-dispatch.test.js — skills/fankeel-explain/SKILL.md:12`
- `tests/design-rules-a11y.test.js — skills/fankeel-design/rules/a11y.md:9`
- `tests/station-unreadable-copy.test.js — lib/gatereport.js:31`

Both batches together describe 60 of the suite's test files, not the whole suite.

## Caveats

- The mutation is only the first `===` of the target module. That is often a defensive type check (`typeof x === 'string'`) which a behaviour test may legitimately never exercise. A survivor means "no test pins this line", not "the test is useless".
- Some lines were picked many times: lib/registry.js:102 five times, lib/eval.js:69 three times, lib/guard.js:56 twice, lib/handoff.js:40 twice. The 30 test files hit only 22 distinct mutated lines.
- A first attempt ran the mutators in git worktrees whose base was older than HEAD and was discarded. These numbers come from the main checkout, run in parallel batches of distinct modules, except the lib/registry.js picks which ran one at a time. A kill in a parallel batch could in principle be caused by another batch member's mutation.
- tests/skill-size.test.js already had 1 failing test before the mutation, so its "survived" only means the counts did not change.
- The sample describes these 30 files, not the whole suite.
- No test was deleted or changed. Deletion waits for the user.
