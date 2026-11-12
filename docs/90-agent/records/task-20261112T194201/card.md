# 任務卡：TODO 全表盤點

總耗時：2h12m　拆出任務：19 個

## 要求

把 TODO 全表盤點一輪，能做的排進計畫做完；開場問做哪個任務前先把條目分組列出來。

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點，照這份 10 項加開場分組列表進 plan 嗎？ → Go to Plan (Recommended)
- survey：render.json 補四類格（任務卡分頁、流程圖、ERD 的 light 與 412）要怎麼處理？ → 四類都補並重拍 (Recommended)
- survey：bench --cap 的上限迴圈沒有測試，要怎麼補？ → 抽到 lib 再測 (Recommended)
- survey：UI 元件庫參考清單的事件已發生（station v2 選了 React+Vite+shadcn），這筆要怎麼處理？ → 關掉條目 (Recommended)
- plan：Plan -> Build | fankeel : TODO 全表盤點，照這份七組 19 個 task 進 build 嗎？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，建置收尾完成，進入驗證嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，帶著未取得的 mutation 與 render 判定進入 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-13 | 7m | 7k tok | [survey.md](survey.md) |
| plan | 2026-11-13 | 24m | 8k tok | [plan.md](plan.md) |
| build | 2026-11-13 | 1h8m | 175k tok | [build.md](build.md) |
| verify | 2026-11-13 | 12m | — | [verify.md](verify.md) |
| land | 2026-11-13 | 21m | 19k tok | [land.md](land.md) |

## 攔截

- 共 50 次
- guard one-await：24 次
- budget other：7 次
- guard delete：6 次
- guard read-only-agent：6 次
- gate plain-unprinted：4 次
- gate preanswer：2 次
- gate handover：1 次

## Commit

- `3f1124d39` docs: plan for the 11-13 TODO patrol, seven groups, 19 tasks
- `8f73836c4` fix: away answers or refuses, never waits
- `7f9e44eb4` fix: space after || in handoverFor
- `c69f97920` fix: away rules and wrap-up say refused, never waits
- `99ab16411` docs: away-12 stop inventory
- `f1b20c9af` docs: away-stops count line and snapshot note
- `69b127017` feat(retro): lib/rewrite.js reads the pane's cache rewrite multiple off a transcript
- `ebf5f0ab2` feat(erd): changed-only layout carries foreign-key neighbours
- `6a2380fd6` fix: docs-16 docs-health flows cell, drive handoverAt, registry EMITTED wording
- `214269645` test: audit-7 bench --cap loops in lib/benchcap.js, counted without a claude
- `2be556a2b` test: audit-8 record show prints the filed card path
- `9bba78478` fix(ledger): brief --prefix takes the plan's own task context (ledger-1)
- `89b9f502c` feat(orient): todo: block ends on every entry by heading (patrol 11-13)
- `cd7dd84ab` docs: close audit-7, audit-8, station-95 and docs-16
- `07d86299b` feat(retro): conversation.js --rewrites prints each agent's cache rewrites and their causes
- `b5978371d` fix(station): changed-only ERD switch describes itself to screen readers
- `a7b76e430` test: socket spies for lib/erd.js and lib/gatereport.js
- `7ef26ad7f` fix: ledger-1 done sha points at the fix commit
- `a2858da1c` fix: documents.md cites docs-health.js:84 after the flows cell moved it
- `75bece84e` fix(retro): bundle --rewrites honours --sidechain; close retro-1
- `6e54437c5` feat(retro): retro lists cache rewrites at x1.5 or more, retro-all counts their causes
- `d998eb8a2` fix: bring skills/fankeel/SKILL.md back under its 38200 size cap
- `163f28c9e` fix(retro): follow the retro-all line pin to where the 完成條件 line moved
- `4f8a14691` test: render.json cells for card, flow and ERD
- `b0a78ee5e` fix: station /v2 restarts on stale code like / and /f/ (station-97)
- `4b06031f2` feat: the Pane writes what it draws to .fankeel/build/pane/<session>.json (pane-20)
- `2604c6386` docs: J plan tallies 18 hand and 4 generated flows
- `b7a5b2573` docs: close audit-9, J plan tally matches the pages
- `964a64e88` feat: station session page shows the Pane, away passes and stops beside the intercepts (pane-20)
- `e6c1f1f52` fix: patrol B follow-ups: todo done shas re-pointed, pane route comment, station.md line cites
- `580f4c8e4` fix: build close — guard.js cite re-pointed, index page count, docs-health seven cells
- `d88dc29da` docs: wrap_up and away wording matches away-12 — the three pages that still described the old behaviour

## 檔案

- .fankeel/
  - `render.json`
- agents/
  - `fankeel-retro.md`
- assets/
  - station/
    - `gate-tab.js`
    - `i18n.js`
    - `session-page.js`
- docs/
  - 01-guide/
    - `what-runs.md`
  - 02-architecture/
    - `layout.md`
  - 90-agent/
    - plans/
      - `2026-11-13-patrol-a-orient.md`
      - `2026-11-13-patrol-b-station.md`
      - `2026-11-13-patrol-c-retro.md`
      - `2026-11-13-patrol-d-render.md`
      - `2026-11-13-patrol-e-away.md`
      - `2026-11-13-patrol-f-small.md`
      - `2026-11-13-patrol-g-erd.md`
      - `2026-11-13-patrol-index.md`
    - reference/
      - `away-stops.md`
      - `documents.md`
      - `drive.md`
      - `enforcement.md`
      - `registry.md`
      - `station.md`
      - `subagents.md`
    - todo/
      - `audit-6.md`
      - `audit-7.md`
      - `audit-8.md`
      - `audit-9.md`
      - `away-12.md`
      - `docs-16.md`
      - `ledger-1.md`
      - `pane-20.md`
      - `retro-1.md`
      - `station-95.md`
      - `station-97.md`
  - 99-archive/
    - `2026-11-12-todo-batch-j-flow-docs.md`
  - `README.md`
- hooks/
  - `gate.js`
  - `guard.js`
  - `pane-agents.ts`
  - `pane.ts`
  - `wrap-up.js`
- lib/
  - `benchcap.js`
  - `erd.js`
  - `gatereport.js`
  - `guard.js`
  - `panestate.js`
  - `rewrite.js`
  - `stages.js`
- scripts/
  - `bench.js`
  - `conversation.js`
  - `docs-health.js`
  - `ledger.js`
  - `orient.js`
  - `station.js`
- skills/
  - fankeel/
    - `SKILL.md`
  - fankeel-retro-all/
    - `SKILL.md`
- tests/
  - `away-sim.test.js`
  - `away-stops.test.js`
  - `benchcap.test.js`
  - `conversation-rewrite.test.js`
  - `docs-health-flows.test.js`
  - `erd-neighbours.test.js`
  - `erd-net.test.js`
  - `gate-redline.test.js`
  - `gatereport-net.test.js`
  - `ledger-prefix-plan.test.js`
  - `orient-todo-groups.test.js`
  - `pane-state.test.js`
  - `record-show-card.test.js`
  - `render-json-cells.test.js`
  - `rewrite.test.js`
  - `station-docs-health.test.js`
  - `station-serve-docs-settings.test.js`
  - `station-v2-stale.test.js`
  - `todo-skill-wording-b.test.js`
  - `wrap-up-away.test.js`
