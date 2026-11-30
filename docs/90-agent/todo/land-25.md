---
label: land
title: 引用列｜收尾才發現
description: 現在：任務卡與 context 頁在 land release 才寫進 docs，sources.md 的 Cited by 檢查只在 suite 跑整套時才紅。缺什麼：引用列在寫入頁面當下補齊，或 release 只重跑受影響的測試。不補會怎樣：每次收尾多等一輪 20 分鐘整套，main 鎖卡住別的 session。
state: decision
accept: 91f757e047071302e693fefe4e6bcca4c6b52dc14cb909a8c7ff8a942be5a19f
---

來源：task-20261129T142248 land（2026-11-30）。release 在 main 寫入任務卡與 context 頁，它們提到報告檔名，tests/sources-doc.test.js 要求 sources.md 的 Cited by 列出它們；這個紅在 build、verify 都不會出現，release 跑整套 suite 才發現，修完只是補引用卻又要整套重跑 20 分鐘。使用者原話：「這些引用的東西不是最一開始就要跑好嗎 為什麼最後才發現」。

## 要做的
- lib/taskcard.js 與 scripts/record.js 寫入任務頁當下就更新 sources.md 的 Cited by，或把任務頁排除在 tests/sources-doc.test.js 的引用檢查外，二選一並寫下理由。
- scripts/land.js 的 release 遇到只有 docs 改動的修正時，只重跑紅的那幾個測試，不重跑整套。
- skills/fankeel-verify/SKILL.md 讓 verify 跑 @docs 測試（目前 fast suite 不跑 @docs），引用缺口在 verify 就紅。

## 驗收
- run: node --test tests/sources-doc.test.js
- user: docs/90-agent/reference/sources.md「下一次收尾沒有因為引用列重跑整套」

## 不算完成
- skip: 只在這次手動補 sources.md 列
- skip: 只加大 release 的 retry 次數
