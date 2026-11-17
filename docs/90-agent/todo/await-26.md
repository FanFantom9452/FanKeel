---
label: await
title: await｜已交回仍逾時叫醒
description: 現在：agent 已經交回，它的 await 仍在 30 分鐘後印逾時與失敗交接，叫醒主對話。 缺什麼：await.js 在 agent 交回時丟掉等它的 waiter。 不補會怎樣：每次白醒都重讀一次近 300k 的主對話，7 個 bundle 都見過。
state: done
link: scripts/await.js
done:
  at: 2026-11-18
  sha: 8e6b38851
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：bae6cf91 turn 2（F、C、E、D 四個 brain）、5d0f1b0f turn 33–38、ec953041 turn 27–28、84774b47、b7a7d8d4、a8ffa107、f5b464d1。
要做成：scripts/await.js 與 lib/handoff.js 在 agent 已交回時結束它的等待，不再印逾時交接。
完成條件：一個測試顯示 agent 交回後，等它的 await 不再印 timeout 或失敗交接。

## 完成紀錄

已交回的 agent 不再被逾時叫醒. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit 8e6b38851
