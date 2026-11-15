- lib/plantasks.js +1/-1 — `requireConflicts` 的 `byFile` 也收 `t.delete`，刪檔算寫入（規格第 1 節）
- tests/plantasks.test.js +11 — 新測試：require 邊指向被 `Delete:` 的檔會被回報，改回只讀 `t.modify` 即轉紅
- hooks/inject.js +7/-6 — `spoke` 不再排除 `（手機）`，手機回覆也寫 `spokeAt`（規格第 7 節）
- tests/inject-stuck.test.js +10/-7 — 手機測試改名並釘住 `spokeAt`、卡住行、`seen`

done: 2 of 2 — 兩列 adversary 發現都已修並提交（2fa0b0d5c..5113a782e、5113a782e..f1ac35b37）
docs-check: 未跑；本次只動 js，沒有改頁面
suite --fast @ f1ac35b37：8695 過、10 敗。10 個敗的都在 docs 索引、TikTok 來源頁、registry、TODO.md、`clean` 這類，沒有一個碰到 plantasks 或 inject；其中 TikTok 與頁數兩項對應工作樹裡鄰居未追蹤的 `docs/90-agent/reference/tiktok-sources.md`、judgements 頁。我沒有在 base 上對照確認這 10 個是否原本就紅。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261115T080608/suite.tap — 10 個敗測的完整輸出
F:/ymlab/fankeel/lib/plantasks.js — 391 行修正
F:/ymlab/fankeel/hooks/inject.js — 284 行修正

```json gate
{"plain":{"done":"依 verify 退回的兩列修好：requireConflicts 把刪檔算寫入，手機回覆也寫 spokeAt，各有一個先紅後綠的測試，已提交。","result":"兩個修正都過各自的測試；fast suite 8695 過、10 敗。","decide":"要回 verify 重驗，還是先處理那 10 個與本次無關的紅測。","risk":"那 10 個敗測我沒在 base 上對照，只憑名稱判斷與本次無關；沒有另派 reviewer 審這兩個小修，也沒跑 @slow 測試。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : away 卡住修正，兩列已修，回 verify 重驗？","options":[{"label":"Go to Verify (Recommended)","description":"兩列修正已提交並各有紅綠測試；回 verify 讓 adversary 重驗，那 10 個敗測由 verify 對照 base。"},{"label":"Stay in Build","description":"先留在 build，自己在 base 上對照那 10 個敗測再決定。"},{"label":"暫停","description":"先停在這裡，不進下一站。"}]}],"next":"兩列修正已提交；回 verify 重驗，並確認 10 個無關敗測在 base 上也紅。"}
```
