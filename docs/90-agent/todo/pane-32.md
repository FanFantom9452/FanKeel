---
label: pane
title: Pane 任務膠囊｜多組沒數字
description: 現在：`hooks/pane-svg.ts:863` 的 tabCounts 只讀 input.plan，多組 build 沒 claim plan 時「任務」膠囊不顯示數字。 缺什麼：input.groups 有兩組以上時改用 input.total 的 done/total。 不補會怎樣：Desktop 多組 build 的任務膠囊永遠空白，與分頁內的每組列和總計列對不上。
state: done
done:
  at: 2026-11-21
  sha: 9d878da26
  disposition: done
---

來源：plan, task-20261120T223132（TODO patrol 組 A），hooks/pane-svg.ts:863
要做成：tabCounts 在 input.groups 有兩組以上時，tasks 取 total.done/total.total，其餘維持讀 input.plan。
完成條件：tests/pane-svg.test.js 新增多組無 plan 的 tabCounts 測試，修前紅、修後綠，且既有 tabCounts 測試仍綠。

## 驗收證據

2026-11-30 實跑輸出（pane-32.txt，379 行，末 40 行）：

```text
# pass 55
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 376.0892

$ node --test tests/pane-svg-groups.test.js
TAP version 13
# (node:30920) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///F:/ymlab/fankeel/.claude/worktrees/agent-adf40d7c4b6cc87dd/hooks/pane-svg.ts is not specified and it doesn't parse as CommonJS.
# Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
# To eliminate this warning, add "type": "module" to \\\\?\\F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-adf40d7c4b6cc87dd\\package.json.
# (Use `node --trace-warnings ...` to show where the warning was created)
# Subtest: tabCounts: two groups and no plan count the total, done of all
ok 1 - tabCounts: two groups and no plan count the total, done of all
  ---
  duration_ms: 70.2594
  type: 'test'
  ...
# Subtest: tabCounts: two groups take the total over a plan the task still claims
ok 2 - tabCounts: two groups take the total over a plan the task still claims
  ---
  duration_ms: 0.405
  type: 'test'
  ...
# Subtest: tabCounts: one group, or groups with no total or a total of 0, keep to the plan
ok 3 - tabCounts: one group, or groups with no total or a total of 0, keep to the plan
  ---
  duration_ms: 0.2631
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 149.6366
```

## 完成紀錄

tabCounts 在 input.groups 兩組以上且有 total 時讀 input.total；測試在 tests/pane-svg-groups.test.js（修前紅、修後綠），tests/pane-svg.test.js 既有 tabCounts 測試仍綠

- commit 9d878da26
