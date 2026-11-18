---
label: handover
title: 交棒｜親手做步驟說法不一
description: 現在：plan 站告訴使用者，交棒後 build 會停在需要親手做的步驟前等人回來；實際上交棒自動選「晚點做」，任務一路跑到收工。 缺什麼：兩邊一致的行為與說法。 不補會怎樣：使用者以為任務停著等他，回來發現已收工、主旨沒完成，只剩一條待辦。
state: done
link: lib/stages.js
done:
  at: 2026-11-18
  sha: 8cd0b70bf
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：Trovara 的 plan 報告寫「Task 3 需要你在場，所以選交棒後離開的話，build 會停在 Task 3 前面等你回來」，交棒選項的說明也寫「第三個 task 會等你回來才跑」。但 lib/stages.js 的 HANDOVER_ASK 寫交棒後每個 gate 與站內問題都取 (Recommended)，merge、刪除等排進收工清單；build skill 對親手做步驟提供「晚點做，記到收工清單 (Recommended)」。所以 Task 3 那題 0.68 秒內就被代答，land 的收工也在 0.41 秒內代答，任務收工時主旨「併回 main」沒有完成。
要決定：(a) 改說法：plan 站與交棒選項寫明「親手做的步驟會變成收工清單與 TODO，任務照常收工」；或 (b) 改行為：還有親手做步驟未完成時，land gate 不由交棒代答，停在 land 等人。
完成條件：所選做法寫進 lib/stages.js 的交棒文字（與 plan 站對使用者的說明）；若選 (b)，hooks/gate.js 有測試：交棒中、收工清單有 hands 項目時 land gate 不被自動作答。

## 完成紀錄

交棒說法改成親手做的步驟會延後到收工清單，跟現在的行為一致。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 8cd0b70bf
