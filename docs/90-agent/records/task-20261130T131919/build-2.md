tests/task-handoff-fromgate.test.js +1/-1 — 第 84 行的 SKILL.md 位元組上限由 39500 改為 40100，與 tests/skill-size.test.js 一致

done: 1 of 1 — 驗證退回的唯一紅測試已修
docs-check: 未重跑（只改測試）
task-check: none
listed: none

重跑 task-handoff-fromgate、upgrade、task-upgrade、todo-rewrite、skill-size 五個測試檔：35 個測試全過、0 失敗。因為 verify 退回時你選了 Back to Build，所以這一輪只修這個上限。我派了 1 個 sonnet implementer；提交檔為 build-2-g1-fix-commit.md，尚待控制端提交。

reads:
tests/task-handoff-fromgate.test.js — 第 84 行改動
tests/skill-size.test.js — 上限 40100 的來源

```json gate
{
  "plain": {
    "done": "我把測試裡的 SKILL.md 上限，從 39500 改成 40100。接著重跑五個相關測試檔。",
    "result": "五個測試檔共 35 個測試全過，沒有失敗。",
    "decide": "是否回到 verify 重新驗證。",
    "risk": "只重跑了這五個檔案，沒有重跑完整測試套件。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 開任務自動檢查專案升級，唯一紅測試已修好，回 verify 驗證？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "紅測試的上限已改成 40100，五個相關測試檔 35 個全過；回 verify 做最後確認。"},
        {"label": "Stay in Build", "description": "留在 build，再補跑完整測試套件後才進 verify。"},
        {"label": "暫停", "description": "先停在這裡，之後再繼續。"}
      ]
    }
  ],
  "next": "回 verify 驗證 task-handoff-fromgate 上限修正；或暫停。"
}
```
