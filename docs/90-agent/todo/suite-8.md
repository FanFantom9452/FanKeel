---
label: suite
title: suite｜文件狀態測試分層
description: 現在：`tests/sources-doc.test.js:13` 這類測試讀活的 docs 樹，跟著每次改動的快跑一起跑。 缺什麼：`.fankeel/suite.json` 沒有獨立的一層給它們。 不補會怎樣：任何 session 沒歸檔的報告就讓別人的快跑變紅，白白重跑與重審。
state: done
link: .fankeel/suite.json
done:
  at: 2026-11-18
  sha: f8e3e7463
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：[suite-speed](../judgements/2026-11-17-suite-speed.md)（路線第 2 步）、[suite-speed-runtime](../judgements/2026-11-17-suite-speed-runtime.md)。證據：sources.md 在 203 次跑中紅過，frontmatter path 143 次，TODO 索引 117 次，都不是該次改動造成的。
要做成：讀活的 docs 樹的測試（如 tests/sources-doc.test.js:13）移到 .fankeel/suite.json 的獨立一層，由 docs-check 與 land 跑，每次改動的快跑不跑。
完成條件：只動一個程式檔、docs 樹有一份沒歸檔報告時，快跑為綠，docs-check 與 land 的跑仍為紅；把該層併回快跑就會失敗。

## 驗收證據

2026-11-30 實跑輸出（suite-8.txt，23 行）：

```text
$ node --test tests/sources-doc.test.js
TAP version 13
# Subtest: every top-level report has exactly one row in docs/sources.md, and every row links a report that is there @docs
ok 1 - every top-level report has exactly one row in docs/sources.md, and every row links a report that is there @docs
  ---
  duration_ms: 1.5759
  type: 'test'
  ...
# Subtest: every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
ok 2 - every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
  ---
  duration_ms: 1109.3907
  type: 'test'
  ...
1..2
# tests 2
# suites 0
# pass 2
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1193.9433
```

## 完成紀錄

讀文件狀態的測試另成 docs 層，快版跳過它們。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit f7430af34
- commit f8e3e7463
