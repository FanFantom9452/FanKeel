docs/90-agent/plans/2026-11-14-todo-sweep-index.md — 23 tasks，分九組

A 上限
1. 放寬五個 skill 的位元組上限 — tests/skill-size.test.js

B 專案清單與工作區
1. 清單讀取與 project 解析 — lib/projects.js, lib/docs.js, tests/projects.test.js
2. `task.js start` 的清單檢查、兩本登記簿提醒與 guide 一節 — scripts/task.js, docs/01-guide/concepts.md, tests/workspace-hint.test.js
3. weekly 與 station 讀清單 — scripts/weekly.js, lib/station.js, tests/projects.test.js

C 來源索引
1. `lib/seen.js`、`scripts/seen.js` 與 fankeel-ask 的 `sources:` 規則 — lib/seen.js, scripts/seen.js, skills/fankeel-ask/SKILL.md, tests/seen.test.js
2. 回填判決、生成 seen.md、刪 tiktok-sources.md — 27 份判決, docs/90-agent/reference/seen.md, docs/README.md, .fankeel/seen.json

D 判決工具
1. why.js 用 lib/seen.js 比對網址、印修正記號 — scripts/why.js, tests/why.test.js
2. judge.js 的 sources:、標題與 --supersedes，並為 collide 判決蓋章 — scripts/judge.js, tests/judge.test.js

E 主控花費
1. leave.js 記下主控 effort — hooks/leave.js, tests/spend-by-model.test.js
2. `scripts/spend.js --main` 依 model 與 effort 分組 — scripts/spend.js
3. pane 的主控列 — hooks/pane-agents.ts, hooks/pane-status.ts, hooks/pane.ts, tests/pane-main-spend.test.js

F 計畫 lint
1. 流程認領 `**Flows:**` — lib/plantasks.js, tests/plan-flows.test.js
2. 計畫版本章：lint 與 brief 提醒 — scripts/ledger.js, tests/ledger-lint.test.js, tests/plan-stamp.test.js
3. plan skill 寫進兩條規則 — skills/fankeel-plan/SKILL.md

G 設計走查
1. 斷流程就擋：`stuckLines`、測試頁、render-reviewer 逐列走查 — lib/shots.js, agents/fankeel-render-reviewer.md, tests/render-walk.test.js
2. 三個 skill 交流程表給審查 — skills/fankeel-design/SKILL.md, skills/fankeel-build/SKILL.md, skills/fankeel-verify/SKILL.md

H reader 與安全 lens
1. `scripts/cite-check.js` 與植入測試 — scripts/cite-check.js, tests/cite-check.test.js
2. 20 份真實回報測資與 reader 引用格式 — tests/fixtures/cite-check/, agents/fankeel-reader.md
3. 安全 lens 交代看了什麼 — agents/fankeel-reviewer.md, tests/reviewer-lens.test.js

I 小修三件
1. Enter 的輸入法選字防護 — assets/station/station.js, assets/station/days-page.js, assets/tune/overlay.js, tests/ime-guard.test.js
2. waiter 的三個缺口測試 — tests/wait.test.js, tests/skills.test.js, tests/wait-join.test.js
3. gate 首次通過率手對報告 — docs/90-agent/reports/2026-11-14-gate-first-try-check.md

build order: A、B、E、H、I 先同時開工；C、F、G 等 A；D 等 C。
constraints: 每份組 plan 從 .fankeel/map.md、CONTRIBUTING.md（repo 沒有 CLAUDE.md）與 package.json 抄出
lint: 索引 clean；每組只剩別組的承諾行，外加 C 組 Task 2 的 31 個 Modify 超過 FILE_CAP（回填 27 份判決各加一行，刻意留下）
reviewer: 9 個 fankeel-reviewer，A、D、E、H 回 clean，B、C、F、G、I 共 11 處缺口，已由原 planner 補完
intends: none（沒有鄰座）

我派了九個 opus 的 fankeel-planner 各寫一組，再派九個 sonnet 的 fankeel-reviewer 各審一組，然後派六個 planner 修正。類別是 architectural，所以 23 個任務全是 `implementer, opus, high`，這是 `dispatchFor` 的下限，build 會比較貴。計畫裡的程式碼和測試都還沒跑過。兩件不進 build：land 紀錄那條在 land 時寫下「先開設計任務」，station 四格在 verify 截圖給你簽收。

reads:
docs/90-agent/plans/2026-11-14-todo-sweep-index.md — 九組的 owns、共用介面與 build order
docs/90-agent/plans/2026-11-14-todo-sweep-a-caps.md — 最先跑，C、F、G 等它
.fankeel/build/task-20261113T200112/context.md — 這輪記下的事實與行號

```json gate
{
  "plain": {
    "done": "我把 12 件事拆成九組共 23 個任務，九個 planner 各寫一組，九個 reviewer 審過，找到的 11 處缺口都補了。",
    "result": "索引的 lint 是 clean，每組只缺別組的承諾；只剩來源索引的回填任務一次改 31 個檔，因為 27 份判決各要加一行。",
    "decide": "你要決定是否照這份計畫開始 build，以及之後各站要不要都自動走 Recommended。",
    "risk": "計畫裡的程式碼都還沒跑過，而且 23 個任務都用 opus high，所以 build 的花費會偏高。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份九組 23 個任務的計畫開始 build 嗎？",
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准計畫並開始 build；先跑上限、專案清單、主控花費、引用核對、小修五組，之後各站的 gate 都自動選 Recommended，只有硬停才問你。" },
        { "label": "Go to Build — 每站照問", "description": "核准計畫並開始 build，但 build、verify、land 每一站的 gate 都照常停下來問你。" },
        { "label": "Stay in Plan", "description": "留在 plan 改計畫，例如把部分任務降到 sonnet 省花費，或拆掉某一組留到下一輪。" },
        { "label": "暫停 Plan", "description": "先停在這裡，計畫檔已寫好，之後從這個 gate 接著回答。" }
      ]
    }
  ],
  "next": "計畫寫好：九組 23 個任務待你核准；回來從 Plan 的 gate 選要不要開始 build。"
}
```
