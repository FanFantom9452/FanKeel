---
label: docs
title: `users.md`｜行號引用位移
description: 現在：docs-check 在 `docs/02-architecture/users.md:33-35` 報 moved，引用的 `hooks/pane-status.ts`、`hooks/pane-svg.ts` 行號已偏移，文字早於 PM station 建置。 缺什麼：行號沒更新。 不補會怎樣：docs-check 持續報 moved，讀者跟到錯行。
state: done
accept: f9b96e53a63d3620781fa4f163ec075cbb6c208a7e58a3fe8e9f442bb6f80879
done:
  at: 2026-11-29
  sha: 250cc3be8
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：build task-20261127T225042 docs review, docs/02-architecture/users.md:33-35

## 要做的
- docs/02-architecture/users.md — 第 33 到 35 行引用的 `hooks/pane-status.ts`、`hooks/pane-svg.ts` 行號用 scripts/docs-moved.js 或修正輪更新到引文現在所在的行。
- tests/users-doc-lines.test.js（新檔） — 跑 `scripts/docs-check.js`，斷言輸出裡沒有 `moved: docs/02-architecture/users.md` 開頭的行。

## 驗收
- run: node --test tests/users-doc-lines.test.js

## 不算完成
- touch: scripts/docs-check.js
- skip: tests/docs-check.test.js

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段

## 完成紀錄

users.md 的行號引用已對齊現在的程式. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 250cc3be8
