---
label: pane
title: Pane｜Agents 畫面打不開
description: 現在：agent 很多時（2026-11-17 計數 362）Pane 的 Agents 分頁打不開。缺什麼：Agents 分頁沒有列數上限，幾百列全部畫出來。不補會怎樣：長任務一多開 agent，使用者就看不到 agent 狀態，也沒法從畫面處理它們。
state: done
done:
  at: 2026-11-18
  sha: 2c75b05f2
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 任務「TODO 全表盤點」中，使用者打不開 Pane 的 Agents 畫面。那次 session 派了數百個 agent，計數器顯示 362。

可能原因（推論，尚未重現）：Agents 分頁沒有上限。`hooks/pane-status.ts:732` 對 agentsBlock 傳 whole=true，`hooks/pane-status.ts:559-561` 於是把 roots 與 kids 設為 Infinity，每一列都畫出來；`hooks/pane.ts:244` 建立 record 時也用 `room: Number.MAX_SAFE_INTEGER`。一般區塊的上限是 AGENT_ROOTS = 6、AGENT_KIDS = 3（`hooks/pane-status.ts:537-538`）。卡住卻被算成 running 的舊 agent 會讓列數更多，那部分由「Pane 計數｜卡住的算 running」（pane-26.md）處理。尚未檢查：hooks/pane-tabs.ts 與列的繪製程式。

應變成：Agents 畫面在 500 個以上 agent 時仍能打開且操作順暢，做法可以是分頁、視窗化，或對已結束的 agent 設上限並加一列「還有 N」。

完成條件：測試用 500 個 agent 節點畫出 Agents 分頁，列數在有界範圍內，且畫面能打開。

## 完成紀錄

代理分頁每層最多八列，多的收成「還有 N 個」，畫面不再撐爆。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 1e2cec6d8
- commit 60ab24106
- commit 2c75b05f2
- commit 7bced4261
