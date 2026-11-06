# Build — 併回 suite --wait 修正

- scripts/suite.js +60/-2 — 新增 `--wait <sha> [--max <s>]`、`shaIn`、`waitForRun`；仍在跑回 exit 3，沒有任何執行回 exit 1
- lib/suitelock.js +1/-1 — 重新匯出 `alive`
- skills/fankeel-build/SKILL.md +4/-2 — 只動 close 段：背景 fast suite、review、docs-check 之後，前景 `suite.js --wait <sha>`，`still running` 就再跑一次
- tests/suite-wait.test.js (new) — 從 e7ad5a323 移植，另加兩個用 CLI 檢查 exit 3 與 exit 1 的測試

done: 4 of 4 — 檔案表四列，一位 sonnet implementer 做完，再一輪 fix（commit d43e5f106、b421ce183）
review: 第一輪找到 2 件。其一（exit code 只測到 `main()`，沒測到行程）已修並重審 clean。其二（鎖還沒被取走前，同一 sha 的舊紀錄會立刻回傳）依 e7ad5a323 原設計接受，Ruling：窗口很窄，代價是少數情況 `--wait` 回舊紀錄。
suite: `--fast` 6764 pass, 0 fail。第一次紅在 `skills.test.js` 要求 close 段含 `ms`，已修。
docs-check: 9 個既有問題（與本次無關的 decision／todo 頁），本次檔案無 finding；0 fixed, 9 left
未做（依指示）: hooks/agent-end.js 的 SubagentStop 拒絕、await parked、agents/fankeel-brain.md 說明
未查: 沒有在 BASE 上逐筆驗證那 9 個 docs-check 項目是否早於本次。

reads:
- scripts/suite.js — `--wait` 的實作與結尾的 exit code
- tests/suite-wait.test.js — 七加二個測試

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 併回 suite --wait 修正","options":[{"label":"Go to Verify (Recommended)","description":"四個檔案都做完並審過，fast suite 6764 pass 0 fail；進 verify 重跑測試並檢查 docs。"},{"label":"Stay in Build","description":"若要處理已接受的窗口（舊紀錄在鎖被取走前就被回傳），在這裡改 waitForRun 讓它只認本 session 取鎖之後的紀錄。"},{"label":"暫停","description":"先停在這裡，不進 verify，之後用 /fankeel 接回。"}],"multiSelect":false}],"next":"Verify：重跑 suite 並檢查 --wait 的 exit code"}
```
