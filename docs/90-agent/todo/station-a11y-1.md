---
label: station-a11y
title: station 對比度與點擊目標不足
description: station 對比度不足（span.sx-usd 2.82:1 等）與點擊目標過小（a.hm-lv 89x26）
state: ready
link: .fankeel/build/task-20261108T235318/render-review-28892-fourth.md
---

來源：render 比對 b62af3dd9（base）與 b67f3fb21（head），檔案 .fankeel/build/render-head/index.json 與 render-base/index.json；base 就有，早於四段式錯誤文案這次改動，不是它造成的。 現象：home 的 span.sx-usd 對比 2.82:1；projects、sessions、days、docs 的 td.r、small、i、button 對比不足；home 與 live 的 a.hm-lv 點擊目標 89x26，且 a.hm-lv 連結之間間距不足。完整清單見 render-head/index.json。完成條件：重跑 render 比對，上述 a11y 項目清零（對比至少 4.5:1，點擊目標至少 24px 且間距足夠），並加對比測試，修之前為紅。
