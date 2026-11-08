---
status: decision
last_verified: 2026-11-08
---

# gate 版面與 .board 可用性（11-08）

一句話：gate 的題幹必須寫出要決定什麼、每個選項說明不超過 100 字、多題全部畫出來、頁面改成單欄；`.board` 可以下鑽，node 用 `to` 接邊，並新增 `lane` 與 `fork`。

設計與計畫見 [design](../99-archive/2026-11-08-gate-board-design.md)、[plan 索引](../99-archive/2026-11-08-patrol2-index.md)。量測來自 214 個已記錄的 gate，以及一份 9 view、91 node 的真實 board。

## 決定

- `lib/handoff.js` 的 `formatProblems` 拒絕沒有決定句的新 gate 題幹，也拒絕超過 100 字的選項說明；舊紀錄沒有決定句時，gate 頁退回顯示 task 標題。
- gate 頁畫出每一題，整個 gate 只有一顆送出鈕，每題都答了才能送。
- gate 頁是單欄：gate 在上，報告在下全寬，讓報告裡的 Mermaid 與 board 拿到整個寬度。
- board 的 `›` 可以點進 detail view，Esc 回上一層，上方有麵包屑與「跳到」選單。
- node 可帶 `"to":["b","c"]`，有屬性的 edge 仍寫成獨立 record；寫檔保留作者的順序。
- 新增 `lane` 與 `shape:"fork"`，分類多了 `fk:step`、`fk:gate`，圖例改成畫布下方的 HTML 條。
- `lib/chartroom` 這份是現行來源，改動直接做在這裡；補回上游另記 TODO。

## 為什麼

214 個 gate 裡有 151 個的題幹只有前綴，看不出在問什麼；選項說明中位數 99 字、最長 232 字，很難互相比較；14 個多題 gate 的後面幾題從沒顯示過。這些靠規則文字擋不住，所以放進驗證器。使用者另外指出左右排版會擠壓 Mermaid 與 board，因此改單欄。

## 放棄了什麼

- 左右兩欄的 gate 頁：報告裡有圖時太窄。
- 讓舊 gate 紀錄補決定句：只對新 gate 生效，舊紀錄維持原樣。
- 這輪把 Chartroom 的改動送回上游：留給 TODO「chartroom 改動補回上游」。
