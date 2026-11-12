---
status: design-intent
last_verified: 2026-11-12
---

# Station v2 — React + Vite, first slice (design)

一句話：在 `station-ui/` 用 React 19 + Vite + Tailwind v4 + shadcn/ui（Radix）+ Sonner + Vaul + cmdk + NumberFlow 重寫 station 的外殼、⌘K、首頁與閘門抽屜，打成單一 IIFE 檔 commit 進 `assets/station-v2/`，由現有 `scripts/station.js` 在 `/v2` 服務；舊 vanilla 頁原封不動，當後備直到各頁追上。

Mockup（gate 核准的對象）：`.fankeel/build/2026-11-12-station-v2/mockup.html`。
審查：`.fankeel/build/task-20261112T034555/mockup-review.md`。技術查證：`.fankeel/build/task-20261112T034555/research-stack.md`。

## 為什麼翻 2026-10-24 的決定

使用者 2026-11-12 把現況評為「勉強及格」，四項全中：看起來陽春、資訊亂難找、互動手感差、整頁重畫閃與手機版差。10-23 的判斷寫明框架在「需要逐鍵響應式更新」時翻盤；每 3 秒整頁重畫造成的閃爍與捲動位置遺失正是那個需求。其餘三項是 Radix/shadcn、cmdk、Sonner、Vaul、NumberFlow 各自解決的問題，而它們只在 React 裡可用。舊決定的兩個後備仍保住：使用者端無 build（產物 commit 進 assets），`file://` 由舊頁繼續提供直到 v2 也寫得出單檔頁。

## 1. 技術棧

- `station-ui/` 是獨立的開發子專案，自己的 `package.json` 只有 `devDependencies`；根目錄 `package.json` 維持沒有 `dependencies`。
- React 19、Vite 8、TypeScript、Tailwind v4；`shadcn init -t vite -b radix`（選 Radix 而非預設的 Base UI，因為 cmdk 與 Vaul 本來就依賴 Radix Dialog，一套底層元件就好）。
- Sonner（toast）、Vaul（抽屜，版本鎖死；README 標 unmaintained，壞了改用 shadcn Sheet）、cmdk（⌘K）、`@number-flow/react`（花費數字）。
- 套件管理用 npm；Bun 不在第一段，因為沒有開過的來源證實 Bun + Vite + `bunx shadcn` 在 Windows 可用。
- Magic UI、Aceternity、21st.dev、RareUI 不在第一段：前兩者要 Motion，21st.dev 無授權聲明；之後要用時逐元件確認授權（Watch 項「UI 元件庫參考清單」）。

## 2. 產物

- `vite build` 用 `build.lib.formats: ['iife']`，輸出 `assets/station-v2/app.js` 與 `app.css` 兩個檔，commit 進 repo。
- 不用動態 `import()`、不用 `import.meta.url`：IIFE 下前者切出的 chunk 在 `file://` 會壞，後者是 undefined。
- `assets/station-v2/index.html` 以 classic `<script>` 載入 `app.js`，不是 `type="module"`。
- 一支檢查（測試）拒絕 `assets/station-v2/` 下多於 `index.html`、`app.js`、`app.css` 的檔，以及 `app.js` 裡出現的頂層 `import`／`export`。

## 3. 資料與重畫

- v2 讀與舊頁相同的 `/station/station-data.js`（`window.STATION`），用 `fetch` 每 3 秒取一次，交給 React 狀態；只有變了的節點重畫，捲動位置與開著的抽屜不受輪詢影響。
- 回答閘門走既有的 `POST /answer`，送出後 Sonner toast 帶「復原」；伺服器端不新增端點。
- 連不上時，區塊保留上一次的資料並標出最後讀到的時間，不整頁換成錯誤頁。

## 4. 服務

- `scripts/station.js` 新增 `GET /v2`（回 `assets/station-v2/index.html`）與 `/station-v2/*` 靜態檔，其他路由不動。
- `/`、`/m`、`/f/<id>/*` 與 `file://` 寫出的頁在第一段完全不變。
- tailnet 上的手機規則（`remote.policy`）對 `/v2` 與 `/` 相同。

## 5. 第一段的畫面

- 外殼：頂列（brand、搜尋即 ⌘K、語言、主題、鈴鐺）、側邊導覽、手機底部分頁列。
- ⌘K：等你 → 執行中 → 頁面 → 動作，選一個等你的項目直接開它的閘門抽屜。
- 首頁：等你（最大區塊，卡片上就寫問題與推薦選項，`data-action="open-gate"`）、執行中、花費（NumberFlow）。
- 閘門抽屜：桌面是側邊 sheet、手機是 Vaul 底部抽屜；選項編號、推薦在第一個、送出鈕固定在底部；送出後 toast。
- 每個資料區塊畫出空、載入、錯誤三種狀態，版面不跳。
- 其餘頁（專案、sessions、設定、文件、天數、週報、focus 頁、board）不在第一段；各自之後一輪。

## 6. 測試與驗收

- `tests/station-v2-serve.test.js`：`GET /v2` 回 200 且 HTML 以 classic script 引用 `app.js`；`GET /station-v2/app.js` 回 200。現在兩者都是 404，做完後通過。
- `tests/station-v2-bundle.test.js`：第 2 節的產物檢查。現在目錄不存在而失敗，做完後通過。
- `.fankeel/render.json` 加 `v2-home`、`v2-gate`、`v2-m-home`（412 寬）三頁，render reviewer 走一次「首頁 → 開閘門 → 選選項 → 送出 → toast」的 `--act`，並對照 mockup 的 `data-block`。
- 一份對照：同一份 `station-data.js` 下，v2 首頁「等你」的張數等於舊首頁等你的張數。
- 舊頁的 83 個 vm 測試不動，全套照樣綠。

## 7. 文件

- 新增 `docs/03-decisions/2026-11-12-station-react-v2.md`，取代 2026-10-24 的決定，並在舊檔頂端標 superseded。
- `docs/02-architecture/users.md` 的 Frame 一行在 v2 上線後改寫（audit 的事）。
- `fankeel-dist` 打包時不收 `station-ui/`，只收 `assets/station-v2/`。

## 與其他 session 的重疊

「TODO 大批次」（fk/605f7e5a）正在改 `scripts/station.js`、`lib/station.js` 與 `assets/station/*`。第一段只動 `scripts/station.js` 的兩條路由與 `STATIC`，不碰 `lib/station.js` 與 `assets/station/`；合併時預期只有 `scripts/station.js` 一處要對齊。
