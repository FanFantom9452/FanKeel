- agents/fankeel-{brain,judge,reader,reviewer,verifier}.md — 一句改為「只內嵌該階段的 slice，其餘在檔案裡」
- docs/90-agent/reference/documents.md +2/-3 — survey.js 錨點改 :204、:585，補 :623，呼叫端總數改二十三（scripts 十八）

done: 7 of 7 — ledger
docs-check: 本次相關頁面已清；剩 model-3.md:12 一筆非本任務（lib/stages.js 他人改動）
deferred: 無。todo-check.test.js 一項（TODO.md is an index）自 b06a9979d 起即紅，與本任務無關，未動。

reads:
docs/90-agent/reference/documents.md — 錨點與計數
scripts/survey.js — 呼叫端 :204 :585 :623

```json gate
{"plain":{"done":"七個任務全部完成，並修了 documents.md 的行號錨點與五個 agent 檔中「context.md 全文內嵌」的錯誤句子。","result":"docs.test.js 全過；todo-check.test.js 仍有一項紅，是本任務之前就存在的。","decide":"是否進入 verify。","risk":"todo-check 的失敗早於本任務，docs-check 另有一筆提示也不是本任務造成，兩者都未處理。共用工作樹有其他 session 的變更。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : survey 漏模組分析，建置完成，進入驗證？","options":[{"label":"Go to Verify (Recommended)","description":"七個任務完成，docs.test.js 全過；剩一項先前就紅的 todo-check 測試，會在 verify 報告。"},{"label":"Stay in Build","description":"留在建置，再檢查或補改。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}],"multiSelect":false}],"next":"Build 完成，等待進入 Verify；已有兩項先前就存在的失敗待報告。"}
```
