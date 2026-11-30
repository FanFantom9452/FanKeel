# Build 第二輪（verify 退回修正）

- scripts/task.js +5/-5 — packQuietly 移到 cmdTask 說明註解之前，註解回到 cmdTask 上方
- hooks/leave.js +2/-1 — 檔頭註解改為也提到自動打包
- lib/autopack.js +2 — spawn 前寫一行 `start`，子行程被殺也留得下痕跡
- tests/autopack.test.js +9 — 新增一個測試：start 行出現且早於 ok/skip/fail 結果行

這一輪派了 1 個 sonnet implementer。它跑 `tests/autopack.test.js` 與 `tests/record-bundle.test.js` 共 23 項全過，我再跑 autopack 測試 10 項全過。新測試在移除 start 寫入時轉紅（`count(root,'start')` 變 0），在 start 寫在結果之後時也轉紅。

done: 修完 verify 退回的 3 項
docs-check: 未跑（只改註解、log 與測試，無頁面）
task-check: none
listed: none

未檢查：整套 fast suite 未在此輪重跑（worktree 內 suite.js 需 `--root F:/ymlab/fankeel`），建議 verify 或 land 時跑。

reads:
lib/autopack.js — start 行位置
tests/autopack.test.js — 新測試

```json gate
{
  "plain": {
    "done": "修了 verify 指出的三處：cmdTask 註解歸位、leave.js 檔頭改寫、autopack 子行程被殺時也會留下 start 記錄，並補了一個測試。",
    "result": "autopack 與 record-bundle 測試共 23 項全過，新測試在移除 start 行或順序錯時會轉紅。",
    "decide": "要回 Verify 再驗一次，還是留在 Build 補跑整套 fast suite。",
    "risk": "整套 fast suite 這一輪沒重跑，因為只改註解、log 與一個測試；docs-check 也未跑。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 三處修正已完成，進驗證嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "修正都在，相關測試全過；驗證會重跑整套測試。"},
        {"label": "Stay in Build", "description": "留在 Build，先自己補跑 fast suite 再決定。"},
        {"label": "暫停", "description": "先停在這裡，之後再接手。"}
      ]
    }
  ],
  "next": "Build 第二輪完成，等你決定進 Verify。"
}
```
