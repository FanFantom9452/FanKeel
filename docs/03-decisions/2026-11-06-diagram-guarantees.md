---
status: decision
last_verified: 2026-11-06
---

# 板的幾何由 lib/diagram 把關：換行、保守字寬、I1–I6 回報（11-06）

一句話：`.board` 畫圖前先把節點標籤換行到 240px 內、用偏寬的字表量字，畫完把六條不重疊不變式逐條檢查，違反就在 `checkBoard` 回報成警告；vendored 的 Chartroom 檔一行不改。

判斷記錄在 [../90-agent/judgements/2026-11-05-own-diagram-engine.md](../90-agent/judgements/2026-11-05-own-diagram-engine.md) 與 [../90-agent/judgements/2026-11-05-own-diagram-syntax.md](../90-agent/judgements/2026-11-05-own-diagram-syntax.md)（Phase 1）。

## 決定

- `lib/diagram/measure.js`：依字元種類給寬度（中日韓與全形 1em、M／W／@／% 1em、m／w 0.9、其他大寫 0.74、數字 0.62、小寫 0.58、其他 0.66）。
  空白與 ``. , : ; ' " ` ! | ( ) [ ] { } -`` 是 0.36；其餘標點（如 `? / _ + * & # = < >`）歸「其他」0.66。這取代 vendored 的 0.6em／1em 估算，並注入 `scene()`。
- `lib/diagram/wrap.js`：非 frame、非圖片的節點，標籤某行量起來超過 240px（有固定 w 時是 w 減內距）就換行；英文在空白處斷、中日韓逐字可斷、太長的單字硬切。
- `lib/diagram/verify.js`：I1 節點互距不足 8、I2 子節點不在 frame 內或壓到標題列、I3 連線穿過別的節點、I4 連線標籤壓到節點或別的標籤、I5 標籤超出節點、I6 東西超出圖的邊界；`fitBounds` 把連線標籤納入邊界。
- `lib/board.js`：`renderBoard` 走換行 → 量字 → `scene()` → `fitBounds`；`checkBoard` 在 schema 沒有錯誤時對每個 view 跑一次 `verifyScene`，結果是 `level: 'warn'`。
- `lib/layout.js` 的真瀏覽器量測已加入。頁面上有畫好的板時，`render --layout` 多回 `svgText`（字框超出節點的 id）與 `svgOverlap`（相交的節點對 `<a>|<b>`）。

## 為什麼

使用者要「先用數學避免重疊」。vendored 的佈局在自動擺放時本來就不重疊。但有六個地方會默默出錯：標籤不換行、字寬估得偏窄、標籤找不到空位就停在中間。另外三個是手擺的節點互不檢查、手擺的子節點伸出 frame 不算、邊界不含連線標籤。這一層把它們全部變成看得到的回報，並寫成測試。

## 放棄了什麼

- 幾何違反只是 `warn`：`scripts/station.js:881` 只在 `checkBoard` 的 `ok` 為真時才畫圖，升成 `error` 會讓 gate 頁沒有圖。
  編輯收不收由 `lib/board-edit.js` 的 `BatchError` 決定，與此無關。紅框與擋寫在 Phase 3。
- 瀏覽器字型校準表不做：server 沒有 canvas，保守字表加真 Chrome 測試先頂著。
- 連線標籤不自動換行：由 I4 回報。
- I2 只查子節點在 frame 內、且在 24 的標題列之下，不再內縮 16：手擺的子節點貼著 frame 邊放是常見的，內距是自動排版的習慣，不是不重疊的條件。
- I4 用「相交」而不是判決寫的「互距 4」：`scene()` 自己放標籤時已以 4 為目標，放不下時真正要回報的是蓋住。
