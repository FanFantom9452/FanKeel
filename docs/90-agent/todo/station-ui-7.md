---
label: station-ui
title: 過渡 re-export｜沒人刪
description: 現在：B1 計畫為了讓 Now.tsx 先能編譯，在 `station-ui/src/lib/live.ts` 留 `export { dur } from '@/lib/format'`、在 `station-ui/src/lib/sessions.ts` 留 `export { median }`，等 B2 與 E 改用 `@/lib/format`。 缺什麼：本輪沒有任何一組在之後刪這兩行。 不補會怎樣：兩個匯出沒有 importer，違反 CONTRIBUTING.md:24，死匯出留著。
state: ready
---

來源：plan 階段, task-20261118T155556, docs/90-agent/plans/2026-11-19-todo-patrol-b1-format.md:25
要做成：確認沒有檔案從 live 匯入 dur、從 sessions 匯入 median 後，刪掉兩行 re-export。
完成條件：grep -rn "from '@/lib/live'" station-ui/src 沒有 import dur、from '@/lib/sessions' 沒有 import median，兩行 re-export 已刪，station-ui 測試與 tsc 通過。
