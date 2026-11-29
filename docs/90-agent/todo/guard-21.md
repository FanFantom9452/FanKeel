---
label: guard
title: 全樹搜尋指令｜沒有時限
description: 現在：guard 只擋 find / 沒帶 -maxdepth，沒有任何東西限制搜尋指令跑多久。缺什麼：對整棵樹的搜尋與走訪指令強制時限，並處理超時的孤兒。不補會怎樣：-maxdepth 6 或 grep -r 掃 worktrees 仍可跑數小時，Bash 超時後子程序不停，整機卡頓。
state: done
done:
  at: 2026-11-26
  sha: 61bfc5815
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：build stage, task-20261125T124742, `tests/guard-search-scope.test.js:123`；同一支 find / 搜尋 11-25 跑 2 小時 40 分，當晚又發生（PID 33972，Git 的 find.exe，22:23 起，parent 已不在，使用者自行處理；卡頓報告在 stall 資料夾的 report-20261125T165410Z.md 第 13 行）。guard-20 只補 -maxdepth，不管時間。使用者要求：用腳本或 hook 強制攔截。
要做成：對整樹走訪指令（find、grep -r、du、dir /s、Get-ChildItem -Recurse）強制牆鐘時限，三條路擇一或並用，由人決定：(a) `lib/guard.js` PreToolUse 在大範圍根目錄上拒絕沒包 timeout <n>（或 PowerShell 等價寫法）的指令，訊息點名 timeout；(b) hook 直接改寫並包上 timeout；(c) `lib/stall.js` 或 land clean 的看門狗，對 parent 已不在、跑超過 N 分鐘的搜尋程序下手並記一行 log。
完成條件：`tests/` 有測試證明：沒包 timeout 的 find . -maxdepth 8（在 repo 根）與 grep -r x .claude/worktrees 被拒，訊息含 timeout；包了 timeout 的同指令放行；一支超過時限的孤兒搜尋程序被看門狗處理，且只記一行 log。

## 驗收證據

2026-11-30 實跑輸出（guard-21.txt，53 行，末 40 行）：

```text
  ...
# Subtest: pick 1: a walk of .claude, .claude/worktrees or .fankeel/tmp is refused; one worktree inside runs
ok 3 - pick 1: a walk of .claude, .claude/worktrees or .fankeel/tmp is refused; one worktree inside runs
  ---
  duration_ms: 636.9058
  type: 'test'
  ...
# Subtest: pick 2: a grep pattern whose interval bound is over 1000 is refused, after a pipe too
ok 4 - pick 2: a grep pattern whose interval bound is over 1000 is refused, after a pipe too
  ---
  duration_ms: 546.0732
  type: 'test'
  ...
# Subtest: the main thread is not touched by either rule
ok 5 - the main thread is not touched by either rule
  ---
  duration_ms: 227.4011
  type: 'test'
  ...
# Subtest: guard-20: find from /, a drive root, ~ or above the repository with no -maxdepth is refused
ok 6 - guard-20: find from /, a drive root, ~ or above the repository with no -maxdepth is refused
  ---
  duration_ms: 84.3345
  type: 'test'
  ...
# Subtest: guard-20: find one directory down, a subdirectory, and a root held to -maxdepth all run
ok 7 - guard-20: find one directory down, a subdirectory, and a root held to -maxdepth all run
  ---
  duration_ms: 79.3988
  type: 'test'
  ...
1..7
# tests 7
# suites 0
# pass 7
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2936.9659
```

## 完成紀錄

guard 擋下沒加 timeout 的整棵樹搜尋，stall 看門狗收掉跑太久的孤兒搜尋程序，各有測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 14777041f
- commit 61bfc5815
