---
label: station-ui
title: TODO 表單｜沒顯示三段
description: 現在：station 新增 TODO 的表單（POST /todo，`scripts/station.js`:1641 收）只給一個自由 body。缺什麼：沒顯示 ## 要做的／## 驗收／## 不算完成 三段格式，也沒把 lint 拒收行顯示出來。不補會怎樣：task-20261128T145612 讓 addTodoFile 檢查 body 之後，從 station 開 TODO 的人會被拒，又不知道要寫成什麼格式。
state: watch
group: TODO 三段驗收 land 之後
timing: if: task-20261128T145612 land 之後
stamp: 2026-11-29
accept: 3a303f37dd0b4d5136cbefe26d4232ef56d7dc590b09bd90625e97c1b838e28d
---

來源：plan 階段，task-20261128T145612，scripts/station.js:1641；docs/90-agent/plans/2026-11-28-todo-acceptance-g-surfaces-notes.md

## 要做的
- scripts/station.js — POST /todo 被 addTodoFile lint 拒收時，回應把每條拒收行原樣帶回，讓表單顯示。
- station-ui/src — station 新增 TODO 表單預先填好或顯示三段範本（## 要做的／## 驗收／## 不算完成），送出被拒時把每條拒收行顯示在表單上。
- tests/station-todo-form.test.js（新檔） — 從表單 POST /todo 一個缺段的 body，回應頁顯示 lint 拒收行；空表單打開時 body 欄位含三段標題。

## 驗收
- run: node --test tests/station-todo-form.test.js

## 不算完成
- touch: lib/todolint.js
- skip: tests/station-todo-files.test.js
- skip: tests/station-todo.test.js

驗收改過：2026-11-29 改成三段驗收
