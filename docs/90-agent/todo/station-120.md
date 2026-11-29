---
label: station
title: 變更圖｜fk 分支新提交不更新
description: 現在：changeMapOf 的 memo key 只看 `.git/logs/HEAD`、entry、suite 紀錄的 stat，但 rangeOf 也讀 HEAD..fk/<id8>，只在 fk 分支上的新 commit（從 worktree 提交、station 輪詢主根）不動 key。缺什麼：key 沒含 fk 分支 ref 的 stat。不補會怎樣：卡片的 blocks 停在舊值，直到 entry 或 suite 紀錄變動才更新，變更圖是舊的。
state: done
done:
  at: 2026-11-29
  sha: 7f20c9ae9
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：build stage, task-20261127T172551, lib/station-v3-card.js:428-441（讀碼推得，未實跑）
要做成：changeMapOf 的 key 加入 fk/<id8> 分支 ref 的 stat，讓只在 fk 分支上的 commit 也使 memo 失效。
完成條件：新測試只在 fk/ 分支 commit，下一次讀卡片 blocks 顯示新內容；沒修時該測試紅。

## 完成紀錄

變更圖的快取鍵帶上 fk 分支的最新提交，新提交會刷新. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 7f20c9ae9
