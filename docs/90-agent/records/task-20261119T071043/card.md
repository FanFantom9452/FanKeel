# 任務卡：補派工量測：任務類別、gate 退回理由、改檔數與 plan task 數、general-purpose 帶 model

總耗時：1h49m　拆出任務：5 個

## 要求

依判決 session-dispatch-efficacy 補量尺：任務類別、gate 退回理由、改檔數與 plan task 數，並讓 general-purpose 派工必帶 model

## 決定

- survey：Survey -> Design | fankeel : 補派工量測，接受 architectural 七站路線進入 design？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 補派工量測，進 verify 驗收？ → Go to Verify (Recommended)
- verify：Verify -> Audit | fankeel : 補派工量測，驗收完成，進 audit？ → Go to Audit (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-19 | 7m | 31k tok | [survey.md](survey.md) |
| design | 2026-11-19 | 12m | — | [design.md](design.md) |
| plan | 2026-11-19 | 11m | 53k tok | [plan.md](plan.md) |
| build | 2026-11-19 | 47m | — | [build.md](build.md) |
| verify | 2026-11-19 | 9m | 8k tok | [verify.md](verify.md) |
| audit | 2026-11-19 | 14m | 23k tok | [audit.md](audit.md) |
| land | 2026-11-19 | 9m | 19k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2642

## 攔截

- 共 37 次
- budget other：9 次
- guard delete：9 次
- guard read-only-agent：7 次
- gate preanswer：4 次
- guard merge：4 次
- gate gate19-format：1 次
- gate plain-shape：1 次
- guard other：1 次
- wake-gate other：1 次

## Commit

- `bbe249b4b` feat: measure.tier on start, route, adopt and task
- `971a774a0` feat: measure.planTasks from intends and measure.files from land
- `620b03cc7` feat: gates carry outcome and reason
- `6ffbc446a` feat: guard denies a model-less general-purpose dispatch
- `94338e9f1` test: route test keeps the other measure keys

## 檔案

- hooks/
  - `guard.js`
- lib/
  - `gates.js`
- scripts/
  - `task.js`
- tests/
  - `gates-outcome.test.js`
  - `guard-model.test.js`
  - `guard.test.js`
  - `leave.test.js`
  - `measure-size.test.js`
  - `measure-tier.test.js`
