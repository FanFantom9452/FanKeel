---
label: station
title: 任務卡暖身失敗被永久快取
description: gitAsync 逾時或失敗回 null 時，warm 把無 merge、無分支快取成永久結果，沒有重試也沒有紀錄。
state: done
done:
  at: 2026-11-07
  sha: 1226e4c8208513c0083e1ebf8b06b5c39ea6e7d0
  disposition: done
  session: 5d0f1b0f-5821-4ba3-847f-99bff972d32b
---

來源：task-20261106T132155 verify-2 的 adversary 第 2 列（silent-failure）。lib/taskcard.js 的 warm 在 gitAsync 逾時或 git 失敗時拿到 null，卻把它當成「沒有 merge、沒有分支」存進快取，之後同一個 session 的任務卡永遠是錯的，station 重開前不會再試，也沒有留下任何紀錄。要做成：失敗與「真的沒有」分開；失敗不快取或在一段時間後重試，並留一行可查的紀錄。完成的標準：一個測試讓第一次 git 失敗、第二次成功，第二次讀到的卡是正確的；另一個測試確認真的沒有 merge 時仍然快取。

## 完成紀錄

任務卡暖身失敗時不再永久記住失敗，下一次會重新嘗試。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-5d0f1b0f)

- commit 1226e4c82
- commit 27289b657
