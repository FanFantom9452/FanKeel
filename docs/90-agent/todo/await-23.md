---
label: await
title: await parked 與 agent-end
description: bold-clarke 的 e7ad5a323 有兩項不在 main：await.js 的 parked、agent-end 對背景 shell 的攔截
state: ready
---

來源：land-15。e7ad5a323（claude/bold-clarke-b6690a，已刪）的 scripts/await.js parked（--park 300 秒）與 hooks/agent-end.js 在 brain 還有背景 shell 且未寫 handoff 時攔一次 SubagentStop，main 上都沒有；suite --wait 已由 d43e5f106 補上。要做：重寫這兩段並附測試（原測試在 e7ad5a323 的 tests/await-parked.test.js、tests/agent-end.test.js）。完成條件：兩個測試通過。
