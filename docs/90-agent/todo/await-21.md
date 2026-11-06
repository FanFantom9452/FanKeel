---
label: await
title: await 安靜掛上既有等待
description: await.js 遇到同一 agent 已有 await 時直接退出並叫醒主對話，應安靜掛上
state: done
done:
  at: 2026-11-06
  sha: 8b6a7a4ae
  disposition: done
  session: 98589126-41c1-4771-a662-b1652bb9f3fc
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

這是「已有 await 時別再開一個」的程式解法，6 個 bundle 都碰過。現在第二個 await.js 會立刻以 already awaiting 退出，背景工作完成通知因此把主對話叫醒，主控者讀完只得到「結束回合」。若 await.js 能偵測同一 agent 已有等待者並掛在它後面（或靜默以零輸出結束且不觸發通知），規則文字就不必要求主控者自己判斷。涉及 scripts/await.js。

要做成：判官與規則文字修改比較後決定；完成條件是同一 agent 的第二個 await 不再產生空喚醒，且有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

第二個 await 在起跑前就被擋，不會再有空喚醒；await.js 自己的檢查留作後備。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-98589126)

- commit 8b6a7a4ae
- commit b207bae9c
- commit e6af1cea9
- commit eb1e6ab3b
- commit 91276a6f0
- commit 0a4324cb6
- commit 2afdebbe5
- commit 1b4c9a3bc
- commit 72a0331a6
- commit 0cc07ea07
- commit 36295d01c
- commit b8698cc68
- commit 5e253df58
- commit 677d886ac
