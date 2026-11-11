- lib/reap.js、scripts/land.js、相關測試（b0acc1f5b）— `clean` 列舉失敗會說出來；worktree 目錄已消失時仍關閉殘留程序
- tests/fixtures/idle-arg.js (new) — `idleMinutes(argv)`，`--idle` 壞值回退 10
- tests/fixtures/focus-station.js、mobile-station.js、tests/fixture-station-idle.test.js — 改用它；兩個 3 秒的 `abc` 測試換成單元測試（ce03ba764）

done: 修補輪兩個 commit（fab12be7c..ce03ba764）；快速套件 7591 過 0 敗 @ ce03ba76
docs-check: 本次改動的檔案沒有 finding（其餘為舊有）

審查者（一次，唯讀）指出：`--idle abc` 測試在還原修正後仍綠，已用單元測試取代，這是上一輪 verify 第 3 項的真正收尾。第二點：修補輪的程式行不在計畫任務內，只對應 verify 第 1、3、5 項，commit 訊息已寫明。

Ruling: 祖先程序（verify 第 2 項）不處理，因為 `processes` 無 ppid 欄位、land.js 的祖先 argv 不含 worktree 路徑；代價是假設情境下祖先會被一併關閉。

沒檢查到：`idleMinutes` 單元測試的變異（還原回退）我沒有實跑；被 SIGKILL 的程序在 Windows 是否讓 `git worktree remove` 失敗仍未測。

reads:
scripts/land.js — clean/locate 的新行為
lib/reap.js — processes 的 fail 回呼
tests/fixtures/idle-arg.js — 新的 idle 解析
tests/fixture-station-idle.test.js — 單元測試

```json gate
{
  "plain": {
    "done": "補上 verify 指出的缺口：列舉失敗會提示、worktree 消失仍關程序、`--idle` 壞值回退改成可單元測試、清理移進 try；快速套件重跑。",
    "result": "快速套件 7591 過 0 敗，審查者指出的假綠測試已換成會變紅的單元測試。",
    "decide": "是否進入 verify 重新驗證。",
    "risk": "idle 單元測試的變異沒有實跑；祖先程序以裁決略過；SIGKILL 後 worktree 是否能移除在 Windows 未測。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : land 收尾自動關閉殘留，修補完成，進入 verify？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "快速套件全綠，verify 提出的缺口都已處理或記為裁決。"},
        {"label": "Stay in Build", "description": "先不進入 verify，留在 build 再補（例如實跑 idleMinutes 的變異）。"},
        {"label": "暫停", "description": "先停在這裡，不進入下一階段。"}
      ]
    }
  ],
  "next": "Build 補完 verify 的缺口，快速套件全綠，建議進入 Verify。"
}
```
