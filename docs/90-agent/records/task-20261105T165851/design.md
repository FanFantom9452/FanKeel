# Design：自有圖引擎 Phase 1（量測保守化、換行、I1–I7 驗證）

在 vendored Chartroom 外包一層 CJS 的 `lib/diagram/`：先把長標籤換行、用保守字表量字，再交給原本的 `scene()`，最後由 `verify` 把 I1–I6 逐條檢查成問題清單；`renderBoard` 與 `checkBoard` 改走這條路，vendored 檔一行不改。

依據：[判決 own-diagram-engine](../../../docs/90-agent/judgements/2026-11-05-own-diagram-engine.md)（I1–I7 在 Summary「推論到 pick」第 2 點）、[判決 own-diagram-syntax](../../../docs/90-agent/judgements/2026-11-05-own-diagram-syntax.md)（分期表 Phase 1）。

## 檔案

| file | change | dispatch |
|---|---|---|
| `lib/diagram/measure.js` | 新增。`measure(text, fontSize)`，介面同 vendored `approxMeasure`：CJK／全形 1.0em、大寫 0.72、小寫 0.56、數字 0.6、空白與標點 0.34、其他 0.62；按 `\n` 分行取最寬 | implementer, sonnet |
| `lib/diagram/wrap.js` | 新增。`wrapDoc(doc, measure, max=240)` 回新 doc（不改原物件）：非 frame、沒寫 `w` 的節點，`label`（無則 id）某行量測寬 > max 就在空白處斷行，CJK 逐字可斷，單一長字硬切 | implementer, sonnet |
| `lib/diagram/verify.js` | 新增。`verifyScene(sc, doc, measure)` 回 `[{code, id, message}]`：I1 `node-overlap`（非祖孫節點互距 < 8）、I2 `outside-frame`（子節點不在 frame 內縮 16／標題 24 內）、I3 `edge-through-node`（線段穿過非端點節點內部）、I4 `label-overlap`（連線標籤框與節點或其他標籤距 < 4）、I5 `text-overflow`（任一行量測寬 > w−24 或總高 > h−16）、I6 `outside-bounds`（含標籤框的任一物件超出 `sc.bounds`） | implementer, sonnet |
| `lib/board.js` | `renderBoard`：parse → `wrapDoc` → `scene(…, measure)` → bounds 擴到含標籤框 → `toSVG`。`checkBoard`：schema 無 error 時同樣排一次並把 `verifyScene` 結果加成 `level: 'warn'` 問題，`FIXES` 加六個 code 的一句修法 | implementer, sonnet |
| `lib/layout.js` | `collect` 多收每個 `<svg>` 內 `.cr-shape` 與 `.cr-label` 的 `getBBox`；`classify` 多兩欄：`svgText`（標籤字框超出包住它中心的最小形狀 > SLACK）、`svgOverlap`（兩形狀相交 > SLACK） | implementer, sonnet |
| `tests/fixtures/long-label.board`、`tests/fixtures/pinned-overlap.board` | 新增。300 字標籤板；含 frame（寫 w/h）與兩個互疊 pinned 節點、一個突出 frame 的 pinned 子節點的板 | 同 verify 的 implementer |
| `tests/diagram-*.test.js` | 新增。measure／wrap／verify 單元測試、render 兩次 SVG 相同（I7）、`checkBoard` 對 pinned-overlap 必回 `node-overlap` 與 `outside-frame` | 各隨其模組 |
| `tests/render-layout.test.js` | 加一個真 Chrome 案例：三個 fixture 的 SVG 經 `render.js --layout`，`svgText` 與 `svgOverlap` 皆空（無 Chrome 時 skip，同現有寫法） | implementer, sonnet |
| `docs/03-decisions/2026-11-06-diagram-guarantees.md`、`docs/99-archive/2026-10-20-chartroom-board-design.md` | 決定頁一頁；archive 頁補 superseded 註記（座標可作 pin、編輯已存在） | in-session，文件兩處 |

不碰：`lib/chartroom/**`（vendored）、`assets/station/diagram.{js,css}`（隔壁 session 在改）。

## 取捨

- 幾何問題在 `checkBoard` 是 **warn 不是 error**：`scripts/station.js:879` 用它決定收不收編輯，Phase 1 只回報、不擋，以免既有板一升版就寫不進去。紅框與擋寫留給 Phase 3。
- 量測仍是估算（server 沒有 canvas），保守是靠字表偏寬；真字型差異由真 Chrome 測試兜底，不做瀏覽器校準表（那是 Phase 3）。
- 換行只處理節點標籤；連線標籤過長由 I4 回報，不自動換行。
- 換行與新字表會讓所有板的節點尺寸變大，station 上的既有板會長得不同——這是要的效果，但會動到既有測試的期望值。

proves it done: `pinned-overlap.board` 跑 `checkBoard` 今天回 `ok:true, problems:[]`，之後必含 `node-overlap` 與 `outside-frame`；`long-label.board` 的 SVG 今天有一行 `<text>` 量測寬遠超 264，之後每行 ≤ 240；同一板 render 兩次字串相同；三個 fixture 在真 Chrome 的 `svgText`、`svgOverlap` 皆空。
against the map: `.fankeel/map.md` 只列 `lib/chartroom — reference`；`docs/02-architecture/layout.md` 的目錄樹要加 `lib/diagram/` 一列（land 時做），無衝突。
unverified: 既有 board 測試（`tests/board*.test.js`、`station-board*.test.js`）有沒有寫死節點尺寸或 SVG 字串——換了字表後可能要更新期望值，plan 要先跑一次看。
spec: .fankeel/build/task-20261105T165851/design.md（本頁）

前端判斷：不是前端工作——沒有新畫面或區塊，只是同一張 SVG 的節點變大、長標籤換行，所以不畫 mockup。

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 自有圖引擎 Phase 1 接這個做法？","options":[{"label":"Go to Plan (Recommended)","description":"接受：新增 lib/diagram/{measure,wrap,verify}.js 包在 vendored scene() 外，renderBoard 換行＋保守字表，checkBoard 加六種幾何 warn（不擋寫入），lib/layout.js 量 SVG 字框；依據兩份 2026-11-05 判決。"},{"label":"Stay in Design","description":"沒有待決的問題；若你要幾何違反改成 error（擋 station 寫入）或連線標籤也換行，選這個說。"},{"label":"暫停","description":"next 設為：design 已寫好，等你看過 design.md 再決定進 plan。"}],"multiSelect":false}]}
```
