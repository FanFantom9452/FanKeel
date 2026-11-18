---
label: test
title: sources 引用｜Cited by 漏列
description: 現在：`tests/sources-doc.test.js` 紅，`docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md:42` 引用 `docs/90-agent/reference/sources.md` 的 `CONTROLLER-BUDGET-260921`、`LONG-TASK-PROJECTION-260921` 兩列，那兩列的 Cited by 沒列這份判決。缺什麼：`docs/90-agent/reference/sources.md` 對應兩列的 Cited by 欄補上該判決路徑。不補會怎樣：套件持續紅，land 前擋住整套。
state: ready
---

來源：audit, task-20261118T051205（TODO 全表盤點 / station 重做）, tests/sources-doc.test.js 對 docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md:42
要做成：在 docs/90-agent/reference/sources.md 的 CONTROLLER-BUDGET-260921 與 LONG-TASK-PROJECTION-260921 兩列 Cited by 加 `docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md`。
完成條件：node --test tests/sources-doc.test.js 全綠。
