---
label: plan
title: plan 報告｜路徑在後行讀不到
description: 現在：`lib/stages.js:736` 的 planNamedIn 只讀 plan 報告第一個非空行找 .md 計畫路徑，首行是標題（如 # Plan — TODO 全表盤點）時找不到計畫，handoverDeletes 回空的刪除清單。 缺什麼：路徑在後面行時也要找得到，或把報告形狀釘成首行必為路徑。 不補會怎樣：plan-gate 交接時使用者核准的刪除在 build 被 hook 擋下（2026-11-21 task-20261120T223132 九個舊頁刪除被擋）。
state: done
done:
  at: 2026-11-21
  sha: a2dd0509d
  disposition: done
---

來源：build, task-20261120T223132, lib/stages.js:736
要做成：planNamedIn 也從後面的行找 .md 計畫路徑（或釘死 plan 報告首行必為路徑並在報告規則寫明）。
完成條件：測試：首行為標題、路徑在後面行的 plan 報告，handoverDeletes 仍回出核准的 Delete 清單。

## 驗收證據

2026-11-30 實跑輸出（plan-5.txt，35 行）：

```text
$ node --test tests/plan-named-in.test.js
TAP version 13
# Subtest: a heading on the first line and the plan line after it: the plan's Delete: paths are read
ok 1 - a heading on the first line and the plan line after it: the plan's Delete: paths are read
  ---
  duration_ms: 15.9568
  type: 'test'
  ...
# Subtest: an index named on a later line brings in every group plan it links
ok 2 - an index named on a later line brings in every group plan it links
  ---
  duration_ms: 9.3341
  type: 'test'
  ...
# Subtest: a .md on an earlier line that is not `<path> — <n> tasks` is passed over
ok 3 - a .md on an earlier line that is not `<path> — <n> tasks` is passed over
  ---
  duration_ms: 7.3384
  type: 'test'
  ...
# Subtest: a report naming no plan line anywhere is []
ok 4 - a report naming no plan line anywhere is []
  ---
  duration_ms: 6.5805
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 133.8639
```

## 完成紀錄

planNamedIn 首行找不到時，改找 <path>.md — <n> tasks 那一行；tests/plan-named-in.test.js 鎖住首行為標題時 handoverDeletes 仍回出核准的 Delete 清單

- commit a2dd0509d
