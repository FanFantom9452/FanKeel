---
label: test
title: 測試｜TODO 檔頭含路徑紅
description: 現在：`tests/source.test.js:228` 的 frontmatter 路徑檢查紅，`docs/90-agent/todo/profile-4.md`、`docs/90-agent/todo/title-6.md`、`docs/90-agent/todo/todo-9.md` 的未讀鍵含路徑。 缺什麼：這三份的路徑沒包反引號，或沒放進被讀取的 link 鍵。 不補會怎樣：整套測試持續紅，每次 land 都被擋。
state: ready
---

來源：task-20261118T051205 audit，tests/source.test.js:228
要做成：把三份 TODO frontmatter 內的裸路徑改成反引號包住、移到 link 鍵，或改寫成不含路徑的文字。
完成條件：node --test tests/source.test.js 該項轉綠，且整套快速測試仍綠。
