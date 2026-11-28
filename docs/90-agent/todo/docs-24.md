---
label: docs
title: `users.md`｜行號引用位移
description: 現在：docs-check 在 `docs/02-architecture/users.md:33-35` 報 moved，引用的 `hooks/pane-status.ts`、`hooks/pane-svg.ts` 行號已偏移，文字早於 PM station 建置。 缺什麼：行號沒更新。 不補會怎樣：docs-check 持續報 moved，讀者跟到錯行。
state: ready
---

來源：build task-20261127T225042 docs review, docs/02-architecture/users.md:33-35
要做成：用 scripts/docs-moved.js 或修正輪更新這三處 path:line 引用
完成條件：docs-check 對 users.md 無 moved 發現
