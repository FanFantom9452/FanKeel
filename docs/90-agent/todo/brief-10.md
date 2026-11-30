---
label: brief
title: brief 測試又綁回路徑長度
description: `tests/brief.test.js` 仍有幾條用原始字數比 BRIEF_MAX，在較長路徑的 worktree 下會紅
state: done
link: tests/brief.test.js
done:
  at: 2026-11-09
  sha: 7fcd00945
  disposition: done
  session: 40436814-e841-4284-ad93-1c4fbfdbd949
---

來源：TODO 全表盤點 11-08 (2) 的 verify，把 10-09 已關閉的「brief 測試在 worktree 裡會紅」重新量過。lib/render.js 以 59 字元的參考根量 brief（sizeAtReference），但 tests/brief.test.js:1093、1113、1128 與 :420、:766 仍用 text.length，所以主目錄的短路徑才過：70 字元路徑的副本有 5 條紅（9525 到 9587），在參考根下這幾個情境約 9510 到 9538，超過 BRIEF_MAX 9500。要變成：這些斷言都改用 sizeAtReference，並讓 fit 把這幾個情境壓進 9500。完成條件：tests/brief.test.js 在主目錄與任一 worktree 都全綠。

## 驗收證據

2026-11-30 實跑輸出（brief-10.txt，531 行，末 40 行）：

```text
  ...
# Subtest: a build brain brief at a 150-character root keeps its worktree line absolute, `into` path included
ok 82 - a build brain brief at a 150-character root keeps its worktree line absolute, `into` path included
  ---
  duration_ms: 115.3027
  type: 'test'
  ...
# Subtest: a plain reader's brief, over the cap before fit, is cut to it and names the facts it dropped
ok 83 - a plain reader's brief, over the cap before fit, is cut to it and names the facts it dropped
  ---
  duration_ms: 111.1436
  type: 'test'
  ...
# Subtest: the same task briefs a plain reader under the cap
ok 84 - the same task briefs a plain reader under the cap
  ---
  duration_ms: 106.6767
  type: 'test'
  ...
# Subtest: a brief under the cap is left exactly as it was
ok 85 - a brief under the cap is left exactly as it was
  ---
  duration_ms: 114.4309
  type: 'test'
  ...
# Subtest: every brief names the task's scratch directory, absolute, and a brain's off build does too
ok 86 - every brief names the task's scratch directory, absolute, and a brain's off build does too
  ---
  duration_ms: 304.6407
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
# duration_ms 12983.9048
```

## 完成紀錄

brief 大小一律以參考根量測，長路徑副本上不再誤判超標. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-08-40436814)

- commit c09e77c
- commit 7fcd00945
