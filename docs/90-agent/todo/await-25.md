---
label: await
title: 第二個 await｜被拒仍重開
description: 現在：await-20 與 await-21（8b6a7a4ae，2026-11-06）讓 guard 拒絕同一 agent 的第二個 await 之後，Trovara 在 11-09 到 11-15 仍收到 117 次 already awaiting 拒絕，分布在 12 個 session，同一 session 對同一 agent 最多重開 8 次。 缺什麼：拒絕文字叫主控者結束回合、別再開第二個，主控者仍照樣重開；規則與 guard 都沒處理「被拒之後」這一步。 不補會怎樣：每次拒絕是一次白跑的工具呼叫加一段留在主對話的上下文，大專案一週上百次。
state: done
link: hooks/guard.js
done:
  at: 2026-11-18
  sha: 8e6b38851
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-15 foreign-2 讀 Trovara 分支。證據：node scripts/sessions.js --breakdowns --project F--ymlab-SBIR-ProjectWorkspace 的 refused 共 429 筆，依拒絕文字開頭分，already awaiting 117 筆，全部在 11-09 之後；session f1eafdab 25 筆、2d6b7219 22 筆（對 a38e82ea6cb255eac 7 次）、0d828dae 16 筆（對 ad5c9cfd214081b06 8 次）、a0a6c369 8 筆（對 aae993130bf351900 7 次）。
要做成：先量 fankeel 本 repo 的 transcript 是否同樣在拒絕後重開；再決定改拒絕文字、改 stage rules，還是讓 guard 對同一 agent 的再次 await 不再回錯誤而是安靜放行到既有等待。
完成條件：一個測試或量測顯示同一 agent 已有 await 時，主控者第二次被拒後不再出現第三次；sessions.js 在改後的 session 上 already awaiting 每個 (session, agent) 不超過 1 次。

## 完成紀錄

已交回的 agent 結束它的 await，下一個不會被拒. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit 8e6b38851
