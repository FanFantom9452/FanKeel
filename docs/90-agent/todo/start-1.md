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

## 完成紀錄

start 拒絕測試補上 --force 對照組，拿掉對照組的 worktree 時測試會變紅。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 18c2846f3
