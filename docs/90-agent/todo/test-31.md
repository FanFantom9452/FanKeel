---
label: test
title: 設計來源測試｜篩選拿掉仍綠
description: 現在：`tests/design-sources.test.js:100-113` 的測試 1、2 讀已提交的 index.html 而非 page()，「filters by source, layer and state」只檢查選項值存在。 缺什麼：沒有任何測試實際執行 `docs/90-agent/reference/design-sources/html.js` 的 CLIENT/draw 篩選。 不補會怎樣：刪掉 every 子句、搜尋 q 分支或選項排序，測試仍綠，篩選壞了沒人知道。
state: done
done:
  at: 2026-11-29
  sha: 617d48dae
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：build 階段, task-20261127T172551, tests/design-sources.test.js:100-113（commit 71030306a）；篩選邏輯在 docs/90-agent/reference/design-sources/html.js:36-62
要做成：用 jsdom 或抽出的函式，在 fixture 資料列上執行 client 篩選，並讓測試 1、2 改用 page() 的輸出。
完成條件：分別拿掉 ["source","layer","state"].every(...) 子句、搜尋 q 分支、選項排序，測試各自轉紅；還原後轉綠。

## 完成紀錄

設計來源測試拿掉篩選會變紅. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 617d48dae
