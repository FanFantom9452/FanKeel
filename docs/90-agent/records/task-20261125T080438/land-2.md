# Land — Pane TODO 分頁＋流程表入口綁頁名

2e8568ec9 docs: task record for the Pane TODO tab and flow-entry lint
要求: plan lint 要求流程表入口寫 render.json 頁名，並讓 Pane 顯示 survey 這次挑了哪些任務
做了什麼:
  - 在 Pane 的 TODO 分頁看 survey 這次要做的任務，按一條看全文，按返回或 Esc 回清單
  - 在 TODO 分頁看其他任務依要你決定、等、保留分組的件數，以及結論、class 和下一站
  - 在 tasks 分頁最下面看原本 notes 的內容
  - plan gate 會擋下流程表入口不是 render.json 頁名或 new:<名字> 的 plan，並列出最接近的頁名
為什麼這樣做: 使用者要先知道 survey 拿了哪些任務，讀了哪些檔其次，所以 do now 放最大塊；放棄了把 survey 塞進 tasks 分頁的四張草圖
驗過・沒驗過: 完整 suite 8061 過，3 紅在 base 上一樣紅；render reviewer 判 ship；Pane 沒在 live 引擎上跑過
花費: 合計 $110.76，3 小時 57 分；主 session（opus-5-5）$30.00；subagent 116 個（sonnet-5-5、opus-5-5、haiku-5-5、fable-5-2）$80.76。
還剩什麼: Pane TODO 其餘畫面、設計稿流程步驟的寫法、判決 HTML 頁看不懂，三條都已開成 TODO；收工清單有 4 條刪除排隊
suite: red at 06dadbeb as at base 16f9c2c9 — the index says as many pages as docs/ has; the committed seen.md is current — when this is red, run node scripts/seen.js gen; every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists @docs
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-25-2dc50c12

branch: main  沒推 3169
push: land.push — false
worktrees: 4 閒置 (6 可清 — residue.js --sweep)

release: 0.255.0（新功能，升中間位數），本地 plugin 已更新，重開 Claude Code 才會套用。
收工清單 4 條：都是 build 的 agent worktree 裡的除錯指令，改動已從別的路徑進 main，第 4 條的 scratch 已被 task.js land 清掉，不用再跑。

```json gate
{
  "plain": {
    "done": "我把 0.255.0 發佈到本地 plugin，寫了任務紀錄和 decision record，plan 已歸檔，整合記成 direct（本來就在 main）。",
    "result": "完整 suite 8061 過、3 紅，baseline 證明那 3 個在 base 一樣紅，所以 suite record 成立；沒有 push。",
    "decide": "要不要收工；收工後要重開 Claude Code 才看得到新的 TODO 分頁。",
    "risk": "Pane 沒在 live 引擎上跑過，重開後請看一眼 TODO 分頁；3 個舊紅（contract、seen、sources-doc）是旁邊 session 的文件，還沒人修。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : Pane TODO 分頁與入口 lint 已發佈 0.255.0，收工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Wrap up — 收工 (Recommended)", "description": "任務結束，紀錄在 docs/90-agent/records/2026-11.md#r-2026-11-25-2dc50c12；之後重開 Claude Code 套用 0.255.0。" },
        { "label": "Stay in Land", "description": "沒有待決的事；想先清 6 個閒置 worktree 或修 3 個舊紅時選這個。" },
        { "label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段對話過一個 opus，長的要幾萬 token，檔案包含這裡說過的一切。" },
        { "label": "暫停", "description": "停在 land，next 設成「收工：重開 Claude Code 看 TODO 分頁」。" }
      ]
    }
  ],
  "next": "收工：重開 Claude Code 套用 0.255.0，看一眼 Pane 的 TODO 分頁。"
}
```
