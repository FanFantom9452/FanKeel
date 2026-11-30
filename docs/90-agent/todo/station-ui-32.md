---
label: station-ui
title: PM 詳情｜全文沒渲染表格
description: 現在：`#/gate/<id>` 走 `station-ui/src/v3/route.ts:56` 進 PM 任務詳情，詳情的 看這站的全文 在 `station-ui/src/v3/pm/Detail.tsx:23` 用 pre 純文字顯示，main 的 gate 報告表格渲染到不了；merge 時 render 列 f-gate-wide-v3、f-gate-wide-v3-412 被拿掉。缺什麼：詳情的 gate 區與全文摺疊沒接 pm/Detail.tsx 的 reportBlocks html renderer，兩條寬表 render 列沒指向 PM 詳情。不補會怎樣：報告裡的表格在 PM 詳情顯示成原始 markdown，窄寬度表格溢出也沒人驗。
state: ready
accept: bca288fc71f7d375b317a2798fb9a925fe14caab51097679514599b7393ef9f7
---

來源：merge main 進 task-20261127T225042（PM station），`station-ui/src/v3/route.ts:56`、`station-ui/src/v3/pm/Detail.tsx:23-40`、決策 docs/03-decisions/2026-11-28-gate-report.md

與 station-ui-31 相關：GatePage 已刪，renderer 是 pm/Detail.tsx 的 reportBlocks。

## 要做的
- station-ui/src/v3/pm/Detail.tsx — 把 `reportBlocks` 的 html renderer 抽成可共用的元件或函式，任務詳情與 PM 詳情同用一份。
- station-ui/src/v3/pm/Detail.tsx — gate 區與 看這站的全文 摺疊改用那個 renderer，報告表格顯示成 html table，不再用 pre 純文字。
- .fankeel/render.json — 補回 f-gate-wide-v3 與 f-gate-wide-v3-412（1280 與 412 寬），網址改指 fixture session f0c05000-0000-4000-8000-000000000008 的 PM 詳情，並斷言 table 出現。
- station-ui/src/v3/pm/report-table.test.tsx（新檔） — 詳情的報告含 markdown 表格時，全文摺疊展開後有 `table`，沒有 `pre`。
- tests/pm-gate-render-rows.test.js（新檔） — 斷言 render.json 有 f-gate-wide-v3 與 f-gate-wide-v3-412，viewport 各為 1280,900 與 412,900，網址指 PM 詳情且帶上述 session id。

## 驗收
- run: npx vitest run station-ui/src/v3/pm/report-table.test.tsx
- run: node --test tests/pm-gate-render-rows.test.js

## 不算完成
- skip: station-ui/src/v3/pm/Detail.test.tsx
- skip: station-ui/src/v3/task/GateAnswer.test.tsx

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段

2026-11-30 GatePage.tsx 已刪（station-ui-31），上面「要做的」第一行說的 renderer 現在是 PM 詳情用的 reportBlocks（`@/lib/mreport`，station-ui/src/v3/pm/Detail.tsx），不再有第二份可共用。
