---
label: ask
title: ask entry｜可能觸發自動壓縮
description: 現在：ask entry 是 active 的 entry。 缺什麼：沒人查過 inject.js 與 compact.ts 會不會把它當成在跑的任務。 不補會怎樣：只是問一題判官，session 卻可能被自動壓縮。
state: done
done:
  at: 2026-11-18
  sha: 1a3d08241
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-18 TODO 全表盤點 build close 的審查者發現，沒有查證；位置 hooks/inject.js:116、hooks/compact.ts:27-30。
要做成：查明兩處是否把 stage 為 ask 的 entry 算成任務；若是，排除它。
完成條件：測試在只有 ask entry 的 session 斷言不觸發自動壓縮，也不注入站規則。

## 完成紀錄

inject 與 compact 不再把 ask entry 當成在跑的任務，所以不會注入站規則或自動壓縮。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit c7a9db900
- commit 1a3d08241
