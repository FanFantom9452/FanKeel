- docs/90-agent/reference/evals.md +12/-0 — 新增 `## Intake rule`：新案須在拿掉所測規則時先失敗一次，兩邊都過者標為 unable to tell
- agents/fankeel-brain.md +3/-0 — writer 交頁後派一個 fankeel-reader 做冷讀者測試，答不出的退回 writer 一次
- .gitignore +1/-0 — 加入 `.playwright-mcp/`，因為 2026-11-08 遺留的未追蹤截圖讓 `task.js stage verify` 誤判為有 UI 變更；截圖本身未刪

done: 2 of 2 — 無計畫檔；第一組已提交（994a5c3ae），.gitignore 一行待控制器用 build-g4-commit.md 提交
docs-check: 0 fixed and 0 left on this build's pages；全庫仍有既存的 moved 項目（station.md、subagents.md、model-3.md），非本次變更所致，未動。
快速套件：7546 過、2 紅（在 70d7cde6 上跑，含鄰居的提交）。兩項皆非本次造成：`tests/sources-doc.test.js` 紅是因為鄰居新增的兩份 state-machines-time-waste 判決頁尚未列入 sources.md 的 Cited by；另一項 serve.json 死 pid 測試與本次檔案無關，未查根因。.gitignore 的一行未重跑套件。

reads:
agents/fankeel-brain.md — 第 99-104 行新增句
docs/90-agent/reference/evals.md — 第 61-72 行新增節
.fankeel/build/task-20261110T135226/suite.tap — 兩項紅的完整輸出

```json gate
{"plain":{"done":"依 anthropics/skills 借鑑判決的第 2、3 件改了兩個文件檔，另依使用者指示在 .gitignore 加一行 .playwright-mcp/。","result":"verify 不會再因舊截圖誤判有 UI 變更；快速套件 7546 過、2 紅，兩項紅都不在本次改的檔案上。","decide":"是否在 .gitignore 提交後進入 Verify。","risk":"serve.json 死 pid 測試的根因沒查；冷讀者測試只改了文字沒實跑；.gitignore 變更尚待控制器提交。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : .gitignore 已加 .playwright-mcp/，是否進入驗證？","options":[{"label":"Go to Verify (Recommended)","description":"進入驗證：先提交 .gitignore 那一行，verify 就不會再被舊截圖誤判為 UI 變更。"},{"label":"Stay in Build","description":"留在 Build：先處理 sources.md 的 Cited by 缺項與 serve.json 測試，會動到鄰居的頁面。"},{"label":"暫停","description":"暫停：保留現狀，.gitignore 變更先不提交，之後再接續。"}]}],"next":"提交 .gitignore 後進入驗證，確認兩項紅非本次造成"}
```
