---
label: queued
title: 收工清單｜筆記在stash@{截斷
description: 現在：收工清單 queued.sh 的親手做行與 session 檔的 later 筆記，內容到 stash@{ 就斷掉，後半句不見。 缺什麼：找出截斷原因並修正，推測是大括號被當成範本或其他語法處理。 不補會怎樣：含 git stash 參照的待辦只剩半句，使用者回來看不懂要做什麼。
state: done
link: scripts/task.js
done:
  at: 2026-11-18
  sha: bc8e9a7ba
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：Trovara 的 queued.sh 第 19 行為「h2. Task 1 step 3 — rm …被 guard 擋；Task 2 TLCA 註解批 ruff E501 紅，stash@{」，句子在 stash@{ 處結束；session 檔的 later 筆記同樣在那裡截斷。判官在 scripts/task.js 搜長度上限沒有命中，原因未查明；兩處同在 {，懷疑是 task.js note 或寫入收工清單時對 { 的處理（例如 {{…}} 範本替換或 shell 展開）。
要做成：用含 stash@{0} 的文字重現 task.js note "later: …" 與 queued.sh 的產生，找出截斷點並修正，讓大括號原樣保留。
完成條件：測試：task.js note 寫入含 stash@{0} 與 {{x}} 的 later 筆記，session 檔與產生的 queued.sh 都保留完整原文。

## 完成紀錄

收工清單筆記保留 500 字，截斷處加省略號. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit bc8e9a7ba
