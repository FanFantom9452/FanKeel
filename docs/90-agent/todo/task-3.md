---
label: task
title: route 接受後置 --session
description: task.js route 把 --session 放在子命令後面時報錯，stage 卻接受同樣寫法
state: done
done:
  at: 2026-11-07
  sha: 1ecbfbe0a
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

7ca77e38 turn 5：task.js route --session <id> "<route>" 回 --session <id> is required，而 task.js stage verify --session <id> 可以。同一支腳本兩個子命令對旗標位置的處理不一致，主控者得試錯。修正在 scripts/task.js 的參數解析，讓 route 與其他子命令一樣接受任何位置的 --session。

要做成：判官確認沒有其他子命令有同樣問題；完成條件是 route 接受後置 --session，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

route 接受後置 --session. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 1ecbfbe0a
