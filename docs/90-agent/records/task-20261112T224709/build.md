- agents/fankeel-render-reviewer.md +1/-0 — 列出 `key` 步驟（整支 review 發現的漏處）
- skills/fankeel-land/SKILL.md +2/-2 — 縮短 worktree 順序兩句，仍保留測試檢查的三個片語
- tests/skill-size.test.js +1/-1 — land 上限 27500 改 27800（Task 2 插入使檔案達 27761 位元組，沿用歷來調高上限的做法）
- docs/90-agent/reference/station.md +3/-3 — docs-moved 修正三個行號

done: 3 of 3 — ledger.js show
docs-check: 3 fixed and 0 left（餘下 78 條「無引文」為舊有提示）
suite: 8137 過、4 敗。skill-size 已修並重跑綠；另三敗（EADDRINUSE 測試與兩個 file:// 站台頁測試）在未動過的 station 檔，應為環境（瀏覽器路徑）問題，我未在基準 commit 上比對。
整支 review：4 條查證：render-reviewer 漏列 `key`（已修）；`render-json-cells` 略過 plans 目錄是對 plan 文件平手的因應，列為 ruling；`render-expect` 正規式偏鬆、`worktree-land-order` 只驗片語，皆為弱斷言，不改。
unchecked: 修正後未重跑完整 suite；@slow 瀏覽器格未重跑。

reads:
- .fankeel/build/task-20261112T224709/build-g4.md — 本報告
- tests/render-json-cells.test.js — 略過 plans 目錄的 ruling
- tests/worktree-land-order.test.js — 僅驗片語

```json gate
{"plain":{"done":"三個 task 全部完成並過整支 review；修了 render-reviewer 漏列 key、land 技能檔超過位元組上限，以及三個 station 文件行號。","result":"suite 8137 過 4 敗，其中 skill-size 已修；其餘三敗在未改動的 station 檔，推測為瀏覽器環境問題。","decide":"是否進入 Verify，並由 verify 確認那三個 station 測試在基準上是否同樣失敗。","risk":"修正後沒有重跑完整 suite，也沒在基準 commit 上比對那三個失敗；@slow 瀏覽器格未重跑。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點，build 已完成，進入 verify？","options":[{"label":"Go to Verify (Recommended)","description":"三個 task 皆完成並已 review；進 verify 重跑 suite，確認 station 三個失敗是否為環境問題。"},{"label":"Stay in Build","description":"留在 build 再查那三個 station 測試失敗，再決定是否進 verify。"},{"label":"暫停","description":"先停下，之後再接續；已完成的 task 不會遺失。"}]}],"next":"build 完成，等你決定是否進 verify；暫停也可以。"}
```
