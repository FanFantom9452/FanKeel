---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 Implementation Plan — index

**Goal:** run the eval baseline, cut the per-turn injection under a three-part cap, rerun the eval, and land the other do-now entries of the 2026-11-29 patrol.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `docs/90-agent/reports/eval-before-cut.json` | A | D | the file `node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary <path>` writes, run on main before B and C land; D passes it as `<baseline.json>` to `node scripts/eval.js compare` |
| `docs/90-agent/reports/eval-zero-cases.md` | A | D | one `## <case>` section per case (gate-shape, handoff, stage-skip-said, subagent-no-entry), each ending in a line `verdict: fixed <path>` or `verdict: flow defect — <one line>`; D reads it to explain any drop on those four cases |
| `ran:` lines | B | C | `node scripts/task.js stage <survey\|plan\|audit>` runs that stage's fixed commands itself and prints each one's first output line under `ran: <command>`; C cuts the rule lines that tell the session to run those commands and keeps one line on using the `ran:` output |
| `scripts/task.js` | B | C | B owns it; C reads `stage` entry output only |
| caps | C | D | lib/render.js exports `HEADER_CAP = 360`, `ALWAYS_CAP = 880`, `STAGE_CAP = 1750` (bytes, UTF-8) and `BLOCK_CAP = HEADER_CAP + ALWAYS_CAP + STAGE_CAP`; D's design-stage re-measure reads them |
| `counts` | G2 | H2 | the response lib/station-v3-tasks.js builds gains `counts: { projects: number, reqs: number, commits: number, evidence: number }` (Shell.tsx's tab ids); global, ignoring page and `project=`; `commits`/`evidence` count `threadOf`'s lists, capped at 20 per R |
| `fanout.js add` | E | C | `node <plugin>/scripts/fanout.js add --session <id> --stage <stage> --items -` appends items to `fanout-<stage>-pending.json`; the same `write` with `--pending` in place of `--items -` writes from it; lib/workflow-fanout.js exports `PART_MAX` (characters per `add` call). C adds `fanoutPartsLine()` beside `fanoutCommand` (lib/render.js:721) and pushes it after the two workflow-on brief lines (:783, :1045); it carries, word for word, the parts sentence E's plan (2026-11-29-todo-patrol-e-fanout.md, Task 3) writes into the agent files, with `PART_MAX` read from lib/workflow-fanout.js |
| `lib/render.js` | C | B, D | C owns it. B reads `PLUGIN_MARK` (:41) and `newestPlan` (:645), unchanged by C. D reads `HEADER_CAP`, `ALWAYS_CAP`, `STAGE_CAP`, `BLOCK_CAP` and `blockSizes(profile, root, now) → { [stage]: number }`, which after C counts UTF-8 bytes, not characters |
| `lib/stages.js` | C | D | C owns it; D reads `byName(name) → { rules: string[], when: { when, text }[] }` after C's cut, shape unchanged |
| `lib/detail.js` | I | D | I owns it; D reads `transcriptOf`, unchanged by I |
| `skills/fankeel/SKILL.md` | C2 | A | C2 changes only the cap sentence at :279; A reads :172-174 ("say which stages you are skipping and why"), unchanged |
| `tests/stage-registry.test.js` | C | K1 | C changes the :16 import and :37-53 only; K1 runs it read-only after its skill edit |
| `tests/input-check.test.js` | C | C2 | after C Task 1, :133-136 accept `cap 2,990` with either `chars` or `bytes`; C2 runs it read-only after its label change and pins the exact `bytes` text in `tests/inject-docs.test.js` |
| `lib/station-v3-tasks.js` | G2 | H2 | G2 owns it; H2 reads the `counts` shape only |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A eval-base | [2026-11-29-todo-patrol-a-eval-base.md](2026-11-29-todo-patrol-a-eval-base.md) | §1 | `docs/90-agent/reports/eval-before-cut.json`, `docs/90-agent/reports/eval-zero-cases.md`, `evals/` | 200 | `docs/90-agent/reports/eval-before-cut.json`, `docs/90-agent/reports/eval-zero-cases.md` | none |
| B scripts | [2026-11-29-todo-patrol-b-scripts.md](2026-11-29-todo-patrol-b-scripts.md) | §2 | `scripts/task.js`, `tests/stage-ran.test.js` | 400 | `ran:` lines | A |
| C inject | [2026-11-29-todo-patrol-c-inject.md](2026-11-29-todo-patrol-c-inject.md) | §3, §4 | `lib/stages.js`, `lib/stage-registry.js`, `lib/render.js`, `tests/stages.test.js`, `tests/render.test.js`, `tests/inject-caps.test.js`, `tests/stage-registry.test.js`, `tests/profile.test.js`, `tests/stages-intends.test.js`, `tests/input-check.test.js`, `skills/registry.json`, `docs/90-agent/reference/enforcement.md` | 700 | caps | A, B, E |
| C2 inject-docs | [2026-11-29-todo-patrol-c2-inject-docs.md](2026-11-29-todo-patrol-c2-inject-docs.md) | §3 (labels and docs that state the old cap) | `scripts/input-check.js`, `docs/90-agent/reference/registry.md`, `docs/90-agent/reference/subagents.md`, `skills/fankeel/SKILL.md`, `tests/inject-docs.test.js` | 150 | none | C |
| D eval-after | [2026-11-29-todo-patrol-d-eval-after.md](2026-11-29-todo-patrol-d-eval-after.md) | §5 | `docs/90-agent/reports/eval-after-cut.json`, `docs/90-agent/reports/inject-segment-measure.md`, `docs/90-agent/reports/design-split-transcripts.md` | 150 | none | A, C |
| E fanout | [2026-11-29-todo-patrol-e-fanout.md](2026-11-29-todo-patrol-e-fanout.md) | §6 | `scripts/fanout.js`, `lib/workflow-fanout.js`, `tests/fanout-length.test.js`, `tests/fanout-rules.test.js`, `agents/fankeel-judge.md`, `agents/fankeel-brain.md`, `lib/children.js`, `skills/fankeel-design/mockup.md` | 300 | none | A |
| F small | [2026-11-29-todo-patrol-f-small.md](2026-11-29-todo-patrol-f-small.md) | §7 | `lib/upstream.js`, `tests/upstream-negation.test.js`, `tests/upstream-negation-lines.test.js`, `hooks/pane-lang.ts`, `hooks/pane-status.ts`, `tests/pane-todo-press.test.js`, `tests/pane-todo-accept-label.test.js`, `docs/02-architecture/users.md`, `docs/01-guide/development.md`, `tests/users-doc-lines.test.js` | 300 | none | A |
| G1 card | [2026-11-29-todo-patrol-g1-card.md](2026-11-29-todo-patrol-g1-card.md) | §8 station-119, station-120 | `lib/station-v3-card.js`, `tests/station-v3-card.test.js` | 250 | none | A |
| G2 tasks | [2026-11-29-todo-patrol-g2-tasks.md](2026-11-29-todo-patrol-g2-tasks.md) | §8 station-121, station-123, station-124, station-ui-33 data | `lib/station-v3-tasks.js`, `lib/thread.js`, `tests/station-v3-tasks.test.js`, `tests/thread.test.js`, `tests/station-v3-task-project.test.js`, `tests/station-v3-task-updated.test.js`, `tests/thread-gap-agree.test.js`, `tests/station-v3-tasks-counts.test.js` | 400 | `counts` | A |
| H1 detail | [2026-11-29-todo-patrol-h1-detail.md](2026-11-29-todo-patrol-h1-detail.md) | §9 station-ui-32, station-ui-29, station-122 | `station-ui/src/v3/pm/Detail.tsx`, `station-ui/src/v3/pm/Detail.test.tsx`, `station-ui/src/v3/pm/Detail-head.test.tsx`, `station-ui/src/v3/pm/jump.test.tsx`, `station-ui/src/v3/pm/report-table.test.tsx`, `.fankeel/render.json`, `tests/pm-gate-render-rows.test.js` | 400 | none | A |
| H2 shell | [2026-11-29-todo-patrol-h2-shell.md](2026-11-29-todo-patrol-h2-shell.md) | §9 station-ui-30, station-ui-28, station-ui-33 screen | `station-ui/src/v3/pm/Shell.tsx`, `station-ui/src/v3/pm/escape-layers.test.tsx`, `station-ui/src/v3/pm/shell-counts.test.tsx`, `tests/station-todo-form.test.js` | 350 | none | A, G2 |
| I holes | [2026-11-29-todo-patrol-i-holes.md](2026-11-29-todo-patrol-i-holes.md) | §10 | `lib/mdhtml.js`, `tests/mdhtml.test.js`, `tests/design-sources.test.js`, `lib/detail.js`, `tests/todo-done-forged.test.js`, `scripts/todo.js`, `tests/todo-done-verify.test.js` | 400 | none | A |
| J suite | [2026-11-29-todo-patrol-j-suite.md](2026-11-29-todo-patrol-j-suite.md) | §11 | `docs/90-agent/records/2026-11-28-land-test-gaps.md`, `scripts/ban-check.js`, `tests/ban-check.test.js`, `tests/land-gaps.test.js`, `.fankeel/suite.json` | 600 | none | A |
| K1 process | [2026-11-29-todo-patrol-k1-process.md](2026-11-29-todo-patrol-k1-process.md) | §12 build-23, away-16 | `skills/fankeel-build/SKILL.md`, `tests/build-review-checks.test.js`, `docs/90-agent/reports/away-deny-eval.md`, `docs/90-agent/reference/away-stops.md` | 200 | none | A |
| K2 design-runs | [2026-11-29-todo-patrol-k2-design-runs.md](2026-11-29-todo-patrol-k2-design-runs.md) | §12 design-32, design-37 | `docs/90-agent/reports/design-scene-trial.md`, `docs/90-agent/reports/evidence/four-model-station-retest/`, `.fankeel/build/task-20261129T020731/design.md` | 150 | none | A |

build order: A; then B, E, F, G1, G2, H1, I, J, K1 and K2 at once; then C (after B, E) and H2 (after G2); then C2 and D (after C).

After H1 and H2 both land, run `npm --prefix station-ui run build` once and commit `assets/station-v3/`, before verify's render review; no group owns the built bundle.

Each group closes its TODO entries through `record.js write` at land, not by editing the entry files. await-30's closing (§7) goes the same way and needs no task.

Paths in `owns` are the survey's best reading. A planner that finds a file elsewhere names the real path in its plan and says so in its notes.

## Coverage

| spec | group |
|---|---|
| §1 eval baseline, zero cases | A |
| §2 fixed actions into scripts | B |
| §3 three-part cap, header caps, land over cap | C, C2 |
| §4 rule cuts batch 1 | C |
| §5 eval after, segment decision, inject-8 transcripts | D |
| §6 fan-out length | E |
| §7 upstream-1, await-30, pane-39, docs-24, init-5 | F |
| §8 station-119, station-120 | G1 |
| §8 station-121, station-123, station-124, station-ui-33 data | G2 |
| §9 station-ui-32, station-ui-29, station-122 | H1 |
| §9 station-ui-30, station-ui-28, station-ui-33 screen | H2 |
| §10 render-17, test-31, todo-12 | I |
| §11 suite-12, suite-13 | J |
| §12 build-23, away-16 | K1 |
| §12 design-32, design-37 | K2 |
