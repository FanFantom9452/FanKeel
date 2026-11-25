---
label: station-ui
title: 檔案頁語法色｜深色看不清
description: 現在：`station-ui/src/components/FileViewer.tsx` 的 gutter 與 caret 跟頁面 token，語法色仍用只有淺色的 defaultHighlightStyle，深色主題下 true 是暗藍配近黑底。 缺什麼：語法色沒有深淺兩套調色盤，要先決定配色。 不補會怎樣：深色主題看程式碼讀不清。
state: done
done:
  at: 2026-11-26
  sha: 8fdcc775d
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：build, task-20261119T031644, station-ui/src/components/FileViewer.tsx:71（render files.png）
要做成：語法色從頁面 token 做深色與淺色兩套調色盤，取代 defaultHighlightStyle。
完成條件：render 截圖在深色與淺色主題下程式碼都讀得清楚。

來源補記：task-20261119T031644（TODO 全表盤點 + station 版面重新設計）的 build 階段，交接紀錄在 .fankeel/build/task-20261119T031644/relay-b10.md。

## 完成紀錄

檔案頁語法色已改成深淺兩套調色盤，取代只有淺色的預設樣式；配色照使用者在 mockup 選的方案，每種字在底色上的對比都有測試量過。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit 8fdcc775d
