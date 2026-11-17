---
label: report
title: 報告｜交棒代答寫成使用者答
description: 現在：交棒後 gate 與站內問題由系統自動選 Recommended，但站報告、TODO 與收工訊息都寫成「使用者答覆」「使用者延後」。 缺什麼：報告區分人親手答與交棒代答的規則與資料。 不補會怎樣：讀紀錄的人以為某個決定是使用者當場做的，判斷責任與後續時會被誤導。
state: done
link: hooks/gate.js
done:
  at: 2026-11-18
  sha: e3a18acf0
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：Trovara 的 build 報告、追蹤 TODO（git-1.md）與 land 報告都寫「使用者答覆把 Task 3 延後」；判官抽查 transcript 時間戳，Task 3 那題 01:03:26.957 問、01:03:27.636 就有答案，land gate 01:30:06.180 問、01:30:06.586 就有答案，session 檔的 preanswered 列著 build、verify、audit、land，waited.land 只有 198 毫秒。連判官派的 transcript reader 也回報「每題都是使用者答的」。
要做成：hooks/gate.js 代答時在 *-answer.md 留下標記（例如 answeredBy: handover），站 agent 的 brief 與 lib/stages.js 規則要求報告引用答案時照標記寫「交棒代答」或「你選了」；todo.js new 的 body 若引用該答案也照寫。
完成條件：測試：交棒中 gate.js 自動作答時 answer 檔帶代答標記，人答時沒有；規則文字要求報告依標記用詞。

## 完成紀錄

閘門自己代答的答案會標明，報告寫交棒代答. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit e3279a011
- commit e3a18acf0
