---
label: pane
title: Pane TODO｜驗收欄標錯字
description: 現在：`hooks/pane-lang.ts` 第 106 行把 `survey.done` 欄標成「完成條件：」，但 task-20261128T145612 之後該欄顯示的是條目 ## 驗收 項目。 缺什麼：標籤改成「驗收」，舊字只留給仍帶完成條件行的 done 條目。 不補會怎樣：TODO 細節頁標籤與內容對不上，使用者誤以為還是舊格式。
state: watch
link: hooks/pane-lang.ts:106
group: TODO 三段驗收 land 之後
timing: if: task-20261128T145612 land 之後
stamp: 2026-11-29
accept: 233eaea0c8882046e29b9a7dc1404e9482c182f42f8686ec0ccde6b9a4a7ea98
---

來源：plan stage, task-20261128T145612, hooks/pane-lang.ts:106（survey.done 標籤；該欄的內容由 hooks/pane-survey.ts:228 取自 ## 驗收 項目）

## 要做的
- hooks/pane-lang.ts — 第 106 行 survey.done 標籤改為「驗收」；只有仍帶「完成條件：」行的 done 條目沿用舊標籤。
- tests/pane-todo-accept-label.test.js（新檔） — 開一條有 ## 驗收 的 TODO 細節，欄位標籤顯示「驗收」；開一條舊 done 條目（有完成條件行），標籤顯示「完成條件：」。
- tests/pane-todo.test.js — 隨標籤改動調整斷言（g-surfaces-notes 點名的「完成條件：」斷言）。
- tests/pane-todo-press.test.js — 同上。

## 驗收
- run: node --test tests/pane-todo-accept-label.test.js
- measure: count-matches 驗收 hooks/pane-lang.ts >= 1

## 不算完成
- skip: tests/pane-todo.test.js
- skip: tests/pane-todo-press.test.js
- skip: tests/pane-lang.test.js

驗收改過：2026-11-29 改成三段驗收

驗收改過：2026-11-29 來源與 link: 改指 hooks/pane-lang.ts:106，plan 筆記是一時的紀錄
