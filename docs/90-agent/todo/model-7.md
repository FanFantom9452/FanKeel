---
label: model
title: stage agent｜模型不能設
description: 現在：stage agent 被告知不帶 model，fankeel-brain 跟著主對話用 Opus。 缺什麼：profile 裡一個鍵讓主控規則替 brain 指定模型。 不補會怎樣：使用者貼的 /cost 說 96% 建議給 brain 較便宜的模型，額度照燒。
state: done
link: lib/stages.js
done:
  at: 2026-11-18
  sha: 634c30838
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：bae6cf91 turn 6 的 /cost。相關：model-3（主控模型沒對照過）。
要做成：lib/stages.js 讀 profile 的 brain 模型鍵，派工時帶上 model。
完成條件：設了這個鍵的 profile 派出的 fankeel-brain，transcript 的 model 欄是設定的模型。

## 完成紀錄

profile 的 stage.model.<stage> 可指定 stage agent 的模型. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit 634c30838
