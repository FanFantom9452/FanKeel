# TODO 全表盤點 Implementation Plan — index

The Groups table and build order line of `git show 582f36463:docs/90-agent/plans/2026-11-26-todo-patrol-index.md`.

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A why | [2026-11-26-todo-patrol-a-why.md](2026-11-26-todo-patrol-a-why.md) | Ready why-3, why-4, judge-10 | `scripts/why.js`, `tests/why.test.js`, `scripts/judge.js`, `tests/judge-related.test.js` | 450 | `why.js` term groups, `why.js --files`, judgement `related:` | none |
| B ask | [2026-11-26-todo-patrol-b-ask.md](2026-11-26-todo-patrol-b-ask.md) | Ready judge-11, ask-7 | `agents/fankeel-judge.md`, `tests/judge-missed.test.js`, `skills/fankeel-ask/SKILL.md`, `tests/why-skills.test.js` | 200 | none | A |
| C guard | [2026-11-26-todo-patrol-c-guard.md](2026-11-26-todo-patrol-c-guard.md) | Ready guard-22 (Needs a decision, answered), dedup-1 | `.claude-plugin/plugin.json`, `tests/guard-onfailure.test.js`, `docs/90-agent/reference/enforcement.md`, `.fankeel/audit.json` | 150 | none | none |
| D render | [2026-11-26-todo-patrol-d-render.md](2026-11-26-todo-patrol-d-render.md) | Ready render-13, render-14, render-15 | `lib/probes/a11y.js`, `lib/probes/stress.js`, `scripts/render.js`, `tests/probe-a11y-name.test.js`, `tests/probe-stress-levels.test.js`, `tests/render-contrast.test.js`, `.fankeel/render.json` | 600 | `lib/probes/stress.js` | none |
| E station | [2026-11-26-todo-patrol-e-station.md](2026-11-26-todo-patrol-e-station.md) | Ready station-ui-26, station-ui-25 | `station-ui/src/components/Work.css`, `station-ui/src/components/GatePage.tsx`, `station-ui/src/components/GatePage.css`, `station-ui/src/components/GatePage.test.tsx`, `station-ui/src/components/Mobile.css`, `station-ui/src/components/Mobile.test.tsx`, `assets/station-v2/` | 400 | none | D |
| F pane | [2026-11-26-todo-patrol-f-pane.md](2026-11-26-todo-patrol-f-pane.md) | Needs a decision (Pane picks shown twice), Ready pane-33 | `hooks/pane-status.ts`, `hooks/pane-svg.ts`, `tests/pane-picks-tab.test.js`, `tests/pane-todo.test.js`, `tests/pane-status.test.js`, `tests/pane.test.js`, `docs/90-agent/todo/pane-36.md` | 550 | none | none |
| G misc | [2026-11-26-todo-patrol-g-misc.md](2026-11-26-todo-patrol-g-misc.md) | Ready sessions-5, foreign-model-3, hooks-3 | `scripts/sessions.js`, `tests/sessions.test.js`, `bench/security-screen/`, `lib/bench.js`, `tests/bench-foreign-runner.test.js`, `hooks/stop.js`, `docs/90-agent/reference/subagents.md` | 500 | none | none |
| H strict | [2026-11-26-todo-patrol-h-strict.md](2026-11-26-todo-patrol-h-strict.md) | Ready mod-2 | `hooks/mod.ts`, `hooks/pane-agents.ts`, `hooks/pane-bar.ts`, `hooks/pane-shell.ts`, `hooks/pane-survey.ts`, `docs/01-guide/development.md` | 700 | none | F |
| I suite | [2026-11-26-todo-patrol-i-suite.md](2026-11-26-todo-patrol-i-suite.md) | Blocked test-19 (moved to do now) | `docs/90-agent/reports/evidence/2026-11-26-suite-timing/` | 60 | none | A, B, C, D, E, F, G, H, J |
| J todo | [2026-11-26-todo-patrol-j-todo.md](2026-11-26-todo-patrol-j-todo.md) | Ready ask-4, compact-9, pane-34, pane-35, station-ui-12, station-ui-24, station-ui-27, survey-8, verify-11 (Blocked agent-4, audit-1, build-17, chartroom-1 already carry 2026-11-26 at cf4e5fd27; test-19 is built and closed by I this round, so it does not move) | `docs/90-agent/todo/ask-4.md`, `docs/90-agent/todo/compact-9.md`, `docs/90-agent/todo/pane-34.md`, `docs/90-agent/todo/pane-35.md`, `docs/90-agent/todo/station-ui-12.md`, `docs/90-agent/todo/station-ui-24.md`, `docs/90-agent/todo/station-ui-27.md`, `docs/90-agent/todo/survey-8.md`, `docs/90-agent/todo/verify-11.md` | 80 | none | none |

build order: A, C, D, F, G and J at once; then B (after A), E (after D) and H (after F) at once; I last, after every other group.
