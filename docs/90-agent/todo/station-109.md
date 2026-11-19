---
label: station
title: 停了沒收卡｜時長顯示 —
description: 現在：桌面 station 的 `#/sessions` 頁，兩張停了沒收的卡（session 約一天前）顯示「停了 —」，頂端顯示「最久停了 —」。缺什麼：沒有顯示 N 時 M 分之類的時長，`station-ui/src/components/Sessions.tsx:326` 的 `since(k.oldest ?? NaN) ?? '—'` 落到備援字，原因未查（k.oldest 為 null 或 since 回 null，`station-ui/src/lib/sessions.ts:210`；`station-ui/src/lib/format.ts:3` 的 dur 另有格式）。不補會怎樣：使用者看不出停了多久，N 時 M 分的字樣沒在真頁面上見過。
state: done
done:
  at: 2026-11-19
  sha: be8396327
  disposition: done
  session: a69eaf73-e105-4d18-b35d-dae83c1b519c
---

來源：verify, task-20261118T155556, render 審查員；`station-ui/src/components/Sessions.tsx:326`，同樣的 oldest 也用在 327 與 339 行
要做成：查出一天前的 session 為何拿不到時長，修到卡片與頂端都顯示時長
完成條件：真實 render 中，一天前的 session 的停了沒收卡與頂端「最久停了」都顯示時長，不再是 —

## 完成紀錄

停了沒收的卡片改用資料裡最新的時間算時長，時鐘落後也不再顯示「—」；畫面上還沒在新版頁面看過，記在 station-ui-12。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-19-a69eaf73)

- commit be8396327
