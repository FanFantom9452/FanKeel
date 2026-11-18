---
label: cache
title: stage 等子｜逐個喚醒無檢查
description: 現在：stage agent 結束回合等自己的子 agent，harness 每個子 agent 回來就喚醒它（`lib/children.js:52`，交回由 `hooks/budget.js` 擋住），喚醒前沒有主控行，沒人看閒置時間。缺什麼：逐個喚醒要能過閒置檢查，或決定做不到；主控規則文字塞不下（build 機器區塊 1355/1400，`tests/render-machine.test.js:42`）。不補會怎樣：「等子 agent」是量到最大的重寫原因（5/7 bundle），cache-2 的完成條件到不了 0。
state: decision
---

來源：TODO 全表盤點 plan stage, task-20261118T051205, `lib/children.js:52`；docs/90-agent/plans/2026-11-18-station-rework-c-cache-notes.md 第 1–2 點；docs/90-agent/records/2026-11.md:2374
要做成：選一條路讓 stage agent 的逐個子 agent 喚醒過閒置檢查（hook 在喚醒時檢查、改走 scripts/await.js --resume、或判定做不到並改 cache-2 完成條件），規則文字不進 `lib/stages.js` 主控區塊。
完成條件：conversation.js --rewrites 在改後的 session 上，等子 agent 造成的重寫為 0；或有決定記錄說明做不到並已改寫 cache-2 的完成條件。
