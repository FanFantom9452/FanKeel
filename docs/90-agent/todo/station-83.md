---
label: station
title: 手機 gate 送出列蓋選項
description: 手機 gate 頁在 680 高度時，固定在底部的送出列蓋住下一個選項
state: done
link: assets/station/mobile.js
done:
  at: 2026-11-10
  sha: fe765fecf
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源：TODO 全表盤點（11-09）的 render reviewer 在手機 gate 頁看到，早於這次任務。現象：視窗高度 680 時，gate 頁底部固定的送出列蓋住下一個選項，點不到或看不到。第一刀：量送出列高度，給選項區補同高度的 padding-bottom 或改用 scroll-padding。完成條件：tests/station-mobile 系列加一個 680 高度的測試，最後一個選項的底邊在送出列之上；該測試在修之前是紅的，並附改後截圖。

## 完成紀錄

手機 gate 的送出列不再蓋住下一個選項. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit fe765fecf
