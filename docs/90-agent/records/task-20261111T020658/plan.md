# Plan — ask 回覆格式、判官與 reader 上限、agent 花費顯示

plan: docs/90-agent/plans/2026-11-11-ask-reply-agent-spend.md — 7 tasks

1. record 每次印 html 與 reply 區塊 — scripts/judge.js, tests/judge-page.test.js, tests/judge-station.test.js
2. Stop hook 檢查 ask 回覆；skill 改成照抄 — lib/askreply.js, hooks/stop.js, skills/fankeel-ask/SKILL.md
3. budget 擋判官整份讀檔與過長 hand-back — hooks/budget.js
4. title.js 在 auto 模式不改寫 — hooks/title.js
5. pane 顯示 ctx 峰值、金額、♻ — hooks/pane-agents.ts, hooks/pane.ts, hooks/pane-status.ts
6. fankeel-planner agent — agents/fankeel-planner.md, .claude-plugin/plugin.json
7. plan 站派 fankeel-planner，文件列出它 — skills/fankeel-plan/SKILL.md, docs/90-agent/reference/subagents.md, docs/01-guide/what-runs.md

constraints: 10 lines, from package.json, profile commit.format, tests and map.md
lint: fankeel ledger — lint: clean
reviewer: 6 gaps, fixed（design 補 station 列劃掉與 planner 寫入範圍；subagents.md 補第 28、130 行；init-docs 行號改 :32；兩個新檔標明 new file）
intends: none（隔壁 land 殘留任務沒有重疊）

```json gate
{
  "plain": {
    "done": "我把 design 的七節拆成 7 個 task，每步附程式碼，跑過 lint，並派一位 reviewer 對照 design。",
    "result": "lint 乾淨；reviewer 找到 6 處缺口，已全部修掉；和隔壁 session 的檔案沒有重疊。",
    "decide": "要不要照這份 plan 開始 build，7 個 task 都派 sonnet implementer。",
    "risk": "auto 模式的 permission_mode 字串沒實測；station 的 agent 列這次不改，因為 station 本來就顯示峰值和金額。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 7 個 task 的 plan，照這份開始 build 嗎？",
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "核准 plan 並開始 build：7 個 task 各派一位 sonnet implementer，每個 task 有 reviewer。"
        },
        {
          "label": "Stay in Plan",
          "description": "改 plan 再問。例如把 station 的 agent 列加回來，或拆掉某個 task。"
        },
        {
          "label": "暫停",
          "description": "停在 plan，任務保留，之後用 /fankeel 接續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "build：照 ledger 的 ready 順序派 implementer"
}
```
