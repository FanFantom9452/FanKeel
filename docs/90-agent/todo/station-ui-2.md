---
label: station-ui
title: `Spend.tsx`｜連結缺 title
description: 現在：`station-ui/src/components/Spend.tsx:223` 的 task／session 連結只有名稱文字，沒有 title。 缺什麼：沒有 title 提示完整名稱與去向（task 開 sessions、session 開對話）。 不補會怎樣：名稱被截斷或同名時，滑過看不到完整名稱與去向。
state: ready
---

來源：audit, task-20261118T051205（TODO 全表盤點／station 重做）, station-ui/src/components/Spend.tsx:223
要做成：該連結加 title，內容為完整名稱與去向（依 by 分 task／session）。
完成條件：Spend 的測試斷言 data-action=open-task 與 open-talk 的連結都帶非空 title，且 station-ui 測試通過。
