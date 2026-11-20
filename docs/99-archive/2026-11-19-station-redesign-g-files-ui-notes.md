# G files-ui — notes for the index owner

共用介面沒寫、G 只好假設的名字。每條附 G 計畫裡依賴它的地方。（舊的第 1、2、3、6 條已由 index 的「檔案頁 hash」、`PanelMenu`、`fetchTree` 等與 `loadLazy` 列補上，刪去。）

1. **commit 清單沒有來源。** spec §4 要能比對「某 commit」，但沒有路由列出 commit。G 在改動列法放了一個 commit sha 輸入框（4–40 位十六進位），送出就 `scope=commit:<sha>`（Task 3）；範圍下拉只列工作區、這個專案的各 session，和網址帶進來的那個 commit。要讓下拉列出最近的 commit，就要 C 組新增一條路由，例如 `GET /station/files/commits?project`。
2. **未追蹤檔 `?`。** mockup 的圖例有「?沒追蹤」，但 `status` 的形狀只有 `'M'|'A'|'D'|'R'|null`。G 只顯示 server 給的值。
3. **`fv-*` 樣式放在 `Files.css`。** 這個檔由 `Files.tsx` import，所以會進 `app.css`，因為 D 的 `App.tsx` 以 eager glob 載入 `Files.tsx`。J2 的 `MobileFiles` 靠這一點拿到 FileViewer 的樣式；延後 bundle 不另帶 CSS。
