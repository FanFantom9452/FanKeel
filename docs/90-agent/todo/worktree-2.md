---
label: worktree
title: 兩層 worktree 時 gate 找錯檔
description: session 在 .claude/worktrees/<name> 時 task.js start 還開 fk/<id8> worktree，brain 把 survey.md 寫進後者、gate hook 去前者找，gate 送不出去
state: done
link: hooks/gate.js
done:
  at: 2026-11-11
  sha: 9b7ae79d5
  disposition: done
  session: 2624ae72-988f-4968-b5cb-ea36a0771433
---

來源：2026-11-11 判決 76 實作 session（21f87f51）。session 跑在 Claude Desktop 的 worktree（.claude/worktrees/tune-proxy-websocket-621b9a），task.js start --class bounded 依 profile worktree: bounded 又開了 fk/21f87f51（.fankeel/worktrees/21f87f51）。stage agent 的 cwd 是 fk worktree，brief 的 handoff 是相對路徑，survey.md 落在 .fankeel/worktrees/21f87f51/.fankeel/build/task-20261110T153626/；hooks/gate.js 依 record 的 checkout（.claude/worktrees/...）用 lib/handoff.js dirFor 找，找不到就擋 AskUserQuestion；controller 在受控 stage 不能寫檔補，change_directory 也不能搬 worktree session，只能 task.js down 退出流程。要做：二擇一——已在 Claude worktree 的 session 不再開 fk/ worktree（task.js start 看 checkout），或 dirFor 與 brain brief 對 fk 任務用同一個基準（絕對路徑或 fk worktree）。
完成條件：一個在 .claude/worktrees 裡起的 bounded task 走完 survey gate 不被擋，且有測試重現這個組合。

## 完成紀錄

在 .claude/worktrees 裡開工時，task.js start 不再開 fk worktree，報告留在原本的 checkout，gate 找得到。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-2624ae72)

- commit 9b7ae79d5
- commit 8a9324ce9
