# 任務卡：TODO 全表盤點

總耗時：1h58m　拆出任務：23 個

## 要求

TODO 全表盤點：把 11 條可以直接做的條目和設計走查四步驟一輪做完

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？ → Go to Plan (Recommended)
- survey：設計階段與Mockup 那條已在 11-13 選定四步驟，要怎麼處理？ → 併進這一輪
- survey：land 紀錄｜原狀存檔續跑 那條要怎麼做？ → 先開設計任務 (Recommended)
- survey：station｜四項沒在瀏覽器看過 那條要怎麼驗？ → agent 截圖你確認 (Recommended)
- plan：Plan -> Build | fankeel : TODO 全表盤點，照這份九組 23 個任務的計畫開始 build 嗎？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，收尾已完成，是否進入 Verify？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，station 四格兩格過兩格沒驗到，是否進入 Land？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-14 | 9m | 1k tok | [survey.md](survey.md) |
| plan | 2026-11-14 | 26m | 8k tok | [plan.md](plan.md) |
| build | 2026-11-14 | 58m | — | [build.md](build.md) |
| verify | 2026-11-14 | 8m | 11k tok | [verify.md](verify.md) |
| land | 2026-11-14 | 17m | 8k tok | [land.md](land.md) |

## 攔截

- 共 69 次
- guard one-await：26 次
- budget other：17 次
- guard delete：11 次
- guard read-only-agent：11 次
- gate preanswer：2 次
- guard controlled-stage：1 次
- guard launch：1 次

## Commit

- `350ec36a9` docs: task-20261113T200112 plan - TODO sweep index and nine group plans
- `ee5b0260b` feat: render reviewer walks every flow row; a stuck: walk refuses --render
- `0e3d6ac8b` test: raise five skill caps for the 11-14 todo sweep
- `8312cd12d` feat: cite-check reads a reader return and checks every path:line
- `92353bf1c` feat: security lens ends in looked: and not looked:, never the single word none
- `d836329eb` feat: .fankeel/projects.json resolves --project names, outside the registry folder too
- `6de9ccb43` fix: Enter that ends an IME composition no longer submits station and tune text boxes
- `5deee83bd` test: wait.js gone branch, land red stop line, and waiter join
- `09fe9f8df` docs: gate first-try hand check of the 8 rejected gates
- `4694b7297` feat: design numbers its flows; build and verify walk them with the render reviewer
- `26d863095` feat: plan tasks claim design flows with **Flows:**, lint names unclaimed ones
- `27dd0cea2` feat: leave records the main session's effort on each stage's spend
- `5779d8667` feat: the pane draws a main-session row with model, effort and spend
- `3c0d99d49` feat: seen.js indexes the outside sources fankeel has analysed
- `479223b2d` test: drop the build second-reviewer paragraph from the no-plan orphan list
- `17a3911f4` fix: a corrupt seen.json stops seen.js instead of reading as empty
- `0fe3b3d8e` fix: seen.js names an unreadable side file as unreadable, not invalid JSON
- `36a4a0636` feat: plan header Planned at stamp — lint holds it, brief names moved files
- `20f8c56ed` docs: plan skill — Planned at stamp and Flows claim rules
- `b98d83359` feat: spend.js --main groups ended tasks' main-session spend by model and effort
- `45367c94f` test: cite-check against 20 frozen reader returns; reader cites with sha and quote
- `9ea6bfc38` docs: seen.md replaces tiktok-sources.md; sources: backfilled into analysed judgements
- `43c3275c0` test: effortsOf window edge and non-assistant lines
- `482ea538b` fix: main row keeps its label on a read error and mainOf has behaviour tests
- `2a66f62a0` docs: the spend bucket may carry effort
- `7e9b719a7` feat: why.js matches links through lib/seen.js and marks superseded judgements
- `9a08a01d0` docs: cite-check comment lists every excluded character; reviewer lens rules agree with the three-line security ending
- `be5096f7f` test: cite-check resolves a shortened path only when one file ends in it
- `f2e826915` fix: spend.js --main counts unreadable entries and flags unpriced or estimated groups
- `fdaa58022` docs: gate first-try report says #10's re-ask cannot be checked from the log
- `cc7cac33d` feat: task.js start checks --project against the list and names two registries
- `162dfa6bf` feat: weekly scan and the station read .fankeel/projects.json when it is there
- `33f38d694` test: a repeated main-transcript read error is logged again after a good read
- `38ed6aaa6` fix: weekly scan reports a listed path with no .git, and the pages say the list replaces weekly.roots
- `523bdba29` fix: why.js superseded mark strips backticks; link-key and mark tests; page states the rule
- `8c1dd9ac1` feat: judge.js records sources: and --supersedes; collide judgement superseded by overlap
- `57ac96c47` fix: close-suite failures from the todo sweep
- `50cf9df4d` docs: TODO station-100 — session page key for out-of-folder list projects
- `f11d1e419` docs: rewrite moved citations; station-100 description names no path
- `ece2b2001` docs: station.md cites the moved hidden.has(pkeyOf(...)) lines in lib/station.js (946, 1468)

## 檔案

- .fankeel/
  - `seen.json`
- agents/
  - `fankeel-reader.md`
  - `fankeel-render-reviewer.md`
  - `fankeel-reviewer.md`
- assets/
  - station/
    - `days-page.js`
    - `station.js`
  - tune/
    - `overlay.js`
- docs/
  - 01-guide/
    - `concepts.md`
    - `profile.md`
    - `station.md`
  - 03-decisions/
    - `2026-11-10-why-and-followup.md`
  - 90-agent/
    - judgements/
      - `2026-10-18-cursor-plugins-pstack.md`
      - `2026-10-18-tencentdb-agent-memory.md`
      - `2026-10-22-graphify-knowledge-graph.md`
      - `2026-10-22-i-have-adhd-explain.md`
      - `2026-10-22-ponytail-5-diff.md`
      - `2026-10-22-understand-anything.md`
      - `2026-10-26-archify-vs-chartroom.md`
      - `2026-10-26-karpathy-skills.md`
      - `2026-11-01-agent-desktop.md`
      - `2026-11-02-mcp-toolbox-db.md`
      - `2026-11-03-station-prices.md`
      - `2026-11-08-academic-humanizer-writer.md`
      - `2026-11-08-dsh-superagent-vs-fankeel.md`
      - `2026-11-08-janm-ux-design-skills.md`
      - `2026-11-08-tester-army-e2e.md`
      - `2026-11-08-ux-snacks-deep-extract.md`
      - `2026-11-08-uxerflow-ux.md`
      - `2026-11-08-zed-delta-vs-fankeel.md`
      - `2026-11-09-ux-dose-extract.md`
      - `2026-11-09-ux-snacks-design-capability.md`
      - `2026-11-09-uxerflow-frontend.md`
      - `2026-11-10-anthropics-skills-borrow.md`
      - `2026-11-10-homelab-diagram-polish.md`
      - `2026-11-10-tiktok-ux-by-project-type.md`
      - `2026-11-13-ai-engineer-summit-2026.md`
      - `2026-11-13-parallel-sessions-collide.md`
      - `2026-11-13-playwright-alternatives.md`
      - `2026-11-13-video-five-repos.md`
    - plans/
      - `2026-11-14-todo-sweep-a-caps.md`
      - `2026-11-14-todo-sweep-b-projects.md`
      - `2026-11-14-todo-sweep-c-seen.md`
      - `2026-11-14-todo-sweep-d-judge.md`
      - `2026-11-14-todo-sweep-e-spend.md`
      - `2026-11-14-todo-sweep-f-planlint.md`
      - `2026-11-14-todo-sweep-g-walk.md`
      - `2026-11-14-todo-sweep-h-cite.md`
      - `2026-11-14-todo-sweep-i-small.md`
      - `2026-11-14-todo-sweep-index.md`
    - reference/
      - `collisions.md`
      - `documents.md`
      - `registry.md`
      - `seen.md`
      - `sources.md`
      - `station.md`
      - `subagents.md`
      - `tiktok-sources.md`
    - reports/
      - `2026-11-14-gate-first-try-check.md`
    - todo/
      - `audit-13.md`
      - `docs-17.md`
      - `record-6.md`
      - `spend-7.md`
      - `station-100.md`
      - `station-98.md`
      - `survey-7.md`
  - `README.md`
- hooks/
  - `leave.js`
  - `pane-agents.ts`
  - `pane-status.ts`
  - `pane.ts`
- lib/
  - `docs.js`
  - `plantasks.js`
  - `projects.js`
  - `registry.js`
  - `seen.js`
  - `shots.js`
  - `station.js`
- scripts/
  - `cite-check.js`
  - `judge.js`
  - `ledger.js`
  - `seen.js`
  - `spend.js`
  - `task.js`
  - `weekly.js`
  - `why.js`
- skills/
  - fankeel-ask/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-design/
    - `SKILL.md`
  - fankeel-plan/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
  - fankeel-verify/
    - `SKILL.md`
- tests/
  - `cite-check.test.js`
  - fixtures/
    - broken-flow/
      - `F1.act.json`
      - `F2.act.json`
      - `design.md`
      - `index.html`
      - `review-ok.md`
      - `review-stuck.md`
    - cite-check/
      - `real-01.txt`
      - `real-02.txt`
      - `real-03.txt`
      - `real-04.txt`
      - `real-05.txt`
      - `real-06.txt`
      - `real-07.txt`
      - `real-08.txt`
      - `real-09.txt`
      - `real-10.txt`
      - `real-11.txt`
      - `real-12.txt`
      - `real-13.txt`
      - `real-14.txt`
      - `real-15.txt`
      - `real-16.txt`
      - `real-17.txt`
      - `real-18.txt`
      - `real-19.txt`
      - `real-20.txt`
  - `ime-guard.test.js`
  - `judge.test.js`
  - `ledger-lint.test.js`
  - `pane-main-spend.test.js`
  - `pane.test.js`
  - `plan-flows.test.js`
  - `plan-stamp.test.js`
  - `projects.test.js`
  - `render-walk.test.js`
  - `reviewer-lens.test.js`
  - `seen.test.js`
  - `skill-size.test.js`
  - `skills.test.js`
  - `spend-by-model.test.js`
  - `todo-gap-wording-b.test.js`
  - `wait-join.test.js`
  - `wait.test.js`
  - `why.test.js`
  - `workspace-hint.test.js`
