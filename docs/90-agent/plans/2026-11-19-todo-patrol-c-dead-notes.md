# C 組 notes

## spendToday 刪不了：owns 少一個測試檔

`station-ui/src/lib/model.js:167` 的 `spendToday` 在 `station-ui/src` 唯一的使用者是 Task 1 刪掉的 render-main.tsx，但 `tests/station-v2-model.test.js:141-148` 直接測它（`M.spendToday(...)` 兩次）。這個檔不在 C 列的 owns，所以 plan 把 spendToday 記成 struck。

要做完 station-108，請在索引 C 列的 owns 加 `tests/station-v2-model.test.js`（別組都沒列它），並把下面的改動併進既有任務——C 已有 3 個任務、到了 `TASK_CAP`，不能開第 4 個；建議併進 Task 1（Task 1 刪掉的正是唯一的呼叫端）：

- `station-ui/src/lib/model.js`：刪 :166-186（JSDoc 與 `export function spendToday`），刪 typedef :24-25（`SpendToday`）。
- `tests/station-v2-model.test.js:141-152`：測試名改成 `'usd prints dollars and dayOf is the local day'`，刪 :143-148 六行，留 `M.usd(0.42)`、`M.usd(null)`、`M.dayOf(NOW)` 三條 assert。
- 驗證：`grep -rn spendToday station-ui/src tests` 沒有輸出；`node --test tests/station-v2-model.test.js` 綠。

## assets/station-v2 的 bundle 沒有人 owns

`assets/station-v2/app.js`、`app.css` 是提交進 repo 的 build 產物（`station-ui/vite.config.ts` 寫的）。Task 1 讓 `hrefOf` 變短，B1、B2、D、E 也都改 station-ui 原始碼，重跑 `npm run build` 會改 bundle，但索引沒有任何一組列 `assets/station-v2/`。本組不 build；建議由 F 組或 land 時在全部 station-ui 改動落地後 build 一次。
