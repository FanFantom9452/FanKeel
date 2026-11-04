---
label: await
title: 等背景測試時 await 誤報 lost
description: stage agent 在等自己的背景測試時，await.js 回報 lost 並叫人重派，其實 agent 還活著
state: ready
link: scripts/await.js
---

來源：skill 瘦身這個任務裡發生了四次（第 3、4 組、第 9 組判為 group 17 timeout、build close）。每次 agent 都結束回合、等它自己用 run_in_background 跑的 suite.js，node 行程還在，await.js 卻印出 lost 或 timeout，叫控制者用同一行重派。照做的話會重複執行，兩個 agent 同時改同一份 ledger。要變成：agent 有自己的背景子行程時不判 lost，或判 lost 之前先查 transcript 最後一則是否為等待中。完成條件：有測試模擬「agent 回合結束但背景 suite 還在跑」，await.js 不印 lost。
