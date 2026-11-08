---
title: gate 版面與 .board 可用性
status: current
task: task-20261107T230812
todo: gate-25, station-75
mockups: .fankeel/build/2026-11-08-gate-layout/mockup.html, .fankeel/build/2026-11-08-board/mockup.html
---

# gate 版面與 .board 可用性

兩個子系統，共用一次 design。量測來源：214 個已記錄的 gate（`docs/90-agent/records/*/*.md` 最後一個 json gate 區塊），以及 `.fankeel/build/task-20261105T235415/design-flow.board`（9 view、91 node、95 edge）。

## 1. gate 題幹

- `lib/handoff.js` `formatProblems` 要求題幹在 `This -> Next | project : task` 之後帶 `，<決定>？`；沒有決定句的新 gate 被拒（今日 151/214 沒有）。
- station gate 頁把前綴拆成一列小字 meta（`Audit → Land · project · task`），決定句是 h2；舊紀錄沒有決定句時，h2 退回 task 標題。
- `lib/stages.js` ALWAYS 的 prose 規則同步寫出決定句的要求。

## 2. gate 選項說明

- 每個選項的 description 不超過 100 字（CJK 計一字）；`formatProblems` 拒絕超過的新 gate（今日 p50 99、p90 156、max 232）。
- 說明分兩層：第一個 `；` 或 `。` 之前是選了的後果，正文色；其餘淡色、超過約 60 字時收在「細節」後面。
- 選項一原本塞的檔案清單移到報告正文，gate 頁在報告欄顯示。

## 3. 多題 gate

- `assets/station/gate-frame.js` 畫出 `questions` 的每一題（今日只畫 `questions[0]`，14 題從未顯示），每題標 `n / N`、已答 / 還沒答。
- multiSelect 題用勾選框。
- 整個 gate 只有一顆 `gate-send`；每題都答了才可按，未答的題在失敗送出時被標出；自由回答併入同一顆送出鈕。
- 手機 `#gate-card`（`assets/station/mobile.js`、`mobile.css`）用同一套層次。
- gate 頁改成單欄：gate 在上、報告在下全寬，讓報告裡的 Mermaid 與 board 拿到整個寬度；長報告時有一條固定列讓決定隨時可回到。

## 4. board 下鑽

- `assets/station/board-edit.js` 接上 `›` badge：點擊或焦點在節點上按 Enter，就地打開該 detail view；Esc 回上一層。
- 畫布上方的麵包屑 `總覽 › <view>` 可點回任一層，旁邊列出目前 view 的 node、lane、fork 數；一個「跳到」選單可到任一 view。
- `station.css:189` 對所有 `svg text` 的 11px 淡色覆寫不再套到 board 的 SVG。

## 5. board 寫法

- node 可帶 `"to":["b","c"]`；讀檔時展開成 edge，id 自動產生；有 label、dash 等屬性的 edge 仍寫成獨立 record。
- 寫檔保留作者的順序，不再按 id 排序；layout 平手時依檔案順序而非 id（`lib/chartroom/core/format.js:123-141`、`geometry/layout.js:218`）。
- 讀後寫仍逐位元組相同（Chartroom 設計的往返要求）。
- `edge` 的預設 `"arrow":"end"` 不必寫。

## 6. board 泳道與分叉

- node 新欄位 `lane`：同 lane 的 node 排在同一條帶狀區（LR 是橫帶、TB 是直欄），帶有標題。
- 新 `shape:"fork"`：細橫條，一進多出為分叉、多進一出為匯合；兩條橫條之間的分支排在同一層。
- `scripts/board.js check` 檢查 `lane` 為字串、fork 至少一進一出。
- 泳道標題固定在畫布邊緣（LR 貼左緣、TB 貼上緣），平移時不捲走。

## 7. board 分類與圖例

- `lib/board-look.js` 加 `fk:step`（某人或某物執行的一步）與 `fk:gate`（等人決定的關卡），與既有五類並列。
- 圖例改成畫布下方的 HTML 條：每類一句定義與數量，另列實線、虛線（回圈）、`›`（有 detail）、泳道、分叉條的意思。

## 8. Chartroom 來源

- `lib/chartroom/README.md` 改寫：這份比 `F:/ymlab/Latex/production/Chartroom`（77bef70）新，是現行來源；第 5、6 節的改動直接在這裡做。
- 補回 upstream 記一筆 TODO，不在本輪做。

## 證明做完

- gate-frame 以 `task-20261107T032623/survey.md` 的 4 題 gate 為 fixture，畫出 4 張題卡（今日 1 張）。
- `formatProblem` 對沒有決定句的題幹、101 字的說明報錯（今日放行）。
- 一份帶 `"to"` 與 `lane`、`fork` 的 board：`board.js check` 結束碼 0；讀後寫逐位元組相同；同 lane 的 node 落在同一帶；fork 後的分支同層。
- board-edit 在 `design-flow.board` 上可從總覽下鑽到 9 個 view 中的任一個（今日 1 個）。
- 產物自檢：圖例的各類數量相加等於該 view 的 node 數。

## 未驗證

- station 把答案送回 session 的路徑能否一次帶多題答案。
