- hooks/gate.js +8/-3 — 貼上四行 plain 的複本也算原稿；Back to 的 gate 也先修 header 與大小寫
- tests/gate-mend.test.js (new) — 三個走真 hook 的測試
- docs/90-agent/todo/gate-first-try-rate.md +1 — 首次通過率的量測偏差

done: 修補輪完成，快速套件 8170 過、2 失敗（見下），scratch/e2e.js 全部 PASS。
docs-check: 只剩既有的 todo 頁舊引用（render-gate.md、model-3.md），與本次無關，未動。
失敗一：`a held port rejects well inside 60s` 在全套件並行時逾時，單獨重跑 tests/fixture-start.test.js 即過，是負載造成。
失敗二：tests/sources-doc.test.js 報 `TODO-PATROL-261113-2` 被 docs/90-agent/records/task-20261112T224709/card.md 引用卻沒列在 sources.md 的 Cited by。那份 card 是鄰居任務的紀錄，本次沒碰；我沒有改 sources.md，留給你決定。
未查：全套件是我直接用 node --test 在 worktree 跑，suite.js 找不到這個 session 的紀錄；版本未在 worktree 升（依指示）。

reads:
hooks/gate.js — 修補輪改的地方
tests/gate-mend.test.js — 新增的三個測試
docs/90-agent/reference/sources.md — 失敗二要補的 Cited by 列

```json gate
{
  "plain": {
    "done": "修補輪已完成：複本貼了 plain 四行也算原稿，Back to 的 gate 也先修 header 與大小寫，並加了三個走真 hook 的測試。",
    "result": "快速套件 8170 過、2 失敗；e2e 腳本全部通過。",
    "decide": "要不要接受兩個與本次無關的失敗進 Verify，還是先補 sources.md 的 Cited by。",
    "risk": "port 逾時測試是並行負載造成，單獨即過；sources-doc 失敗來自鄰居任務的 card.md，未處理。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : gate 一次寫對，修補輪完成，是否進入 Verify？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "修補與測試都到位，e2e 全過；剩下的兩個失敗一個是負載造成、一個是鄰居 card.md 的登記，Verify 會再跑一次。"},
        {"label": "Stay in Build", "description": "先在這裡補 sources.md 的 Cited by 列，讓 sources-doc 測試轉綠，再進 Verify。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定要不要處理兩個失敗。"}
      ]
    }
  ],
  "next": "修補輪完成；進 Verify，或先補 sources.md 的 Cited by。"
}
```
