# Verify — 入口避讓

結論：功能照設計運作，但對抗審查打掉兩列；其中一列是真的小漏洞（`start --todo` 在 `--claude-dir` 與環境變數不同時，判斷可能和 orient 不一致），建議帶著它進 land 前先決定是否回 build。

```
$ npm run test:fast   （worktree 內；suite.js --fast 因 worktree 找不到 session entry 無法記錄）
ℹ tests 7951 / ℹ pass 7940 / ℹ fail 2
✖ a held port rejects well inside 60s and names EADDRINUSE
✖ every docs/ page that cites a sources.md report ... @docs
```

```
$ node --test tests/todoholders.test.js tests/orient-todo-holders.test.js tests/task-todo-holders.test.js tests/orient-todo.test.js tests/task-todo.test.js tests/sources-doc.test.js
ℹ tests 49 / ℹ pass 48 / ℹ fail 1   （紅的是 sources-doc）
```

```
$ （main 上）node --test tests/sources-doc.test.js
ℹ fail 1  cites-but-not-listed: docs/90-agent/records/task-20261126T085711/card.md
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: ... （10 條，全在 docs/03-decisions 與 docs/90-agent/todo，不在本次改動的檔案內）
```

- build 的歸因（sources-doc 紅是別的任務漏列 card.md）— held：main 上同樣紅，同一條訊息。
- 另一條紅「held port … EADDRINUSE」— 與本次改動無關（連接埠測試，32 秒逾時），未在 main 重跑，這點沒查證。
- orient 標記、`start --todo` 拒絕、`--force` 放行 — held（todoholders 等新測試全過）。
- `start --todo` 與 orient 判斷一致 — did not hold：scripts/task.js:680 用 `live.liveConfigDir()`，而 cmdStart 其他地方用 `claudeDir(opts)`（task.js:119，吃 `--claude-dir`）；兩者不同且 entry 無 configDir 時，會量錯目錄、不拒絕 orient 標「在做」的 id。→ build，修法：傳 `claudeDir(opts)`。
- 「拒絕不開 worktree」的測試 — did not hold：tests/task-todo-holders.test.js:63 沒有正向對照，若拒絕被移到 openWorktree 之後，此測試在該 fixture 仍可能通過。→ build，補一個 `--force` 會建 `.fankeel/worktrees` 的斷言。
- docs: none（docs-check 的 10 條 bare-code 都在本次沒動的頁面；reference 頁的行號 build 已跟著改）
- fixed here: none，沒有 verify-commit.md
- adversary: 1 位 fankeel-reviewer（檔案指定的模型），讀 design.md、build.md、四個程式檔與三個測試；兩列如上 → build；Security lens 0 findings。它沒跑 tests/stage-registry.test.js 與完整 suite（完整 fast suite 我已跑）。設計寫的 readLive+isLive+presumedGone 與實作的 runningIds 結果相同，不算缺陷。沒有第二位 confirmer 與 mutator 被派出。

沒查證：suite.js --fast 的紀錄沒寫（worktree 沒有 session entry），所以 land 的 `suite.js --check` 可能要在 main 重跑；render 與 mockup-match 不適用（無畫面）。

reads:
scripts/task.js — 約 :680 的 todoHolders 呼叫與 :119 claudeDir
tests/task-todo-holders.test.js — :63 缺正向對照的測試
lib/todoholders.js — 共用判斷

```json gate
{
  "plain": {
    "done": "我跑了 worktree 內的完整 fast suite、docs-check，並派一位 adversary 審查 todoholders 這次的範圍。",
    "result": "7951 個測試過 7940、紅 2；一條是別任務漏列 card.md（main 也紅），一條是連接埠逾時測試，都不在本次改動內。",
    "decide": "你要決定直接進 land，還是先回 build 修 adversary 打掉的兩列。",
    "risk": "task.js:680 在 --claude-dir 與環境變數不同時，start 可能不拒絕 orient 標在做的 id；拒絕不開 worktree 的測試缺正向對照；連接埠測試沒在 main 重跑。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 入口避讓驗完，兩列被打掉，進 land 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；兩列都是邊角（--claude-dir 與環境變數不同、測試缺對照），主要路徑已測過，可當 TODO 留下。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 把 task.js:680 改成 claudeDir(opts)，並補 --force 會開 worktree 的對照斷言，再回 verify。"
        },
        {
          "label": "暫停 Verify",
          "description": "什麼都不動；next 設成：回來從 verify gate 決定進 land 或回 build。"
        }
      ]
    }
  ],
  "next": "回來從 verify gate 決定進 land 或回 build 修兩列。"
}
```
