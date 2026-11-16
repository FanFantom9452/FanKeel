---
label: todo
title: TODO 說明｜裸路徑紅整套
description: 現在：todo.js new 接受說明欄裡的裸檔案路徑，之後 tests/source.test.js 讓整套變紅。 缺什麼：寫入前用 source.test 同一套 PATHISH 檢查擋下。 不補會怎樣：一次 land 白跑一整套約 7 分鐘。
state: decision
link: scripts/todo.js
---

來源：2026-11-16 fankeel-retro-all 跨 16 個 bundle（docs/90-agent/records/2026-11.md#x-2026-11-16）。 證據：74139e7c turn 37。
要做成：scripts/todo.js new 在寫檔前跑同一個路徑檢查，有裸路徑就拒絕並說放到 link 或內文。
完成條件：一個測試顯示說明欄含裸路徑時 todo.js new 拒絕、不寫檔。
