---
label: station-ui
title: 手機 /m 離開列｜305 寬破版
description: 現在：/m 在 305 寬時 m-away-long 列比頁面寬（645px），因為 `.m-away-sum` 不換行。 缺什麼：`station-ui/src/components/Mobile.css:87` 的 overflow-wrap: anywhere 選擇器沒列 .m-away-sum。 不補會怎樣：窄手機畫面橫向溢出，渲染審查報 overflow page。
state: ready
---

來源：build, task-20261119T011018, plan 2026-11-19-todo-patrol-2-c-ui-logic, `station-ui/src/components/Mobile.tsx:164`（/m 重寫後 .m-away-sum 的規則已在 Mobile.css:61 自帶 overflow-wrap: anywhere）
要做成：把 .m-away-sum 加進 `station-ui/src/components/Mobile.css:87` 的 overflow-wrap: anywhere 選擇器清單
完成條件：渲染審查 /m 在 305 與 412 寬，m-away-long 都沒有 overflow page 的發現
