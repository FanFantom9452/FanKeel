# design — TODO 全表盤點 11-08 (2)

class: architectural（使用者要 chartroom 寫法、泳道與分叉這輪一起做）
spec: docs/90-agent/plans/2026-11-08-gate-board-design.md
mockups:
- gate：.fankeel/build/2026-11-08-gate-layout/mockup.html — http://127.0.0.1:7819/.fankeel/build/2026-11-08-gate-layout/mockup.html
- board：.fankeel/build/2026-11-08-board/mockup.html — http://127.0.0.1:7819/.fankeel/build/2026-11-08-board/mockup.html（`?state=extreme`、`#phone`）

quality: polish — .fankeel/build/task-20261107T230812/mockup-review.md, mockup-review-board.md（兩份都退回 mockup agent 修過一次；lint、layout 在 1440/412/320 皆 clean）

## 方案

gate 頁把題幹拆成 meta 列與決定句、說明分兩層、畫出全部題目共用一顆送出；內容規則要求決定句與 ≤100 字說明。board 接上下鑽、加 `fk:step`/`fk:gate` 與 HTML 圖例，Chartroom 加 `"to"` 寫法、保留檔案順序、`lane` 泳道與 `fork` 分叉條，直接改 fankeel 這份 lib/chartroom。

| file | change | dispatch |
|---|---|---|
| assets/station/gate-frame.js, gate-frame.css | 題幹拆分、說明兩層、全部題目與 multiSelect、單一 gate-send；hover/active/touch-action | implementer, opus |
| assets/station/mobile.js, mobile.css | `#gate-card` 同一套層次；16px 輸入、coarse 放大、safe-area max() | implementer, opus |
| lib/handoff.js, lib/stages.js | formatProblems：決定句、說明 ≤100 字；ALWAYS 同步 | implementer, opus |
| assets/station/board-edit.js, board-edit.css, station.css:189 | › 可聚焦下鑽、麵包屑與跳到、文字版、焦點框；select 16px | implementer, opus |
| lib/board-look.js | fk:step、fk:gate、HTML 圖例條 | implementer, opus |
| lib/chartroom/core/format.js, fields.js, validate.js | `"to"` 展開、保留順序、預設 arrow；`lane`、`fork` 欄位與檢查 | implementer, opus |
| lib/chartroom/geometry/layout.js, shapes.js, scene.js | 依檔案順序、泳道帶、fork 橫條與同層分支 | implementer, opus |
| lib/chartroom/README.md, scripts/board.js | 以本份為準；check 加 lane/fork | implementer, opus |

proves it done: 4 題 gate fixture 畫出 4 張題卡（今 1）；formatProblem 拒絕無決定句與 101 字說明（今放行）；帶 to/lane/fork 的 board check 0、讀後寫逐位元組相同、同 lane 同帶、fork 分支同層；design-flow.board 可下鑽到 9 個 view（今 1）；圖例數量和等於 node 數。
against the map: lib/chartroom 列為 reference（vendored）；spec 第 8 節改寫 README 讓它仍然為真。其餘無衝突。
unverified: station 把答案送回 session 的路徑能否一次帶多題答案。

## Stay in Design 定下的

- gate 頁改單欄：gate 在上、報告全寬在下，固定列「回到決定」（tune r-0080，已 done）。
- 泳道標題固定在畫布邊緣（LR 左緣、TB 上緣）。
- tune 的「修改項」浮動列是 tune.js 自己的 overlay，不屬於設計。

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : TODO 全表盤點 11-08 (2)，兩份 mockup 與 spec 定案嗎？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"核准兩份 mockup 與 spec 2026-11-08-gate-board-design.md，連同五條 do now 與降級硬停實測一起排進 plan。"},{"label":"Stay in Design","description":"沒有待決的事：單欄版面與固定泳道標題都已定。"},{"label":"暫停","description":"next 設為「design 已寫好，回來核准兩份 mockup 後進 plan」。"}]}],"next":"design 已寫好，回來核准兩份 mockup 後進 plan"}
```
