---
label: await
title: `await.js`｜brain 卡住無訊號
description: 現在：brain 的 SubagentHandback 被拒（one report per result，harness 誤判 waiting on its own background work），子 agent 早已完成，brain 21:49 閒置；await.js 的 busy 分支（`scripts/await.js:326-330`）一直重等、不印任何東西，第二個 await 被拒 already awaiting，約 20 分鐘 controller 與使用者都無訊號，Pane 也看不到在跑的 agent。 缺什麼：偵測「transcript 最後一筆是未送達的 final text、無子程序在跑、N 分鐘沒動作」的 brain，印 stalled 與其最後文字的路徑；Pane 也顯示此狀態。 不補會怎樣：brain 卡住時整個 stage 無聲停擺，只能手讀 subagents/*.jsonl 才發現，controller 與使用者白等。
state: ready
---

來源：build 第 3 輪, task-20261127T011637, `scripts/await.js:326-330`（agent a0e516f03d4f06bef，使用者 2026-11-27 問「Pane 看不到 AGENT 有再跑」）
要做成：await.js（或 brain 回報規則）偵測 brain 最後一筆 transcript 是未送達的 final text、無子程序在跑、超過 N 分鐘沒動靜，就印 stalled 與最後文字路徑而不是繼續等；Pane 同步顯示 stalled 狀態。
完成條件：新測試——閒置且 handback 被拒的 brain，await 在設定時間內印出 stalled；Pane 對同一情境顯示 stalled。
