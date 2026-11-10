docs/90-agent/plans/2026-11-10-patrol-index.md — 7 groups, 27 tasks

A 預答攔截 — docs/90-agent/plans/2026-11-10-patrol-a-guard.md
1. Fix the false-positive hard stops — lib/guard.js, tests/guard-false-positives.test.js
2. The `preanswer.rules` grammar and profile key — lib/preanswer-rules.js, lib/profile.js, docs/01-guide/profile.md
3. Apply the rules in the guard — hooks/guard.js, tests/guard-user-rules.test.js
4. `profile show` prints the rules in effect — scripts/task.js, tests/profile-show-rules.test.js

B station 與 gate 頁 — docs/90-agent/plans/2026-11-10-patrol-b-station.md
1. Gate hook adopts a report written in the task's worktree — hooks/gate.js
2. gatereport reads plan, verify and audit reports — lib/gatereport.js
3. The gate tab draws every stage's decisions — assets/station/gate-tab.js, assets/station/i18n.js, docs/90-agent/reference/station.md
4. The phone's gate pane shows the decisions — lib/mobile.js, assets/station/mobile.js
5. Measure the real pages at 305px and fix what survives — assets/station/station.css (sonnet, high)
6. Screenshot-directory copy and the weekly zero cell — assets/station/gate-tab.js, assets/station/weekly-page.css

C hook 計時 — docs/90-agent/plans/2026-11-10-patrol-c-timing.md
1. timing.js, the file format and the summary — lib/timing.js
2. run() times every hook — lib/hook.js
3. stop.js says how many runs were slow — hooks/stop.js

D suite 減半 — docs/90-agent/plans/2026-11-10-patrol-d-suite.md
1. aliveOthers 與 halveFor — lib/suite.js
2. suite.js 起跑前減半 — scripts/suite.js

E 標題測試 — docs/90-agent/plans/2026-11-10-patrol-e-title.md
1. Trap `.jsonl` files and three cases that need them — tests/title.test.js

G TODO 檢查調整與 URL 獨立一行 — docs/90-agent/plans/2026-11-10-patrol-g-todo.md
1. `todo.js new` asks for 「完成條件：」 — lib/todo.js, scripts/todo.js
2. todo-check warns on thin body, no reason and long title — scripts/todo-check.js, scripts/station.js
3. skills fankeel, build and audit say what an entry body carries — skills/*/SKILL.md
4. skills land, retro-all and init say the same — skills/*/SKILL.md
5. the build implementer's TODO line names the three parts — lib/stages.js:765
6. the URL rule in INIT and LINK_RULE — lib/stages.js, tests/render.test.js, tests/stages.test.js
7. the skill sentence about the station url — skills/fankeel/SKILL.md
8. the reference pages stop quoting the 200-character rule — docs/90-agent/reference/todo.md, registry.md

H 突變擴大抽樣 — docs/90-agent/plans/2026-11-10-patrol-h-mutation.md
1. Sampler excludes a prior batch and combines two — scripts/mutation-sample.js
2. Pick the second batch and run it (in-session) — .fankeel/build/patrol-h/
3. Write the combined result into the report, TODO entry and sources row (in-session) — docs/90-agent/reports/2026-11-10-test-mutation-sample.md

constraints: 9–12 lines per plan, from map.md, CLAUDE.md, package.json and the tests
lint: clean on all 7
reviewer: 7 reviewers; A clean; B 3, C 4, D 4, E 3, G 6, H 5 gaps, all fixed
merge: group F (URL) folded into G — both edit lib/stages.js, tests/stages.test.js, skills/fankeel/SKILL.md
intends: `task.js intends` takes one plan per call, so only group A's paths are recorded; no live neighbour this run

```json gate
{
  "plain": {
    "done": "八組各派一個 writer 寫 plan，URL 組因為和 TODO 組改同樣的檔案而併進去，七份 plan 各有一個 reviewer 審過。",
    "result": "七份 plan 共 27 個任務，lint 全部乾淨，reviewer 找到的 25 個缺口都修好了。",
    "decide": "要不要照這七份 plan 進 build；B 組量 305px 那一項用 sonnet high，比底線高一級。",
    "risk": "G 組注入區塊加完只剩 2 字餘裕，是從 plan 數字算的，沒實際跑；intends 只記到 A 組的路徑。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這七份 plan 開工？",
      "options": [
        {"label": "Go to Build (Recommended)", "description": "核准七份 plan 共 27 個任務開始 build：除 H 組兩項在本 session 跑，其餘派 sonnet implementer；B 組量 305px 一項用 sonnet high。"},
        {"label": "Stay in Plan", "description": "沒有待決的問題；要改某組的任務切法或模型時選這個。"},
        {"label": "暫停", "description": "先不開工，next 設為「plan 已過審，從 build 開始」，之後用 /fankeel 回來。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "plan 已過審：七組 27 個任務，從 build 開始。"
}
```
