---
label: station-ui
title: `Spend.tsx`｜連結缺 title
description: 現在：`station-ui/src/components/Spend.tsx:223` 的 task／session 連結只有名稱文字，沒有 title。 缺什麼：沒有 title 提示完整名稱與去向（task 開 sessions、session 開對話）。 不補會怎樣：名稱被截斷或同名時，滑過看不到完整名稱與去向。
state: done
done:
  at: 2026-11-19
  sha: 270c2d876
  disposition: done
  session: 9ee11437-c379-4d13-928a-afa21ed78420
---

來源：audit, task-20261118T051205（TODO 全表盤點／station 重做）, station-ui/src/components/Spend.tsx:223
要做成：該連結加 title，內容為完整名稱與去向（依 by 分 task／session）。
完成條件：Spend 的測試斷言 data-action=open-task 與 open-talk 的連結都帶非空 title，且 station-ui 測試通過。

## 完成紀錄

Spend 最貴 5 個的兩種連結都帶非空 title，測試斷言 open-task 與 open-talk. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-9ee11437)

- commit 270c2d876
