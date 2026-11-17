---
label: suite
title: suite --check｜負載擋 land
description: 現在：--check 對基準只放行同名的紅，負載紅燈每輪名稱不同，所以永遠不放行 缺什麼：決定是否把單檔重跑就過的紅視為 flaky 放行，或只重跑新出現的那幾個檔 不補會怎樣：每次 land 都得重跑整套好幾輪，最後只能繞過 task.js land 手動合併
state: done
link: lib/suite.js
done:
  at: 2026-11-18
  sha: 6240dce77
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 task-20261116T202620 land，四輪整套（每輪約 30 分鐘）都被 suite.js --check 擋，最後經使用者同意手動合併進 main（ab5f6ee46）。lib/suite.js againstBase 只比名稱；retryOnce 只重跑「恰好一個檔紅」的情況。另一個坑：基準 sha 必須是 run sha 的祖先，main 一動就要重跑基準。要決定：多檔紅時對不在基準裡的檔各重跑一次、重跑過就算 inherited，或其他做法。
完成條件：決定記成一頁 decision；若選重跑，一個測試讓兩個不在基準的檔第一次紅、重跑綠，--check 放行，現在會失敗、改完會通過。

## 完成紀錄

和紅的檔單獨重跑是同一個改動，負載造成的紅燈不再擋下 land。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 6240dce77
