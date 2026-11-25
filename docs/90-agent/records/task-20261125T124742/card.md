# 任務卡：TODO 全表盤點

總耗時：7h25m　拆出任務：無

## 要求

盤點整張 TODO 表，挑出這輪能做的條目，一路做到落地；plan gate 起交棒，之後每站選 Recommended。

## 決定

- survey：Survey -> Design | fankeel : TODO 全表盤點，30 筆「do now」都進設計嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，22 of 32 完成，進 verify？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，21 of 22 範圍驗過，進 land？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-25 | 21m | 40k tok | [survey.md](survey.md) |
| design | 2026-11-25 | 19m | 69k tok | [design.md](design.md) |
| plan | 2026-11-25 | 52m | — | [plan.md](plan.md) |
| build | 2026-11-25 | 5h8m | 139k tok | [build.md](build.md) |
| verify | 2026-11-26 | 18m | — | [verify.md](verify.md) |
| land | 2026-11-26 | 27m | 76k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 3227

## 攔截

- 共 59 次
- budget other：25 次
- guard delete：12 次
- guard other：7 次
- guard read-only-agent：4 次
- gate preanswer：2 次
- guard launch：2 次
- gate handover：1 次
- gate plain-shape：1 次
- guard rules：1 次
- guard stage-agents：1 次
- stop idle-stage：1 次
- wake-gate other：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `95b57d0e7` docs: TODO for the Pane TODO tab left empty at a survey gate
- `eaa69bf99` docs: TODO for Pane picks that cannot be opened at a survey gate
- `0cfde92f1` docs: TODO patrol design, seven groups, Pane picks first
- `2d946ae6a` docs: TODO patrol plan, twelve groups, Pane picks first
- `e3a35ec6f` feat: survey picks matched by their leading entry id
- `eff1b1a92` feat: survey gate hands over the gate page url first
- `c75c90ac3` feat: remote chip says why a press was refused
- `182118e20` feat: Pane TODO tab states, press step, survey gate list
- `6b2266817` feat: judgement page shows the conclusion, record folded
- `84d6e0a04` feat: /fankeel-ask takes several questions at once
- `b54af2be5` docs: guide section on researching many questions at once
- `3b077f0fd` feat: foreign-model transport with a timeout
- `be8d689d5` feat: land clean closes the session's process tree
- `e042093e4` fix: release check recognises chore: release
- `e0bf7952f` feat: cite-check --retro checks retro quotes
- `2ba06157b` fix: guard refuses find from a root without -maxdepth
- `ead75cb5b` feat: banned-writing table and its checker
- `d0eff0b21` feat: audit remembers findings, memory-check lists similar rules
- `c53f8cb42` feat: build review checks stage-registry and cut text
- `afa0d2e35` docs: design-2 F1 F2 steps read TODO tab
- `b6e613f70` feat: do-now lint requires each item to lead with its id
- `b6b2fc109` feat: foreign-model where, mask and confirm before sending
- `221adcd9d` fix: land clean spares the station under a closed shell
- `5b369e73b` fix: guard sees find -L/-H/-P from a root
- `99d31eb88` fix: release comments and near-miss release titles
- `174b01f8c` fix: ban-check reports read errors, name boundary
- `26396e56f` fix: audit --found and memory-check --threshold say why
- `070398120` fix: skill caps, cookbook cite, design-2 user story tab name
- `701cdea87` fix: Shell header wraps at large text instead of overflowing
- `84392ba63` feat: dispatch gate notes a weekly quota near its limit
- `d9548c464` feat: stall report lists suspicious long-lived processes
- `7008ed0ac` feat: eval asks for feedback and keeps it beside the score
- `50acb2042` feat: render.js --clip shoots one region
- `56f24badf` feat: foreign.* profile keys and confirm on a non-local url
- `8c177336f` feat: /m rings for a gate it has not seen, from its own poll
- `3c08672cd` feat: away preflight names a variable that reroutes the foreign url
- `2c2dc423b` fix: foreign ledger write failure is said, reviewer skips banner
- `5ba302a40` fix: guard sees find -O<level> from a root
- `1078e57c3` feat: mockup-match compares a mockup's rows with the real screen
- `09b892347` fix: stall skill test pins the new date and land wording
- `29f71fcab` fix: audit skill cap, foreign key rows cite the defining lines
- `db4639443` feat: render reviewer runs mockup-match beside the shots
- `45b3a4a48` docs: TODO for whole-tree searches that have no time limit
- `8b212cf37` fix: mockup-match tests cover a block inside an HTML comment
- `a75df154e` fix: /m chime arms only once the audio context runs
- `d725343c7` fix: land tests expect the no-claude process tree line, cap 34900
- `a6f99d755` feat: verify runs mockup-match beside the shots
- `f7b6e42eb` fix: reds the patrol caused - unused exports, moved line cites
- `3a67f25b9` fix: audit skill Output fence equals its stage template again

## 檔案

- .fankeel/
  - `mockup-match.json`
  - `render.json`
  - `suite.json`
- agents/
  - `fankeel-render-reviewer.md`
  - `fankeel-retro.md`
  - `fankeel-reviewer.md`
- assets/
  - station-v2/
    - `app.css`
    - `app.js`
- docs/
  - 01-guide/
    - `getting-started.md`
    - `profile.md`
  - 90-agent/
    - judgements/
      - `2026-11-25-diagram-design-reference.html`
      - `2026-11-25-orca-parallel-agents.html`
    - plans/
      - `2026-11-25-todo-patrol-a-picks-notes.md`
      - `2026-11-25-todo-patrol-a-picks.md`
      - `2026-11-25-todo-patrol-b-pane-notes.md`
      - `2026-11-25-todo-patrol-b-pane.md`
      - `2026-11-25-todo-patrol-c-station-notes.md`
      - `2026-11-25-todo-patrol-c-station.md`
      - `2026-11-25-todo-patrol-d-ask-notes.md`
      - `2026-11-25-todo-patrol-d-ask.md`
      - `2026-11-25-todo-patrol-design.md`
      - `2026-11-25-todo-patrol-e-foreign-notes.md`
      - `2026-11-25-todo-patrol-e-foreign.md`
      - `2026-11-25-todo-patrol-f-preflight.md`
      - `2026-11-25-todo-patrol-g-land.md`
      - `2026-11-25-todo-patrol-h-guard-notes.md`
      - `2026-11-25-todo-patrol-h-guard.md`
      - `2026-11-25-todo-patrol-i-borrow-notes.md`
      - `2026-11-25-todo-patrol-i-borrow.md`
      - `2026-11-25-todo-patrol-index.md`
      - `2026-11-25-todo-patrol-j-review-notes.md`
      - `2026-11-25-todo-patrol-j-review.md`
      - `2026-11-25-todo-patrol-k-match-notes.md`
      - `2026-11-25-todo-patrol-k-match.md`
      - `2026-11-25-todo-patrol-l-docs.md`
    - records/
      - task-20261125T080438/
        - `design-2.md`
    - reference/
      - `claude-cookbook.md`
      - `documents.md`
      - `evals.md`
      - `profile-keys.md`
    - todo/
      - `guard-21.md`
      - `mockup-2.md`
      - `pane-34.md`
      - `pane-35.md`
- hooks/
  - `dispatch-gate.js`
  - `gate.js`
  - `pane-status.ts`
  - `pane-survey.ts`
  - `pane-svg.ts`
  - `pane.ts`
- lib/
  - `eval.js`
  - `foreign.js`
  - `guard.js`
  - `handoff.js`
  - `judgepage.js`
  - `profile.js`
  - `reap.js`
  - `release.js`
  - `stall-report.js`
  - `stall.js`
- scripts/
  - `ban-check.js`
  - `cite-check.js`
  - `docs-audit.js`
  - `eval.js`
  - `land.js`
  - `memory-check.js`
  - `mockup-match.js`
  - `render.js`
  - `security-local.js`
  - `task.js`
  - `version.js`
- skills/
  - fankeel-ask/
    - `SKILL.md`
  - fankeel-audit/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
  - fankeel-stall/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
  - fankeel-verify/
    - `SKILL.md`
- station-ui/
  - src/
    - components/
      - `GatePage.test.tsx`
      - `GatePage.tsx`
      - `Mobile.css`
      - `Mobile.test.tsx`
      - `Mobile.tsx`
      - `Shell.tsx`
- tests/
  - `audit-findings.test.js`
  - `away-preflight-env.test.js`
  - `ban-check.test.js`
  - `build-review-checks.test.js`
  - `cite-check.test.js`
  - `dispatch-gate.test.js`
  - `eval.test.js`
  - fixtures/
    - pane-survey/
      - `task-20261125T124742-survey.md`
  - `gate-survey-links.test.js`
  - `guard-search-scope.test.js`
  - `handoff-donow-route.test.js`
  - `handoff-patrol-donow.test.js`
  - `judge-batch.test.js`
  - `judge-page.test.js`
  - `land-clean-procs.test.js`
  - `land-release.test.js`
  - `land-skill-unregistered.test.js`
  - `land.test.js`
  - `memory-check.test.js`
  - `mockup-match.test.js`
  - `notify-gone-station.test.js`
  - `pane-remote-press.test.js`
  - `pane-survey.test.js`
  - `pane-todo-press.test.js`
  - `pane-todo.test.js`
  - `profile.test.js`
  - `render-clip.test.js`
  - `security-local.test.js`
  - `skill-size.test.js`
  - `stall-report.test.js`
  - `stall-skill.test.js`
  - `stall-snap.test.js`
  - `todo-gap-wording-b.test.js`
  - `todo-gap-wording-c.test.js`
  - `todo-skill-wording-a.test.js`
  - `todo-skill-wording-b.test.js`
