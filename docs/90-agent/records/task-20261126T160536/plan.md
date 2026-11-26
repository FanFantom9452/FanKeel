# gate 圖真實測試四問題 · plan 報告

docs/90-agent/plans/2026-11-27-gate-diagram-fix-index.md — 9 tasks，4 組（build order：A、B、D 同時；C 等 A、B、D）

A plan index 讀得到（2026-11-27-gate-diagram-fix-a-index.md）
1. parseIndex 讀出組名、依賴與 build order，lint 抓未知依賴，規則寫進 skill 與 planner — lib/planindex.js, skills/fankeel-plan/SKILL.md, agents/fankeel-planner.md, tests/planindex-fields.test.js
2. ledger.js lint 拒絕別的任務的 index — scripts/ledger.js, tests/ledger-index-owner.test.js

B 折行與接線（2026-11-27-gate-diagram-fix-b-layout.md）
3. TB 一層與散置節點每排 4 個，boxes 帶方向 — lib/chartroom/geometry/layout.js, tests/fixtures/plan-11-groups.board, tests/chartroom-wrap.test.js
4. TB 往下的線走底邊出、頂邊進，同源多條等距 — lib/chartroom/geometry/route.js, tests/chartroom-wrap.test.js

D 流程圖與短句（2026-11-27-gate-diagram-fix-d-flow.md）
5. board.js 用 pele 畫 `"render":"mermaid"` 的 view，失敗退回 — lib/board.js, lib/chartroom/README.md, 2026-11-25-board-mermaid-design.md, tests/gateflow.test.js
6. flowBoard、shortOf 與 `short` 的 20 字規則 — lib/gateflow.js, lib/handoff.js, lib/stages.js, tests/gateflow.test.js

C 自動生成關卡圖（2026-11-27-gate-diagram-fix-c-gateboard.md）
7. lib/gateboard.js 從報告畫出三種關卡圖 — lib/gateboard.js, tests/gateboard.test.js
8. gate-write.js 每次寫當前 stage 報告就重畫 gate.board — hooks/gate-write.js, tests/gateboard.test.js
9. GatePage 先用名為 gate 的板子，重 build station v2 — station-ui/src/components/GatePage.tsx, assets/station-v2/

constraints: 每組 plan 各自從 map.js、CLAUDE.md、package.json 產生
lint: index — fankeel ledger — lint: clean（各組 plan 剩下的都是別組的承諾）
reviewer: 4 個（每組一個，sonnet、effort high），找到 17 條：14 條改了，3 條保留（新檔照規則寫 `Modify:`；D 比共用介面多做的三處不衝突）
dispatch: 9 個 task 都是 implementer, opus（architectural 的最低檔）
neighbours: intends none
committed: b72c389e0（spec）、ca948de1a（index 與四組 plan）

pele 實測：D 的 planner 在 scratch 用 vm 載入 pele.js，約 20 ms，`render()` 出得了 SVG；B 的 planner 在 scratch 套上兩個 task，11 組總覽從 1034px 變 723px，`checkBoard` 0 問題。

```json gate
{
  "plain": {
    "done": "我寫了 index，派 4 個 planner 各寫一組 plan，再派 4 個 reviewer 審，17 條裡改了 14 條，plan 已 commit。",
    "result": "共 4 組 9 個 task：A 讓 index 讀得到依賴並擋撞名，B 讓圖每排最多 4 組，D 做流程圖和短句，C 最後接起來自動出圖。",
    "decide": "你要決定是照這份 plan 進 build，以及要不要交棒讓之後的關卡都走 Recommended。",
    "risk": "plan 裡的程式只有 B 和 pele 載入在 scratch 跑過；C 的 760px 測試要等 B 做完才跑得過，圖例節點會不會撐寬還不知道。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : gate 圖真實測試四問題，照這 9 個 task 開工嗎？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 4 組 9 個 task 開工，之後每關自動走 Recommended；不刪任何檔，push 與 merge 排進收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准這份 plan 開工，但 verify、audit、land 每一關都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改分組或 task。reviewer 的 17 條都處理過了，目前沒有還沒決定的事。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，next 設成「plan 完成，回來決定是否進 build」。"
        }
      ]
    }
  ],
  "next": "plan 完成，index 在 2026-11-27-gate-diagram-fix-index.md，回來決定是否進 build"
}
```
