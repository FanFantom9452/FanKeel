---
label: card
title: 任務卡｜worktree 漏欄
description: 現在：worktree 任務的任務卡 Commit 與檔案欄都寫無。缺什麼：分支上的 commit 沒有 Fankeel-Task trailer，卡在 land 收完前就產生。不補會怎樣：收工後打開任務卡看不到改了哪些檔案、花多少。
state: ready
---

來源：task-20261126T160536（session 960fee83）的 docs/90-agent/records/task-20261126T160536/card.md。fk/960fee83 上 cddbdee20..a4d653f6b^2 的 20 個 commit 都沒有 Fankeel-Task trailer，lib/taskcard.js:263 用 --grep=Fankeel-Task 找 commit，所以 Commit 與檔案欄都是「無」；對照 701cdea87（非 worktree）有 trailer。另外：卡在 task.js land 時寫，land.md 那列連到還不存在的檔；決定欄缺 design 與 plan 關卡；各站花費一半是「—」。
目標：worktree 任務的 commit 帶 trailer，或 taskcard 改讀 merge 範圍；卡在 record.js write 與收工後重寫一次；決定欄列出每一道關卡；每站花費從 transcript 算。
完成條件：一個 worktree 任務收工後，任務卡的 Commit、檔案、決定、花費欄都有內容，land.md 連結打得開，有測試釘住 worktree 情境。
