# G 組 notes

- `assets/station-v2/{index.html,app.js,app.css}` 不在任何一列的 owns 裡。G 的 Task 2 改 `Mobile.css` 後要 `npm --prefix station-ui run build` 才能讓 /m 的格子（由 `assets/station-v2/**` 供出，`.fankeel/render.json:23-32`）拍到新 CSS，Task 3 的重判靠它；B1、B2、C、D、E 改 station-ui 也一樣。（已處理：索引把 `app.js`、`app.css` 劃給 G，G 排在 B2、C、D、E 之後，Task 2 重建並提交；`index.html` 引用固定檔名，不變。）
- G 的 owns 沒有測試檔。CSS 的回歸斷言自然的位置是 `station-ui/src/components/Mobile.test.tsx`（已在 :30 讀 Mobile.css、:1186 斷言樣式），但那是 B2 的。G 的測試循環改用 render a11y 探針（重判 1 紅、重判 2 綠）。若要一條 vitest 釘住 `.m-tabs { column-gap: 8px }` 與 `input[data-action="pick"].sr-only` 的覆寫，要由 B2 加，或把 `Mobile.test.tsx` 的一段劃給 G。
- G 只讀 B2 的 `Mobile.tsx`（:792-794 底部 `a.m-tab`）與 `Mobile.test.tsx`（:30、:1186-1187 的 CSS regex），兩者不在 `## 共用介面`，索引 lint 會把 `Read:` 當跨組取用；所以這兩處改寫在 G 計畫的 Global Constraints 與 Risks，不列在任務的 `Read:`。B2 若改動底部分頁列的 class 或 Mobile.test.tsx 的 CSS 斷言，G 的 Task 2 選擇器要跟著對。
