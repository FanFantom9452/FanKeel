---
label: station
title: PM 任務表｜列沒有時間
description: 現在：`/station/v3/tasks` 的任務列沒有時間欄，PM 任務表看不到 mockup 的「在跑 N 分前」。 缺什麼：列缺 updatedAt，表也沒顯示。 不補會怎樣：在跑的任務看不出多久沒動，畫面與 mockup 不符。
state: ready
accept: 75618ba94c89aa7d9969736b3647b3bbe45f1e6af05ac058930ad9bd380c3b6b
---

來源：在建置 task-20261127T225042（PM station）時發現，出自 build 的 render review，見 lib/station-v3-tasks.js:130。任務內部已有 updatedAt（同檔第 81 行用來排序），但列沒有帶出。

任務列加 updatedAt，在 PM 任務表顯示成「在跑 N 分前」，與 mockup 一致。

## 要做的
- lib/station-v3-tasks.js — taskRow 的回傳加 updatedAt。
- station-ui/src/v3/pm/Tasks.tsx — 在跑的列顯示「在跑 N 分前」。
- tests/station-v3-task-updated.test.js（新檔） — 經 route 取 `/station/v3/tasks`，每列帶 updatedAt。
- station-ui/src/v3/pm/Tasks-age.test.tsx（新檔） — 在跑的列畫出「在跑 N 分前」。

## 驗收
- run: node --test tests/station-v3-task-updated.test.js
- run: npx vitest run station-ui/src/v3/pm/Tasks-age.test.tsx

## 不算完成
- skip: tests/station-v3-tasks.test.js
- skip: station-ui/src/v3/pm/Tasks.test.tsx

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段
