---
label: station-ui
title: Docs 搜尋列｜專案名被截
description: 現在：`station-ui/src/components/Docs.tsx:321` 的搜尋結果列把專案名與路徑各放進 Mid，`station-ui/src/components/Docs.css:48` 的 .dk-mid-h 設 flex-shrink: 10000 並 ellipsis，專案名先讓位，窄欄只剩「f…」。缺什麼：專案名沒有最小寬度，辨認不出是哪個專案。不補會怎樣：搜到同名路徑時分不清來自哪個專案。
state: done
done:
  at: 2026-11-19
  sha: 018c5a304
  disposition: done
  session: a69eaf73-e105-4d18-b35d-dae83c1b519c
---

來源：audit, task-20261118T051205, station-ui/src/components/Docs.tsx:321、station-ui/src/components/Docs.css:48
要做成：專案名給最小可見寬度（或讓路徑尾段先縮、專案名最後才縮），窄欄下至少看得出專案名前幾字或換行顯示。
完成條件：測試或 render 檢查在窄欄寬度下斷言專案名不被截成單字加省略號，station-ui 測試與 suite 通過。

## 完成紀錄

Docs 搜尋列的專案名不再先被截；新版頁面上的重拍記在 station-ui-12。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-19-a69eaf73)

- commit 018c5a304
