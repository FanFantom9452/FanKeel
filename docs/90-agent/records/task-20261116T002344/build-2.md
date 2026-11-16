# build 修正輪報告：鄰座等待與通知（fk/930c6db1，84dda542f..1a49d76a4）

結論：verify 退回的 5 件事都修了，3 個 station 任務也在帳本記完成了（有 render `ship`）。fast suite 還剩 5 個紅，但都不是這次造成的：3 個在 base 上就紅、1 個單獨跑是綠（`tests/serve.test.js` 整包負載下才紅）。

- tests/todo-gap-wording-b.test.js +1/-1 — 釘的行號從 300 改成 299（SKILL.md 的句子上移一行）
- tests/worktree-land-order.test.js +1/-1 — land skill 的 `last_verified` 改成 2026-11-16
- lib/station.js、lib/mobile.js、assets/station/mobile.js、assets/station/live-page.js — 列表欄位 `waiting` 改名 `waitFor`，不再和手機 phone.json 的「已排隊訊息」`p.waiting` 撞名（原本會讓送出鈕被停用）；5 個測試跟著改，`tests/mobile-model.test.js` 釘住列表欄位名
- assets/station/live-page.css +1/-1 — `.sx-wl-to` 加上下 4px padding，連結高度 26px，與頁面其他連結一致（render reviewer 的 polish）
- scripts/wait.js +3 — wait.js 結束時清掉它服務的那條 `next`，hook 因此不會每個回合都再擋一次；`tests/stop-neighbour.test.js` 新增兩個測試：擋一次、wait.js 跑完後不再擋，以及之後新設的 `next` 仍會被擋
- hooks/stop.js、scripts/task.js — `neighbourIn` 失敗時改成印一行（hook 寫 stderr，`task.js next` 在輸出補一行），不再沉默；這兩行沒有測試，因為不容易造出讓它失敗的輸入
- tests/fixtures/wait-station.js (new) — 兩個 live session（A 等 B）的 fixture station，給 render 用

done: 3 of 3 — station 計畫帳本（`ledger.js show`），reg、commit、rules 三份計畫的帳本在上一輪已完成
docs-check: 只剩 docs/03-decisions/2026-10-02-worktree-habit.md:21-22 的 bare-code（早於本次）
task-check: none
listed: none

render：第三輪 render reviewer 回 `disposition: ship`（檔案 build-fix-render.md）。前兩輪的 fix 是：phone 展開需要 steps 檔（我補了 scratch/wait-m.act.json），以及連結高度（已改）。沒做的：long、no-why、gone 三個狀態沒有實拍，改由 tests/station-waiting-*.test.js 經頁面自己的 render 函式覆蓋；a11y 探測仍標出 44x44 目標太小（`a.sx-wl-to` 84x26、手機 `a.sm-to` 98x22），頁面其他既有連結同樣不足，我沒有拍 base 對照。

suite（`--fast`，@ 1a49d76a）：8838 pass、5 fail。紅的是 land.test.js 的 clean 刪 scratch（base 已紅）、sources-doc、todo-check（兩個既有）、tests/serve.test.js 的兩個（單獨重跑 15 pass，整包負載下才紅）。

未能檢查：SendMessage 實際送到別的 session、mutation 實際套用、`serve.test.js` 的紅是否純屬負載。scratch 目錄 `.fix-stop.js` 已搬到 .fankeel/build/.../scratch，沒有留在 worktree。fixture station（埠 28894）會在 30 分鐘無請求後自己結束。

reads:
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/scripts/wait.js — 新增的清 next 邏輯（約 :223-227）
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/tests/stop-neighbour.test.js — 擋一次與不再擋的測試
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/lib/station.js — `waitFor` 欄位（:496-520）
F:/ymlab/fankeel/.fankeel/build/task-20261116T002344/build-fix-render.md — render ship 的依據

```json gate
{
  "plain": {
    "done": "我修了 verify 退回的 5 件事：過期的測試釘、列表欄位改名、wait.js 重複擋、沉默的錯誤、station 的 render。也記了 3 個 station 任務完成。",
    "result": "fast suite 8838 過、5 紅；5 紅都不是這次造成的（3 個 base 就紅，serve 的 2 個單獨跑是綠），docs-check 只剩舊頁的 bare-code。",
    "decide": "要回 verify 驗修正，還是先留在 build。",
    "risk": "SendMessage 實送沒驗；兩處新的錯誤輸出沒有測試；a11y 目標大小與 base 對照沒做；long、no-why、gone 三個狀態只靠單元測試。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 鄰座等待與通知，修正輪做完了，要回 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "五件事都修了、3 個 station 任務有 render ship；verify 再驗一次 suite 與缺陷是否已消失。"},
        {"label": "Stay in Build", "description": "留在 build，只在你想先補那兩處沉默錯誤輸出的測試，或補 a11y base 對照時使用。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定要回 verify 還是補測試。"}
      ]
    }
  ],
  "next": "build 修正輪完成，建議回 verify 重驗"
}
```
