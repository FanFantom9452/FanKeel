# Build 報告

- scripts/judge.js、scripts/hooks 等七項任務 — 見各組報告 build-g1.md、build-g2.md、build-g6.md
- lib/askreply.js、scripts/judge.js — close 時不再匯出 `turnResults`、`replyBlock`
- lib/judgepage.js、tests/judge-page.test.js — 刪除無人呼叫的 `wantsHtml`
- tests/judge.test.js、tests/pane.test.js — 斷言改為新輸出
- docs/90-agent/reference/subagents.md — title.js 引用改到 :32

done: 7 of 7 — ledger；close 修正範圍 fd47956ed..5f9dc8e1c 已記為 fix。
fast suite：修正後 7610 過 0 敗（第一次有三項本次造成的紅，已修）。整支分支審查：兩個小項已修。
docs-check: 1 fixed and 18 left — 其餘引用的檔案不在本次 diff，屬先前就有。
deferred: agents/fankeel-judge.md:125 仍寫 `html: yes`（record 現已一律產生 html），尚未列 TODO。
未檢查：審查者未讀 pane-agents.ts 與 pane-spend 測試全文；FANKEEL_BROWSER 未設。

reads:
docs/90-agent/plans/2026-11-11-ask-reply-agent-spend.md — 計畫與七項任務的驗收依據
.fankeel/build/task-20261111T020658/build-g6.md — close 的修正與裁定
hooks/pane-agents.ts — 窗格 agent 列的 ctx 峰值與費用
lib/askreply.js — stop 對 ask 回覆區塊的檢查
agents/fankeel-judge.md — 第 125 行殘留的 `html: yes`

```json gate
{
  "plain": {
    "done": "七項任務全部完成並提交，close 時跑完 fast suite、整支分支審查與 docs-check，修掉三個紅測試與兩個小遺留。",
    "result": "fast suite 修正後 7610 過 0 敗；審查無跨任務矛盾；docs-check 修了 1 項，其餘 18 項引用的檔案不在本次改動內。",
    "decide": "是否進入 verify，或先處理 agents/fankeel-judge.md 仍寫 html: yes 的殘留。",
    "risk": "審查者沒讀完 pane-agents.ts 與其測試全文；FANKEEL_BROWSER 未設，render 測試用預設瀏覽器；judge agent 檔的舊說法尚未列 TODO。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : ask-reply-agent-spend，build 已完成，進入 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "七項任務皆完成、fast suite 全綠，進入 verify 逐項驗證；agents/fankeel-judge.md:125 的殘留會在 verify 一併提出。"},
        {"label": "Stay in Build", "description": "先在 build 修掉 agents/fankeel-judge.md:125 的 html: yes 殘留再往下，會多一輪修正與 suite。"},
        {"label": "暫停", "description": "停在 build 結束處，不進 verify；之後可從 verify 繼續。"}
      ]
    }
  ],
  "next": "Build 完成；等你決定進 verify、留在 build 修殘留，或暫停。"
}
```
