---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 Implementation Plan — index

**Goal:** land the 32 entries of the 2026-11-25 patrol, the Pane picks that cannot be opened first, and a script that proves a built screen matches its mockup.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `parseSurvey` | A | K | `parseSurvey(text: string): Survey` in hooks/pane-survey.ts; after A every `survey.picks[i].id` is the entry id whenever line 1 leads the item with `<id> ` or a `## Ready` row's title matches |
| survey line 1 | A | K | `- do now：<id> <title>；<id> <title>；…` — each item opens with the entry id, then a space |
| `foreign.mode` | E | F | lib/profile.js key, machine-only, values `off`, `shadow`, `on`, builtin `off`, read through the same profile reader as `security.local` (lib/profile.js:110) |
| `profile.write` confirm | E | F | lib/profile.js `write(file, key, raw, opts?: { confirm?: boolean })` refuses a non-local `foreign.url` unless `opts.confirm === true`; scripts/task.js `profile set` (:1600) forwards `{ confirm: opts.confirm }` from its `--confirm` flag |
| `processes('*')` | G | I | lib/reap.js `processes(list, fail)` with `list` `'*'` returns every image as `{ pid, ppid, name, cmd, started }[]` |
| `descendants` | G | I | lib/reap.js `descendants(procs, rootPid, exceptPids = []) → number[]`, cycle-safe, excludes `exceptPids` and their subtrees |
| `hooks/pane-survey.ts` | A | B, K | `parseSurvey`, `ROW`, `DO_NOW` as above; B reads it unchanged, K calls `parseSurvey` |
| `hooks/pane-status.ts` | K | A, B | K adds `todoRows(t, mark, inner, cur): Row[]` and `pickRows(survey, inner): Row[][]`, pulled out of `surveyBlock` with its output unchanged; A and B read `surveyBlock` and `Seg.press` as they are today |
| `station-ui/src/components/GatePage.tsx` | A | K | `gateTodosOf` looks a pick up by leading id first; each listed TODO renders as a pressable element K's station side reads |
| `.fankeel/render.json` | B | C, K | B adds `pane-todo` `states.empty` and `act`, and page `pane-todo-412` (viewport `412,900`); every other page unchanged |
| `scripts/render.js` | K | C | K adds `--clip <x,y,w,h\|selector>` and `--ready <selector>`; every existing flag and `index.json` field unchanged |
| `agents/fankeel-render-reviewer.md` | K | C | K adds the clip step and the mockup-match run; the shooting steps C's reshoot follows are unchanged |
| `agents/fankeel-reviewer.md` | J | E | J adds two checks under `## Job`; E reads it unchanged |
| `lib/profile.js` | E | F | `foreign.mode` and `profile.write` confirm, as above; `profileFor(root)` returns the merged keys |
| `scripts/task.js` | F | E | F's `profile set` forwards `--confirm`, as in `profile.write` confirm; `awayPreflight` output order is `…servers, route` |
| `scripts/station.js` | C | G | `killTree` at :225 and the pid start check at :1447-1449, read as they are; C changes neither |
| `lib/reap.js` | G | I | `processes('*')` and `descendants`, as above |
| `skills/fankeel-land/SKILL.md` | G | L | G's Task 3 carries every land skill edit; L reads the close-out steps unchanged |
| `hooks/gate.js` | A | B | A changes only its do-now refusal wording; the survey-pending.json write at :147-166 stays gated on `gate.station`, and B reads it as it is |
| `since` | K | B | hooks/pane-status.ts `since(entry, stage): number | null`, read unchanged; B imports it into hooks/pane.ts `surveyOf` |
| `tests/pane-survey.test.js` | A | B | A edits it in Task 1-2; B runs it read-only in Task 2 step 9 and checks A's version |
| `shoot` clip | K | K | scripts/render.js `--clip x,y,w,h` crops one shot; no other group calls it |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A picks | [2026-11-25-todo-patrol-a-picks.md](2026-11-25-todo-patrol-a-picks.md) | §1 pane-35, survey-8 | `hooks/pane-survey.ts`, `tests/pane-survey.test.js`, `tests/fixtures/pane-survey/`, `tests/gate-survey-links.test.js`, `tests/handoff-donow-route.test.js`, `tests/handoff-patrol-donow.test.js`, `skills/fankeel-survey/SKILL.md`, `lib/handoff.js`, `hooks/gate.js`, `lib/stages.js`, `station-ui/src/components/GatePage.tsx`, `station-ui/src/components/GatePage.test.tsx` | 600 | `parseSurvey`, survey line 1 | none |
| B pane | [2026-11-25-todo-patrol-b-pane.md](2026-11-25-todo-patrol-b-pane.md) | §1 pane-30, pane-33, pane-34 | `hooks/pane.ts`, `hooks/pane-svg.ts`, `tests/pane-remote-press.test.js`, `tests/pane-todo-press.test.js`, `tests/pane-todo.test.js`, `.fankeel/render.json` | 500 | none | none |
| C station | [2026-11-25-todo-patrol-c-station.md](2026-11-25-todo-patrol-c-station.md) | §1 station-117, notify-3, station-ui-12 + station-ui-24 | `station-ui/src/components/Shell.tsx`, `station-ui/src/components/Mobile.tsx`, `station-ui/src/components/Mobile.css`, `scripts/station.js`, `tests/notify-gone-station.test.js`, `assets/station-v2/` | 450 | none | A, B (the reshoot shoots their pages) |
| D ask | [2026-11-25-todo-patrol-d-ask.md](../../99-archive/2026-11-25-todo-patrol-d-ask.md) | §1 judge-9, §2 | `lib/judgepage.js`, `tests/judge-page.test.js`, `skills/fankeel-ask/SKILL.md`, `tests/judge-batch.test.js`, `docs/01-guide/getting-started.md`, `tests/skill-size.test.js` | 450 | none | none |
| E foreign | [2026-11-25-todo-patrol-e-foreign.md](../../99-archive/2026-11-25-todo-patrol-e-foreign.md) | §3 foreign-model-1, foreign-model-2 | `lib/foreign.js`, `scripts/security-local.js`, `tests/security-local.test.js`, `lib/profile.js`, `tests/profile.test.js`, `docs/01-guide/profile.md`, `docs/90-agent/reference/profile-keys.md` | 550 | `foreign.mode`, `profile.write` confirm | none |
| F preflight | [2026-11-25-todo-patrol-f-preflight.md](../../99-archive/2026-11-25-todo-patrol-f-preflight.md) | §3 foreign-model-6, foreign-model-7 | `hooks/dispatch-gate.js`, `tests/dispatch-gate.test.js`, `scripts/task.js`, `tests/away-preflight-env.test.js` | 300 | none | E |
| G land | [2026-11-25-todo-patrol-g-land.md](../../99-archive/2026-11-25-todo-patrol-g-land.md) | §4 land-21, land-22, §6 retro-3 | `lib/reap.js`, `scripts/land.js`, `tests/land-clean-procs.test.js`, `scripts/version.js`, `lib/release.js`, `tests/land-release.test.js`, `skills/fankeel-land/SKILL.md`, `scripts/cite-check.js`, `agents/fankeel-retro.md`, `tests/cite-check.test.js` | 700 | `processes('*')`, `descendants` | none |
| H guard | [2026-11-25-todo-patrol-h-guard.md](../../99-archive/2026-11-25-todo-patrol-h-guard.md) | §5 | `lib/guard.js`, `tests/guard-search-scope.test.js`, `.fankeel/suite.json`, `scripts/ban-check.js`, `tests/ban-check.test.js` | 400 | none | none |
| I borrow | [2026-11-25-todo-patrol-i-borrow.md](../../99-archive/2026-11-25-todo-patrol-i-borrow.md) | §4 stall-3, §6 compact-9, eval-4 | `lib/stall.js`, `tests/stall-report.test.js`, `hooks/compact.ts`, `tests/compact.test.js`, `lib/eval.js`, `tests/eval.test.js`, `docs/90-agent/reference/evals.md`, `lib/stall-report.js`, `skills/fankeel-stall/SKILL.md`, `tests/stall-snap.test.js`, `scripts/eval.js` | 600 | none | G |
| J review | [2026-11-25-todo-patrol-j-review.md](2026-11-25-todo-patrol-j-review.md) | §6 audit-15, dedup-1, build-22 | `skills/fankeel-audit/SKILL.md`, `tests/audit-findings.test.js`, `scripts/memory-check.js`, `tests/memory-check.test.js`, `skills/fankeel/SKILL.md`, `skills/fankeel-design/SKILL.md`, `agents/fankeel-implementer.md`, `skills/fankeel-build/SKILL.md`, `agents/fankeel-reviewer.md`, `tests/build-review-checks.test.js`, `scripts/docs-audit.js`, `.fankeel/audit.json` | 700 | none | none |
| K match | [2026-11-25-todo-patrol-k-match.md](2026-11-25-todo-patrol-k-match.md) | §6 render-12, §8 | `scripts/render.js`, `agents/fankeel-render-reviewer.md`, `tests/render-clip.test.js`, `scripts/mockup-match.js`, `tests/mockup-match.test.js`, `hooks/pane-status.ts`, `skills/fankeel-verify/SKILL.md`, `.fankeel/mockup-match.json` | 700 | `shoot` clip | A, B |
| L docs | [2026-11-25-todo-patrol-l-docs.md](../../99-archive/2026-11-25-todo-patrol-l-docs.md) | §7 | `docs/90-agent/records/task-20261125T080438/design-2.md` | 30 | none | none |

build order: A, B, D, E, G, H, J and L at once; then C (after A, B), F (after E), I (after G) and K (after A, B) at once.

Each task closes its TODO entries through `record.js write` at land, not by editing the entry files; L's closing of stall-2 and station-ui-17 goes the same way.

## Coverage

| spec | group |
|---|---|
| §1 pane-35, survey-8 | A |
| §1 pane-30, pane-33, pane-34 | B |
| §1 station-117, notify-3, station-ui-12, station-ui-24 | C |
| §1 judge-9, §2 ask-5, docs-23 | D |
| §3 foreign-model-1, foreign-model-2 | E |
| §3 foreign-model-6, foreign-model-7 | F |
| §4 land-21, land-22, §6 retro-3 | G |
| §5 guard-20, verify-11 | H |
| §4 stall-3, §6 compact-9, eval-4 | I |
| §6 audit-15, dedup-1, build-22 | J |
| §6 render-12, §8 mockup-match | K |
| §7 design-20, stall-2, station-ui-17 | L |
