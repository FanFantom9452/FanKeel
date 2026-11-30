---
label: test
title: 測試｜TODO 檔頭含路徑紅
description: 現在：`tests/source.test.js:228` 的 frontmatter 路徑檢查紅，`docs/90-agent/todo/profile-4.md`、`docs/90-agent/todo/title-6.md`、`docs/90-agent/todo/todo-9.md` 的未讀鍵含路徑。 缺什麼：這三份的路徑沒包反引號，或沒放進被讀取的 link 鍵。 不補會怎樣：整套測試持續紅，每次 land 都被擋。
state: ready
accept: aadb11caf61027ef7c020c4c01a1f8ffdd24b912b2c93da05c4c29dfc2a7a0c8
---

來源：task-20261118T051205 audit，tests/source.test.js:228
要做成：把三份 TODO frontmatter 內的裸路徑改成反引號包住、移到 link 鍵，或改寫成不含路徑的文字。
完成條件：node --test tests/source.test.js 該項轉綠，且整套快速測試仍綠。

## 完成紀錄

三條 TODO 的說明欄改成不寫路徑，source 測試轉綠，整套仍綠。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-83c1dbf8)

- commit b1dafd5a7

2026-11-30 重開：tests/source.test.js 重跑不過——not ok — every exported name is imported by something（原本 2026-11-18 以 b1dafd5a7 關閉，沒有附實跑輸出）

## 要做的

- tests/source.test.js 重跑不過，修到過

## 驗收

- run: node --test tests/source.test.js

## 不算完成

- skip: tests/source.test.js
