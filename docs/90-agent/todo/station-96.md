---
label: station
title: 任務卡與鑽入沒在真瀏覽器看過
description: 任務卡分頁、Esc 退出鑽入、麵包屑 412 寬、pele 平移還原都只用假 DOM 測過
state: ready
link: assets/station/diagram.js
---

來源：E 組（build-g4）與 K 組（build-g39）報告的沒查到的項目。任務卡分頁（#/s/<id>/card）真瀏覽器沒開過；Esc 的 preventDefault 能否擋住 dialog 的 cancel、pele destroy 後平移是否還原、麵包屑在 412 寬的樣子，都沒看到。

要做成：在真 station 上逐項操作並拍圖，看到壞的再開修正。

完成條件：真瀏覽器上開過任務卡分頁，並驗過 Esc、平移還原與 412 寬麵包屑三項，每項有截圖或一行結果寫回本條。

2026-11-13 TODO 全表盤點：render.js 的 --act 多了 key 步驟（lib/act.js），.fankeel/render.json 多了 docs-flow 的兩個鑽入格（按 Esc 退出、拖曳平移後還原，412 寬拍麵包屑），tests/render-act-key.test.js 與 tests/render-drill-cells.test.js 有測。可是 verify 沒有跑 @slow 的真瀏覽器格，三項都還沒有截圖，所以這條不關。
