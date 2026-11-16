---
label: await
title: await｜誤讀證據 workflow
description: 現在：報告證據區塊貼出的 workflow: 行被 await.js 當成交接請求。缺什麼：只認報告的交接行。不補會怎樣：controller 可能白開一支假資料腳本、派出 opus mockup。
state: ready
---

來源：task-20261116T194526 verify，verify.md:12 的 workflow: 是 fanout.js 實跑的輸出，await 印出要開 workflow-design-1.js。目標：scripts/await.js 的 workflow 行判讀。
完成條件：一個測試證明 code fence 或證據段落裡的 workflow: 行不會被當成交接請求，報告唯一一行的 workflow: 仍會。
