f45720ebc docs: neighbour waiter decision, TODO, archive plan
要求: 等鄰座修紅燈或交檔的 session 不能結束回合後永遠睡著，持有者也要知道有人在等
做了什麼:
  - 等鄰座時可以在背景跑 wait.js --for，鄰座 stand down、行程消失或 main 有新 commit 時就會被叫醒
  - land 紅燈停選了通知鄰座之後，會在背景起等待器，不再只留一行 next
  - 持有者每次提示、land 和 down 都會看到有幾個 session 在等它；有人在等時 down 會被擋，要加 --force
  - 量不到死活又超過 12 小時的鄰座會被當成 presumed gone，等待器會停下並給出 clear 指令
為什麼這樣做: 等 main 前進而不重跑 suite；TTL 做成獨立的 presumedGone，guard 與 carry 不動
驗過・沒驗過: 完整 suite 8444 通過；land 那行文字、gone 分支、兩端接合沒有測試；變異測試沒跑成
花費: 合計 $15.61，1 小時 22 分
還剩什麼: 收工清單——合併 fk/3e073ad0（交棒後排隊）、main 上升 0.220.0 並 commit、task.js land、npm test、清 worktree、dist pull、plugin update；兩條 agent worktree 的暫存探測指令建議不跑；TODO「waiter 測試｜缺三項」
suite: suite: 8444 pass, 0 fail @ f45720eb
ci: none — profile 不 push
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-13-3e073ad0

```json gate
{
  "plain": {
    "done": "我在 worktree 跑完整 suite、寫好紀錄與決策、封存計畫、開了一筆測試缺口 TODO，並重寫 map。",
    "result": "完整 suite 8444 通過、0 失敗；合併回 main 因為交棒而排進收工清單，還沒做。",
    "decide": "你要決定是否收工：收工會先把這個任務的分支合併回 main、升 0.220.0、更新 plugin，再 stand down。",
    "risk": "land 紅燈停叫起等待器只寫在 skill，沒有在真的紅燈上跑過；Desktop 刪掉 session 後行程是否還活著沒量過。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : neighbour waiter，合併、升 0.220.0 並收工？",
      "multiSelect": false,
      "options": [
        {"label": "Wrap up — 收工 (Recommended)", "description": "把分支合併回 main、升 0.220.0、main 上跑 npm test、清 worktree、更新 plugin，然後 stand down。"},
        {"label": "Stay in Land", "description": "留在 land，沒有待決的決定；選它只是先補 TODO「waiter 測試｜缺三項」再收工。"},
        {"label": "匯出並回顧", "description": "先跑 record.js session 匯出這次的 session，再派 retro 提出 skill 修改。"},
        {"label": "暫停", "description": "先不合併，next 設為「回來後跑收工清單：合併、升 0.220.0、plugin update」。"}
      ]
    }
  ],
  "next": "回來後跑收工清單：合併 fk/3e073ad0、升 0.220.0、plugin update"
}
```
