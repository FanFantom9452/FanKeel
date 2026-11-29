---
label: station-ui
title: Now 選項 radio｜高 42px
description: 現在：Now 頁 now-header（`#/` 1280 寬）a11y 探針報 15 個 input 高 42px，低於 44x44。缺什麼：`Now.css:22` 的 `.now-chip` 預設 min-block-size 36px，44px 只在 `Now.css:111` 的規則才給。不補會怎樣：桌面寬度的 a11y 檢查永遠留一條 tap-target 發現。
state: blocked
group: station 重啟後重拍
timing: after: plugin update 並重啟 station 後，render reviewer 在 28888 重拍
stamp: 2026-11-26
accept: 64daf4dd3d06a56c800de500a3d601036ca886fddca9ad68d64b26dd86334522
---

來源：patrol-shots 的 found 清單，task-20261126T085711，`docs/90-agent/reports/2026-11-26-patrol-shots.md:53`；元件 `station-ui/src/components/Now.tsx:198`
要做成：讓 .now-chip 的 radio 在 1280 寬也達 44px 高，或寫豁免並註明原因

2026-11-26 TODO 全表盤點（task-20261126T144538）：Now 頁的 radio 從 11-20 起已是 44px，等重拍後的 a11y 掃描確認，從 Ready 移到 Blocked。

## 要做的
- station-ui/src/components/Now.css — .now-chip 在 :22 預設 36px，:111 已給 44px（註明不放進 @media）；重拍後 now-header 在 1280 寬的 a11y 探針仍報 42px input，就找出蓋過 :111 的規則改掉，或寫豁免並註明原因。

## 驗收
- user: docs/90-agent/todo/station-ui-27.md 「Now 選項 radio｜高 42px」

## 不算完成
- touch: lib/probes/a11y.js
- skip: tests/render-a11y.test.js

驗收改過：2026-11-29 改成三段驗收
