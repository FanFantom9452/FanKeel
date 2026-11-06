---
label: archive
title: archive.js 未追蹤檔要提示
description: archive.js 遇到 git 未追蹤的 plan 直接丟出 git mv 堆疊
state: decision
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

20dc4607 turn 33：plan 檔還沒 commit，scripts/archive.js 執行 git mv 失敗並印出整段堆疊，主控者得自己判斷原因。本次 f5b464d1 的 land 也碰到同樣情況，是先手動 git add 才避開。若 archive.js 先檢查檔案是否被追蹤，未追蹤時印一行「先 commit 或 git add 這個 plan」並以 1 結束，就不必讀堆疊。

要做成：判官決定是提示還是自動 git add；完成條件是未追蹤的 plan 得到一行清楚的提示，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。
