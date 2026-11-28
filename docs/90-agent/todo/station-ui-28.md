---
label: station-ui
title: TODO 表單｜沒顯示三段
description: 現在：station 新增 TODO 的表單（POST /todo，`scripts/station.js`:1641 收）只給一個自由 body。缺什麼：沒顯示 ## 要做的／## 驗收／## 不算完成 三段格式，也沒把 lint 拒收行顯示出來。不補會怎樣：task-20261128T145612 讓 addTodoFile 檢查 body 之後，從 station 開 TODO 的人會被拒，又不知道要寫成什麼格式。
state: watch
timing: after: task-20261128T145612 land
stamp: 2026-11-29
---

來源：plan 階段，task-20261128T145612，scripts/station.js:1641；docs/90-agent/plans/2026-11-28-todo-acceptance-g-surfaces-notes.md
要做成：station 新增 TODO 表單預先填好或顯示三段範本（## 要做的／## 驗收／## 不算完成），送出被 addTodoFile lint 拒收時，把每條拒收行顯示在表單上
完成條件：station 測試從表單 POST /todo 一個缺段的 body，回應頁顯示 lint 拒收行；空表單打開時 body 欄位含三段標題
