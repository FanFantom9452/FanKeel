---
label: commit
title: commit 重跑會重複 trailer
description: withTrailers 不檢查訊息已有 Fankeel-Task，重跑 commit 檔會多一組 trailer
state: done
link: scripts/commit.js
done:
  at: 2026-11-10
  sha: 7704e1d0f
  disposition: done
  session: 79968ebf-23a9-4ec7-ad95-96b60564201b
---

來源：TODO 全表盤點（11-09）第二輪 verify 的 adversary。缺口：scripts/commit.js 的 withTrailers 組訊息時不檢查內文是否已有 Fankeel-Task，同一份 commit 檔重跑（例如第一次 hook 擋下後再提交）會在尾端接出兩組 Fankeel-Task／Fankeel-Session。第一刀：withTrailers 先看訊息尾端是否已有這兩個 trailer，有就不再接。完成條件：tests/commit-trailer.test.js 加一個測試，訊息已含 Fankeel-Task 時只出現一組；該測試在修之前是紅的。

## 驗收證據

2026-11-30 實跑輸出（commit-7.txt，52 行，末 40 行）：

```text
  ...
# Subtest: an entry that is not active adds nothing
ok 2 - an entry that is not active adds nothing
  ---
  duration_ms: 2069.8977
  type: 'test'
  ...
# Subtest: no entry for this session adds nothing
ok 3 - no entry for this session adds nothing
  ---
  duration_ms: 2232.1915
  type: 'test'
  ...
# Subtest: a message already ending in trailers keeps one trailer block
ok 4 - a message already ending in trailers keeps one trailer block
  ---
  duration_ms: 2582.07
  type: 'test'
  ...
# Subtest: a message that already carries Fankeel-Task and Fankeel-Session is not given a second pair
ok 5 - a message that already carries Fankeel-Task and Fankeel-Session is not given a second pair
  ---
  duration_ms: 1910.9572
  type: 'test'
  ...
# Subtest: taskTrailers leaves the task line off when started does not parse
ok 6 - taskTrailers leaves the task line off when started does not parse
  ---
  duration_ms: 0.1951
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 11212.4806
```

## 完成紀錄

重跑 commit.js 不再多出重複的 trailer。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-79968ebf)

- commit 7704e1d0f
