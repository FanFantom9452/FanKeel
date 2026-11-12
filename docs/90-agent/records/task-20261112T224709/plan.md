docs/90-agent/plans/2026-11-13-todo-patrol-three.md — 3 tasks（已提交 776a8f506）

1. bench 停止訊息搬進 `callStop` 並補測試 — lib/benchcap.js, scripts/bench.js, tests/benchcap-callstop.test.js
2. worktree land 順序與使用者地圖對齊實際 — skills/fankeel-land/SKILL.md, docs/01-guide/development.md, docs/02-architecture/users.md, tests/worktree-land-order.test.js
3. render.js 的 `key` 步驟與鑽入的兩格 — lib/act.js, scripts/render.js, .fankeel/render.json, tests/render-act-key.test.js, tests/render-drill-cells.test.js

constraints: 10 lines, from map.md, CONTRIBUTING.md 與 package.json
lint: fankeel ledger — lint: clean
reviewer: 4 gaps, fixed（一個 fankeel-reviewer，sonnet）

對照 worktree land 的結果是：605f7e5a 的 session 在使用者照收工清單合併之前就結束了，而 `task.js land` 不接受已結束的紀錄（scripts/task.js:1760），所以它的紀錄沒有 `land`。另外兩次 worktree land 都先把 main 合進 `fk/<id8>`，文件沒寫這一步。Task 2 把這兩點寫進 land skill 與 development.md。TODO 條目的關閉、改蓋日期和 phone-qr-1 的搬移留到 land 一起做，因為 `todo.js done` 需要修正 commit 的 sha。reviewer 抓到的主要問題是「回上層」鈕在路線層也帶 `data-dg-go="top"`，所以選擇器已改成 `.dg-crumb[data-dg-go="top"]`。三個 task 檔案互不重疊，可以同時派出（3 個 implementer，sonnet）。intends 沒有撞到鄰居。

reads:
docs/90-agent/plans/2026-11-13-todo-patrol-three.md — 三個 task 的完整步驟與程式
lib/benchcap.js — Task 1 要加 callStop 的地方
lib/act.js — Task 3 的步驟解析
scripts/render.js — Task 3 的 press 與步驟迴圈（67、431、500 行）
.fankeel/render.json — Task 3 新格插在 docs-flow 之後
skills/fankeel-land/SKILL.md — Task 2 第 400 行的插入點

```json gate
{
  "plain": {
    "done": "我寫好了 TODO 盤點的 plan，共三個 task，lint 乾淨，一個 reviewer 找到的四處問題我都改掉了。",
    "result": "三個 task 是 bench 停止訊息測試、worktree land 文件與使用者地圖、讓真瀏覽器能按 Esc 驗鑽入；三個 task 的檔案互不重疊，可以同時做。",
    "decide": "你要決定的是：要不要照這份 plan 進 build。",
    "risk": "鑽入那兩格要到 verify 的真 Chrome 才知道拍不拍得到；殘留的兩個 worktree 目錄是誰建的還沒查，land 會開 TODO 追。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份三個 task 的 plan 進 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 plan 並開始 build，之後每站自動選 Recommended。三個 task 同時派 3 個 sonnet implementer，TODO 條目在 land 收尾。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准 plan 並開始 build，但之後每一站的 gate 仍停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改內容，例如把殘留 worktree 目錄的調查也排成一個 task，或拿掉鑽入那兩格。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，plan 已提交，不動其他檔案；下次從 build 接著做。"
        }
      ]
    }
  ],
  "next": "TODO 全表盤點：照 docs/90-agent/plans/2026-11-13-todo-patrol-three.md 進 build，三個 task 同時派"
}
```
