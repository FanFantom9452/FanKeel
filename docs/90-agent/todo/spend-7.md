---
label: spend
title: 主控花費｜沒逐模型列出
description: 現在：`agentSpend`（算子 agent 花費的函式）只吃子 agent 的對話紀錄，pane（狀態列）最右側只有 agent 有 `$`，主 session 沒有。 缺什麼：主控自己的模型與金額一列，以及依模型加 effort（思考強度）彙總已結束 task 主控花費的檢視。 不補會怎樣：Fable 5.2 medium 與 Opus 5.5 medium 當主控各花多少，只能憑印象猜，換主控沒有數字可依。
state: ready
link: hooks/pane-agents.ts
---

來源：2026-11-13 使用者在本 session 提出：主 session（主控）也要像 agent 列最右側那樣顯示花費金額，才能比較用 Fable 5.2 medium 與 Opus 5.5 medium 當主控各花多少。現況：`hooks/pane-agents.ts:143` 的 `agentSpend` 回傳 {peak, usd, written}，逐次請求用 `lib/prices.js` 的 `rateOf` 計價，`hooks/pane-agents.ts:190` 的 `spendLabel` 格式化成金額標籤，由 `hooks/pane-status.ts:306` 與 `hooks/pane-status.ts:405` 畫出；它只跑在子 agent 對話紀錄上，沒有主控列同時顯示模型與金額。結束時 `hooks/leave.js:45` 的 `stageSpend` 把各 stage 的 requests 與 models 寫進登錄項，`lib/registry.js:684` 的 `spendOf` 讀出，station 的 days 頁（`assets/station/days-page.js`）分開主控與 agent 的花費。要做成：pane 多一列主控，顯示模型與累計金額，沿用 `agentSpend` 與 `spendLabel`；再加一個 station 或 script 檢視，把已結束 task 的主控花費依 model 加 effort 彙總。與 TODO「主控 agent｜模型沒對照過」(model-3) 不同：那條比各 stage 的 agent，這條量主 session；`docs/90-agent/judgements/2026-10-18-main-session-cost.md` 只分析過一次主控成本。
完成條件：pane 出現主控列並顯示其模型與金額；station 或 script 檢視列出已結束 task 的主控花費，依 model 加 effort 分組，兩個分別用兩種主控跑的 task 可以直接並排比較。
