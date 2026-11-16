# Land：鄰座等待的叫醒與通知

f9022b9d8 chore: 0.232.0 - neighbour notify (minor: feature)
要求: 任何 gate 暫停等鄰座都跑 wait.js --for；land/down 主動通知等待者 host；併做「wait.js｜自己提交也醒」與「總覽｜等鄰座沒顯示」
做了什麼:
  - 暫停時 next 寫「等 <id8>：<why>」，task.js next 印背景要跑的 wait.js --for 行；沒登記就結束回合時 stop hook 擋一次
  - task.js land 與 down --force 對每個等待者印 notify: SendMessage to=<host> 行
  - wait.js 自己的 commit 不再叫醒自己
  - 站頁總覽與手機首頁看得出誰在等誰，點標示跳到對方
為什麼這樣做: 叫醒靠主控背景 Bash 結束的通知，所以只印指令不自己 spawn；鄰座用 id8 比對，不猜任務名；放棄「等待已斷」狀態
驗過・沒驗過: 併 main 後完整套件 record stands；main 上 npm test 11 紅全非本任務（7 個 main 原有，2 個環境，2 個是 main checkout 裡別人未提交的檔）；沒驗過 SendMessage 能否送到另一個頂層 session（這次 land 沒有等待者）
花費: 合計 $33.51，5 小時 18 分；主 session（opus-5-5）$11.63；subagent 58 個（sonnet-5-5、opus-5-5）$21.88。
還剩什麼: bash F:/ymlab/fankeel/.fankeel/build/task-20261116T002344/land-clean.sh（交棒擋 delete，刪 worktree 與 fk/930c6db1）
suite: record stands @ bd23fd50 — red as at base fe03505e（7）
ci: 沒推，無 CI
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-16-930c6db1（f329d704c）

```json gate
{
  "plain": {
    "done": "做了什麼：我把這個任務的分支併回 main，升到 0.232.0，寫了紀錄，關了兩個待辦並歸檔計畫。",
    "result": "結果：完整套件在併 main 後判定 record stands，main 上的紅燈都不是這次改動造成的。",
    "decide": "要你決定：要不要現在收工。",
    "risk": "還沒驗過或有風險：因為這次 land 沒有等待者，所以 SendMessage 送到另一個頂層 session 還沒實測；worktree 還沒刪。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : 鄰座等待通知已併回 main，收工？",
      "options": [
        {"label": "Wrap up — 收工 (Recommended)", "description": "站下任務：0.232.0 已在 main（28e66b1a7、f9022b9d8），沒推；紀錄、兩個待辦、計畫歸檔已提交。之後跑 land-clean.sh 刪 worktree。"},
        {"label": "Stay in Land", "description": "沒有未決的取捨；留下只為再查 main 上那 11 個紅燈（全非本任務）。"},
        {"label": "匯出並回顧", "description": "先跑 record.js session 匯出這個 session，再派 retro 讀逐字稿提 skill 修改。"},
        {"label": "暫停", "description": "停在 land，next 設為「land 完成，待收工；land-clean.sh 未跑」。"}
      ]
    }
  ],
  "next": "land 完成，待收工；land-clean.sh 未跑"
}
```
