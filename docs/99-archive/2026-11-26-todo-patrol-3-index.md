---
status: current
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 Implementation Plan — index

**Goal:** land the 18 do-now entries of the 2026-11-26 patrol and the Pane picks shown twice, move the 9 entries that only wait on a check out of Ready, and measure the suite last.
**Spec:** [survey.md](../records/task-20261126T144538/survey.md)
**Planned at:** cf4e5fd27

The spec is the survey report: it has no numbered sections, so a group's spec cell names the entry ids under its `## Ready`, `## Needs a decision` and `## Blocked` rows, each quoted with its verdict and the user's answer where the gate took one (docs/90-agent/records/task-20261126T144538/survey-answer.md).

User answers this plan carries, verbatim from the gate:
- 規則去重 → 標為刻意保留 (dedup-1)
- 點擊區 → 讓 input 蓋滿選項 (station-ui-26)
- guard 當掉 → 只有 guard 擋下 (guard-22)
- 清單歸屬 → survey 後交給 Tasks；the user's own words on the earlier gate: 「TODO 可以查看所有的這樣 從 OVERVIEW 跳轉過去的功能 然後 TASKS 是這次包含進來的 TODO 還有任務」

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `why.js` term groups | A | B | `node scripts/why.js <term>[,<alias>...] [<term>...]` — commas join aliases into one group; a hit needs any alias of every group; `git log` side runs `--all-match` with one `-E --grep '(a\|b)'` per group |
| `why.js --files` | A | B | `node scripts/why.js --files <groups...>` prints one line per file, `<path>  <groups hit>/<groups>  <title-or-pick hit: y\|n>  <lines>  <date>`, sorted by those four columns in that order, descending; default output (no flag) is unchanged |
| judgement `related:` | A | B | a judgement file's header may carry `related: <path>[, <path>...]` or `related: none (<terms tried>)`; scripts/judge.js HEADER accepts it and `record` copies it into frontmatter as `related:` |
| `scripts/judge.js` | A | B | `judge.js record --session <id> --brief <p> --answer <p> --slug <s> --model <m> --root <d> --project <d>` files the answer whole under the judgements bucket, unchanged by A apart from HEADER/`related:` |
| `scripts/why.js` | A | B | B's skill text names the two forms above and reads why.js unchanged |
| `hooks/pane-status.ts` | F | H | F changes picksBlock/surveyBlock ownership of the picks; H fixes strict warnings in it only after F lands |
| `hooks/pane-svg.ts` | F | H | same as above |
| `lib/probes/a11y.js` | D | E | E reads only the `tap-target <sel>: <w>x<h>, needs 44x44` and `tap-spacing <a>\|<b>: <n>px apart, needs 8` finding lines and that a target's size is its own `getBoundingClientRect()` (:31, :39, :125); D's render-13 adds the accessible-name check without changing those lines |
| `.fankeel/render.json` | D | E | E reads the `f-gate-survey` and `work-gate` page rows (url, ready) and the 28890 / 28891 `origins[].start`; D's render-15 adds a key without renaming or removing these |
| `lib/probes/stress.js` | D | E | E reproduces station-ui-25 with `node scripts/render.js --stress` after D; D keeps the `--stress` flag and adds levels, never renames it |
| suite timing | every group | I | I runs `node scripts/suite.js` three times in a row (test-19's 完成條件 asks for 連續三次綠), after every other group lands, with fewer than 10 `node.exe` running |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A why | [2026-11-26-todo-patrol-3-a-why.md](2026-11-26-todo-patrol-3-a-why.md) | Ready why-3, why-4, judge-10 | `scripts/why.js`, `tests/why.test.js`, `scripts/judge.js`, `tests/judge-related.test.js` | 450 | `why.js` term groups, `why.js --files`, judgement `related:` | none |
| B ask | [2026-11-26-todo-patrol-3-b-ask.md](2026-11-26-todo-patrol-3-b-ask.md) | Ready judge-11, ask-7 | `agents/fankeel-judge.md`, `tests/judge-missed.test.js`, `skills/fankeel-ask/SKILL.md`, `tests/why-skills.test.js` | 200 | none | A |
| C guard | [2026-11-26-todo-patrol-3-c-guard.md](2026-11-26-todo-patrol-3-c-guard.md) | Ready guard-22 (Needs a decision, answered), dedup-1 | `.claude-plugin/plugin.json`, `tests/guard-onfailure.test.js`, `docs/90-agent/reference/enforcement.md`, `.fankeel/audit.json` | 150 | none | none |
| D render | [2026-11-26-todo-patrol-3-d-render.md](2026-11-26-todo-patrol-3-d-render.md) | Ready render-13, render-14, render-15 | `lib/probes/a11y.js`, `lib/probes/stress.js`, `scripts/render.js`, `tests/probe-a11y-name.test.js`, `tests/probe-stress-levels.test.js`, `tests/render-contrast.test.js`, `.fankeel/render.json` | 600 | `lib/probes/stress.js` | none |
| E station | [2026-11-26-todo-patrol-3-e-station.md](2026-11-26-todo-patrol-3-e-station.md) | Ready station-ui-26, station-ui-25 | `station-ui/src/components/Work.css`, `station-ui/src/components/GatePage.tsx`, `station-ui/src/components/GatePage.css`, `station-ui/src/components/GatePage.test.tsx`, `station-ui/src/components/Mobile.css`, `station-ui/src/components/Mobile.test.tsx`, `assets/station-v2/` | 400 | none | D |
| F pane | [2026-11-26-todo-patrol-3-f-pane.md](2026-11-26-todo-patrol-3-f-pane.md) | Needs a decision (Pane picks shown twice), Ready pane-33 | `hooks/pane-status.ts`, `hooks/pane-svg.ts`, `tests/pane-picks-tab.test.js`, `tests/pane-todo.test.js`, `tests/pane-status.test.js`, `tests/pane.test.js`, `docs/90-agent/todo/pane-36.md` | 550 | none | none |
| G misc | [2026-11-26-todo-patrol-3-g-misc.md](2026-11-26-todo-patrol-3-g-misc.md) | Ready sessions-5, foreign-model-3, hooks-3 | `scripts/sessions.js`, `tests/sessions.test.js`, `bench/security-screen/`, `lib/bench.js`, `tests/bench-foreign-runner.test.js`, `hooks/stop.js`, `docs/90-agent/reference/subagents.md` | 500 | none | none |
| H strict | [2026-11-26-todo-patrol-3-h-strict.md](2026-11-26-todo-patrol-3-h-strict.md) | Ready mod-2 | `hooks/mod.ts`, `hooks/pane-agents.ts`, `hooks/pane-bar.ts`, `hooks/pane-shell.ts`, `hooks/pane-survey.ts`, `docs/01-guide/development.md` | 700 | none | F |
| I suite | [2026-11-26-todo-patrol-3-i-suite.md](2026-11-26-todo-patrol-3-i-suite.md) | Blocked test-19 (moved to do now) | `docs/90-agent/reports/evidence/2026-11-26-suite-timing/` | 60 | none | A, B, C, D, E, F, G, H, J |
| J todo | [2026-11-26-todo-patrol-3-j-todo.md](2026-11-26-todo-patrol-3-j-todo.md) | Ready ask-4, compact-9, pane-34, pane-35, station-ui-12, station-ui-24, station-ui-27, survey-8, verify-11 (Blocked agent-4, audit-1, build-17, chartroom-1 already carry 2026-11-26 at cf4e5fd27; test-19 is built and closed by I this round, so it does not move) | `docs/90-agent/todo/ask-4.md`, `docs/90-agent/todo/compact-9.md`, `docs/90-agent/todo/pane-34.md`, `docs/90-agent/todo/pane-35.md`, `docs/90-agent/todo/station-ui-12.md`, `docs/90-agent/todo/station-ui-24.md`, `docs/90-agent/todo/station-ui-27.md`, `docs/90-agent/todo/survey-8.md`, `docs/90-agent/todo/verify-11.md` | 80 | none | none |

build order: A, C, D, F, G and J at once; then B (after A), E (after D) and H (after F) at once; I last, after every other group.

Each task closes its TODO entries through `record.js write` at land, not by editing the entry files; J alone changes entry state (`todo.js`), because those entries move between headings rather than close.

## Coverage

| spec | group |
|---|---|
| Ready why-3, why-4, judge-10 | A |
| Ready judge-11, ask-7 | B |
| guard-22, dedup-1 (user answers) | C |
| Ready render-13, render-14, render-15 | D |
| Ready station-ui-26 (user answer), station-ui-25 | E |
| Needs a decision Pane picks shown twice (user answer), Ready pane-33 | F |
| Ready sessions-5, foreign-model-3, hooks-3 | G |
| Ready mod-2 | H |
| Blocked test-19 | I |
| the 9 Ready entries waiting on a check | J |
| the 4 Blocked date refreshes | struck — already stamped 2026-11-26 at cf4e5fd27 |
| test-19 to Ready | struck — I builds it this round and closes it at land |
