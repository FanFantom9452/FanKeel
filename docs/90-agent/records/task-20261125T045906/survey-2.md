# survey — board 存資料、Mermaid 負責顯示

> fankeel map — F:\ymlab\fankeel\.fankeel\map.md
>   3410 markdown files, 43 planned, not built, 870 retired, 1131 undeclared

> fankeel survey — 4386 files, matching: board, mermaid, pele, boardtomermaid
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension
> files: lib/board.js, lib/board-look.js, lib/board-edit.js, scripts/board.js, station-ui/src/components/Board.tsx, station-ui/src/lib/board.ts, assets/station/vendor/pele.js … and 17 more
> declarations: lib/board.js:98 renderBoard, lib/board.js:180 checkBoard, lib/board.js:248 boardPage, station-ui/src/lib/board.ts:128 readBoard, :129 postBoard … and 330 more

結論：站台的 gate 白板今天是「可編輯」的 Chartroom 圖，換成 Mermaid 顯示會拿掉拖移、改名、新增等編輯功能，這是 design 要先決定的事。

- station-ui/src/components/Board.tsx:161 — gate 白板靠 Chartroom SVG 的 `data-id`、`data-type`、`data-badge` 做選取、拖移、改名、標記給 AI、點進細節圖。
- station-ui/src/lib/board.ts:46 — 每個編輯（`opFor`）寫回 `.board`；`move` 帶 x/y 座標，Mermaid 自動排版沒有這個概念。
- scripts/station.js:1097 — `/station/board/<id>/<name>.json` 在伺服器端用 `renderBoard`、`renderViews` 畫好 SVG 才送給前端。
- station-ui/src/components/Docs.tsx:128 — React 前端目前完全不畫 Mermaid；pele 只是放著的檔案。
- lib/chartroom/core/fields.js:38 — 節點已有 `note`、`detail`、`icon`、`frame`；`files`、`why`、`change` 還不是正式欄位，`board.js check` 只給 warning。
- .fankeel/build/arch-examples/compare.js:33 — 轉換器把 `change` 變成前綴與顏色、`detail` 變成 › 字尾；`note`、`why`、`files` 進不了 Mermaid，只能靠旁邊的資訊面板用 `data-id` 對回原紀錄。
- lib/judgepage.js:287 — judge HTML 用 `renderBoard` 畫 chartroom 圍欄。
- docs/03-decisions/2026-10-26-station-mermaid-pele.md:8 — 既有決定：文件用 Mermaid、pele 畫；這次要把 `.board` 也改成經 Mermaid 顯示，會改寫這條決定。
- docs/90-agent/records/2026-11.md:399 — 今天剛做完自有圖引擎 Phase 1（換行、不重疊檢查），改走 Mermaid 會讓它只剩檢查用途。

- modules: lib/board.js — touched — exports: listBoards, boardFile, renderBoard, renderViews, checkBoard, boardPage
- modules: lib/board-edit.js — touched — exports: markBoard, boardsIn
- modules: scripts/station.js — touched — 白板路由在 1066-1141
- modules: scripts/judge.js — touched — judge HTML 的入口
- modules: lib/erd.js — not checked
- modules: lib/weekly-render.js — not checked
- modules: scripts/board.js — not touched — 只做 check，資料格式不變
- modules: lib/chartroom/core/diff.js — not touched — vendored，資料層不改
- modules: lib/chartroom/core/format.js — not touched — vendored，資料層不改
- modules: lib/chartroom/core/ops.js — not touched — vendored，資料層不改
- modules: lib/chartroom/core/validate.js — not touched — vendored，資料層不改
- modules: lib/chartroom/geometry/route.js — not checked
- modules: skills/fankeel-station/SKILL.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: bench/station-gather.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/leave.js — not checked
- modules: lib/docsearch.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/serve.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/station.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: agents/fankeel-mockup.md — not checked

planned, not built: none 與此相關
not found: boardToMermaid（只在 .fankeel/build/arch-examples/compare.js，未進 lib/）
unknown: 編輯功能要保留、換成「標記給 AI」為主，還是拿掉；ERD 與週報的 board 要不要一起改
skipped: 1584 個無宣告樣式的檔多為 json/css/圖片，與白板無關；3 個超過大小上限的檔未開
users: docs/02-architecture/users.md — guest 來看哪個 session 要我回答，最常在浮動卡上回答 gate；這次不改
scale: none — 這次沒有新畫面；gate 頁不在 Scale 表
considerations: stops=architectural; away=n; neighbours=lib/erd.js, lib/weekly-render.js
branch: main
class: architectural — 改的是 station、judge、design gate 三處共用的顯示介面，還會改寫 2026-10-26 的決定
route: unchanged

我沒派 reader，歷史只用 `why.js` 和 `git log` 查過；ERD 與週報兩個鄰居沒打開。

reads:
station-ui/src/components/Board.tsx — 白板的編輯手勢都依賴 Chartroom SVG 的屬性
station-ui/src/lib/board.ts — 編輯寫回 .board 的操作
scripts/station.js — 1066-1141 白板路由，伺服器端畫圖
.fankeel/build/arch-examples/compare.js — 現成的 board→Mermaid 轉換與資訊面板
.fankeel/build/research/2026-11-25-diagram-decisions.md — 使用者已定的圖規則
docs/03-decisions/2026-10-26-station-mermaid-pele.md — 會被改寫的舊決定
lib/judgepage.js — judge HTML 畫 chartroom 圍欄的地方

```json gate
{
  "plain": {
    "done": "我讀了站台白板、judge 頁和現成的轉換器，確認 board 資料怎麼畫到畫面上。",
    "result": "站台 gate 白板今天可以拖移和改名，因為它用 Chartroom 的 SVG；換成 Mermaid 顯示，這些編輯功能就要重做或拿掉。",
    "decide": "你要決定進 design，還是先在 survey 補看 ERD 和週報兩個也用 board 的地方。",
    "risk": "我沒打開 ERD 和週報的程式，所以不知道它們會不會被這次改動波及。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : board 存資料、Mermaid 負責顯示，進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 第一件事是決定白板編輯功能怎麼處理，因為 Mermaid 沒有拖移座標。使用者地圖不變：guest 最常在浮動卡上回答 gate。"
        },
        {
          "label": "Stay in Survey",
          "description": "我會再打開 ERD 和週報的程式，確認它們的 board 要不要一起改成 Mermaid；多花一輪，design 範圍更準。"
        },
        {
          "label": "暫停",
          "description": "任務停在 survey，報告留在這個檔案；之後從這裡接著進 design。"
        }
      ]
    }
  ],
  "next": "survey 完成，等你決定進 design；design 第一件事是決定白板的編輯功能怎麼處理。"
}
```
