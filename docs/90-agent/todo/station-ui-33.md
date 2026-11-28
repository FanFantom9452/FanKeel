---
label: station-ui
title: PM shell 四個分頁｜沒有數量
description: 現在： 的專案、需求、Commit、證據分頁標籤不顯示數量，因為 的 /station/v3/tasks 沒回這四項的計數。 缺什麼：路由沒有served的計數欄位，殼層也沒讀。 不補會怎樣：PM 看不到各分頁有多少項，要點進去才知道。
state: ready
accept: 31c9195159001ea102425bb5a5d156292baf6a4e52297c2b1e68ed975ce73452
---

來源：build, task-20261127T225042 render review, lib/station-v3-tasks.js 與 station-ui/src/v3/pm/Shell.tsx

## 要做的
- lib/station-v3-tasks.js — /station/v3/tasks 的回應多一個 `counts` 欄位，含 projects、reqs、commits、evidence 四項計數。
- station-ui/src/v3/pm/Shell.tsx — 四個分頁標籤讀 `counts` 顯示數量（與任務分頁的數字同樣用 `<em data-count>`）。
- station-ui/src/v3/pm/api.ts — 回應型別加 `counts`。
- tests/station-v3-tasks-counts.test.js（新檔） — 經路由：GET /station/v3/tasks 的回應有四項計數，且等於資料實際的項數。
- station-ui/src/v3/pm/shell-counts.test.tsx（新檔） — 經殼層：同一份 `counts` 餵進去，四個分頁標籤各顯示對應數字。

## 驗收
- run: node --test tests/station-v3-tasks-counts.test.js
- run: npx vitest run station-ui/src/v3/pm/shell-counts.test.tsx

## 不算完成
- skip: tests/station-v3-tasks.test.js
- skip: station-ui/src/v3/pm/shell.test.tsx

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段
