---
label: test
title: sources 引用｜Cited by 漏列
description: 現在：`tests/sources-doc.test.js` 紅，`docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md:42` 引用 `docs/90-agent/reference/sources.md` 的 `CONTROLLER-BUDGET-260921`、`LONG-TASK-PROJECTION-260921` 兩列，那兩列的 Cited by 沒列這份判決。缺什麼：`docs/90-agent/reference/sources.md` 對應兩列的 Cited by 欄補上該判決路徑。不補會怎樣：套件持續紅，land 前擋住整套。
state: done
done:
  at: 2026-11-18
  sha: b1dafd5a7
  disposition: done
  session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
---

來源：audit, task-20261118T051205（TODO 全表盤點 / station 重做）, tests/sources-doc.test.js 對 docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md:42
要做成：在 docs/90-agent/reference/sources.md 的 CONTROLLER-BUDGET-260921 與 LONG-TASK-PROJECTION-260921 兩列 Cited by 加 `docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md`。
完成條件：node --test tests/sources-doc.test.js 全綠。

## 驗收證據

2026-11-30 實跑輸出（test-28.txt，23 行）：

```text
$ node --test tests/sources-doc.test.js
TAP version 13
# Subtest: every top-level report has exactly one row in docs/sources.md, and every row links a report that is there @docs
ok 1 - every top-level report has exactly one row in docs/sources.md, and every row links a report that is there @docs
  ---
  duration_ms: 1.5317
  type: 'test'
  ...
# Subtest: every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
ok 2 - every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
  ---
  duration_ms: 1102.2633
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
# duration_ms 1184.2685
```

## 完成紀錄

sources.md 兩列報告的 Cited by 補上引用它們的判決與 TODO，sources-doc 測試轉綠。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit b1dafd5a7
