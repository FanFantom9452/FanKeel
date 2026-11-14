# 任務卡：TODO 全表盤點

總耗時：9h30m　拆出任務：10 個

## 要求

TODO 全表盤點：做現在能做的六條，中途加上 gate 卡住判決的兩項修補

## 決定

- survey：Survey -> Plan | fankeel : TODO 全表盤點，這輪要做哪些條目？ → Go to Plan (Recommended)
- survey：audit｜被拒的刪減會重提 那條要怎麼處理？目前沒有重提發生過的證據。 → 這輪一起做
- survey：land 紀錄｜原狀存檔續跑 那條你上次選了先設計，這輪要怎麼處理？ → 這輪加 design
- plan：Plan -> Build | fankeel : TODO 全表盤點，照這份 plan 開始 build？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，十個 task 已完成，進 verify？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，兩項修正已完成，帶著 2 個非本輪造成的失敗進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，第三輪四項修補都完成，進 verify 重驗？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : TODO 全表盤點，有 1 條新紅燈和 1 個存活變異，退回 build？ → Back to Build (Recommended)
- verify：Verify -> Build | fankeel : TODO 全表盤點，退回 build 修 2 處新問題並加入你要的重問與等你兩項？ → 暫停 (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，四項修補成立，帶著上述缺口進 land？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-14 | 6m | $1.53 | [survey.md](survey.md) |
| design | 2026-11-14 | 3m | $1.08 | [design.md](design.md) |
| plan | 2026-11-14 | 6h49m | $10.15 | [plan.md](plan.md) |
| build | 2026-11-14 | 38m | — | [build.md](build.md) |
| verify | 2026-11-14 | 37m | — | [verify.md](verify.md) |
| build | 2026-11-14 | 8m | — | [build-2.md](build-2.md) |
| verify | 2026-11-14 | 18m | — | [verify-2.md](verify-2.md) |
| build | 2026-11-14 | 24m | — | [build-3.md](build-3.md) |
| verify | 2026-11-14 | 9m | — | [verify-3.md](verify-3.md) |
| land | 2026-11-14 | 18m | 8k tok | [land.md](land.md) |

## 攔截

- 共 56 次
- budget other：12 次
- guard one-await：10 次
- guard read-only-agent：9 次
- guard delete：8 次
- gate preanswer：6 次
- guard merge：5 次
- gate away-unanswered：1 次
- gate gate19-format：1 次
- guard launch：1 次
- stop idle-stage：1 次
- stop judgement-reply：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `c169e3fe8` docs: task-20261113T220349 plan, five groups for the 11-14 TODO sweep
- `589ea5e8a` feat: land-log and land lock in lib/landlog.js
- `2ec3b2ca2` fix: station keys a listed project's sessions like its docs and todos
- `2a94c4865` test: docs-flow drill cells name the route figure
- `6844710f5` feat: why.js --projects searches every project on the list
- `121d236c2` feat: docs-audit records turned-down proposals and leaves them out
- `dd81dc794` docs: close why-2
- `9a7f76e4e` feat: land.js step log, land lock and resume
- `471ec8cd3` docs: audit skill writes turned-down proposals, open retro-2, close audit-13
- `03b7945ff` docs: scanners page names docs-audit --reject and the rejected record
- `da4d53732` feat: version.js and record.js read the land-log
- `05b55522b` docs: close land-17
- `8e9037a53` docs: land-16 worktree land compared with 2d445bcb3
- `6a6daf4fb` docs: land failure resumes from land.js resume, close land-16
- `f6f153b52` docs: station reference follows pkeyOf(r, s); station-96 note cites an existing screenshot
- `91920d127` docs: close station-100
- `5fbde6c82` fix: station --json and mobile key sessions through pkeyOf
- `98267ee86` docs: close-round fixes for the todo sweep
- `2c00de0d2` docs: citations follow the todo sweep's moved lines
- `c3c98bce4` test: landlog keeps the first done; audit skill code half ends at test-audit.js
- `5e31e735b` fix: pane keys TODO through the project list; 等你 counts an open gate
- `59f1fbca2` fix: landlog entries() rethrows any read error but ENOENT
- `f8bdcad2c` feat: ask an open gate again after the app restarts
- `f4bc48a32` fix: flow snapshot follows the resume matcher; land and record blame only a land-log read

## 檔案

- .claude-plugin/
  - `plugin.json`
- .fankeel/
  - `render.json`
- docs/
  - 01-guide/
    - `development.md`
    - `scanners.md`
  - 02-architecture/
    - `pipeline.md`
  - 90-agent/
    - plans/
      - `2026-11-14-todo-sweep-a-land.md`
      - `2026-11-14-todo-sweep-b-audit.md`
      - `2026-11-14-todo-sweep-c-station.md`
      - `2026-11-14-todo-sweep-d-why.md`
      - `2026-11-14-todo-sweep-e-landdoc.md`
      - `2026-11-14-todo-sweep-index.md`
    - reference/
      - `documents.md`
      - `registry.md`
      - `station.md`
    - todo/
      - `audit-13.md`
      - `land-16.md`
      - `land-17.md`
      - `retro-2.md`
      - `station-100.md`
      - `station-96.md`
      - `why-2.md`
- hooks/
  - `carry.js`
  - `inject.js`
  - `pane-band.ts`
  - `pane.ts`
- lib/
  - `landlog.js`
  - `mobile.js`
  - `registry.js`
  - `station.js`
- scripts/
  - `docs-audit.js`
  - `land.js`
  - `record.js`
  - `station.js`
  - `version.js`
  - `why.js`
- skills/
  - fankeel-audit/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
- tests/
  - `carry.test.js`
  - `docs-audit.test.js`
  - fixtures/
    - flows/
      - `hooks.mmd`
  - `gate-reask.test.js`
  - `land.test.js`
  - `landlog.test.js`
  - `pane-band.test.js`
  - `pane.test.js`
  - `record.test.js`
  - `render-drill-cells.test.js`
  - `skill-size.test.js`
  - `station-list-pkey.test.js`
  - `why.test.js`
  - `worktree-land-order.test.js`
