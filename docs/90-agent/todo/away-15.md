---
label: away
title: away｜離開時改成拒絕後繼續
description: 現在：人離開時，會跳權限詢問的工具呼叫卡在詢問，靠 gate.away 與排隊處理（`hooks/gate.js`）。缺什麼：評估 2.1.319 的 `permissions.denyInsteadOfPrompting`，讓會跳詢問的呼叫直接被拒、這一輪繼續做。不補會怎樣：人不在時 session 停在權限詢問，回來才發現什麼都沒做。
state: done
done:
  at: 2026-11-28
  sha: 0681a232b
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：2026-11-26 判決（CC 2.1.317–332）。changelog 2.1.319 原句："Added `permissions.denyInsteadOfPrompting` setting: a tool call that would wait on a permission prompt is denied and the turn continues, in terminal sessions, subagents and teammates"。相關：away-5、away-14；docs/90-agent/reference/away-stops.md（判決時沒讀）。
要做成：設計怎麼只在「人離開」時讓這個設定生效（它是靜態設定），例如 away 時用 --settings 或改 local 設定、回來時還原，再決定做不做。
完成條件：決定寫進 away-stops.md；若做，tests 涵蓋開啟與還原兩步，且不在人在場時生效。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：2026-11-26-cc-2-1-317-332.md:33、2026-11-26-cc-2-1-317-332.md:37、2026-11-26-cc-2-1-317-332.md:39、2026-11-26-cc-2-1-317-332.md:40、2026-11-26-cc-2-1-317-332.md:42、2026-11-26-cc-2-1-317-332.md:57、2026-11-26-cc-2-1-317-332.md:58、2026-11-26-cc-2-1-317-332.md:67、2026-11-26-cc-2-1-317-332.md:70、2026-11-26-cc-2-1-317-332.md:73、2026-11-26-cc-2-1-317-332.md:82、2026-11-26-cc-2-1-317-332.md:83、2026-11-26-cc-2-1-317-332.md:84、2026-11-26-cc-2-1-317-332.md:92、2026-11-26-cc-2-1-317-332.md:105、2026-11-26-cc-2-1-317-332.md:106、2026-11-26-cc-2-1-317-332.md:115、2026-11-26-cc-2-1-317-332.md:121、2026-11-26-cc-2-1-317-332.md:148。

2026-11-26 補（冷讀 1）：changelog 行號 :1835（已抽查）；位置是 hooks/gate.js:445（gate.away）與 lib/context.js:199。和「離開時不排隊問」同方向，所以列進 away 這組。這條是判決 6 條 TODO 之一，現在不做，先決定要不要做。

2026-11-27 2026-11-27 判決：[2026-11-26-away-deny-instead-of-prompting.md](../judgements/2026-11-26-away-deny-instead-of-prompting.md) 選 D（PermissionRequest hook），實作開成 away-16；away-stops.md 那一列隨 away-16 寫。

## 完成紀錄

離開時改成拒絕後繼續已照判決 D 定案，hook 已落地；Desktop 實測留在「away｜拒絕後繼續 hook」。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 0681a232b
- commit a697e6482
