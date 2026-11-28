---
label: station
title: PM 任務表｜缺數和詳情不同
description: 現在：任務表的需求線格對詳情顯示缺 1 的任務不顯示缺，因為 `lib/station-v3-tasks.js` 的 summaryOf 和 `lib/thread.js` 的 threadOf 算缺口方式不同。 缺什麼：兩邊共用同一個缺口計數。 不補會怎樣：表格說沒缺、詳情說缺 1，PM 看漏要補的任務。
state: ready
---

來源：build, task-20261127T225042 render review, `lib/station-v3-tasks.js` summaryOf 對 `lib/thread.js` threadOf
要做成：summaryOf 取缺口數時改用 threadOf 的計數，或兩者共用一個函式。
完成條件：一個測試對每個 fixture 任務比較表格與詳情的缺數，兩者相同。
