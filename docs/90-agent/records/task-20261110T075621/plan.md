# plan — TODO 全表盤點

docs/90-agent/plans/2026-11-10-patrol-6.md — 3 tasks

1. 預答開始時把 preanswer.rules 凍結進 registry，守門只讀快照 — lib/registry.js, scripts/task.js, hooks/guard.js, tests/guard-rules-snapshot.test.js
2. 提到 profile.json 的 git commit 不再被硬停 — lib/guard.js, tests/guard-rules-commit.test.js
3. 週報複製按鈕 44px、主題按鈕間距 8px（599px 以下）— assets/station/station.css, assets/station/weekly-page.css, .fankeel/render.json, tests/station-weekly-tap.test.js

constraints: 8 lines, from map.md, CLAUDE.md, package.json and the pinned tests
lint: fankeel ledger — lint: clean
reviewer: 6 gaps, fixed — test 5 needs --claude-dir; .themebtn was already 44px (only spacing and the copy button change); render + a11y moved to verify by name; guard-15 completion read as "the bypass's effect is stopped"; Blocked restamp named as build's patrol step; step 2 fail list corrected
intends: none

```json gate
{
  "plain": {
    "done": "我寫了 3 個 task 的 plan，lint 是 clean，再派一個 reviewer 審過，它找到的 6 個問題都已修進 plan。",
    "result": "預答改規則那條改成在預答開始時把規則存一份快照，守門只看快照，所以 profile 被怎麼改都放寬不了硬停；commit 訊息提到 profile.json 不再被擋；週報的複製按鈕在手機上變 44px 高，主題按鈕和語言切換多隔 4px。",
    "decide": "要不要照這份 plan 開始 build；其中「各類繞過各有一個測試會被擋」我讀成「繞過的效果被擋」，因為快照做法不攔那道寫入指令本身。",
    "risk": "直接改 .fankeel/sessions 裡的紀錄檔仍能改掉快照，這輪不補，verify 時記成新的 TODO；週報頁的真頁截圖要等 verify 開著 station 才拍得到。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份 3 個 task 的 plan 開工？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "核准 plan 並開始 build：規則快照、commit 誤擋、週報按鈕三個 task，並接受「繞過的效果被擋」算數；Blocked 七條在 build 重蓋章。"
        },
        {
          "label": "Stay in Plan",
          "description": "還開著的決定是 guard-15 的完成條件：要我改回逐一攔下每種寫入指令的字串比對，就留在 plan 重寫 Task 1。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；next 設為「plan 已寫好待核准：docs/90-agent/plans/2026-11-10-patrol-6.md」。"
        }
      ]
    }
  ],
  "next": "照 plan 開始 build，三個 task 一組派出。"
}
```
