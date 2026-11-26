---
label: start
title: start 拒絕測試｜缺對照組
description: 現在：被拒絕的 task.js start --todo 測試（`tests/task-todo-holders.test.js`）只斷言沒有 worktree。缺什麼：沒有斷言同一個 start 加 --force 會開出 worktree。不補會怎樣：即使這個 fixture 根本開不出 worktree，斷言也會過，測試什麼都沒證明。
state: ready
---

來源：verify, task 入口避讓, tests/task-todo-holders.test.js (verify.md 對抗者)
要做成：在同一 fixture 加 --force 的案例，斷言 worktree 存在。
完成條件：該測試檔跑過；把 --force 案例的開 worktree 拿掉，測試會變紅。
