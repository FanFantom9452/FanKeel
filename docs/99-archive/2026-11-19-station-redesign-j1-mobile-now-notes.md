# J1 mobile-now — 給 plan 階段的備註

J1 計畫：[2026-11-19-station-redesign-j1-mobile-now.md](2026-11-19-station-redesign-j1-mobile-now.md)。下面幾條跨組的事 `## 共用介面` 沒寫到，J1 沒自己發明名字，交給握著 index 的 session 決定。

1. **§7 的「自由輸入都有麥克風」「停止要按兩次」落在 J2，不在 J1。** mockup 的 gate 卡與 session 列都連到 session 頁（`screen-session`、`screen-session-gate`）：gate 釘在底部（m-gate-pin，含自己寫答案＋麥克風）、說一句話（Composer）、停止第二下（m-session-bar）都畫在那一頁，也就是 J2 的 `MobileSession`。J1 Task 1 把這些從 `Mobile.tsx` 拿掉：`GateSheet`、已送出卡與復原（`sendHeld`）、`Overview`（總覽八欄）、`Composer` 區塊與「接上這個 session」、`Stop`，連同 `Mobile.test.tsx` 裡測它們的 describe（F10 手機回 gate、總覽、Composer、停止）。請確認 J2 的計畫把這些行為接過去，否則 F10 的回 gate 行為會在 J1 落地時消失。
2. **J2 沒有 CSS 檔 —— 已照協調者的話處理。** J1 Task 2 第 8 步把 J2 的 session 頁與看檔樣式加進 `Mobile.css`，照 J2 計畫的 data-block 名字掛（m-session、m-session-head、m-chat、m-session-bar、m-gate-pin、m-files、m-file-view、m-file-blocked）。J1 在 J2 之後建，所以 J2 落地到 J1 落地之間，session 頁只有 Tailwind 工具類的樣子；名字在 J2 實作時若改了，J1 Task 2 的 Risks 有 grep 對一次。
3. **`MobileSession` 的 `data: StationData` 不收 null。** `Mobile` 拿到的是 `StationData | null`（沒配對、或 station-data 還沒讀到）。J1 在 null 時不掛 `MobileSession`，改畫「讀取中…」與「回到現在」。也請 J2 說清楚它自己畫不畫 `.m-frame`／`.m-phone` 外框；J1 只包一層 `.m-frame`。
4. **J2 notes 第 6 條說 MobileSession／MobileFiles 不 import Mobile.tsx，循環與 export 的風險因此很小；J1 仍留著 `Mobile.tsx` 目前每一個 export**（`usePoll`、`Problem`、`answersOf`、`leftOf`、`leftWords`、`hhmm`、`stopSession`、`stopWhy`、`sayRefusal`、`clashOf`、`FIELDS`、`MPhone`、`MRow`、`MGate`、`MobileModel`、`SentState` 等），只拿掉 `panelOf` 與 `Panel`，因為 J2 可能 import 它們。J2 若真的 import，這些名字該進 `## 共用介面`（產出組 J1、使用組 J2，但 J2 先建 —— 實際上是 J2 讀現有檔）。
5. **`hrefOf` 的形狀照 `## 共用介面` 寫的 `hrefOf(page, id?, tab?)`**：J1 呼叫 `hrefOf('work')` 與 `hrefOf('review', undefined, 'spend')`。若 D 保留現在的 `(page, ...parts: string[])`，第二個呼叫在 tsc 會被拒，J1 Task 2 要改成 `hrefOf('review', 'spend')`。
