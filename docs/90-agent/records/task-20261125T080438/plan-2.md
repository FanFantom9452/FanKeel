# Plan — Pane TODO 分頁＋流程表入口綁頁名

plan: docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-index.md — 3 組 6 個 task
- A1 survey 讀法（2 task）：hooks/pane-survey.ts、tests/pane-survey.test.js
  - T1 survey 報告 → `Survey`；T2 TODO 條目檔 → `TodoEntry`
- A2 TODO 分頁（3 task，等 A1）：hooks/pane-status.ts、pane-svg.ts、pane.ts、pane-lang.ts、tests/pane-todo*.test.js、pane-status.test.js、pane-svg.test.js、.fankeel/render.json
  - T1 分頁列與字；T2 Desktop 繪製；T3 讀報告與 TODO 檔、按鍵、pane-todo 頁
- B 流程表入口（1 task，與 A1 同時）：lib/plantasks.js、tests/plantasks-flow-budget.test.js、skills/fankeel-design/SKILL.md、skills/fankeel-plan/SKILL.md

constraints: A1 8、A2 11、B 7
lint: index、A1、A2、B 都 clean；intends 16 個路徑
reviewers: A1 clean；A2 補 3 處（依 verdict 分組、RAIL 測試、pane-todo 頁）；B 補 3 處
delete: 無

```json gate
{
  "plain": {
    "done": "我把設計拆成三組六個 task：survey 讀法、Pane 的 TODO 分頁、plan lint 查流程表入口；每組都有一位 reviewer 審過。",
    "result": "lint 全部乾淨；reviewer 在 TODO 分頁和入口檢查各抓到三處缺口，都已補進 plan。",
    "decide": "要不要照這份 plan 進 build，以及交棒後是否全程照 Recommended 走。",
    "risk": "pane-todo 頁要先跑 tests/pane-todo-press.test.js 才會生出來，render reviewer 能不能截到圖還沒驗過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : Pane TODO 分頁，照這份六個 task 的 plan 進 build 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准 index 與三組 plan 開始 build，A1 與 B 先同時做，A2 接著；之後每站自動選 Recommended。不刪任何檔。" },
        { "label": "Go to Build — 每站照問", "description": "核准 plan 開始 build，但之後每一站的 gate 照常停下來問你。" },
        { "label": "Stay in Plan", "description": "沒有待決的事；要改拆法或拿掉哪個 task 時選這個。" },
        { "label": "暫停 Plan", "description": "停在 plan，next 設成「照 index 進 build：A1、B 同時，A2 等 A1」。" }
      ]
    }
  ],
  "next": "照 docs/90-agent/plans/2026-11-25-pane-todo-flow-entry-index.md 進 build：A1、B 同時，A2 等 A1。"
}
```
