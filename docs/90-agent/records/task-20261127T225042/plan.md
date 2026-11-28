# Plan — PM 視角 station

docs/90-agent/plans/2026-11-28-pm-station-index.md — 8 groups, 17 tasks

A ids (lib/plantasks.js, scripts/ledger.js, design/plan SKILL.md, tests/plan-reqs.test.js)
1. R ids in the spec, the Coverage table and the Covers line — lib/plantasks.js, skills/fankeel-design/SKILL.md, tests/plan-reqs.test.js
2. brief prints Covers, complete wants a range — scripts/ledger.js, skills/fankeel-plan/SKILL.md

B commit
3. `commit.js --req` writes the `Fankeel-Req` trailer — scripts/commit.js, tests/commit-req.test.js
4. verify and build skills carry the ids — skills/fankeel-verify/SKILL.md, agents/fankeel-verifier.md, skills/fankeel-build/SKILL.md

C thread (waits for A, B)
5. sources and summaryOf — lib/thread.js, tests/thread.test.js, tests/fixtures/thread/
6. threadOf — lib/thread.js, tests/thread.test.js

D routes (waits for C)
7. `/station/v3/tasks` — lib/station-v3-tasks.js, scripts/station.js, tests/station-v3-tasks.test.js
8. `/s/<id>/thread` (with stages.path and spend) and `/threads` — same files

E1 shell (waits for D)
9. PM route and api — station-ui/src/v3/route.ts, pm/api.ts, pm/fixtures.ts
10. left-tab shell — pm/Shell.tsx, pm/shell.css, main.tsx

E2 detail (waits for E1)
11. 任務 tab and the right panel — pm/Tasks.tsx, pm/Detail.tsx, pm/pm.css

F tabs (waits for E1)
12. model, usePages, 專案 — station-ui/src/v3/pm-tabs/
13. 需求、Commit、證據 cross tabs (只看缺 on all three) — pm-tabs/CrossTab.tsx
14. 花費 and the pm-<tab> registrations — pm-tabs/SpendTab.tsx, index.ts

G bundle (waits for E2, F)
15. rebuild the v3 bundle — assets/station-v3/
16. render rows pm-tasks, pm-tasks-305; v3-home/task/gate repointed — .fankeel/render.json, tests/station-v3-budget.test.js
17. users.md and the station guide — docs/02-architecture/users.md, docs/01-guide/station.md

constraints: from map.js, in each group plan's Global Constraints
lint: index clean; every group plan only other-group promises
coverage: R1–R22 each named by a task's Covers line
reviewer: 8 reviewers (opus, high), 1 per group plan — A clean; 2 gaps fixed (C legacy state, F 缺 filter on Commit/證據), 14 small fixes (citations, Files lines, index shapes)
Delete: none

```json gate
{
  "plain": {
    "done": "我把設計拆成 8 組、17 個任務，每組各派一個 reviewer 審過，審出的 2 個缺口和 14 個小錯都修了。",
    "result": "R1 到 R22 每一條都有任務負責；index 的 lint 乾淨，各組 plan 只剩別組的需求。",
    "decide": "你要決定是否照這份 plan 進 build，以及之後的站是全部走 Recommended，還是每站照問。",
    "risk": "plan 裡的程式碼一行都還沒跑過；G 的 station 量測要用另一個 config 目錄，能不能讀到這台機器的任務還沒驗過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "short": "批准 17 個任務",
      "question": "Plan -> Build | fankeel : PM 視角 station，照這份 plan 開始 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "批准 8 組 17 個任務：A、B 先做，再做 C、D、E1，接著 E2、F，最後 G。不刪任何檔，之後的站自動走 Recommended。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "批准同一份 plan，但 build、verify、audit、land 每一站結束時都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "還沒決定的是 E2 單一任務約 470 行偏大；要拆成兩個任務的話就留在 plan 改。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan 的 gate，next 設成「回來批准 pm-station 的 17 個任務」，所有 plan 檔都保留。"
        }
      ]
    }
  ],
  "next": "回來批准 pm-station 的 17 個任務"
}
```
