# C server — notes for the index

1. `POST /station/files/write` 的 body：共用介面寫 `{ project, path, text, force? }`，但 station 每支 POST 都走 `formOf()`（`scripts/station.js:666`），讀 form 並驗 `nonce`。所以 C 的實作是 form 欄位 `nonce, project, path, text, force=1`，`station-ui/src/lib/files.ts` 的 `WriteBody` 多一個 `nonce: string`（`writeFile(body)` 仍是單一參數）。G 組要從 station-data 拿 nonce 放進去。請把共用介面那格改成含 `nonce`。
2. `ok: false`（`claimed`、`refused`）回 HTTP 200，因為 `postForm` 遇到非 2xx 會丟掉 body。
3. `station-ui/src/lib/files.ts` 沒有測試檔在 C 的 owns 裡；Task 3 只用 `npm run check`（tsc）把關。要 vitest 單元測試的話，C 的 owns 要加 `station-ui/src/lib/files.test.ts`。
4. `scope=session:<id>` 的意思是「工作區改動中，落在該 session `claims` 底下的」：已 commit 的改動不算、glob 形式的 claim 比不到。若 G/J2 期待的是「這個 session 從開始到現在改過的檔」，要另議（registry 沒有 session 起點 commit 可用）。
5. `tree` mode 的 `path`：`tree` 回該資料夾一層子項（前端逐層展開），`path` 回目前檔的各上層資料夾＋同層項目；`flat` 回全部檔（「最近開過」的篩選在前端）。
