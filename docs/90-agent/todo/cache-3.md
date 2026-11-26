---
label: cache
title: stage 等子｜逐個喚醒等重量
description: 現在：stage agent 不再結束回合等自己的子 agent 逐個喚醒，b0efa8a07 讓 `lib/children.js` 的擋下訊息叫它把下一次扇出交給主控，由主控一次收回。 缺什麼：還沒在改版後的 session 上重量，不知道等子 agent 造成的重寫是不是真的歸零。 不補會怎樣：「等子 agent」原是量到最大的重寫原因（5/7 bundle），沒量就不知道這條路有沒有走通，cache-2 也關不了。
state: done
group: 快取重寫等重量
timing: after: b0efa8a07 之後跑過扇出的一個 session，用 conversation.js --rewrites 重量
stamp: 2026-11-19
done:
  at: 2026-11-26
  sha: 4e72940ea
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：TODO 全表盤點 plan stage, task-20261118T051205, `lib/children.js:52`；docs/99-archive/2026-11-18-station-rework-c-cache-notes.md 第 1–2 點；docs/90-agent/records/2026-11.md:2374
要做成：選一條路讓 stage agent 的逐個子 agent 喚醒過閒置檢查（hook 在喚醒時檢查、改走 scripts/await.js --resume、或判定做不到並改 cache-2 完成條件），規則文字不進 `lib/stages.js` 主控區塊。
完成條件：conversation.js --rewrites 在改後的 session 上，等子 agent 造成的重寫為 0；或有決定記錄說明做不到並已改寫 cache-2 的完成條件。

2026-11-19 TODO 全表盤點（第二輪）survey：要決定的那條路已經選了——把扇出交給主控（b0efa8a07，`lib/children.js` 的 heldReason），規則文字沒進 `lib/stages.js` 的主控區塊。條目由 decision 改為 blocked，和 cache-2 等同一次重量：等子 agent 造成的重寫為 0 就照完成條件關檔。

## 完成紀錄

同一次重量，stage 等背景指令逐個喚醒造成的整份重寫也是 0。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 4e72940ea
