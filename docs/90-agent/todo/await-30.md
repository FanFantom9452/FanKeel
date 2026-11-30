---
label: await
title: `await.js`｜brain 卡住無訊號
description: 現在：brain 的 SubagentHandback 被拒（one report per result，harness 誤判 waiting on its own background work），子 agent 早已完成，brain 21:49 閒置；await.js 的 busy 分支（`scripts/await.js:326-330`）一直重等、不印任何東西，第二個 await 被拒 already awaiting，約 20 分鐘 controller 與使用者都無訊號，Pane 也看不到在跑的 agent。 缺什麼：偵測「transcript 最後一筆是未送達的 final text、無子程序在跑、N 分鐘沒動作」的 brain，印 stalled 與其最後文字的路徑；Pane 也顯示此狀態。 不補會怎樣：brain 卡住時整個 stage 無聲停擺，只能手讀 subagents/*.jsonl 才發現，controller 與使用者白等。
state: done
accept: 6b3cd804cf29d70ed6dcbc96179e1afdd26d87f372c9d153fa925eb50e55ab8e
done:
  at: 2026-11-30
  sha: 067569e55
  disposition: done
  session: ba97e2ca-ffe8-4190-810b-997d4871af77
---

來源：build 第 3 輪, task-20261127T011637, `scripts/await.js:326-330`（agent a0e516f03d4f06bef，使用者 2026-11-27 問「Pane 看不到 AGENT 有再跑」）
原本要做成：await.js（或 brain 回報規則）偵測 brain 最後一筆 transcript 是未送達的 final text、無子程序在跑、超過 N 分鐘沒動靜，就印 stalled 與最後文字路徑而不是繼續等；Pane 同步顯示 stalled 狀態。

2026-11-29 重寫三段時查到：commit 067569e55（task-20261127T172551）已做完這兩件——scripts/await.js 的 unsentNow 把閒置且 SubagentHandback 被拒的 brain 印成 stalled 並把最後文字寫到 build-unsent.md；hooks/pane-agents.ts 的 agentUnsent 讓 Pane 對同一情境顯示 stalled。tests/await-stalled.test.js（18 pass）與 tests/pane-agents.test.js（24 pass）現在都綠，寫不出現在紅的驗收，改成 decision：由使用者確認這樣就算做完、可以結掉。

## 要做的
- scripts/await.js — 閒置、handback 被拒、無子程序在跑的 brain 印 stalled 與最後文字路徑（067569e55 已落地，使用者確認即可結）
- hooks/pane-agents.ts — Pane 對同一情境顯示 stalled（067569e55 已落地）

## 驗收
- user: docs/90-agent/todo/await-30.md 「`await.js`｜brain 卡住無訊號」

## 不算完成
- skip: tests/await-stalled.test.js
- skip: tests/pane-agents.test.js

驗收改過：2026-11-29 改成三段驗收；067569e55 已做完、寫不出現在紅的驗收，改 decision 讓使用者驗

## 驗收證據

2026-11-30 使用者原話：「`await.js`｜brain 卡住無訊號」

## 完成紀錄

brain 卡住偵測在 11-28 落地，await.js 與 Pane 會標出 stalled；你看過說明後確認結案。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-30-ba97e2ca)

- commit 067569e55
