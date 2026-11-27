---
status: design-intent
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-27-gate-station-only.md, docs/90-agent/judgements/2026-11-27-pane-build-progress-2.md
---

# gate 只印 station 連結＋共用報告渲染器；Pane SVG build 進度條

task-20261127T211413。版面方向 D 維持現狀（使用者：「本 task 只做底層 (Recommended)」）；gate 頁版面交給 PM 系統 task（task-20261127T225042）。
mockup：`.fankeel/build/2026-11-28-gate-report/mockup-D.html`，新舊對照 `compare-D.html`。
§1–§3 出自判決 2026-11-27-gate-station-only，§4–§5 出自 2026-11-27-pane-build-progress-2；使用者以「開 task 照判決做，進度條用 SVG」把兩份放進同一個 task。

## 1. 終端只印 station 連結

- 主控在七站（含 audit）gate 前對人只印 `gate page:` 與 `phone:` 兩行；兩行都由 `lib/render.js` 的 `gateLinks`（:299）組出，`scripts/await.js` 的 `pageLine`（:405-413）改用它，所以 await 也印 `phone:`。
- `pageLine` 現在回空字串的情況（group brain、workflow、fanout 交回，或 probe 不通）維持不印；那時主控照注入的 `gate page:`／`phone:` 行印。`lib/render.js:395` 現在只對非 controlled 的站注入，改成每一站都注入；`:759` 給 stage agent 的「The user sees the path」句改成使用者只看連結。
- station 沒開（`gateLinks` 回空）時，主控只印一行「station 沒開，啟動：`node <plugin>/scripts/station.js serve`」，不印 md 路徑、不印全文。
- `lib/stages.js` 的 `LINK_RULE`、`REPORT_RULE`、`SURVEY_LINKS_RULE`（:891-900）與「Print a returned path」（:939）改成上面三條；`scripts/await.js:366` 的「print this path」拿掉。
- `lib/profile.js:63` 的 `station.link` 保留這個鍵，預設改成七站全列，說明句刪掉「station 沒開時照樣印報告」。
- skill 裡叫主控印 md 路徑的句子跟著改（fankeel-survey :396、:416，fankeel-land :566-572，fankeel-ask :164、:167），`skills/registry.json` 重產；md 檔照舊寫在磁碟上，留作原稿。

## 2. 共用的 md→HTML 渲染器

- 由 `lib/judgepage.js:66` 的 `mdToHtml` 長出 `lib/mdhtml.js`，judgepage 改用它；`tests/judge-page.test.js`、`tests/judge-page-images.test.js` 不改照過。
- 支援條列一層巢狀、`key: value` 欄位行（`<dl>`）、表格（包在可橫向捲動的容器裡）、引用塊、程式碼塊。
- `path:line` 成連結，href 是 `#/files?path=<rel>&mode=content&line=<n>`（Files.tsx:2 的網址格式），開「檔案」分頁並捲到該行。
- 報告沒有 `##` 時，依結構切段給目錄：連續的 `- path:line` 條列、`- modules:` 群、欄位行群、`reads:` 各成一段，每段一個 id；有 `##` 時目錄用 `##`。
- 同前綴超過 20 項的清單（如 `modules:`）收成一個 `<details>`。
- 去掉結尾的 ```json gate``` 塊；輸出超過 100 KB 時截斷，結尾加一行「已截斷，全文見原稿」。

## 3. gate 頁顯示排好版的本文

- `lib/gatereport.js:502` 的 gate 回應多帶 `html`（server 端用 §2 轉好），`text` 保留；路由與參數不變。
- 現行版 `station-ui/src/components/GatePage.tsx:165-168` 的報告摺疊把 `<pre>` 換成 `html`，上方一列「跳到」目錄，「跳到」列尾加「看原稿」（`data-action="raw-open"`），打開第二層原稿摺疊顯示 `text`（照 mockup-D）；版面其他部分不動。
- 回應沒有 `html`（舊 server）時退回原稿 `<pre>`，這時不顯示「看原稿」；讀取中、空報告、讀取錯誤各有一種畫法。
- v3 的 `gateFrom`（`lib/station-v3-card.js:297-320`）同樣帶 `html`（server 端，可測）；v3 gate 卡顯示 `html` 只做到「有就顯示、沒有照舊」，不改 v3 其他部分。

## 4. Pane 總覽的 SVG build 進度條

- 總覽在 build 站、且 `askState`（`hooks/pane-status.ts:257-263`）不是 `count` 時，多畫一列 16px 的 SVG 進度列（`data-row="build-progress"`）：`build` 標籤、`well()`（`hooks/pane-svg.ts:104`）底槽 `DIM`、完成段 `DONE`、`k / n 步`；倒數中不畫。
- 總覽高度仍守 `tests/pane-v3-overview.test.js:221` 的 `tabs + sum <= 512`；判決實測等待與空閒是 464，加 16 是 480。
- 步數來源：有 ledger 用 ledger 的完成數；沒有 ledger 但有 plan 時用 plan 的任務數、完成 0。

## 5. tasks 分頁從計畫寫好就列步驟

- `hooks/pane.ts:336-345` 的 `planOf` 不再要求 ledger：plan 檔存在就列步驟，完成數從 ledger 來，沒有 ledger 時全部未完成。
- `planOf` 也供 lone-plan 與 group 判斷（`hooks/pane.ts:493`、`:1182`）；這兩處的現有測試照過，沒有 plan 檔的 design 站仍不列步驟。
- 標題 `▾ 計畫步驟 k/n`（`hooks/pane-status.ts:815`）正下方加同款 SVG 進度列；超過六步照現有摺法。
