---
label: station
title: Station 任務卡看做了什麼
description: 每個結束的任務在 Station 顯示一張小卡（週報的縮小版），同一份資料也能用 CLI 依 task／session id 印出
state: done
link: scripts/station.js
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: 95e1aeee9
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md；使用者原話：「就只是結束後停在收工 只是我希望可以快速從 Station 知道做了什麼 有點像週報更小的版本 任務卡的感覺」。目前任務結束後只停在收工，要看做了什麼得翻 record；scripts/record.js 只有 write 沒有 show。

要做：讀 registry 的 lib 彙整資料，Station 頁為每個結束任務畫卡片：任務標題、route 與走過的站、最後一道 gate 與答案、stopped／排隊指令、docs/90-agent/records/ 的錨點、merge sha 與 diff --stat、suite 結果行、當天 judgements、殘留的分支與 worktree；record.js 加 show，用 task 或 session id 印同樣內容。

涉及檔案：scripts/station.js 與其頁面、scripts/record.js、讀 registry 的 lib。

完成條件：每個結束任務在 Station 有上列欄位的卡；CLI 可依 id 印出同一份資料；有測試。

## 完成紀錄

Station 頁有任務卡，與 record.js show 讀同一份資料，git 改成非同步. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit c932fa116
- commit 56bf20928
- commit 95e1aeee9
