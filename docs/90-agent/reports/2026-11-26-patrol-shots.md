---
status: current
last_verified: 2026-11-26
---

# TODO 盤點 11-26 補拍：pane-33、station-117、station-ui-10

一句話：三條都拍過一輪 render reviewer，兩位 reviewer 都回 `disposition: fix`、`quality: polish`，原因只有一個：沒有舊的基準截圖，所以每個 finding 都算新的；這頁記下每格拍了什麼、reviewer 怎麼回，land 照它關檔或立新條目。

設定檔與截圖在 `.fankeel/build/task-20261126T085711/scratch/b-shots/`（不進 git）。

## pane-33

拍：`pane-todo`（`.fankeel/build/pane-todo/index.html`，含 `empty` 狀態與按第一條再 Esc 的 act）、`pane-todo-412`；一輪 `--layout --a11y`，一輪 `--stress`。頁由 `tests/pane-todo-press.test.js` 重寫。

reviewer 回 `disposition: fix`、`quality: polish`。因為沒有基準截圖，所有 finding 都被當成新的，不代表畫面比以前壞。逐列如下：

1. pane-todo 的 extreme、empty、notes 三個 frame 都畫出來了：ship。
2. act：`open.png` 是第一條展開（完成條件：12 條都關掉），按 Esc 後回到三條的清單：ship。
3. 空狀態：只有一格、有 svg、文案是「這輪沒挑 TODO」：ship。
4. 412 寬：layout 的 overflow、clipped、overlap 都是空的：非 stress 的那張 ship。
5. 每格的 findings：a11y 報 `reflow page: scrolls sideways at width 305 (344 wide)`。
6. 每格的 a11y 還報 `tap-target button 328x16`。stress 那輪三格都報 `overflow pane-todo x`，412 那格另報 `overflow page`。

第 5、6 列的原因相同：這幾張是固定 `width=328` 的 terminal-pane SVG，16px 高的 button 是會開 TODO 的終端列（`open-todo`），不是一般網頁按鈕。四格與 Esc 那一步都畫得出來，剩下的 sideways、tap-target、stress 發現都來自這個固定的 328 寬。

關檔：不關（reviewer 回 `fix`），見 `found:`。

## station-117

拍：28890 fixture 的 `f-gate-survey`（`/f/f0c05000-0000-4000-8000-000000000013/gate`）與 `now-header`（`#/`，1280 寬）；一輪 `--layout --a11y`，一輪 `--stress`。`Shell.tsx:131` 的 `min-h-14 flex-wrap` 來自 701cdea87。

stress 那輪 f-gate-survey 沒有 `overflow shell-header x`：`layout.overflow` 與 `stress.findings` 都是空的。所以 Task 2 第 6 步的 `Shell.tsx` `flex-wrap` 修正用不到，沒有改。

reviewer：ship。

關檔：station-117，由 land 的 `record.js write` 關。

## station-ui-10

拍：28891 fixture（`--empty-ask --no-local`）的 `/m#/sessions`，305 與 412 寬兩格 `m-away-305`、`m-away-412`；條目指名的 `m-away-long` 格已不在 render.json，長摘要那列是 `tests/fixtures/mobile-station.js:63` 的 `lab-away-long`。`.m-away-sum`（`Mobile.css:63`）自帶 `overflow-wrap: anywhere` 與 `min-inline-size: 0`。

一般渲染下，305 與 412 兩格的 layout 的 overflow、clipped、overlap 與 a11y 都是空的。長摘要「交棒後重訓 Whisper small 的 LoRA」在兩個 HTML 檔裡都有，靠 `Mobile.css:63` 的 `.m-away-sum` 換行。reviewer 對兩個寬度都回 ship。

2.5 倍字的 stress 那輪，兩個寬度都報 `overflow page`、`overflow m-phone x`、`cutNoTitle b`。條目的完成條件指的是一般渲染，不是 stress，所以這些不擋關檔，另記成新發現。

關檔：station-ui-10，由 land 的 `record.js write` 關。

found:
- pane-33：pane-todo、pane-todo-412｜a11y reflow 與 tap-target 328x16、stress overflow（fixed 328 SVG；縮放或記成豁免，hooks/pane-*.ts 不在本組，land 立條目）
- station-ui-10 後續：/m m-away 在 stress（2.5x 字）下 overflow page、overflow m-phone x、cutNoTitle b（哪個元素未查，land 立條目）
- station-117 後續：f-gate-survey tap-target div.wk-split 4x935 與三個 13x13 input（GatePage，非本輪）
- now-header：15 個 input 高 42px，不到 44x44（Now 頁，非本輪）
