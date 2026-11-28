---
label: station
title: PM 任務表｜列沒有時間
description: 現在：`/station/v3/tasks` 的任務列沒有時間欄，PM 任務表看不到 mockup 的「在跑 N 分前」。 缺什麼：列缺 updatedAt，表也沒顯示。 不補會怎樣：在跑的任務看不出多久沒動，畫面與 mockup 不符。
state: ready
---

來源：build, task-20261127T225042 render review, lib/station-v3-tasks.js:130
要做成：任務列加 updatedAt，在 station-ui/src/v3/pm/Tasks.tsx 顯示成「在跑 N 分前」。
完成條件：在跑的列顯示「在跑 N 分前」，經 route 與表格兩層測試驗證。
