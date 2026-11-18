---
label: todo
title: TODO 寫手｜碰到問題當下就記
description: 現在：stage 中途發現的問題只寫在報告或 gate 說明裡，靠主控記得在 land 時補 TODO，這次五條全漏 缺什麼：一個專門的 TODO 寫手，哪一站遇到就馬上派它寫，或報告裡的發現由腳本強制轉成 TODO 不補會怎樣：問題只活在聊天和報告裡，下站後就沒人記得
state: done
done:
  at: 2026-11-18
  sha: 67d1a0205
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-17 task-20261116T202620。verify 的 gate 說「land 時會記成待辦」，land 收工時一條都沒記，使用者事後追問才補。使用者說：會漏掉記錄到 TODO 的問題也是問題，看要不要有個專門的 TODO WRITER，有遇到就馬上寫。可能做法：(a) 新 agent fankeel-todo-writer（只能跑 todo.js new，先查重再寫，回一行 id），任何站 agent 與主控遇到問題就派；(b) 報告格式加 found: 區塊，record.js 或 task.js stage 換站時把沒有 todo id 的 found 擋下來；(c) 兩者都做。
完成條件：決定記成一頁 decision；選定的做法實作後，一個測試讓報告含一條沒對應 TODO 的發現，換站或收工被擋下（或寫手被派出），現在會失敗、改完會通過。

## 完成紀錄

換站時 found: 區塊有沒對到 TODO 的項目就拒絕，並新增 fankeel-todo-writer 負責記。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 95c226e98
- commit a633297cb
- commit f925af7a1
- commit 8a1a03be0
- commit 67d1a0205
