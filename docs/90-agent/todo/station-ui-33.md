---
label: station-ui
title: PM shell 四個分頁｜沒有數量
description: 現在： 的專案、需求、Commit、證據分頁標籤不顯示數量，因為 的 /station/v3/tasks 沒回這四項的計數。 缺什麼：路由沒有served的計數欄位，殼層也沒讀。 不補會怎樣：PM 看不到各分頁有多少項，要點進去才知道。
state: ready
---

來源：build, task-20261127T225042 render review, lib/station-v3-tasks.js 與 station-ui/src/v3/pm/Shell.tsx
要做成：/station/v3/tasks 回一個計數欄位含專案、需求、Commit、證據四項，Shell 分頁標籤讀它顯示。
完成條件：每個分頁標籤顯示來自同一個 served 欄位的數量，並有經路由與經殼層的測試。
