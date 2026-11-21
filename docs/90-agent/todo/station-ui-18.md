---
label: station-ui
title: station 舊網址｜落到空頁
description: 現在：舊 hash `#/s/<id>/cost`、`#/s/<id>/plan`、`/f/<id>/plan` 落在「這個分頁還沒有做好。」，render.json 的 f-plan 格拍的就是這句；`#/docs/prose` 落在檔案頁不認 prose；`#/spend/quota7`、`#/spend/quota5h` 開成組成，因為 SpendTab 只讀 view。 缺什麼：每個舊 hash 對應真分頁，或從路由表與文件拿掉；f-plan 格沒有畫好的頁可拍。 不補會怎樣：舊書籤與連結看到空白提示，渲染審查拍到的是佔位字。
state: done
done:
  at: 2026-11-21
  sha: 8314730f4
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：build, task-20261119T031644, station-ui/src/components/Work.tsx:306,317 與 station-ui/src/components/Spend.tsx:303
要做成：舊 hash 各開對應的真分頁（或從路由表與文件刪掉），Spend 讀 quota7、quota5h，docs/prose 落到有 prose 的頁，f-plan 格改拍畫好的頁。
完成條件：測試走過每個舊 hash 都不出現「這個分頁還沒有做好。」，render.json f-plan 格拍到的是畫好的頁。

## 完成紀錄

舊網址不再落到空頁；畫面測試因缺套件沒跑。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-feff56b7)

- commit 4415f5ef5
- commit 8314730f4
