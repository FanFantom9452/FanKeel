---
label: guard
title: guard｜`--resume` 判斷過寬
description: 現在：guard 只要命令裡任何地方有 --resume 就放行第二次 await。缺什麼：只在 await.js 那一段命令內才算。不補會怎樣：同一行另帶 --resume 字樣就能繞過重複 await 的阻擋。
state: done
link: hooks/guard.js
done:
  at: 2026-11-18
  sha: 63ec21f1b
  disposition: done
  session: 83c1dbf8-c3f4-46d0-b461-161381ed7161
---

來源：TODO 全表盤點（11-18）verify 第二輪的 adversary，指在 hooks/guard.js 的 --resume 判斷（verify-2 報告）。只會多放行一次 await，不會漏擋搜尋。
要做成：--resume 只在 await.js 的同一段命令內才放行，補一個「別段帶 --resume」仍被擋的測試。
完成條件：tests/guard-await.test.js 有一個別段帶 --resume 的 await 仍被拒絕的測試，且通過。

## 驗收證據

2026-11-30 實跑輸出（guard-19.txt，59 行，末 40 行）：

```text
  ...
# Subtest: a subagent running await.js is not the controller and is left alone
ok 4 - a subagent running await.js is not the controller and is left alone
  ---
  duration_ms: 82.0788
  type: 'test'
  ...
# Subtest: only a node invocation of await.js with --session is an await: grep and commit messages are not, a continued line and a quoted path are
ok 5 - only a node invocation of await.js with --session is an await: grep and commit messages are not, a continued line and a quoted path are
  ---
  duration_ms: 323.6295
  type: 'test'
  ...
# Subtest: an await whose quoted path has spaces, or with a node flag before the script, is still an await
ok 6 - an await whose quoted path has spaces, or with a node flag before the script, is still an await
  ---
  duration_ms: 242.0593
  type: 'test'
  ...
# Subtest: await.js --resume is a lookup before a new await and is let through; the plain await is still denied
ok 7 - await.js --resume is a lookup before a new await and is let through; the plain await is still denied
  ---
  duration_ms: 160.9041
  type: 'test'
  ...
# Subtest: guard-19: --resume in another command on the line does not let a second await through
ok 8 - guard-19: --resume in another command on the line does not let a second await through
  ---
  duration_ms: 560.6863
  type: 'test'
  ...
1..8
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1874.2453
```

## 完成紀錄

--resume 只在 await 指令內放行，別段帶 --resume 的 await 仍被拒絕，測試涵蓋。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit 63ec21f1b
