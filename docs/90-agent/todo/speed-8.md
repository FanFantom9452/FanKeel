---
label: speed
title: 自己的暫存與 worktree 不等人
description: 預答關卡下 implementer 刪自己寫的暫存檔、在自己的 worktree 裡 git reset --hard，不歸類為 delete 等人核准
state: done
done:
  at: 2026-11-12
  sha: 37ba7b6ca
  disposition: done
  session: 605f7e5a-5c45-454d-8d83-d94b819655f8
---

來源：docs/90-agent/reports/2026-11-11-build-parallelism.md，session 38b2fdf8（2026-11-06-station-accounts）列。
事實：三次 PreToolUse:Bash 回 permissionDecision ask，理由「gates are pre-answered, so `delete` waits for a person」：task 1 `rm <Temp>/fankeel-t1-mutate.js` 等 23.4 分、task 3 fix `git reset --hard <sha>`（在它自己的 .claude/worktrees/agent-* 裡）等 12.5 分、task 7 `rm -f <Temp>/fk-task7-*.js` 等 26.3 分，共 62.2 分，三次都在相依鏈上，占 build 視窗 134.4 分的 46%。
要改：(1) implementer 的暫存一律放 brief 的 scratch 目錄（land 會刪），不需自己 rm；(2) 守門對「刪除本 agent 自己 worktree 內的變更」與「刪除本 session scratch 內的檔」不視為 delete。與 away-9 的判官盤點相關，若判官列表已涵蓋，以其結論為準。
完成條件：一個測試讓守門在預答狀態下放行 subagent 在自己 worktree 的 `git reset --hard` 與 scratch 內的 `rm`；主樹的 `git reset --hard`、刪分支仍然等人。

## 完成紀錄

自己 scratch 目錄裡的 rm 不再當成刪除排隊等人。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-605f7e5a)

- commit 37ba7b6ca
