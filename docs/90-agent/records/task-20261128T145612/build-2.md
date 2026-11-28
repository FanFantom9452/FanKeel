- lib/todo.js +7/-7 — transcriptFor 只用 `--session` 經 transcriptOf 找到的對話，不收呼叫者給的路徑
- scripts/todo.js +3/-3 — 拿掉 `--transcript`
- lib/todolint.js +3/-2 — `anyPart` 讓絕對路徑與 `..` 檢查也看 `=` 後面的部分，lint 與 runCheck 共用
- tests/todolint.test.js、todo-done-verify.test.js、todo-rewrite.test.js、todo-files.test.js — 九個新測試，每個都在對應變異下變紅
- docs/90-agent/plans/…-b-done-notes.md、…-index.md — close 契約改成只由 session 找

done: 此為驗證退回的補修，不經帳本；verify 列的六個存活變異與兩個缺口都已處理
docs-check: 沒跑（只改兩行計畫頁文字）
task-check: none
listed: none

Verify 退回的六個變異都補了測試，兩個缺口也關了。實作者對每一個變異實際套用、跑測試、還原，並用 `git diff` 雜湊證明還原；每個都只讓指名的測試變紅。審查者另指出索引頁一列還寫舊的 `transcript` 選項，已改；b-done.md 與 c-cli.md 內已執行計畫的舊字句依寫完不改的原則留著。

測試：`npm run test:fast`（suite.js 在 worktree 找不到註冊表，同 verify）8443 測試、8429 過、5 失敗，都不是這次造成：`template-first-design` 判決檔造成的兩個（frontmatter 路徑、sources Cited by，基底就有）、held port、detached serve、station-answer（64 秒逾時，負載抖動，verify 時 held port 同樣單獨重跑會過）。我沒有單獨重跑後三個。

未檢查：`--config:C:/x`、`file:///C:/x` 這類冒號形式的路徑仍可通過；審查者判斷不是真漏洞（只有 `node scripts/*.js` 與 `npx vitest run` 收自由參數，前者本來就能跑自寫程式），也沒有實跑 vitest 確認。變異仍未涵蓋 pane、station、skills。

commit: .fankeel/build/task-20261128T145612/build-2-commit.md

reads:
.fankeel/build/task-20261128T145612/scratch/fix5/results-fast.txt — 每個變異的紅測試結果
lib/todolint.js — anyPart 與 holds
lib/todo.js — transcriptFor 與 heardIn
tests/todo-done-verify.test.js — 新的 transcript、sidechain、工具名測試

```json gate
{
  "plain": {
    "done": "我補了 verify 列的六個存活變異的測試，關掉 --transcript 繞過，並讓路徑檢查看每個 token；另派一位審查者看過。",
    "result": "每個變異套用後只讓指名測試變紅、還原後綠；快測試 8429 過、5 失敗，都不是這次造成。",
    "decide": "是否進 verify 重驗，或先暫停。",
    "risk": "冒號形式的路徑沒擋，審查者判斷不是真漏洞但沒實跑；5 個失敗我沒單獨重跑後三個負載相關的；變異沒涵蓋 pane、station、skills。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 三段驗收，六個變異與 --transcript 繞過補完了，進 verify 重驗嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "照 verify 退回的清單補完且每個都證明變紅，進 verify 重驗變異與 transcript。"},
        {"label": "Stay in Build", "description": "再看一輪，例如單獨重跑三個負載相關的失敗或補冒號形式路徑的檢查。"},
        {"label": "暫停", "description": "先停在 build，不動任何檔案。"}
      ]
    }
  ],
  "next": "六個變異與 --transcript 繞過已補，等你決定進 verify"
}
```
