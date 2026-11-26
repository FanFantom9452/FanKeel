# Build — 入口避讓

- lib/todoholders.js (new) — 共用 `todoHolders`：live 鄰居或交棒的 entry 才算拿著，量不到一律當沒人拿，空 configDir 不掃相對路徑
- scripts/orient.js +50/-10 — 被拿的 Ready 標 `在做 <id8>`／`交棒 <id8>`，被拿的 Needs a decision 不 offer，patrol／start 行只算沒人拿的
- scripts/task.js +18 — `start --todo` 在 openWorktree 之前一行列完被拿的 id 並拒絕，`--force` 放行
- lib/stages.js、skills/fankeel/SKILL.md、docs/90-agent/reference/registry.md、documents.md、profile-keys.md — 規則、拒絕、race 與行號跟著改
- tests/todoholders.test.js、orient-todo-holders.test.js、task-todo-holders.test.js (new) — 共 24 左右個新案例；設計寫的 orient-todo.test.js 與 task-todo.test.js 已存在，所以新檔改名加 -holders

done: 8 of 8 — 設計檔案表的每一列都做完並各審過一輪（3 個 reviewer，7 條 finding，一輪修完；第二位 reviewer 未再跑，我自己核對過所有引用）
docs-check: 2 fixed and 7 left（4 條 base 就壞，3 條目標不在本次改動內）
task-check: none（suite.js --task 需要 plan，這次沒有 plan）
listed: none

沒查證的事：
- 沒有跑完整 fast suite：`suite.js --fast` 在 worktree 找不到 session entry。我改跑 161 個相關測試，160 通過；tests/sources-doc.test.js 紅，原因是另一個任務的 card.md（task-20261126T085711）在 base 就沒列進去，不是這次改的。
- reviewer 的 mutation 沒能跑（唯讀 hook 擋了暫存檔），「red when」是讀 code 判斷的；implementer 自己跑過部分 mutation。
- lib/stages.js 的 INIT 為了 1400 字上限，把「cluster by hand, never per bullet」縮成「cluster, not per bullet」，是這次改動的連帶。
- Desktop 和 CLI 混跑時的 live 判斷、兩個 patrol 同刻 start 的 race 都沒處理，與設計一致。
- scratch 目錄裡留有 o.bak，land 清掉。

reads:
lib/todoholders.js — 共用判斷的全部規則
scripts/task.js — cmdStart 的拒絕檢查（約 :679）
scripts/orient.js — todoBlock 的標記

```json gate
{
  "plain": {
    "done": "我做完了 orient 標記、start 拒絕和共用的 todoHolders，三位 reviewer 的 7 條 finding 一輪修完。",
    "result": "orient 會把別的 live session 拿走的 TODO 標 在做 並不 offer，start --todo 撞到時一行列完並拒絕，--force 放行；相關測試 160 過 1 紅。",
    "decide": "你要決定照這個結果進 verify，還是留在 build 再處理。",
    "risk": "完整 fast suite 沒跑成；sources-doc 測試紅，原因是別的任務漏列 card.md；Desktop 和 CLI 混跑沒試過。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 入口避讓做完，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 跑完整 suite 和對抗審查；sources-doc 那條紅是另一個任務造成的，verify 會再看。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build 補完整 fast suite 或補 mutation 驗證，我做完再問。"
        },
        {
          "label": "暫停 Build",
          "description": "什麼都不動；next 設成：回來從 build gate 繼續入口避讓。"
        }
      ]
    }
  ],
  "next": "回來從 build gate 繼續入口避讓，進 verify。"
}
```
