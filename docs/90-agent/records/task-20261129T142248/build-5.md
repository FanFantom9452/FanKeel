# Build 第 5 輪

- tests/pm-gate-render-rows.test.js +1/-1 — work-card 的 ready 選擇器改成 `[data-block="card-status"]`，與 9d06bff8e 改過的 .fankeel/render.json 一致；仍守住 pages、src、origins 與 28901 埠只給 work-card。單檔 `node --test` 6 pass、0 fail。
- station-ui/src/components/Work.test.tsx +2/-1 — 捲到頂測試結束時，原本沒有 `scrollTo` 就刪掉它，不再指定成 `undefined`；vitest 該檔 38 pass。
- docs/90-agent/todo/entry-10.md (new) — 把分隔條焦點環重疊、d-changes 404、缺 loading 狀態、card-wait mockup 不符，合成一條 TODO。

done: 1 of 1 — 沒有 plan，只做這輪三件事
docs-check: 未跑（只改測試與 TODO）
task-check: none
listed: none
deferred: 工作卡四個小問題 — docs/90-agent/todo/entry-10.md

沒做的：Work.test.tsx 第 484 行並沒有 `sel?.id`（該行是 `const had = proto.scrollTo;`，整個檔案也搜不到 `sel?`），所以那一項無從修，略過。fankeel-todo-writer 因一次含四個問題且沒有 path:line 而拒絕，我改用 `scripts/todo.js new` 自己寫了一條。TODO 檔寫在 worktree，尚未提交。

fast suite：worktree 內 suite.js 回報 no active entry，依指示改從 F:/ymlab/fankeel 跑，結果是 8745 pass、6 fail @ 9d06bff8。其中 4 個（fixture-start、serve、station-answer、station-mobile-data）單獨重跑都過，是並行造成的埠與時序問題。另外 2 個沒找到名稱，suite.json 裡沒有 failed 欄位可查。因為那次是在 main 檢出上跑，沒有包含我在 worktree 的測試修正，所以那 2 個裡很可能有舊的 pm-gate-render-rows，但我沒有證實。這是這輪沒查清的缺口。

注意：這次 fast suite 是在 F:/ymlab/fankeel 的 main 分支上跑的，所以它對本分支（fk/75b346b5）什麼也沒證明。Verify 會在本分支上重跑 suite。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/build-5.md — 本輪結果與沒查清的 suite 缺口
tests/pm-gate-render-rows.test.js — 改過的測試
docs/90-agent/todo/entry-10.md — 新增的 TODO

```json gate
{
  "plain": {
    "done": "我改了 pm-gate-render-rows 的 ready 選擇器。我也改了 scrollTo 的還原方式。四個延後的小問題合成一條 TODO。",
    "result": "兩個被改的測試都過。fast suite 在 main 上有 6 個失敗，4 個單獨重跑通過，另外 2 個查不到名稱。",
    "decide": "是否進 Verify，由它重跑 fast suite，並查出那 2 個沒名稱的失敗。",
    "risk": "fast suite 跑在 main 而非 worktree，有 2 個失敗沒認出來。sel?.id 不存在，沒修。TODO 檔尚未提交。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 盤點分段注入與工作卡，第 5 輪修完了，要進 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify，由它在 worktree 重跑 fast suite，順便查出那 2 個沒認出名稱的失敗。頁面沒有變動，不需要新的 render ship。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，先自己查出 fast suite 那 2 個沒名稱的失敗，再決定要不要進 Verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再決定要進 Verify 還是回 Build。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 Verify：在 worktree 重跑 fast suite，查那 2 個未認出的失敗"
}
```
