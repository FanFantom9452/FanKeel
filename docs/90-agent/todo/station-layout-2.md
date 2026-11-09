---
label: station-layout
title: plan-shell 頁溢出
description: station focus 夾具 f-plan-shell（1600x1000）出現 layout overflow page 與 s-shells x
state: ready
link: .fankeel/build/task-20261108T235318/render-review-28892-fourth.md
---

來源：render 比對 b62af3dd9（base）與 b67f3fb21（head），檔案 .fankeel/build/render-head/index.json 與 render-base/index.json；base 就有，早於四段式錯誤文案這次改動，不是它造成的。 現象：cell f-plan-shell 回報整頁溢出，以及 s-shells 在 x 方向溢出（s-shells 由 assets/station/nav.js 畫出）。尚未量測原因。完成條件：重跑 render 比對，f-plan-shell 不再有 page 與 s-shells x 溢出，並加一個版面測試，修之前為紅。
