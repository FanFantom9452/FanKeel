docs/90-agent/plans/2026-11-11-todo-patrol-4.md — 8 tasks

1. Pre-answer stop covers the session record — lib/guard.js, tests/guard-rules-session.test.js
2. No fk worktree inside a Claude Desktop worktree — scripts/task.js, tests/task-worktree.test.js
3. Weekly title keeps its row at 305px — assets/station/station.css, tests/station-header-css.test.js
4. English archive settings page does not overflow — assets/station/settings-detail.css, tests/station-settings-detail-fit.test.js
5. Re-measure knip 6.45.0 — docs/90-agent/todo/build-17.md
6. awayAnswers answers every stage on the route — lib/registry.js, docs/03-decisions/2026-11-05-away-entrance.md, tests/away-leave.test.js, tests/task-away.test.js
7. Pre-answer a Back to once per stage — hooks/gate.js, lib/registry.js, tests/gate-preanswer.test.js
8. serve test waits for its listener — tests/serve.test.js

constraints: 8 lines, from map.md, CONTRIBUTING.md, package.json
lint: fankeel ledger — lint: clean
reviewer: 1 gap, fixed (Task 6 missed tests/task-away.test.js, which asserts the old slice)
intends: none

```json gate
{
  "plain": {
    "done": "我派 8 個 reader 逐條讀程式碼，寫好 8 個任務的計畫，lint 是 clean，reviewer 找到 1 個漏列的測試檔，已補上。",
    "result": "計畫有 8 個任務：五條 do now、你裁定的兩條預答規則、一條 serve 偶發紅；每個任務都附上要改的程式碼和測試。",
    "decide": "核可這份計畫並開始 build。",
    "risk": "封存頁為何溢出、serve 為何偶發紅，我只讀程式碼推測，還沒實測；所以這兩個任務都先量再改。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 8 個任務開始 build？",
      "options": [
        {"label": "Go to Build (Recommended)", "description": "核可 2026-11-11-todo-patrol-4.md 的 8 個任務並開工：Task 4 用 sonnet high，其餘 sonnet。"},
        {"label": "Stay in Plan", "description": "沒有待決定的事；計畫有要改的地方時留在這裡改。"},
        {"label": "暫停", "description": "先不往下；next 設為「從 Plan gate 接續，計畫在 docs/90-agent/plans/2026-11-11-todo-patrol-4.md」。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "TODO 全表盤點的 Plan 已完成，等使用者核可進 Build。"
}
```
