---
status: superseded-by docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md
task: task-20261125T045906
mockup: .fankeel/build/2026-11-25-board-mermaid/mockup.html
---

# board 存資料、Mermaid 負責顯示（design）

> 2026-11-27：本設計被 [2026-11-27-gate-diagram-fix-design.md](2026-11-27-gate-diagram-fix-design.md) §5 取代。「所有 view 都轉 Mermaid＋pele」不做：只有關卡的流程 view（view 帶 `"render":"mermaid"`）由 pele 出圖，拆解樹與變更分區照舊用 renderBoard。下面的內容只當紀錄。

一句話：`.board` 照舊是唯一的資料；伺服器在 Node 裡把每個 view 轉成 Mermaid、用 vendored pele 畫成 SVG，gate 白板改成「圖＋右側面板」（沒選塊時是這次的變更清單，選了一塊是它的 files、why、change 和留話），判決 HTML 用同一份 SVG 加唯讀面板。

依據：
- 使用者在 lab.html 的決定 `.fankeel/build/research/2026-11-25-diagram-decisions.md`：採用 pele 與 mermaid-cli，board 自有排版只列參考（箭頭太密）；由上到下、不撐寬、箭頭不重疊、長標籤換行。
- 判決 `docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md`：task 的 `.board` 當 design gate 的架構圖；C4 規則（標題寫範圍、每條線有標籤、圖例、兩層縮放）。
- 實驗 `.fankeel/build/arch-examples/models/`：AI 讀 board 與讀 Mermaid 一樣 10/10；Mermaid 檔小一半、0 排版 warning。
- 草圖 A＋B，完整稿 `.fankeel/build/2026-11-25-board-mermaid/mockup.html`。

## 1. 資料：board 多三個節點欄位

- `lib/chartroom/core/fields.js` 的 node 欄位加 `files`（字串陣列）、`why`（字串）、`change`（`new`｜`changed`｜`removed`）；`board.js check` 不再對這三個給 unknown-key warning，`change` 不是三者之一時給 error。
- `board.js check` 在一個 view 超過 20 個節點時給 `view-too-big` warning，提示拆成 `detail` view；因為 pele 在 80 塊時最窄也要約 1380px，違反「不撐寬」。

## 2. 轉換與繪製：server 端 pele

- 新模組 `lib/board-mermaid.js`：`toMermaid(view)` 把一個 view 轉成 `flowchart TB`，frame／lane 變 subgraph，`change` 變 ＋～－ 前綴與 classDef，`detail` 變 › 字尾，邊的 label 與 dash 保留；由 `.fankeel/build/arch-examples/compare.js` 的轉換器搬入。
- 同模組 `renderSvg(code)` 以 `node:vm` 載入 `assets/station/vendor/pele.js` 一次並快取，回 SVG；每個節點是 `.pele-node[data-id=<board id>]`。瀏覽器不載 pele（709 KB），首屏只拿 SVG。
- `lib/board.js` 的 `renderViews` 改用它畫每個 view 的 svg，並回每個節點的 `{id,label,files,why,change,note,detail}` 與每條邊；轉換或畫圖失敗時退回原始碼加一行錯誤，不擋其他 view。

## 3. 站台 gate 白板

- `scripts/station.js` 的 `/station/board/<id>/<name>.json` 回新的 `renderViews` 結果；寫回路由照舊，但不再收 `move`（Mermaid 沒有座標）。
- `station-ui/src/components/Board.tsx`：圖在左、右側固定面板；沒選塊時面板是「這次改了 N 塊」清單，依新增／修改／拿掉分組；點清單一行或圖上一塊，其餘變淡，面板換成那塊的 change、what、why、files、連進連出、留話欄與「標記這塊／改名／加一條線／⋯」，「‹ 回到改動清單」返回。
- 拖移與自由加節點拿掉；標記、改名、加一條線改由面板按鈕觸發，沿用 `station-ui/src/lib/board.ts` 的 `opFor`。
- 手機 `/m` 的 gate sheet 用同一個面板，排在圖下方。

## 4. 判決 HTML

- `lib/judgepage.js` 的 chartroom 圍欄改畫第 2 節的 SVG，旁邊一個唯讀面板（沒有回答卡與留話），點塊顯示 files、why、change；面板的小段 script 內嵌在頁面裡，頁面仍然自含。

## 5. 規則與文件

- `skills/fankeel-design/SKILL.md` 的 board 規則加上：節點寫 `files`、`why`、`change`；一個 view 不超過 20 塊，多的用 `detail` 拆層。
- 新決定 `docs/03-decisions/2026-11-25-board-mermaid-display.md`：board 是資料、顯示走 Mermaid＋pele；`2026-10-26-station-mermaid-pele.md` 加一行指向它。
- `lib/diagram/`（自有排版 Phase 1）不刪，這次不再用於顯示；之後要不要留由使用者決定。

## 測試

- `test/board-mermaid.test.js`：拿 `5-full-info.board`，`renderViews` 回的每個 view 的 SVG 都有 8 個 `.pele-node[data-id]`，id 與 board 一一對應，節點資料帶 files／why／change；現在沒有這個模組，所以會失敗。
- 同一份輸出自我比對：清單裡「新增＋修改＋拿掉」的數字，等於 SVG 裡帶 ＋～－ 前綴的節點數。
- 預算：80 塊、120 條線的 board，`/station/board/...json` 的 payload 不超過 100 KB，畫好在 1 秒內。
