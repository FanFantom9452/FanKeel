# group E（現在）— notes

1. `hrefOf(page, id?, tab?)` 對 `review` 的子分頁：E 寫成 `hrefOf('review', undefined, 'spend')`（花費數字、占比條、每列 $）。共用介面沒寫明 review 的子分頁是不是走第三個參數；D 若另有寫法，請在 `## 共用介面` 的 `PageKey` / `parseRoute` 列補一句，E 只改 `Now.tsx` 的 `SPEND` 常數。
2. 在跑列的「改的檔」：station-data 沒有每個 session 的 +/− 行數，E 用 `claims`（宣告的檔，去重）的檔數，連到 `hrefOf('work', id, 'diff')`；mockup 上的 +/− 沒畫。要畫得靠 C 的 `/station/files/tree?scope=session:<id>`，那是另一個共用介面使用者，不在 E 的範圍。
3. 「停了沒收 › 工作 › Sessions 篩選」（missing-features 第 2 列後半）屬 F1；E 的停了列只連到 `hrefOf('work')`，沒帶篩選參數。
