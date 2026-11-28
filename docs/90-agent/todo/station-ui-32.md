---
label: station-ui
title: PM 詳情｜全文沒渲染表格
description: 現在：`#/gate/<id>` 走 `station-ui/src/v3/route.ts:56` 進 PM 任務詳情，詳情的 看這站的全文 在 `station-ui/src/v3/pm/Detail.tsx:23` 用 pre 純文字顯示，main 的 gate 報告表格渲染到不了；merge 時 render 列 f-gate-wide-v3、f-gate-wide-v3-412 被拿掉。缺什麼：詳情的 gate 區與全文摺疊沒接 GatePage 用的 html renderer，兩條寬表 render 列沒指向 PM 詳情。不補會怎樣：報告裡的表格在 PM 詳情顯示成原始 markdown，窄寬度表格溢出也沒人驗。
state: ready
---

來源：merge main 進 task-20261127T225042（PM station），`station-ui/src/v3/route.ts:56`、`station-ui/src/v3/pm/Detail.tsx:23-40`、決策 docs/03-decisions/2026-11-28-gate-report.md
要做成：PM 詳情的 gate 區與全文摺疊改用 `station-ui/src/v3/task/GatePage.tsx` 同一個 html renderer；在 `.fankeel/render.json` 補回 f-gate-wide-v3 與 f-gate-wide-v3-412，改指 PM 詳情；加 vitest。與 station-ui-31 相關：刪 GatePage 前要先把 renderer 抽出。
完成條件：1280 與 412 下，fixture session f0c05000-0000-4000-8000-000000000008 的 PM 詳情把報告表格顯示為 html table，render 列斷言它，vitest 覆蓋。
