---
label: card
title: 任務卡｜worktree 漏欄
description: 現在：worktree 任務的任務卡 Commit 與檔案欄都寫無。缺什麼：分支上的 commit 沒有 Fankeel-Task trailer，卡在 land 收完前就產生。不補會怎樣：收工後打開任務卡看不到改了哪些檔案、花多少。
state: done
done:
  at: 2026-11-28
  sha: 3142e3ed2
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：task-20261126T160536（session 960fee83）的 docs/90-agent/records/task-20261126T160536/card.md。fk/960fee83 上 cddbdee20..a4d653f6b^2 的 20 個 commit 都沒有 Fankeel-Task trailer，lib/taskcard.js:263 用 --grep=Fankeel-Task 找 commit，所以 Commit 與檔案欄都是「無」；對照 701cdea87（非 worktree）有 trailer。另外：卡在 task.js land 時寫，land.md 那列連到還不存在的檔；決定欄缺 design 與 plan 關卡；各站花費一半是「—」。
目標：worktree 任務的 commit 帶 trailer，或 taskcard 改讀 merge 範圍；卡在 record.js write 與收工後重寫一次；決定欄列出每一道關卡；每站花費從 transcript 算。
完成條件：一個 worktree 任務收工後，任務卡的 Commit、檔案、決定、花費欄都有內容，land.md 連結打得開，有測試釘住 worktree 情境。

2026-11-27 使用者 11-27：現在的任務卡有跟沒有一樣。方向：任務卡由一個專門的 agent 來寫，參考 https://github.com/Nanako0129/sepia 的敘事方法，寫成讀得懂的經過，而不是欄位清單。定義照 11-11 原話（docs/90-agent/judgements/2026-11-11-task-closing-card.md:25）：使用者要修什麼、AI 決定怎麼做、拆幾個任務、花多少、完成什麼、動到哪些檔案與檔案樹，像 PR 但不完全是，離開回來後能 review，後續 agent 也能回來讀。survey 要重新讀 sepia 的 write 與 hemingway 流程；本機那份 sepia 副本已不在。

## 完成紀錄

worktree 任務的任務卡現在從 merge 範圍算出 Commit 與檔案欄，並有測試釘住 worktree 情境。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 3142e3ed2
- commit 3e4c0e844
- commit 0177be8d1
