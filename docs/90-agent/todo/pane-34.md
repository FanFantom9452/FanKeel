---
label: pane
title: Pane TODO｜survey 開著卻空白
description: 現在：gate.station 為 off 時，終端機問 survey gate，Pane 的 TODO 分頁什麼都不畫。缺什麼：`hooks/pane.ts:834` 把「stage 是 survey 且沒有 pending 檔」當成 survey 還在跑，但 pending 檔只有 `hooks/gate.js:147-166` 的 stationAnswers 在 gate.station 為秒數時才寫。不補會怎樣：gate.station 為 off 的專案（內建預設 `lib/profile.js:55`），每個 survey gate 都讓 TODO 分頁空白，使用者看不到巡檢清單。
state: watch
group: Pane 實機驗收
timing: if: 使用者重開 Claude Code 後，在下一個 gate 打開 Pane 的 TODO 分頁
stamp: 2026-11-26
accept: 033b385b56d7df18901bbb60a6466fce5ff759e462dbcc20624463c7ebfd2cf0
---

來源：survey, task-20261125T124742, hooks/pane.ts:834（使用者原話：我現在遇到 ASK GATE 了 為甚麼 TODO 這邊沒有顯示東西）

2026-11-26 2026-11-26 TODO 全表盤點：已送到安裝的外掛（0.256.3，pane.ts 帶 GATED，見 docs/90-agent/reports/2026-11-26-release-check.md）。等使用者重開 Claude Code、在下一個 gate 打開 Pane 的 TODO 分頁確認有清單才關。

2026-11-26 TODO 全表盤點（task-20261126T144538）：修正與測試已在、已送到安裝的外掛，只剩使用者實機看一次，從 Ready 移到 Watch。看到 TODO 分頁有清單就關。

## 要做的
- hooks/pane.ts — survey 報告帶 json gate 區塊時，即使沒有 pending 檔也顯示報告；只有 workflow: 一行的報告沒有該區塊，仍視為還在跑（修正已在 0.256.3）。
- tests/pane-todo.test.js — 一例：gate.station off、stage survey、無 pending 檔、survey 報告有 json gate 區塊，TODO 分頁畫出清單；只有 workflow: 行時仍回 null（測試已在）。

## 驗收
- user: hooks/pane.ts 「重開 Claude Code 後，在下一個 gate 打開 Pane 的 TODO 分頁，看得到巡檢清單」

## 不算完成
- skip: tests/pane-todo.test.js
- touch: lib/profile.js
- touch: hooks/gate.js

驗收改過：2026-11-29 改成三段驗收
