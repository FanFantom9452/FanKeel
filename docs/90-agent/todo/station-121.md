---
label: station
title: 任務表專案欄｜單 repo 空白
description: 現在：PM 任務表專案欄對單一 repo 任務全空，篩選只顯示 全部 1 個，因 project 只取 task.js 選填欄位。 缺什麼：`lib/station-v3-tasks.js` 的 taskRow、篩選、中位數都沒退回 root 資料夾名。 不補會怎樣：專案欄、篩選與中位數對多數任務沒有分組意義。
state: ready
---

來源：build, task-20261127T225042 render review, lib/station-v3-tasks.js:136（篩選 :302、中位數 :220）
要做成：沒有 project 欄位的任務，專案欄改用 root 資料夾名稱；篩選與中位數依此分組。會改變篩選與中位數行為，所以獨立成任務。
完成條件：沒有 project 欄位的任務在專案欄顯示 root 資料夾名稱，篩選與中位數依它分組，測試兩者都涵蓋。
