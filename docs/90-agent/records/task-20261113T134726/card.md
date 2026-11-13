# 任務卡：neighbour waiter: wait.js --for/--until-green, land red stop starts it, holder sees who waits

總耗時：2h17m　拆出任務：3 個

## 要求

等鄰座修紅燈或交檔的 session 不能結束回合後永遠睡著，持有者也要知道有人在等

## 決定

- survey：Survey -> Design | fankeel : neighbour waiter，TTL 做成獨立的 presumedGone、guard 與 carry 不動，進 design？ → Go to Design (Recommended)
- plan：Plan -> Build | fankeel : neighbour waiter，照這份 3 個 task 的計畫進 build？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : neighbour waiter，要進入驗證嗎？ → Go to Verify (Recommended)
- verify：Verify -> Audit | fankeel : neighbour waiter，帶著測試缺口進入審計嗎？ → Go to Audit (Recommended)
- audit：Audit -> Land | fankeel : neighbour waiter，進入 Land 並把三個測試缺口記成一筆 TODO 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-13 | 14m | 17k tok | [survey.md](survey.md) |
| design | 2026-11-13 | 2m | — | [design.md](design.md) |
| plan | 2026-11-13 | 12m | 6k tok | [plan.md](plan.md) |
| build | 2026-11-13 | 37m | 31k tok | [build.md](build.md) |
| verify | 2026-11-13 | 15m | 6k tok | [verify.md](verify.md) |
| audit | 2026-11-13 | 1m | 5k tok | [audit.md](audit.md) |
| land | 2026-11-13 | 56m | 29k tok | [land.md](land.md) |

## 攔截

- 共 27 次
- guard merge：5 次
- gate preanswer：4 次
- guard one-await：4 次
- budget other：3 次
- stop idle-stage：3 次
- guard delete：2 次
- guard read-only-agent：2 次
- gate gate19-format：1 次
- gate unchanged：1 次
- guard controlled-stage：1 次
- wrap-up away-wrap-up：1 次

## Commit

- 無

## 檔案

- 無
