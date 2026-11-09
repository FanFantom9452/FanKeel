---
label: station-a11y
title: focus-visible 缺失與 reflow
description: station focus-visible 無外框、305px 寬橫向捲動、手機 cell 另有 a11y 問題
state: ready
link: .fankeel/build/task-20261108T235318/render-review-28892-fourth.md
---

來源：render 比對 b62af3dd9（base）與 b67f3fb21（head），檔案 .fankeel/build/render-head/index.json 與 render-base/index.json；base 就有，早於四段式錯誤文案這次改動，不是它造成的。 現象：projects、sessions、docs 與 f-* focus 頁的 focus-visible 沒有外框或顏色變化；reflow 在 305px 寬多個桌機頁會橫向捲動；手機 cell m-home（11 項）、m-offline（6 項）、m-rc（6 項）也有 a11y 問題，完整清單見 render-head/index.json。完成條件：重跑 render 比對，focus-visible 與 reflow 項目清零，並加 focus-visible 與 305px 測試，修之前為紅。
