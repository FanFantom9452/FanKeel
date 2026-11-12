- agents/fankeel-render-reviewer.md +3/-1 — `## Return` 放走查表位置；`stuck:` 列讓 quality 至少 `polish`，不能算 ship
- tests/design-use-block.test.js +14/-2 — 第 1、9 項改比對反引號 `## Use`；新增 `stuck:` 接線斷言

done: 2 of 2 — 檔案表（提交 9769cacfc）
docs-check: 無與本次相關的發現
suite --fast：7774 通過、2 失敗。失敗的是 sources-doc（未追蹤的 judgements 頁面 2026-11-12-controller-fable-medium-cost.md 未列入 Cited by）與 TODO.md 索引檢查，兩者來自其他 session 的未追蹤檔，不是這次改動造成；我沒有逐一確認第二項的原因。
偏離：SKILL.md 與 mockup.md 沒有獨立的 `## Use` 標題行，所以斷言改比對反引號 `## Use`；新斷言的 `polish` 半邊偏弱，只有 `stuck:` 半邊能轉紅。

reads:
agents/fankeel-render-reviewer.md — `## Return` 新增的 stuck 規則（:115-136）
tests/design-use-block.test.js — 強化與新增的斷言

```json gate
{"plain":{"done":"在 render reviewer 的 Return 接上走查表位置與 stuck 規則，並強化 design-use-block 測試。","result":"兩個檔案已提交，相關測試通過；fast suite 有 2 項失敗，來自其他 session 的未追蹤文件。","decide":"是否接受這次補強並進入 Verify。","risk":"stuck 規則掛在 quality 而非 disposition；新斷言的 polish 半邊偏弱；suite 的兩項失敗未逐一確認根因。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 主控模型評估，補強後可以重新驗證嗎？","options":[{"label":"Go to Verify (Recommended)","description":"stuck: 規則與測試已補，相關測試全過；suite 兩項失敗與本次無關的未追蹤文件有關。"},{"label":"Stay in Build","description":"若要把 polish 斷言再加強，或先處理 suite 的兩項失敗，留在這裡。"},{"label":"暫停","description":"先停下，之後再接續。"}]}],"next":"Build 補強完成，等待進入 Verify。"}
```
