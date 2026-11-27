# Plan — Station v3（task-20261127T011637）

Index: docs/90-agent/plans/2026-11-27-station-v3-index.md. Spec: docs/90-agent/plans/2026-11-27-station-v3-design.md. Commit b6128338e.

## Groups, in build order

| group | tasks | files |
|---|---|---|
| A now | 2 | lib/station-v3.js, tests/station-v3-now.test.js |
| E1 data | 2 | station-ui/src/v3/{types,api,route,pages}.ts, api.test.ts |
| I pane | 2 | hooks/pane-status.ts, hooks/pane.ts, hooks/pane-svg.ts, tests/pane-v3-overview.test.js |
| J0a design-text-1 | 3 | tests/design-skill-text.js + 8 design test files |
| B spend | 2 | lib/station-v3-spend.js, tests/station-v3-spend.test.js |
| C card | 2 | lib/station-v3-card.js, tests/station-v3-card.test.js |
| E2 shell | 2 | station-ui/vite.config.ts, src/v3/{main,Shell,GateDrawer,Palette}.tsx, shell.test.tsx |
| G task | 3 | station-ui/src/v3/task/ |
| D routes | 2 | scripts/station.js, tests/station-v3-routes.test.js |
| F home | 3 | station-ui/src/v3/home/ |
| H review | 3 | station-ui/src/v3/review/ |
| J0b design-text-2 | 3 | 8 design test files |
| M bundle | 2 | assets/station-v3/, .fankeel/render.json, tests/station-v3-budget.test.js |
| J staged | 3 | skills/fankeel-design/SKILL.md, mockup.md, profile-keys.md, tests/skill-size.test.js, skills/registry.json, 3 cite tests |
| K guard | 2 | hooks/guard.js, lib/situation.js, tests/guard-frontend.test.js |
| L blocks | 2 | scripts/blocks.js, skills/fankeel-verify/SKILL.md, tests/blocks.test.js |

38 tasks in total. Build order: A, E1, I, J0a; B after A; C after A and B; E2 after E1; G after E1 and E2; D after A, B and C; F after E1, E2 and G; H after E1 and E2; J0b after J0a; M after D, F, G and H; J after M, J0a and J0b; K and L after M.

The user tunes each page on /v3 as F, G and H land.

constraints: 4 lines, from map.md
lint: index clean; every group plan's findings belong to other groups
reviewer: 11 gaps, fixed (sessionsOf nowMs, answered gates, G price column, H selected row and covers headers, J files and cites, L stage-registry run, M ready roots, index coverage row)
intends: 60 paths, no neighbour overlap
Delete: none

## Readings the plan took (in the option descriptions for you to confirm)

- K keeps the old Situation check at mockup dispatch and adds the front-end edit check. §9 said "moves".
- "Home ≤50 KB" counts the `/station/` data the home fetches, not the JS bundle. A React bundle alone is over 50 KB.
- v3's 清掉 posts on click, with no 5-second undo like v2.
- A gate that asks more than one question cannot be answered from v3. Answer it in the terminal or on v2.
- J's Task 3 runs the 11-05 eval twice. That is about $3–5 of `claude -p`.

```json gate
{
  "plain": {
    "done": "我把 v3 拆成 16 組計畫共 38 個 task，定好各組之間的共用介面，派一位 reviewer 審過，挑出的 11 條都改了。",
    "result": "先做資料、路由、外框和三種頁面，你可以在 /v3 上邊看邊調；之後做 Pane、分段設計規則、前端守門和頁面測試對照表。",
    "decide": "你要決定這份計畫收下進 build，交棒讓它一路照 Recommended 走，還是每站都停下來問你。",
    "risk": "計畫裡的程式碼大多沒跑過，A 和 B 在暫存區跑過測試；J 的 eval 會花約 3 到 5 美元；v3 答不了一次問多題的關卡。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : Station v3，收下 38 個 task 的計畫？",
      "short": "收下計畫進 build",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照 index 的順序建 16 組 38 個 task，先 v3 再三件流程；不刪任何檔；K 保留舊檢查，首頁 50 KB 只算資料。" },
        { "label": "Go to Build — 每站照問", "description": "同一份計畫進 build，但 build 之後每一站的關卡都停下來等你回答。" },
        { "label": "Stay in Plan", "description": "待決的是要不要先拿掉 J 的 eval（約 3 到 5 美元），或補上 v3 的清掉 5 秒復原。" },
        { "label": "暫停 Plan", "description": "先停在 plan，next 設為「看完 index 再決定進 build」。" }
      ]
    }
  ],
  "next": "看完 index 再決定進 build"
}
```
