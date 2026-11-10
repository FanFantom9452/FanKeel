# build — TODO 全表盤點

- lib/registry.js、scripts/task.js、hooks/guard.js、tests/guard-rules-snapshot.test.js — 預答開始時把 preanswer.rules 凍結成快照，守門先讀快照（0dff4ca5d）；另修自動離開時快照被存成空陣列（見下）
- lib/guard.js、tests/guard-rules-commit.test.js — 提到 profile.json 的 git commit 訊息不再被硬停（f4d28ba4e）
- assets/station/station.css、weekly-page.css、.fankeel/render.json、tests/station-weekly-tap.test.js — 手機寬度複製按鈕 44px、主題按鈕與通知鈕間距 8px、新增 weekly-305 截圖（d2b0e8424、25cab5db8）
- docs/01-guide/profile.md、docs/90-agent/reference/subagents.md — 補一句快照說明；修一個移動的行號引用
- docs/90-agent/todo/station-93.md (new) — 305px 標題被蓋住的新 TODO

done: 2 of 3 — ledger；Task 3 的程式與審查都完成，但 render 審查給 `quality: polish`，ledger 只收 `quality: ship`、沒有使用者裁定的通道，所以 Task 3 沒有記成 complete。使用者已裁定「記成 TODO，這條接受 polish」，裁定已用 `ledger.js ruling` 記下；verify 請把 f4d28ba..25cab5d 當成已建、已審的範圍。
suite: 7513 pass, 0 fail（`suite.js --fast`，在自動離開修正前後各跑過；修正後新增的那一個測試已另跑過 pass）。
docs-check: 1 fixed and 0 left（docs-moved 修了 subagents.md:90）。
review: 整支分支審查找到 2 條並已修：自動離開（hooks/resume.js）沒帶規則，快照被存成空陣列，使用者自己的 stop 規則會被丟掉，現在改存 null 退回讀 profile；profile.md 沒提快照。第三條（舊的預答紀錄沒有快照）plan 已接受。
未驗證：Task 2 第二個測試的突變沒有實跑（reviewer 讀程式碼預測會紅）；`-F "<引號路徑>"` 的 commit 會被放行，但那只是讀檔不是寫入；週報的真頁截圖在 28892 的工作樹 station 上做，不是 28888。
deferred: Blocked 七條重蓋章與 do-now 條目的 `todo.js done` 沒有做，留給 land 的 `record.js write` 印出的 `todo.js done`（plan 說明）；station-93 為新增 TODO；繞過快照的直接改 .fankeel/sessions 紀錄檔，plan 已說明這輪不補。

reads:
.fankeel/build/task-20261110T075621/render-3.txt — Task 3 的 render 審查原文（polish）
.fankeel/build/2026-11-10-patrol-6/progress.md — ledger 與裁定
docs/90-agent/plans/2026-11-10-patrol-6.md — plan 與 Coverage
docs/90-agent/todo/station-93.md — 新的 TODO
lib/registry.js — setPreanswer、leave、preanswerRules

```json gate
{
  "plain": {
    "done": "我建好 3 個 task：預答規則快照、commit 訊息不再被硬停、週報按鈕與間距；整支分支審查另找到自動離開存成空規則的錯，已修。",
    "result": "fast 測試 7513 全過、docs-check 清乾淨；週報按鈕的程式與審查完成，但 render 審查只給 polish，ledger 沒記 complete。",
    "decide": "要不要照使用者已裁定的「記成 TODO、polish 結案」進 verify；ledger 沒有裁定通道，所以週報按鈕在 ledger 仍顯示未完成。",
    "risk": "305px 下週報標題被工具列蓋住，已記成新 TODO「週報 305px 標題被蓋住」；profile.json 的 commit 訊息那條第二個測試，其突變沒實跑；週報真頁截圖是在工作樹 station（28892）上拍的。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，build 完成（週報按鈕以 polish 結案），進 verify？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：重跑測試與突變、用真頁截圖驗週報；週報按鈕範圍（上一輪已提交的那幾個 commit）視為已建，標題被蓋住已記成新 TODO「週報 305px 標題被蓋住」。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：要我先處理 305px 標題被蓋住（需要設計選擇），讓 render 審查給 quality: ship 再讓 ledger 記週報按鈕完成。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；next 設為「build 已完成待進 verify」。"
        }
      ]
    }
  ],
  "next": "build 已完成待進 verify：週報按鈕以 polish 結案，新 TODO 已記。"
}
```
