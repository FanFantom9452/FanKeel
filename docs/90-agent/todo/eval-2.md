---
label: eval
title: eval 無頭執行拒絕工具
description: claude -p 執行 eval 時 Bash、Edit 與 task.js 都被拒，gate-shape、handoff、stage-skip-said 量不到行為
state: done
link: scripts/eval.js
done:
  at: 2026-11-07
  sha: d802bce6a
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：skill 瘦身 Task 15 的 after 基準。gate-shape 與 handoff 在 before 和 after 都失敗，stage-skip-said 也失敗，但 grader 沒錯：transcript 的 permission_denials 裡 Bash 和 Edit 都被拒，AskUserQuestion 從未呼叫，task.js start 未獲核准。這三案現在量的是權限而不是 skill。要變成：scripts/eval.js 為每個案例預先授權它需要的工具（例如 --allowedTools 或案例 yaml 宣告）。完成條件：三案在 sonnet 上至少跑出一次 pass，並說明剩下的失敗是行為而不是權限。

## 完成紀錄

headless 執行預先授權案例要用的工具. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit d802bce6a
