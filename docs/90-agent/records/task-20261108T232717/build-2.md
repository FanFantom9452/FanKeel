- tests/design-traits-saas.test.js +2/-2 — 暫存目錄改由 tests/tmp.js 的 helper 取得，不再直接呼叫 `fs.mkdtempSync`，並移除隨之不用的 `os` 引入。

done: 3 of 3 — ledger；本輪只修 verify 退回的這一個測試。
`node --test tests/tmp.test.js tests/design-traits-saas.test.js`：7 項全過。
快速套件（`suite.js --fast`，@ef4b30ce）：7188 通過、12 失敗，全部屬其他 session 未追蹤的工作，依指示未處理：
- scripts/quota.js 相關：「the calibration is gone: no perWeek, spentBetween or calibrate, and no scripts/quota.js」
- tests/sources-doc.test.js：「every docs/ page that cites a sources.md report is in that row's Cited by」
- tests/station-live-head.test.js、station-live-maybe.test.js、station-waiting.test.js：其餘 10 項（`#/live` 開頭、執行中 lane、maybe-stopped 卡片、capsule 連結等）
docs-check: 本輪只改一個測試檔，未執行。
commit：已寫 build-2-g1-commit.md（一個區塊），由 controller 提交。

reads:
tests/design-traits-saas.test.js — 本輪唯一改動
.fankeel/build/task-20261108T232717/verify.md — 先前的驗證結論

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : saas 設計規則，測試已改用 tmp helper，要進入驗證嗎？","options":[{"label":"Go to Verify (Recommended)","description":"兩個相關測試已過；快速套件剩 12 項失敗，全屬其他 session 的未追蹤工作，不是本任務造成。"},{"label":"Stay in Build","description":"留在 build 再處理其他事；目前沒有未完成的本任務工作。"},{"label":"暫停","description":"先停在這裡，之後再接續；那 12 項失敗仍留給其他 session。"}]}],"next":"驗證 saas 設計規則；12 項失敗屬其他 session 的未追蹤工作。"}
```
