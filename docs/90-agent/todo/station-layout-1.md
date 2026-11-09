---
label: station-layout
title: live-page 區塊溢出
description: station home 與 live（guest，1600x1000）回報 live-page y 方向 layout overflow，區塊比視窗高
state: done
link: .fankeel/build/task-20261108T235318/render-review-28892-fourth.md
done:
  at: 2026-11-10
  sha: 119f6a1de
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源：render 比對 b62af3dd9（base）與 b67f3fb21（head），見 render-head、render-base 的 index.json；base 就有，早於四段式錯誤文案這次改動，不是它造成的。 現象：shot cell home 與 live 回報 live-page 的 y 方向溢出。尚未量測原因，先看 assets/station/live-page.js 與 assets/station/station.css 的高度設定。完成條件：重跑同一組 render 比對，home 與 live 不再出現 live-page y 溢出，並加一個 1600x1000 的版面測試，修之前為紅。

## 完成紀錄

live 頁在 1600x1000 不再溢出. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit 119f6a1de
- commit 251a7da34
