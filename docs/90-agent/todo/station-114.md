---
label: station
title: station 靜態頁｜少複製檔
description: 現在：寫檔步驟只把 index.html、app.js、app.css 複製進靜態頁（`lib/station.js:1488` PAGE），指紋也只雜湊這三個（`lib/station.js:1519`），但 v2 頁會從 app.js 旁邊延遲載入 editor.js 與 review.js（`station-ui/src/lib/lazy.ts:25`）。 缺什麼：PAGE 與指紋沒涵蓋頁面實際載入的每個檔，`scripts/station.js:96` 的 STATIC_V2 已列七個。 不補會怎樣：file:// 靜態副本打不開檔案編輯器與回顧頁，且只改 editor.js 或 review.js 的重建不會改指紋，開著的頁不會重新載入。
state: done
done:
  at: 2026-11-21
  sha: 8c61976bb
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：audit, task-20261119T031644 「TODO 全表盤點 + station 版面重新設計」, `lib/station.js:1488` 與 `lib/station.js:1519`
要做成：PAGE 與指紋改成涵蓋頁面載入的每個檔，與 STATIC_V2（`scripts/station.js:96`）一致
完成條件：寫檔步驟會複製 editor.js、review.js、review.css；其中任一檔改動時指紋會變；有測試同時蓋住這兩件事

## 完成紀錄

靜態頁會複製缺的檔，serve 也查指紋。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-feff56b7)

- commit 1d547baee
- commit 8c61976bb
