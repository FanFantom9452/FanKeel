---
label: station-ui
title: station 新 bundle｜沒重拍
description: 現在：TODO patrol 改了 station 頁面（B、C、F）並重建 `assets/station-v2`，但 28888 是已安裝的 fankeel-dist，仍送舊 bundle（還是「測站」），`station.js serve --port` 被忽略，render reviewer 回 recapture。缺什麼：這些頁面沒有在新 bundle 上被判過，plans 2026-11-19-todo-patrol-2-b-ui-css、-c-ui-logic、-f-title 的 ledger 不是 complete。不補會怎樣：44px 點擊區、Docs 搜尋、標題 Fankeel、stale 卡時長可能在實機壞了也沒人知道。
state: blocked
group: station 重啟後重拍
timing: after: plugin update 並重啟 station 後，render reviewer 在 28888 重拍
stamp: 2026-11-26
---

來源：land stage, task-20261119T011018, .fankeel/build/task-20261119T011018/verify.md；commits 9deeda8a8..018c5a304（B）、1e2d621d3..e0f9ab4c0（C）、a4daac610（F，`station-ui/src/components/Shell.tsx:109`）、5d5724292（bundle）
要做成：plugin update 並重啟 station 後重拍 28888：Projects 與 Sessions 44px 點擊區、Docs 搜尋輸入查詢字、header Fankeel 在 640 與 1280 寬、Sessions stale 卡時長；有 finding 就修。
完成條件：render reviewer 對上述每一列在新 bundle 上回 ship（或 finding 已另立 TODO），結果記在本條。

2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變。

2026-11-26 TODO 全表盤點（task-20261126T144538）：原始碼已改，28888 跑的仍是舊 dist，等重啟後重拍，從 Ready 移到 Blocked。
