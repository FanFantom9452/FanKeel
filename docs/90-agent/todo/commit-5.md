---
label: commit
title: commit.js 認殘留 index.lock
description: commit.js 遇到殘留的 0 byte .git/index.lock 時失敗，主控者被 guard 擋 rm，只能請使用者手動刪
state: done
done:
  at: 2026-11-07
  sha: 4e9d85d80
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

7ca77e38 turn 7–9 兩次（15:12、16:27）碰到沒有 git 程序在跑、卻殘留的 0 byte index.lock。主控者刪它被 guard 擋，改派 agent 被分類器擋，使用者只好問「給我指令 我執行」。若 scripts/commit.js 認出這種情況（0 byte、超過幾分鐘、沒有 git 程序），印出精確的 Remove-Item -Force 那一行，或在 guard 允許下自己移除，就不會卡住。

要做成：判官決定是印指令還是自動移除；完成條件是殘留鎖有明確的下一步，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

commit.js 認出殘留 index.lock 並印出 Remove-Item 指令，不自動刪. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 4e9d85d80
