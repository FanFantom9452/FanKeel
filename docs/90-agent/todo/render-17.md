---
label: render
title: 圖片 alt｜可注入屬性
description: 現在：judgement 頁的 mdToHtml 先建 img 再跑連結規則，alt 裡的 [x](..) 會插入 href。缺什麼：IMG 產出後不再被 LINK 規則改寫。不補會怎樣：一筆 judgement 記錄就能在 station 網域執行腳本。
state: ready
---

來源：task-20261127T211413 audit 的 adversary（lib/mdhtml.js:23 附近 inline()）。base da80d83d1 的 lib/judgepage.js:40-52 就有，本分支只是搬到 lib/mdhtml.js。重現：一個圖片語法，alt 裡放一個 [x] 加圖片網址，緊接著的括號裡放 onerror=...；經 mdToHtml 產出的 alt 內含 a href，圖片載入失敗就觸發 onerror。reportHtml（gate 頁）不受影響。
完成條件：alt 內含連結語法的圖片經 mdToHtml 不產出 img 自身以外的 attribute；tests/mdhtml.test.js 有此案例。
