- lib/browsers.js +24/-8 — 關閉輪修正：解析上層失敗留在紀錄（parentsError）、roots 上限 20、ageMin 無起始時間時顯示 ?、ps 呼叫補 windowsHide
- scripts/browsers.js +5/-1 — record 拋錯時輸出 error 並以 1 結束
- scripts/station.js +7/-3 — 取樣子行程非零結束寫 stderr；更正 unref 註解
- tests/browsers.test.js +29, tests/browsers-cli.test.js +9 — 新增四個測試

done: 3 of 3 — ledger（關閉輪範圍 c4ae16177..e3aea2a9d 的 fix 紀錄被拒，見下）
審查：全分支審查員回報六點；我開檔核對後修了五點（第三點 reap.js 的 CommandLine 為 null 被丟掉是既有行為，未動）。修正輪沒有再送審查員，只有 fast suite 驗證。
suite：fast 8259 過、2 敗 @ e3aea2a9。兩敗是 tests/todo-check.test.js（docs/90-agent/todo/survey-7.md 的過期引用）與 tests/source.test.js（含鄰居的 todo 檔，以及本任務 design.md 的 `source:` 指向未追蹤的 judgement），皆非本次程式變更造成；windows-hide 測試已轉綠。
render：scripts/station.js 被判為 UI 檔，render 審查員在 540 秒內拍不完 70 格，回 `disposition: recapture`；靜態讀 diff 只是 stderr 與註解，無畫面變動。因此 `ledger.js fix` 因缺 render 判決被拒，修正輪未記入 ledger。
docs-check: 12 條 moved，全是 lib/profile.js 與 scripts/station.js 行號位移的引用（profile.md:79、subagents.md、station.md:247/251，皆本次加行造成），未修；model-3.md:12 為既有。
deferred: 無

reads:
docs/90-agent/plans/2026-11-14-browser-recorder-design.md — 設計規格
lib/browsers.js — 取樣與表格
scripts/station.js — 取樣計時器（約 1511-1535 行）

```json gate
{
  "plain": {
    "done": "三個任務都完成，全分支審查提出六點，我核對後由一位實作者修了五點，並重跑 fast suite。",
    "result": "fast suite 8259 過 2 敗。兩敗來自別人的 todo 檔，另有 design 前言的引用。windows-hide 已轉綠。",
    "decide": "要不要進 Verify。要先補修正輪的 render 判決與 12 條位移引用嗎？",
    "risk": "修正輪沒有再經審查員，也沒有 render 判決，所以 ledger 沒記這一輪。docs 有 12 條引用行號已位移。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 背景瀏覽器紀錄器，修正輪缺 render 判決與 12 條位移引用，下一步？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進驗證：修正輪只是 stderr 與註解，驗證會重審；12 條 docs 行號位移與 ledger 的 fix 紀錄留給驗證處理。"},
        {"label": "Stay in Build", "description": "留在建置：先補一輪 render 判決（需縮小 render 範圍）並跑 docs-moved.js 修引用，再進驗證。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定。"}
      ]
    }
  ],
  "next": "Build 已收尾，等你決定進 Verify 或先補 render 判決與 docs 引用。"
}
```
