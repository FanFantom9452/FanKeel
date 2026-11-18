---
label: station
title: 停止鈕｜英文 reason 原樣顯示
description: 現在：`/station/stop` 回的英文 reason 原樣顯示在 `station-ui/src/components/Mobile.tsx:481` 與 `station-ui/src/components/Session.tsx:131`，Session 對 403 只顯示「回 403」。 缺什麼：沒有把 reason 轉成繁體中文說明，403 也沒說明原因。 不補會怎樣：使用者按停止被拒時看到英文或只有狀態碼，不知道為什麼、下一步做什麼。
state: ready
---

來源：audit 階段，task-20261118T051205（TODO 全表盤點 / station 重做），`station-ui/src/components/Mobile.tsx:481`、`station-ui/src/components/Session.tsx:131`
要做成：Mobile 與 Session 把 /station/stop 的 reason 對應成繁體中文說明；Session 對 403 顯示拒絕原因而非只寫「回 403」。
完成條件：兩個元件各有測試，餵英文 reason 與 403 時畫面顯示中文說明，不含原始英文 reason。
