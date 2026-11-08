# Design — pane 顯示當前 fankeel 版本

做法：pane mod 載入時讀 `$.plugin.root/package.json` 的 `version` 一次並快取，band 第一列 head 與 Pane 本體 foot 列（有任務、無任務都有）各加 `v<version>`；讀不到時顯示 `v?`。pane 的 `PLACES` 是 `['terminal','desktop']`，CLI 與 Desktop 共用同一份繪製，改一處兩邊都有。

| file | change | dispatch |
|---|---|---|
| hooks/pane.ts | mod 初始化時用 `$.fs.read($.plugin.root + '/package.json')` 取 `version`，失敗為 `null`；把 `version` 傳進 `bandRows` 與 `statusRows` 的 input | implementer, sonnet |
| hooks/pane-band.ts | `BandInput` 加 `version?: string \| null`；head 在 `FANKEEL <STAGE>` 後加暗色段 `v0.180.1`（null 為 `v?`） | implementer, sonnet |
| hooks/pane-svg.ts | `bandRow1Svg` 的 head 同步加同一段，兩種繪製一致 | implementer, sonnet |
| hooks/pane-status.ts | `StatusInput` 加 `version`；foot 列與無任務時的 `status.empty` 區塊各加一行暗色 `fankeel v0.180.1` | implementer, sonnet |
| tests/pane-band.test.js、tests/pane-svg.test.js、tests/pane-status.test.js | 各加一則：給 `version: '9.9.9'` 時輸出含 `v9.9.9`，給 `null` 時含 `v?` | implementer, sonnet |
| docs/90-agent/reference/statusline.md 或 pane 參考頁 | 一句說明 band／Pane 顯示的版本來自 `$.plugin.root`（即實際載入的那份） | implementer, sonnet |

刪掉的：CLI statusline 的 `fankeel.lead` 不加 `version` 欄。原因是 pane 已經在 terminal 繪製，使用者要的是 pane；而且 TokenBar 在別的 repo，會不會忽略未知欄位還沒查。entry 裡的 `version` 是任務開始時的快照，不用。

mockup：這是畫到螢幕上的改動，但只是在既有兩列裡多一個文字段。pane 是 terminal 與 SVG 繪製，沒有可以給 fankeel-mockup 連結的樣式表。所以「Mockup first」與「Cut whatever the stated ask does not require」衝突時，這次選後者，改在 gate 上直接列出字樣；要 mockup 請選 Stay。

字樣：
- band：`▌FANKEEL DESIGN v0.180.1  ●●○○○  …`
- Pane foot：`1e1e18e7 · /fankeel-panel 關閉` 下一行 `fankeel v0.180.1`
- 無任務：`status.empty`、`status.start` 之後一行 `fankeel v0.180.1`

proves it done: 三則新測試在目前程式碼下失敗（輸出沒有 `v9.9.9`），改完通過；`node --test tests/pane-*.test.js` 全綠。
against the map: .fankeel/map.md 沒有 pane 的專頁，no conflict。
unverified: `$.plugin.root` 在 CLI（`--plugin-dir` 或開發目錄）與 Desktop（`plugins/cache/fankeel/fankeel/<版本>/`）是否都指向實際載入的目錄，以及 `$.fs.read` 能否讀到該處。目前只有 hooks/compact.ts:176 用過 `$.plugin.root`。verify 會在兩邊各開一個 session 看 pane。讀不到時顯示 `v?`，至少能看出是讀取失敗。
spec: .fankeel/build/task-20261108T023824/design.md

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : pane 顯示當前 fankeel 版本","options":[{"label":"Go to Build (Recommended)","description":"採用這個做法：pane mod 讀 `$.plugin.root/package.json`，在 band head 與 Pane foot（含無任務時）顯示 `v<version>`，讀不到時顯示 `v?`。改 pane.ts、pane-band.ts、pane-svg.ts、pane-status.ts，加三則測試；statusline lead 不動。"},{"label":"Stay in Design","description":"還沒定的是：要不要也在 CLI statusline 的 lead 加 version 欄，或者先畫 mockup 再決定位置。"},{"label":"暫停","description":"停在 design，next 設為「Build：pane band 與 foot 顯示 $.plugin.root 的 package.json 版本」。"}],"multiSelect":false}]}
```
