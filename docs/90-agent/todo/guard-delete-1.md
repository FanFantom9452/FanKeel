---
label: guard
title: guard｜核准刪除仍被擋
description: 現在：交棒時使用者核准的刪除清單裡有兩支 e2e 檔，站 agent 跑 rm 時仍被 guard 擋下並排進收工清單。 缺什麼：查明比對失敗的原因並修正，推測是指令前兩個 cd 後的相對路徑沒對上清單。 不補會怎樣：核准過的刪除照樣停住，收工清單多出不該有的項目，使用者得回來手動刪。
state: done
link: hooks/guard.js
done:
  at: 2026-11-18
  sha: 51789e19d
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：lib/stages.js 的 HANDOVER_ASK 寫交棒選項一列出的 Delete: 路徑核准後直接執行、不排隊。Trovara 那次的刪除清單（build 目錄 scratch-del.txt）第一行就是 frontend/tests/e2e/zz-tmp-cleanup.spec.ts 與 frontend/tests/e2e/decision-overview-matrix.spec.ts（相對 Trovara repo）。被擋的指令是 cd 到工作區根、再 cd 到 Trovara、再 rm frontend/tests/e2e/…（queued.sh 第 1、2 條），收工訊息寫「雖然在你核准的刪除清單裡，rm 還是被 guard 擋下」。判官沒讀 hooks/guard.js，原因未驗證。
要做成：讀 hooks/guard.js 比對核准刪除清單的方式，用這兩條原指令重現；修正讓連續 cd 後的相對路徑解析成與清單同一個絕對路徑（或清單存絕對路徑），核准的檔照規則直接刪。
完成條件：測試：核准清單含 repo 相對路徑，指令為「cd <工作區根> && cd <repo> && rm <相對路徑>」時 guard 放行；清單外的路徑仍被擋並排隊。

## 完成紀錄

核准的刪除帶前置 cd 也能通過 guard. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit 51789e19d
