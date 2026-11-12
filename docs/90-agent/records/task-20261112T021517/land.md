# land — 測試紅在別的 session 的檔案

- e61d8e098 補上 sources.md 的 Cited by（判決 83），sources-doc 測試轉綠。
- 全套測試：7976 pass, 3 fail @ af98370e。
  - `docs/90-agent/todo/station-95.md` 的 Watch 沒有時間標題 — TODO 大批次 session 提交（af98370e）。
  - `docs/90-agent/plans/2026-11-12-survey-module-miss-design.md` 的 `judgement:` frontmatter 沒有東西讀 — survey 漏模組 session 提交（1739f889d）。
  - `--viewport 412,700` @slow 瀏覽器測試，之前就偶發失敗。
- 這次任務的檔案沒有一個在紅燈裡。integration：已在 main，記成 direct，不 push。
- 沒驗過：沒在乾淨 checkout 重跑，因為刪除暫存 worktree 被排進收工清單。

```json gate
{
  "plain": {
    "done": "我把 sources.md 少列判決 83 的地方補上（e61d8e098），又重跑了一次全套測試。",
    "result": "7976 個通過、3 個失敗，三個都不是這次任務改的檔案：station-95.md 和 survey-module-miss 設計檔是別的 session 提交的，另一個是會偶發失敗的瀏覽器測試。",
    "decide": "測試沒全綠，land 規則要求停下，要照樣把這個任務收掉嗎？",
    "risk": "我沒在乾淨的 checkout 上重跑，因為刪除暫存 worktree 這一步被排進了收工清單。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : 主控模型評估，三個紅燈都在別的 session 的檔案，照樣收工嗎？",
      "options": [
        {
          "label": "Wrap up — 收工 (Recommended)",
          "description": "照樣寫任務紀錄、記成 direct（已在 main）、重畫 map 後收工；三個紅燈留給各自的 session 修，會寫進還剩什麼。"
        },
        {
          "label": "Stay in Land",
          "description": "留在 land，等別的 session 修好紅燈，再重跑測試。"
        },
        {
          "label": "匯出並回顧",
          "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段對話會經過一個 opus context，長對話要花數萬 token，匯出檔包含這裡說過的一切。"
        },
        {
          "label": "暫停",
          "description": "停在 land，什麼都不寫，之後從這裡接續。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
