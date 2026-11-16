# verify 第二輪：鄰座等待與通知（fk/930c6db1，84dda542f..1a49d76a4）

結論：可以進 land。第一輪的 5 個缺陷都已消失，fast suite 只剩 3 個紅，3 個都是 base 上就紅的既有項目；4 個 mutation 全部被測試殺掉。

```
$ node suite.js --root F:/ymlab/fankeel --session 930c6db1-... --fast
suite: 8840 pass, 3 fail @ 1a49d76a
$ grep '^not ok' suite.tap
not ok 2755 - clean removes the task's scratch directory and keeps its reports   (land.test.js，base 已紅)
not ok 5061 - every docs/ page that cites a sources.md report is in that row's Cited by  (sources-doc，既有)
not ok 8274 - this project's own TODO.md is an index   (todo-check，既有)
$ node --test tests/serve.test.js
ℹ pass 15 / ℹ fail 0
$ docs-check --root <worktree>
只剩 docs/03-decisions/2026-10-02-worktree-habit.md:21-22 的 bare-code（早於本次）
```

- 兩個釘位置與日期的測試（todo-gap-wording-b、worktree-land-order）— held：suite 已不在紅單裡。
- 手機列表 `waiting` 欄位撞名 — held：欄位已改為 `waitFor`（lib/station.js:496-520），suite 的手機測試全綠；沒有另外在瀏覽器實測送出鈕。
- wait.js 結束後 stop hook 重複擋 — held：scripts/wait.js:226 清掉 `next`，tests/stop-neighbour.test.js 有「擋一次、wait.js 跑完後不再擋、新 `next` 仍擋」三個測試。
- `neighbourIn` 沉默錯誤 — held（程式碼層）：hooks/stop.js 與 scripts/task.js 現在印出一行；這兩行仍沒有測試。
- station render — held：build-fix-render.md 的 render reviewer 回 `disposition: ship`；long、no-why、gone 三個狀態沒有實拍，只有單元測試；44x44 目標過小的 a11y 項目未對照 base。我沒有自己重跑 render。
- serve.test.js 只在負載下紅 — held：單獨跑 15 過 0 紅。
- mutation 4 次套用 / 4 次殺掉 / 0 存活（mutator，sonnet 4 位，在 worktree 內依序兩批、無隔離，因為隔離的複本取自主 checkout 的 HEAD，不含本分支；每次都以 git diff --stat 確認還原）：
  - lib/registry.js:1282 把 `w.host` 判斷改成 `false`：tests/neighbour-notify.test.js 3 個中 2 個紅。
  - scripts/wait.js:215 刪掉設定 `waitingFor` 的敘述：同檔 3 個中 1 個紅。
  - scripts/wait.js:226 刪掉清 `next` 的敘述：tests/stop-neighbour.test.js 6 個中 1 個紅。
  - hooks/stop.js:100 把 `stop_hook_active !== true` 改成 `true`：同檔 6 個中 2 個紅。
- docs: none 新增；docs-check 殘留為舊頁。
- fixed here: none（沒有 commit 檔）。
- adversary: 這一輪沒有派對抗審查。因為這輪只有修正，我改以 4 個 mutation 加完整重跑 suite 作為證據；對抗審查沒有做，這是我的省略。
- SendMessage 實際送到別的頂層 session：未驗證。這個 stage 沒有 SendMessage 工具，只有測試證明 notify 行會印出 `to=<host>`。land 時由有該工具的主控試一次，失敗時 skill 已寫退回 `mcp__ccd_session_mgmt__send_message`。

未能檢查：SendMessage 實送、沒有測試的兩行錯誤輸出、未實拍的三個 station 狀態、對抗審查。

reads:
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/scripts/wait.js — 清 `next` 的邏輯（:215-227）
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/tests/stop-neighbour.test.js — 擋一次與不再擋的測試
F:/ymlab/fankeel/.fankeel/build/task-20261116T002344/suite.tap — 三個既有紅的原始輸出

```json gate
{
  "plain": {
    "done": "我重跑了 fast suite、單獨跑了 serve.test.js、跑了 docs-check，並派了 4 個 mutator 套用 mutation。",
    "result": "suite 8840 過、3 紅，3 紅在 base 就紅；4 個 mutation 全被殺；第一輪的 5 個缺陷都消失。",
    "decide": "要進 land，還是先補對抗審查或兩行錯誤輸出的測試。",
    "risk": "SendMessage 實送沒驗；這一輪沒派對抗審查；兩處新錯誤輸出沒測試；三個 station 狀態只靠單元測試。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 鄰座等待與通知，修正輪驗過了，要進 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "suite 只剩 3 個 base 既有紅，4 個 mutation 全被殺；land 時由主控試一次 SendMessage。"},
        {"label": "Stay in Verify", "description": "留在 verify，補派一位對抗審查，或補 a11y 與 base 的對照。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定要進 land 還是補查。"}
      ]
    }
  ],
  "next": "verify 第二輪過：suite 只剩 3 個既有紅，建議進 land"
}
```
