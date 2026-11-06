---
label: guard
title: 預答期間 reset --hard 被擋
description: 預答期間 delete 硬停攔下 agent 在隔離 worktree 對齊 HEAD 的 git reset --hard；提案改指示用 git checkout --detach，不放寬 guard
state: done
link: lib/guard.js
done:
  at: 2026-11-07
  sha: aac6ecf94
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：預答期間，lib/guard.js:401 的 delete 硬停（HARD_STOPS.delete 比對 git reset --hard）會攔下 agent 在自己隔離 worktree 裡執行的 `git reset --hard <sha>`，而那只是把 HEAD 對齊到指定 commit，並沒有要刪除使用者的東西。這一條是留待之後討論的決策，現在不實作。

要變成：不放寬 guard，而是改 brain 與 reviewer 的指示，要它們改用 `git checkout --detach <sha>` 對齊；工作區不乾淨時 git 本身會拒絕，因此不會悄悄丟掉未提交的改動。對照：pstack 不設 hook，交給宿主的權限系統處理（docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md:33）；另外 docs/03-decisions/2026-11-03-preanswered-gate.md:41 已經否決過「從指令解析路徑再問 git」這種放寬做法，所以不走那條路。

完成條件：討論後定案；若採用提案，brain 與 reviewer 的指示都改為 git checkout --detach，預答期間不再因對齊 HEAD 觸發 delete 硬停，且 guard 的 delete 規則維持不變。

## 完成紀錄

guard 維持擋 reset --hard，實作者對齊 HEAD 改用 git checkout --detach，指示與文件都改了. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 7bd175a9b
- commit aac6ecf94
