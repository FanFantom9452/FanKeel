- tests/landlog.test.js +8/-0 — 新測試「done 之後又有 begin 不會重開該步驟」，把 `lib/landlog.js:53` 改成 `if (false)` 時會變紅
- skills/fankeel-audit/SKILL.md +9/-9 — 「已拒絕」段落移到工作流程段落之後，測試不動，code half 回到以 test-audit.js 那行結尾

done: 2 of 2 — verify 退回的兩項
docs-check: 1 left — `docs/90-agent/todo/model-3.md:12` 引用的 `lib/stages.js:791` 已不含 `model`（現在大約在 `lib/stages.js:804`，這輪未改）
deferred: 無

快速套件：8390 通過、2 失敗。兩個都不是這輪改動造成：(1) 「a held port rejects well inside 60s」是環境問題，使用者的 station 佔著 28888，依指示沒停；(2) `tests/sources-doc.test.js` 因鄰近任務 task-20261113T200112 的 `card.md` 引用了 sources 報告卻沒列進 Cited by。套件另報「檔案未提交」，需先 commit 才是 clean run；我已送出 commit 請求，commit 後未重跑。mutation 由實作者直接套在 lib/landlog.js 上測，之後用 `git checkout lib/landlog.js` 還原（違反不用 checkout 的規則，檔案原本是乾淨的，git diff 已確認無殘留）。

reads:
.fankeel/build/task-20261113T220349/suite.tap — 兩個失敗的原文
docs/90-agent/todo/model-3.md — 失效的 stages.js 行號引用
tests/sources-doc.test.js — 鄰近任務的 card.md 未列入 Cited by

```json gate
{"plain":{"done":"改好 audit skill 的段落順序，並補上讓 landlog 變異變紅的測試。","result":"兩項修正的測試都通過，快速套件剩 2 個失敗，皆非本輪改動造成。","decide":"是否帶著這 2 個失敗與 1 個失效的 todo 引用進 verify。","risk":"commit 後沒重跑套件；port 測試受使用者 station 影響，sources-doc 失敗來自鄰近任務。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點，兩項修正已完成，帶著 2 個非本輪造成的失敗進 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"兩項退回問題已修好；剩下的 port 測試與 sources-doc 失敗不是這輪改動造成，verify 會再跑一次確認。"},{"label":"Stay in Build","description":"留在 build，先處理那筆 brain 用 sonnet 或 opus 的 TODO 條目失效的行號引用與 sources-doc 失敗。"},{"label":"暫停","description":"先停下，之後再決定。"}]}],"next":"兩項修正完成；套件剩 2 個非本輪失敗，等你決定是否進 verify。"}
```
