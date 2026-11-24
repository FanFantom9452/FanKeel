# 任務卡：worktree.js gc：條件式判斷可刪的 worktree、junction 安全刪除、land 自動跑、orient 顯示可清數、建立方收尾

總耗時：4h7m　拆出任務：10 個

## 要求

整理堆積的 worktree，並訂規則讓 fankeel 自己管好 worktree，不再靠手清。

## 決定

- survey：Survey -> Design | fankeel : worktree.js gc，照 architectural 七段路線進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : worktree gc，要進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : worktree gc，五個問題都修了，要進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Audit | fankeel : worktree gc，5 個被確認的問題要怎麼處理？ → Back to Build (Recommended)
- verify：Verify -> Audit | fankeel : worktree gc，第二輪驗證通過，要進 audit 嗎？ → Go to Audit (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-24 | 12m | 2k tok | [survey.md](survey.md) |
| design | 2026-11-24 | 32m | 15k tok | [design.md](design.md) |
| plan | 2026-11-24 | 28m | 74k tok | [plan.md](plan.md) |
| build | 2026-11-24 | 1h41m | — | [build.md](build.md) |
| verify | 2026-11-24 | 15m | 43k tok | [verify.md](verify.md) |
| build | 2026-11-24 | 29m | — | [build-2.md](build-2.md) |
| verify | 2026-11-24 | 9m | — | [verify-2.md](verify-2.md) |
| audit | 2026-11-24 | 8m | — | [audit.md](audit.md) |
| land | 2026-11-24 | 13m | 83k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 3042

## 攔截

- 共 66 次
- budget other：21 次
- guard delete：11 次
- guard other：10 次
- guard read-only-agent：9 次
- gate preanswer：5 次
- gate plain-shape：2 次
- guard merge：2 次
- wake-gate other：2 次
- gate gate19-format：1 次
- stop idle-stage：1 次
- stop judgement-reply：1 次
- wrap-up away-wrap-up：1 次

## Commit

- 無

## 檔案

- 無
