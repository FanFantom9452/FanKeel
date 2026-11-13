- lib/browsers.js +6/-2 — `owners` 在上層程序都已結束時回 `[]`，不再呼叫 `fail`（win32 空輸出、ps 狀態 1 且無 stderr）；匯出 `owners` 供測試
- tests/browsers.test.js +8/-0 — 新增 `all parents already exited`，把 `fail` 加回去就變紅
- docs/90-agent/judgements/2026-11-13-playwright-alternatives.md/.html、docs/README.md — 補進版本庫（設計的 source 指向它）
- docs/90-agent/plans/2026-11-14-browser-recorder-design.md +1/-1 — `source:` 改成 code span：提交判決檔後路徑變得可解析，裸路徑反而讓 tests/source.test.js 紅，加反引號後 docs-check 會盯它
- docs/01-guide/profile.md、docs/90-agent/reference/station.md、docs/90-agent/reference/subagents.md — 11 條移動的行號引用已更新

done: 本次回頭修的 3 項都完成（無 plan，無 ledger）
docs-check: 11 條由 docs-moved 或手改修好，剩 1 條 docs/90-agent/todo/model-3.md:12 的 `lib/stages.js:791`，與本任務無關
deferred: 無

fast suite（aa65c435）8260 過、2 敗，兩者都不是本任務造成：
- tests/todo-check.test.js：docs/90-agent/todo/survey-7.md 引用了 report 類頁面，早於本任務，依指示不動。
- tests/source.test.js 還紅，但清單裡本任務的那一行已消失；剩下 docs/90-agent/todo/audit-13.md、docs/90-agent/todo/station-98.md 的 description 裸路徑，屬其他任務。
suite 跑完後才改 `source:` 那一行，所以那次 suite 沒涵蓋它；我另跑 tests/source.test.js 確認本任務的條目已不在失敗清單。

reads:
tests/source.test.js — 確認剩下的紅只有 audit-13、station-98
lib/browsers.js — owners 的修法與 ps 分支（ps 分支只在 win32 上讀過，沒實跑）
tests/browsers.test.js — all parents already exited 測試

```json gate
{
  "plain": {
    "done": "我修了 owners 在上層程序都已結束時誤報失敗的問題並補測試，把判決檔提交進版本庫，把設計檔的 source 路徑加上反引號，更新了 11 條移動的行號引用。",
    "result": "fast suite 8260 過、2 敗，兩個敗都不是這次造成：todo-check 的一條舊引用早於本任務，source 測試剩下的是其他任務的 todo 檔；本任務在 source 測試的那一行已消失。",
    "decide": "是否進 Verify 重新驗證，或留在 Build 先處理其他任務遺留的紅。",
    "risk": "ps 分支（非 Windows）只讀過沒跑過；suite 跑完後才改 source 那行，只用 source 測試單獨確認；另有一條與本任務無關的 TODO 頁引用已失效。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 背景瀏覽器紀錄器，三項回修已完成，進 Verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "owners 修正與測試、判決檔提交、行號引用都已落地；剩下的兩個紅測試屬於其他任務，Verify 會重跑確認。"},
        {"label": "Stay in Build", "description": "留在 Build，由使用者指定要先處理 其他任務遺留的紅測試；這些與本任務無關。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定是否進 Verify。"}
      ]
    }
  ],
  "next": "Build 回修完成，等使用者決定進 Verify 或暫停"
}
```
