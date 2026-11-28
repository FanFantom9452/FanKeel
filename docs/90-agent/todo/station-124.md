---
label: station
title: PM 任務表｜缺數和詳情不同
description: 現在：任務表的需求線格對詳情顯示缺 1 的任務不顯示缺，因為 `lib/station-v3-tasks.js` 的 summaryOf 和 `lib/thread.js` 的 threadOf 算缺口方式不同。 缺什麼：兩邊共用同一個缺口計數。 不補會怎樣：表格說沒缺、詳情說缺 1，PM 看漏要補的任務。
state: ready
accept: 01bb514c2be5c2a8506401a2b757f78f12d024f09565400f255146d59ac18fc9
---

來源：在建置 task-20261127T225042（PM station）時發現，出自 build 的 render review，對照 `lib/station-v3-tasks.js` 的 summaryOf 與 `lib/thread.js` 的 threadOf（summaryOf 在 thread.js:119，threadOf 在 thread.js:244）。

summaryOf 取缺口數時改用 threadOf 的計數，或兩者共用一個函式，讓表格與詳情的缺數一致。

## 要做的
- lib/thread.js — summaryOf（:119）的缺口數改用 threadOf（:244）的計數，或兩者共用一個函式。
- tests/thread-gap-agree.test.js（新檔） — 對每個 fixture 任務比較 summaryOf 與 threadOf 的缺數，包含詳情顯示缺 1 的任務，兩者必須相同。

## 驗收
- run: node --test tests/thread-gap-agree.test.js

## 不算完成
- skip: tests/thread.test.js
- touch: tests/thread.test.js

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段
