---
status: decision
last_verified: 2026-11-17
---

# station 換成 React：`/` 與 `/m` 改服務 v2，舊頁退場，Band 拿掉（11-17）

一句話：station v2（`station-ui/`，build 進 `assets/station-v2/`）追上了舊頁，所以 `scripts/station.js` 的 `/` 與 `/m` 改服務 v2，舊的 vanilla 頁（`assets/station/` 的頁面檔、`lib/station.js` 的 `MODULES` 與 focus shell、`lib/mobile.js` 的 `shell()`、讀它們的 vm 測試）刪除；Pane 吸收 Band 的資訊，Band 不再畫。

設計在 [../90-agent/plans/2026-11-17-station-react-design.md](../90-agent/plans/2026-11-17-station-react-design.md)，計畫索引在 [../90-agent/plans/2026-11-17-station-react-index.md](../90-agent/plans/2026-11-17-station-react-index.md)。

## 決定

- `GET /` 與 `GET /v2` 回 `assets/station-v2/index.html`，兩個相對參照指到 `/station-v2/`；`GET /m` 回同一份檔，`app.css` 與 `app.js` 直接內嵌，因為經 tailnet 時 `/m` 是開放的、`/station-v2/*` 要配對過的裝置，還沒配對的手機也要畫得出配對畫面。`App` 在 `location.pathname === '/m'` 時畫手機頁。
- `POST /clear`、`POST /clear-stale` 帶 `Accept: application/json` 時回 JSON（`{"ok":true}`、`{"ok":false,"why":…}`、`{"cleared":n,"refused":[…]}`，被拒時 409）；不帶時照舊 redirect。
- `GET /station/weekly/<until>.html` 回週報原檔，不再插 weekly-nav，也不再注入舊的回覆編輯器（`lib/weekly-reply.js` 的 `injectEditor`）：v2 的週報頁自己畫清單、前後份與回覆框，週報放在 iframe 裡。
- 舊的 `/f/<id>/<tab>` 一律 303 到 `/#/s/<id>/<tab>`；`/station/focus/<id>.js` 照舊回那個 session 的資料。
- `/sw.js` 由 `scripts/station.js` 直接給，快取 `/m`、manifest 與 icon，快取名換成 `fankeel-m-2`。
- `station.write()`（`hooks/inject.js`、`hooks/leave.js`、`scripts/task.js`、`station.js` 不帶 `serve`）照舊寫，內容換成 v2 的 `index.html`、`app.js`、`app.css` 加上 `station/station-data.js`、`station/flows.json`、`station/detail/`；hook 不用改。
- `assets/station/` 只留下別處還在讀的：`station.css`（`scripts/judge.js`）、`quota-share.js`（`lib/station.js`、`scripts/weekly.js`）、`flows.json`（`scripts/flows.js` 寫）、`vendor/`（手機掃 QR 的 `jsqr.js` 與授權檔）。
- `lib/serve.js` 的 `diskFingerprint` 改看 v2 的三個 build 檔（經 `lib/station.js` `modulesOf`），重新 build 之後下一次開頁就換新的 station。

## 為什麼

- 11-12 讓舊頁留在 `/` 的條件是「直到各頁一段一段追上」；11 頁都在 `station-ui/` 重畫完，條件滿足，兩套頁並存只剩兩份要一起維護的畫面與測試。
- Band 那兩行的資訊（stage、gate 秒數、撞檔、away、遠端、ctx/5h/7d）Pane 總覽都畫得出來，Remote Control 時手機頁 `/m` 讀同一份總覽欄位；同一份狀態畫兩處，只會有一處先過時。

## 取代了什麼

- [2026-11-12-station-react-v2.md](2026-11-12-station-react-v2.md) 的「舊的 vanilla 頁留在 `/`，直到各頁一段一段追上」與「`file://` 由舊頁繼續提供」：各頁追上了，`/` 換成 v2，`file://` 由 v2 的單檔頁提供。該頁其餘決定（`station-ui/` 只有 devDependencies、IIFE 產物、資料仍是 `/station/station-data.js`）不變。
- [2026-10-12-fankeel-panel.md](2026-10-12-fankeel-panel.md) 的「輸入框上方兩行」（band）：Band 不再畫，那兩行的資訊進 Pane 的總覽。
- [2026-10-15-pane-svg.md](2026-10-15-pane-svg.md) 的 band 條：band 第一列的遠端狀態、band 的 ctx 顏色與門檻提示，都移進 Pane 總覽（`lib/overview-fields.json` 是總覽欄位的唯一清單，Pane 與 `/m` 都讀它）。Pane 用 Svg、終端用文字的分流不變。
- [2026-11-15-pane-tab-menu.md](2026-11-15-pane-tab-menu.md) 的六分頁保留；[2026-10-13-pane-colour.md](2026-10-13-pane-colour.md) 不衝突。

## 放棄了什麼

- 舊頁的 vm 測試：約 220 個測試檔隨舊頁刪除，頁面行為改由 `station-ui/` 每頁的 vitest 斷言 flow 表的 `data-action`。
- 離線開 `file://` 時讀得到資料：v2 讀絕對路徑 `/station/station-data.js`，從 `file://` 打開時只畫得出外殼與讀取錯誤，要看資料就開 `station.js serve`。
- 手機頁的離線快取只剩 `/m` 本身；舊版分開快取的 `mobile.js`、`mobile.css`、`station.css` 不再存在。
