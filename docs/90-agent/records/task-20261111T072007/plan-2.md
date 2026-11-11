docs/90-agent/plans/2026-11-11-pane-agent-ran.md — 2 tasks

1. Pane 改從 agent transcript 讀 model 與 effort — hooks/pane-agents.ts, hooks/pane.ts, tests/pane-agents.test.js, tests/pane.test.js
2. title hook 改從 subagent transcript 讀版本號 — lib/title.js, tests/title.test.js

constraints: 9 lines, from map.md, CONTRIBUTING.md, package.json, tests/source.test.js
lint: fankeel ledger — lint: clean
reviewer: 3 gaps, fixed

兩件任務的檔案不重疊，`ledger.js groups` 把它們排成同一組，所以 build 會在同一個回應裡派兩位 `fankeel-implementer`（opus，effort high）。design 原本寫 sonnet；因為這件任務屬於 architectural 類，`dispatchFor`（lib/profile.js:444）把最低模型抬到 opus、effort 抬到 high，所以 plan 照這條規則改了。審查員（一位 fankeel-reviewer，effort high）找到三處行號與計數錯誤：title 測試要換的是五個不是四個，pane-agents.ts 插入後的行號會位移，CONTRIBUTING 的行號差一行。三處都已改正，lint 也重跑過，結果是 clean。`task.js intends` 的結果是 none，也就是沒有鄰居任務在改同樣的檔。

有兩件事我沒驗證。第一，我沒有跑任何測試，因為測試由 build 的實作者先寫、看它失敗。第二，60 欄寬的 Pane 列會不會把 `sonnet 5.5 · medium` 截掉，plan 的處理是測試的 transcript 不帶 usage，好讓列短一點，但實際效果要等 build 跑了才知道。

reads:
docs/90-agent/plans/2026-11-11-pane-agent-ran.md — 兩件任務的完整程式碼與步驟
hooks/pane-agents.ts — Task 1 要改的 agentTree 與新增 agentRan 的位置
lib/title.js — Task 2 要換掉的 subagentFiles 與 versionFor（65-109 行）
tests/title.test.js — Task 2 要換掉的輔助函式（23-39 行）與五個測試（57-89 行）

```json gate
{
  "plain": {
    "done": "我把 design 拆成兩件任務，寫進 plan 檔，lint 跑過是 clean，也請一位審查員對照過 design。",
    "result": "Pane 一件、title.js 一件，兩件的檔案不重疊，所以 build 會同時派兩位 opus 實作者。審查員找到的三處行號錯誤已經改好。",
    "decide": "請核准這份 plan，核准後進 build。",
    "risk": "我沒有跑任何測試。Pane 的 60 欄寬列會不會截掉模型名稱，要等 build 跑測試才知道。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 兩件任務（Pane、title.js）各派一位 opus 實作者，核准這份 plan 嗎？",
      "options": [
        { "label": "Go to Build (Recommended)", "description": "核准 plan 並開始 build：同時派兩位 fankeel-implementer（opus，effort high），測試先寫、看它失敗再實作。" },
        { "label": "Stay in Plan", "description": "想改任務切法或派遣模型（例如照 design 改回 sonnet），請在此說明。" },
        { "label": "暫停", "description": "停在 plan，plan 檔已寫好，之後用 /fankeel 接續。" }
      ],
      "multiSelect": false
    }
  ],
  "next": "Build：同時派兩位 opus 實作者做 Pane 與 title.js，各自測試先行"
}
```
