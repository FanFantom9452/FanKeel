結論：這次改動大致成立，但 render-reviewer 的 `## Walkthrough` 沒有接進 `## Return`，所以 `stuck:` 列不影響 `disposition`。這屬於 `agents/`，要回 build 修。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 4cadf701-88f0-4031-b1ec-5d05fc243796 --fast
suite: 7773 pass, 2 fail @ 3c34da8d — workers: 31 — halved for 3 other active sessions
```

失敗的兩個是 `tests/sources-doc.test.js`（docs 頁引用 sources.md 報告要在 Cited by 列）和 `tests/todo-check.test.js`（TODO.md 是 index）。第三個「board 不能解析回 422」這次沒再紅，單獨跑 `tests/station-board-edit.test.js` 是 6 過 0 敗，是負載下的偶發。

```
$ node --test tests/sources-doc.test.js   (在 3c34da8de 的乾淨 worktree)
tests/sources-doc: 2 pass, 0 fail；tests/todo-check: 77 pass, 0 fail
```

- 三個非本次的失敗 — 成立（不是本次造成）。在 BASE 900651756 的乾淨 worktree 三個都過（scratch/base-check.txt），在含本次改動的 3c34da8de 乾淨 worktree 也都過（scratch/head-clean-check.txt）。主工作樹會紅，是因為那裡有未追蹤的 todo 與 judgements 檔，和一個未提交的 `docs/README.md` 修改。因果是由「乾淨 worktree 全過、主樹紅」推出來的，我沒有把主樹的那些檔逐一移開來證明，這一點未驗。
- 新測試會變紅 — 12 個斷言中 10 個成立。我派了 10 個 sonnet mutator，各在 worktree（先 `git checkout --detach 3c34da8de`）改一行，每次都剛好 1 個測試變紅、還原後 diff 為空：`wants to <verb>`、`ask who opens it`、`6. **Use**`、Flow 段的 `## Use`、`none`、`the ## Use block verbatim`、mockup 的 `draw nothing`、`## Walkthrough`、`stuck:`、design-guide 的 situation/verb。其中三個回報沒記下失敗測試名，只記了 11 過 1 敗（verbatim、Walkthrough、design-guide），測試名是依檔案推斷。沒改碼驗證的是第 1 個（SKILL.md 的 `## Use`，共 3 處）和第 9 個（mockup 的 `## Use`，共 2 處）：它們檢查的是裸字串，單行刪除不會變紅，所以這兩個斷言偏弱。
- `docs/01-guide/design.md` 要補 `## Use` — 成立，已補。我派 1 個 sonnet fixer 改步驟表第 1、3 列；控制端已把它提交為 1a8dcdf28，所以不需要再提交，`docs-check` 對 design.md 沒有新發現（`grep -c design.md` 為 0）。
- render-reviewer 的 `## Walkthrough` 接上 `## Return` — 沒成立。`agents/fankeel-render-reviewer.md:95-106` 定義了表格與 `stuck:` 列，但 `:108-121` 的 Return 只列 `disposition`、矩陣、最多八條 fix 與 `keep:`，沒有一處讓 `stuck:` 影響 `fix`，也沒有位置放走查表。`skills/fankeel-design/SKILL.md:277` 要求 `mockup-review.md` 有走查列且每個 `stuck:` 都有處置，而那個檔就是 Return 的存檔，所以有 `stuck:` 時仍可能回 `disposition: ship`。
- 排隊第 1 條（`none` 改成 `nothing` 的突變）重跑 — 成立。新派 1 個 sonnet mutator，在 detached 3c34da8de 的 worktree 改 `skills/fankeel-design/SKILL.md:85`：突變前 12 過 0 敗，突變後 11 過 1 敗，紅的是「design SKILL.md Flow paragraph keeps users:, none and assumed」，用 Edit 還原後 `git diff --stat` 為空。結果和先前相同，不改變 gate 的 Recommended。

- docs: none 新增（`docs-check` 剩 11 個 `moved`，都在 `hooks/guard.js` 引用與 todo 頁，和本次無關）。
- fixed here: docs/01-guide/design.md 第 93、95 列，已由 1a8dcdf28 提交，docs-check 無新增。
- adversary: 1 個 opus 前的 sonnet reviewer，推翻「Walkthrough 接上 Return」→ build；另指出兩個未突變測試只算 10/12，以及失敗成因是推論；`## Security` 與 `## Comment` 皆無發現。

沒查到的：沒重跑 full suite（只跑 fast）；沒有 `FANKEEL_BROWSER`，render 測試可能與你的機器不同；沒有在 BASE 上用主工作樹的未追蹤檔重現那兩個失敗。

reads:
agents/fankeel-render-reviewer.md — 把 `stuck:` 接進 `## Return` 的 disposition 規則（:95-121）
skills/fankeel-design/SKILL.md — 第 277 行 self-review 第六項所依賴的走查契約
tests/design-use-block.test.js — 補強第 1、9 兩個偏弱的斷言

```json gate
{
  "plain": {
    "done": "我重跑 fast suite、在乾淨 worktree 確認三個舊失敗、派 10 個 mutator 改碼驗證新測試、補了 design.md 兩列，並請 adversary 讀證據表。",
    "result": "fast suite 7773 過 2 敗，兩敗在乾淨 worktree 的 BASE 與 HEAD 都過；12 個新斷言有 10 個改碼後確實變紅。",
    "decide": "請決定回 build 補規則，還是接受現狀直接 land；補的是 `stuck:` 對 disposition 的影響。",
    "risk": "`stuck:` 沒接進 Return，所以有走查卡關時仍可能回 ship；另有 2 個斷言偏弱，兩個舊失敗的成因是推論，不是逐檔移除後驗證。"
  },
  "next": "回 build 把 stuck: 接進 render-reviewer 的 disposition 規則",
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : design 的 Use 區塊與走查，要先補 stuck: 的 disposition 規則嗎？",
      "options": [
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 修 agents/fankeel-render-reviewer.md：讓 stuck: 影響 fix、Return 有位置放走查表；順手補強第 1、9 兩個偏弱斷言。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，再補查例如把主樹的未追蹤檔移開後重跑兩個舊失敗，不改任何程式或 agents。"
        },
        {
          "label": "Go to Land",
          "description": "接受現狀直接 land：stuck: 仍不影響 disposition，走查結果只靠人讀；兩個舊失敗與本次無關。"
        },
        {
          "label": "暫停 Verify",
          "description": "停在 verify，design.md 已提交，之後從這裡接續。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
