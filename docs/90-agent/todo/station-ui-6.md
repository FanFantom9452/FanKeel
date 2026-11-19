---
label: station-ui
title: TODO 卡片｜Blocked 英文殘留
description: 現在：專案頁右側 TODO 卡片仍顯示英文 Blocked（`station-ui/src/components/TodoPanel.tsx:15` 的 SNAME、:67 的 todoTone「Blocked N 天」）。缺什麼：station-ui-3 只改 `station-ui/src/components/Projects.tsx` 的 chip，卡片沒跟上。不補會怎樣：本輪後專案頁中英文仍夾雜。
state: done
done:
  at: 2026-11-19
  sha: e0f9ab4c0
  disposition: done
  session: a69eaf73-e105-4d18-b35d-dae83c1b519c
---

來源：plan stage, task-20261118T155556 TODO 全表盤點, station-ui/src/components/TodoPanel.tsx:15、:67
要做成：TodoPanel 的 SNAME（blocked/ready/watch）與 todoTone 文案改中文，與 chip 新文案「卡住 N 天」一致，並更新測試。
完成條件：TodoPanel.tsx 不再顯示「Blocked」字樣，TodoPanel 測試斷言新文案並通過。

## 完成紀錄

TODO 卡片與專案頁的「Blocked」改寫「卡住」。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-19-a69eaf73)

- commit e0f9ab4c0
