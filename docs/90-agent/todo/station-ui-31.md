---
label: station-ui
title: v3 舊首頁閘門頁｜到不了
description: 現在：PM shell 建好後，`station-ui/src/v3/home/Home.tsx`、`home/Rail.tsx`（含測試）、`station-ui/src/v3/task/GatePage.tsx` 與 gate.css 到不了，因為 `station-ui/src/v3/route.ts:50` 的 pmOf 把首頁和閘門頁送去 PmShell，pm-tasks 永遠註冊；約 706 行仍進 v3 bundle。缺什麼：沒有刪掉這些頁面。不補會怎樣：死碼繼續佔 bundle，日後改動會誤改到用不到的頁面。
state: ready
---

來源：build 階段，task-20261127T225042 整支分支 review，`station-ui/src/v3/route.ts:50-57`
要做成：刪除到不了的 Home.tsx、home/Rail.tsx 及其測試、task/GatePage.tsx 與 gate.css；只有 `#/task/<id>?tab=` 和 `#/list` 仍用舊頁，bits.tsx 保留（TaskList 在用）。此建置刻意保留它們（G bundle 計畫讓它們仍出貨）。
完成條件：到不了的頁面、測試與 css 已刪，budget 測試與 render rows 仍過，bundle 重建後變小。
