---
label: land
title: 處理 bold-clarke 分支
description: claude/bold-clarke-b6690a 有一筆 fix: 0.159.1 不在 main，刪分支前要決定 cherry-pick 或丟掉
state: done
done:
  at: 2026-11-07
  sha: ec0cbc783
  disposition: done
  session: 5d0f1b0f-5821-4ba3-847f-99bff972d32b
---

來源：2026-11-07 task-20261106T192215 清理分支時。git cherry 標 +，main 上也找不到同標題：fix: 0.159.1 - stage agents no longer end their turn…。另外 .claude/worktrees/bold-clarke-b6690a 仍掛著 detached worktree。
要做：看那筆 commit 的 diff 在現在的 main 是否已被別的改動取代；還有用就 cherry-pick，沒用就移除 worktree 並 git branch -D。
完成條件：git branch -a 不再有 claude/bold-clarke-b6690a，git worktree list 不再有它的目錄。

## 完成紀錄

e7ad5a323 只部分被 ec0cbc783 取代；suite --wait 已在 main，await parked 與 agent-end 攔截未進，已另立 TODO await-23；分支與 worktree 已刪

- commit ec0cbc783
- commit e7ad5a323
