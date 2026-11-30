---
label: start
title: start 拒絕測試｜缺對照組
description: 現在：被拒絕的 task.js start --todo 測試（`tests/task-todo-holders.test.js`）只斷言沒有 worktree。缺什麼：沒有斷言同一個 start 加 --force 會開出 worktree。不補會怎樣：即使這個 fixture 根本開不出 worktree，斷言也會過，測試什麼都沒證明。
state: done
done:
  at: 2026-11-28
  sha: 18c2846f3
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：verify, task 入口避讓, tests/task-todo-holders.test.js (verify.md 對抗者)
要做成：在同一 fixture 加 --force 的案例，斷言 worktree 存在。
完成條件：該測試檔跑過；把 --force 案例的開 worktree 拿掉，測試會變紅。

## 驗收證據

2026-11-30 實跑輸出（start-1.txt，71 行，末 40 行）：

```text
  ...
# Subtest: the same held start with --force opens the worktree the refusal kept closed
ok 6 - the same held start with --force opens the worktree the refusal kept closed
  ---
  duration_ms: 1225.2707
  type: 'test'
  ...
# Subtest: a neighbour with no configDir, running in CLAUDE_CONFIG_DIR, still refuses
ok 7 - a neighbour with no configDir, running in CLAUDE_CONFIG_DIR, still refuses
  ---
  duration_ms: 161.7701
  type: 'test'
  ...
# Subtest: --force starts anyway on a held id
ok 8 - --force starts anyway on a held id
  ---
  duration_ms: 331.8926
  type: 'test'
  ...
# Subtest: liveness that cannot be read does not refuse
ok 9 - liveness that cannot be read does not refuse
  ---
  duration_ms: 336.2727
  type: 'test'
  ...
# Subtest: --claude-dir, not CLAUDE_CONFIG_DIR, is where a neighbour with no configDir is looked for
ok 10 - --claude-dir, not CLAUDE_CONFIG_DIR, is where a neighbour with no configDir is looked for
  ---
  duration_ms: 172.5463
  type: 'test'
  ...
1..10
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3640.3102
```

## 完成紀錄

start 拒絕測試補上 --force 對照組，拿掉對照組的 worktree 時測試會變紅。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 18c2846f3
