> fankeel map — 4001 markdown files, 51 planned, not built, 1031 retired, 1387 undeclared（HEAD 955fc6372）

> fankeel survey — 4880 files, matching: cellsof, svgdoc, row_px, cell_px, cellpx, cellheight, devicepixelratio
> source: git
> skipped: 3 over the size cap, 1739 with no pattern for their extension
> declarations: hooks/pane-svg.ts:25 `CELL_PX = 8`、:84 `svgDoc`、:200 `ROW_PX = 16`、:216 `cellsOf`；lib/plantasks.js:744 的 `cellsOf` 同名但無關

結論：專案裡沒有任何地方量過 Desktop 上一格實際幾 px，mod API 也不直接給這個數字；最省的量法是一張截圖，或在既有的 `FANKEEL_PANE_PROBE`（手動打開的除錯行）多印一行 hover 座標。

- docs/99-archive/2026-10-14-pane-svg.md:44 — 原設計就寫明：一格 8px、一列 16px 從沒在真的 Desktop 上量過。
- F:/ymlab/fankeel/.claude-plugin/types/claude-code/index.d.ts:1456 — `Client` 的 pointer 事件只給格數；`fine`（格內小數）只有回報像素的終端才有，Desktop 給不給不知道。
- 同檔 :10393 — Desktop 的格數是 pane 寬高除以 code font 的字寬與行高，所以實際行高才是那個可能不等於 16 的數字。
- 同檔 :12290 — `Svg` 沒給 `width`/`height` 時，寬度最多到容器寬，高度照比例縮：容器窄於 328px，整張圖就會縮小。
- hooks/pane.ts:1547 — 每個可按區塊是「Box 高 rows 格、裡面一張不帶尺寸的 Svg、上面疊同樣 rows 格的透明 Client」；圖用 px，滑鼠用格，兩邊各自計算。
- hooks/pane-tabs.ts:21 — Client 拿滑鼠所在的格找目標，hover 只回傳目標編號。
- hooks/pane.ts:324 — `FANKEEL_PANE_PROBE` 已存在，設了就在 Pane 底部印 surfaces 一行，可加印「最後一次 hover 的格 x/y、fine、bodyColumns/bodyRows」。
- hooks/pane-lang.ts:94-146 — 用詞問題屬實：`survey.head`「survey 挑的這輪任務」、`tab.tasks`「任務」、`fold.todo`「待辦」、`survey.g.*`「要你決定／等／保留／其他」沒有說明。

- modules: docs/01-guide/profile.md — not touched — 只列 profile 欄位
- modules: docs/01-guide/what-runs.md — not checked

planned, not built: none（這一區沒有 design-intent 頁）
not found: cellHeight、cellPx、devicePixelRatio
unknown: Desktop 實際行高與字寬；Desktop 的 pointer 有沒有 `fine`；TODO 分頁漂移的方向（hover 偏上還是偏下）
skipped: 1739 個無宣告樣式的檔（json、html 等），這次的問題在 .ts 與型別檔裡，不必開
users: docs/02-architecture/users.md
scale: | Pane overview | 1 session | 1 session | 0 B over the network — the mod reads this machine's files |
considerations: stops=none; away=n; neighbours=docs/01-guide/what-runs.md
branch: claude/blissful-sinoussi-b48494
class: bounded — 結果是「Desktop 上 hover 與點擊永遠落在游標下那一列」；改的是已存在的 Pane 畫圖與 hit layer。
route: unchanged

design 要做的第一件事：給使用者兩種量法，並先畫新舊用詞對照圖再談改字。
1. 免改碼：在 Desktop 截 TODO 分頁，量文字列（Text）與 SVG 列的列距，兩者比值就是答案。
2. 小改碼：probe 多印 hover 格座標，使用者把滑鼠放在第 N 條上，看回報是第幾格。

reads:
F:/ymlab/fankeel/.claude-plugin/types/claude-code/index.d.ts — :1456 pointer 格座標、:10393 格數算法、:12290 Svg 縮放規則
hooks/pane.ts — :1547 hit layer 疊法、:324 probe 可擴充處
hooks/pane-svg.ts — :200 ROW_PX、:216 cellsOf、:1019 whole、:84 svgDoc
hooks/pane-tabs.ts — Client 的 hover 判定
hooks/pane-lang.ts — :94-146 TODO 與任務區的用詞
docs/90-agent/todo/pane-33.md — 固定 328 寬 SVG 的同源 TODO

```json gate
{
  "plain": {
    "done": "我讀了 Pane 的畫圖、滑鼠判定和引擎的型別說明，找出專案裡沒有任何地方量過 Desktop 一格幾 px。",
    "result": "圖用 16px 一列，滑鼠用 Desktop 的格，兩邊不一致就會越往下差越多；引擎不直接給格的 px，所以要用截圖或 probe 去量。",
    "decide": "你要決定這個分類（bounded，有限範圍的修改）是否對，以及進 design 去定量法和新舊用詞對照。",
    "risk": "Desktop 實際行高還沒量，漂移方向也沒確認，所以兩種修法現在都還不能選。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，分類 bounded 對嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：改的是現有的 Pane 畫圖與滑鼠判定。design 會先給兩種量法（截圖量列距，或 probe 印 hover 格座標），再畫 TODO 與任務區的新舊用詞對照給你看。"
        },
        {
          "label": "Stay in Survey",
          "description": "分類或範圍不對：例如你覺得這會動到其他 plugin 也依賴的介面，要升成 architectural，或要我把用詞問題拆成另一個任務。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後從 design 接著做；目前讀到的事實已記進 context.md，下次不用重讀。"
        }
      ]
    }
  ],
  "next": "從 design 接著：先定 Desktop 格高的量法，再畫 TODO 與任務區的新舊用詞對照"
}
```
