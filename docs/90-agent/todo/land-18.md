---
label: land
title: agent 分支｜子目錄 repo 沒清
description: 現在：Trovara 留著 66 條 worktree-agent-* 分支與 13 個 agent worktree，全建於 2026-11-06 到 11-13，晚於 land-6 的修正（310df451，2026-10-21）；65 條已 merge 進 main，剩下那條的 commit 用 git cherry 看也已在 feat/role-workbench。 缺什麼：這些 session 都在非 git 的 F:/ymlab/SBIR/ProjectWorkspace 起跑，agent worktree 卻建在底下的 Trovara repo；land.js clean 與 residue.js --sweep 有沒有對 Trovara 跑過、能不能找到這些分支，沒有測試也沒有回報。 不補會怎樣：大專案每週累積幾十條用完的分支與 worktree，git branch 與 git worktree list 被淹沒，只能手刪。
state: done
link: scripts/residue.js
done:
  at: 2026-11-16
  sha: 892423c35
  disposition: done
  session: 1916517e-428f-450d-91db-f87a3b838aba
---

來源：2026-11-15 foreign-2 讀 Trovara 分支。證據：git -C F:/ymlab/SBIR/ProjectWorkspace/Trovara for-each-ref refs/heads/worktree-agent-* 列出 66 條，reflog 建立日 11-06 三條、11-08 二十八條、11-09 兩條、11-13 三十三條，全部 Created from 113896ea（origin/HEAD，2026-10-16）；64 條的 reflog 只有建立那一筆（agent 一開始就 checkout --detach，分支沒動過）；git worktree list 列 13 個 agent worktree，10 個 detached HEAD；唯一沒 merge 的 worktree-agent-aac472edae756c815 的 8f90aa69 在 git cherry feat/role-workbench 標為已有。session 的 transcript 都在 F--ymlab-SBIR-ProjectWorkspace，task 資料夾 159 個在 F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build。
要做成：先讀 land.js clean 與 residue.js --sweep 以哪個目錄當 repo，重現「registry 根不是 git、專案是子目錄 repo」時的清理；用完的 agent 分支與 worktree 要在專案 repo 裡被掃掉或回報留下的原因。
完成條件：一個測試在非 git 的 registry 根底下放一個有 worktree-agent-* 分支與 worktree 的子 repo，跑 land 的清理後分支與 worktree 都不在；registry 根就是 repo 的既有案例不變。

## 完成紀錄

land.js clean 改掃專案自己的 repo（projectRoot），不再看 registry 根，子目錄 repo 裡用完的 agent 分支與 worktree 會被掃掉；commit.js 也會刪掉 implementer 先 detach 的 agent 分支。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-15-1916517e)

- commit 892423c35
- commit a53aadc0c
