# Land：dispatch.workflow

6058b3478 docs: task-20261116T045731 task card
要求: 加 dispatch.workflow profile 開關，打開時讀取扇出改走 Workflow，同時跑幾個沿用 dispatch.inflight
做了什麼:
  - 可以用 task.js profile set dispatch.workflow true 打開開關，沒設時一切照舊
  - 開關打開時，survey、verify、audit 的讀取扇出由 scripts/fanout.js 寫成一支 Workflow script，主對話跑完一次交回
  - 開關打開時，判官的 reader 也改走同一支 script，結果用 Workflow returned: 交回同一位判官
  - script 依 dispatch.inflight 分批，每個 agent 都要寫 model，失敗的會被點名
為什麼這樣做: Workflow 只有主對話能開又不能設同時數，所以由 script 自己分批、沿用 build 現有的 workflow: 交接；放棄讓站 agent 自己開，也沒動 build
驗過・沒驗過: 新測試與 fast suite 綠，全套 9 敗都在任務開始前就紅；沒驗過宿主會不會因 profile 打開就真的開 Workflow
花費: 合計 $39.72，10 小時 46 分；主 session（opus-5-5）$13.77；subagent 51 個（sonnet-5-5、opus-5-5、fable-5-2）$25.94。
還剩什麼: 收工清單：刪 agent worktree 的 scratch、lib/stages.js:882 舊註解；實跑一次 dispatch.workflow 打開的 /fankeel-ask
suite: red at 195be343 as at base f9022b9d — 9 項（held port、land clean 3 項、--max 1 screenshot、frontmatter、sources.md 2 項、TODO.md index）
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-16-38dcb7d2

整合：profile 是 land merge、不推；工作直接在 main 上，記為 direct，沒有推。已升 0.234.0、plugin 更新到 0.234.0。
收工清單第 3 條（skill-size 上限）已由交棒任務改好（9823de118），不用再跑。

```json gate
{
  "plain": {
    "done": "我升了 0.234.0、寫好決策紀錄與任務紀錄、關掉 TODO「workflow｜任務都沒用Workflow」，plugin 已更新到 0.234.0。",
    "result": "全套 9 項紅在任務開始前就紅，land 記為 direct，沒有推。",
    "decide": "要不要收工。",
    "risk": "宿主會不會因 profile 打開就開 Workflow 還沒實跑；收工清單還有刪 scratch 與 lib/stages.js:882 舊註解兩條要你自己打。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : dispatch.workflow，收工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Wrap up — 收工 (Recommended)", "description": "任務結束、解除交棒；紀錄在 docs/90-agent/records/2026-11.md#r-2026-11-16-38dcb7d2，收工清單剩兩條給你自己打。" },
        { "label": "Stay in Land", "description": "留在 land，例如先修 lib/stages.js:882 的舊註解再收。" },
        { "label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段對話過一次 opus，長對話要好幾萬 token，匯出檔含這裡說過的一切。" },
        { "label": "暫停", "description": "先停在這裡，什麼都不動。" }
      ]
    }
  ],
  "next": "收工，照收工清單打刪 scratch 與 lib/stages.js:882 舊註解，再實跑一次 dispatch.workflow 打開的 /fankeel-ask"
}
```
