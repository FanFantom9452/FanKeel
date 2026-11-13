# Land 報告：TODO 條目改寫

3ba22c0cd docs(todo): controller cost per model, for comparison
要求: TODO 條目看不懂，標題改成「對象｜狀態」，描述改成「現在／缺什麼／不補會怎樣」三段，讓人一看就知道缺口是什麼。
做了什麼:
  - 打開 station 的 TODO 面板，每條未完成的條目都在標題下分三行寫著現在、缺什麼、不補會怎樣。
  - 用 todo.js new 記新 TODO 時，缺三段標記或標題缺「｜」會被擋下，訊息說缺了哪一個。
  - todo-check 會對未完成條目報 no gap 與 no bar title，格式走樣當場看得到。
  - orient 的「待決定」那幾行顯示 [id] 加標題，不再截斷描述。
  - 37 條未完成的 TODO 都已照新格式重寫；另記了一條新 TODO：主控花費｜沒逐模型列出。
為什麼這樣做: 三段寫進原本那一行 description，讀的一端再拆開顯示，不加欄位、不改序列化；放棄了每段各一欄與只改規則不加檢查兩種做法。
驗過・沒驗過: 全套測試 8385 過，含 @slow；todo-check 0 error；37 條逐條對照過內文。沒驗：knip、deptry 沒安裝；docs-audit 的 137 對文件沒逐對讀。
花費: 合計 $48.01，2 小時 22 分；主 session（opus-5-5）$13.50；subagent 101 個（sonnet-5-5、opus-5-5、haiku-5-5、fable-5-2）$34.51。
還剩什麼: merge 回 main、main 上升版與 plugin update，因為交棒而排進收工清單；另有 10 條本任務之前就壞掉的研究檔連結。
suite: record stands @ 3ba22c0c（green on run 5；run 1、2、4 紅在本任務的行號引用、skill 上限、sources.md、station.md 日期檢查，都已修）
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-13-e84bab35

決定紀錄：docs/03-decisions/2026-11-13-todo-gap.md（human bucket）；計畫 10 份已歸檔到 docs/99-archive/。

收工清單（.fankeel/build/task-20261113T004522/queued.sh，全部被交棒擋下、尚未執行）：
1. delete · Mutate fallback, run test red, restore（agent-a525fd505696856e8 worktree，變異測試後還原）
2. delete · Final test run and remove pre-D export（agent-ac961ee98e533ade8 worktree 的 pre-d/、pre-d.tar 暫存）
3. rules · (no description)（e84bab35 worktree 的唯讀 grep／ls 查詢）
4. merge · Merge main into task branch（main 上只多了 records 檔）
5. merge · `land.js merge`：fk/e84bab35 併回 main（被擋，尚未寫進 queued.sh）
6. 之後在 main：`version.js` 升 minor 版、commit `chore: x.y.z`、`npm test`、`land.js clean`、plugin update

```json gate
{
  "plain": {
    "done": "全套測試在 worktree 跑綠，寫了決定紀錄、歸檔 10 份計畫、記了任務紀錄，另照你的要求新記一條主控花費的 TODO。",
    "result": "這次的分支已可併回 main；merge 與升版因為交棒被擋下，列在收工清單。",
    "decide": "要不要收工；收工後再由你放行 merge、升版與 plugin update。",
    "risk": "merge 還沒跑，所以 main 上的 npm test 也還沒跑；knip、deptry 沒安裝。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : TODO 條目改寫，要收工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Wrap up — 收工 (Recommended)", "description": "結束 task，紀錄在 records/2026-11.md#r-2026-11-13-e84bab35；merge、升版、plugin update 留在收工清單等你放行。" },
        { "label": "Stay in Land", "description": "沒有還沒決定的事；留下只會在 land 多等。" },
        { "label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整個 session 會經過一個 opus context，長的要數萬 token，匯出檔含這裡說過的一切。" },
        { "label": "暫停", "description": "先停在這裡；next 設成：回來後放行收工清單的 merge 與升版，再收工。" }
      ]
    }
  ],
  "next": "放行收工清單的 merge、升版與 plugin update，然後收工。"
}
```
