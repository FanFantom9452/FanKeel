---
label: brief
title: plan brief 的 task 過長
description: plan brain brief 在 task 約 1100 字元起超過 BRIEF_MAX
state: done
done:
  at: 2026-11-07
  sha: 69d587611
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

fit() 丟光 18 條 facts、touched 剩一條後，task 行本身（1548 字元時）仍讓 plan brain brief 達 9965，超過 BRIEF_MAX 9500，Claude Code 會存成檔，兩個 brain 不開。build brain 在 1500 字元仍可。做法：fit() 末尾加一步截短 task 行並指向 task 檔，或限制 plan brief 的 task 長度；完成條件：tests/brief.test.js 的 plan 半邊改回 1500 字元仍通過。

## 驗收證據

2026-11-30 實跑輸出（brief-9.txt，531 行，末 40 行）：

```text
  ...
# Subtest: a build brain brief at a 150-character root keeps its worktree line absolute, `into` path included
ok 82 - a build brain brief at a 150-character root keeps its worktree line absolute, `into` path included
  ---
  duration_ms: 109.6356
  type: 'test'
  ...
# Subtest: a plain reader's brief, over the cap before fit, is cut to it and names the facts it dropped
ok 83 - a plain reader's brief, over the cap before fit, is cut to it and names the facts it dropped
  ---
  duration_ms: 102.1453
  type: 'test'
  ...
# Subtest: the same task briefs a plain reader under the cap
ok 84 - the same task briefs a plain reader under the cap
  ---
  duration_ms: 94.4058
  type: 'test'
  ...
# Subtest: a brief under the cap is left exactly as it was
ok 85 - a brief under the cap is left exactly as it was
  ---
  duration_ms: 115.7
  type: 'test'
  ...
# Subtest: every brief names the task's scratch directory, absolute, and a brain's off build does too
ok 86 - every brief names the task's scratch directory, absolute, and a brain's off build does too
  ---
  duration_ms: 295.0051
  type: 'test'
  ...
1..86
# tests 86
# suites 0
# pass 86
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 12735.3314
```

## 完成紀錄

plan brief 的 task 行在最後一步截短. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 69d587611
