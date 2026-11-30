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

## 驗收證據

2026-11-30 實跑輸出（test-31.txt，119 行，末 40 行）：

```text
  ...
# Subtest: each of source, layer and state narrows the rows, and two of them combine
ok 14 - each of source, layer and state narrows the rows, and two of them combine
  ---
  duration_ms: 1.0727
  type: 'test'
  ...
# Subtest: the search box matches any column, ignoring case
ok 15 - the search box matches any column, ignoring case
  ---
  duration_ms: 0.7276
  type: 'test'
  ...
# Subtest: each filter offers its values sorted, not in the order the rows first use them
ok 16 - each filter offers its values sorted, not in the order the rows first use them
  ---
  duration_ms: 0.2219
  type: 'test'
  ...
# Subtest: text from a corpus cannot close the data block
ok 17 - text from a corpus cannot close the data block
  ---
  duration_ms: 0.1097
  type: 'test'
  ...
# Subtest: design-sources.md links the page
ok 18 - design-sources.md links the page
  ---
  duration_ms: 0.2446
  type: 'test'
  ...
1..18
# tests 18
# suites 0
# pass 18
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 106.2924
```

## 完成紀錄

設計來源測試拿掉篩選會變紅. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 617d48dae
