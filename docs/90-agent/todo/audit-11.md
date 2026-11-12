---
label: audit
title: serve.test 偶發紅
description: tests/serve.test.js 第 377 到 411 行偶發紅
state: watch
link: tests/serve.test.js
group: serve 偶發紅
timing: if: 這段測試再紅一次
stamp: 2026-11-12
---

來源：2026-11-12 TODO 大批次的 audit（session 605f7e5a），verify 標出 serve.test.js 第 377 到 411 行偶發紅。要做：再紅一次時查競態並修。
完成條件：連跑 20 次全綠，或找出競態並修正後連跑 20 次全綠。
