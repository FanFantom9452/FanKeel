---
label: pane
title: Pane TODO｜驗收欄標錯字
description: 現在：`hooks/pane-lang.ts` 第 106 行把 `survey.done` 欄標成「完成條件：」，但 task-20261128T145612 之後該欄顯示的是條目 ## 驗收 項目。 缺什麼：標籤改成「驗收」，舊字只留給仍帶完成條件行的 done 條目。 不補會怎樣：TODO 細節頁標籤與內容對不上，使用者誤以為還是舊格式。
state: watch
link: docs/90-agent/plans/2026-11-28-todo-acceptance-g-surfaces-notes.md
timing: after: task-20261128T145612 land
stamp: 2026-11-29
---

來源：plan stage, task-20261128T145612, hooks/pane-lang.ts:106（見 docs/90-agent/plans/2026-11-28-todo-acceptance-g-surfaces-notes.md）
要做成：hooks/pane-lang.ts:106 的 survey.done 標籤改為「驗收」；只有仍帶「完成條件：」行的 done 條目沿用舊標籤。
完成條件：開一條有 ## 驗收 的 TODO 細節，欄位標籤顯示「驗收」；開一條舊 done 條目（有完成條件行），標籤顯示「完成條件：」；pane 相關測試通過。
