---
label: station-ui
title: Now 選項 radio｜高 42px
description: 現在：Now 頁 now-header（`#/` 1280 寬）a11y 探針報 15 個 input 高 42px，低於 44x44。缺什麼：`Now.css:22` 的 `.now-chip` 預設 min-block-size 36px，44px 只在 `Now.css:111` 的規則才給。不補會怎樣：桌面寬度的 a11y 檢查永遠留一條 tap-target 發現。
state: blocked
group: station 重啟後重拍
timing: after: plugin update 並重啟 station 後，render reviewer 在 28888 重拍
stamp: 2026-11-26
---

來源：patrol-shots 的 found 清單，task-20261126T085711，`docs/90-agent/reports/2026-11-26-patrol-shots.md:53`；元件 `station-ui/src/components/Now.tsx:198`
要做成：讓 .now-chip 的 radio 在 1280 寬也達 44px 高，或寫豁免並註明原因
完成條件：now-header 的 a11y 探針不再列出 42px input 的 tap-target 發現

2026-11-26 TODO 全表盤點（task-20261126T144538）：Now 頁的 radio 從 11-20 起已是 44px，等重拍後的 a11y 掃描確認，從 Ready 移到 Blocked。
