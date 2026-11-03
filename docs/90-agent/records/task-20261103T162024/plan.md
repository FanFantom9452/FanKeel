docs/90-agent/plans/2026-11-04-researcher-agent.md — 5 tasks

1. researcher agent 檔與 manifest — agents/fankeel-researcher.md, .claude-plugin/plugin.json
2. 參考頁改為十六個 agent — docs/90-agent/reference/subagents.md, docs/01-guide/what-runs.md
3. survey、design、judge 可派 researcher — lib/stages.js, agents/fankeel-brain.md, agents/fankeel-judge.md
4. survey、design skill 寫明何時派 — skills/fankeel-survey/SKILL.md, skills/fankeel-design/SKILL.md
5. fast 條目以 abandoned 結案 — docs/90-agent/reference/model-choice.md, docs/90-agent/todo/model-4.md

constraints: 10 lines, from map.md
lint: clean
reviewer: 5 gaps, 4 fixed (1 no change: Files has no Create kind)

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : TODO 全表盤點","options":[{"label":"Go to Build (Recommended)","description":"核准這份計畫並開始 build：5 個 task，Task 1、5 一組，2、3、4 一組；implementer 用 sonnet，Task 5 在本 session 做（要用 commit 的 sha 結案 TODO）。"},{"label":"Stay in Plan","description":"沒有待決的問題；真實研究那一項要等發版後才能跑，已在 Coverage 註明留給 verify。"},{"label":"暫停","description":"next 設為：從 build 開始，跑 docs/90-agent/plans/2026-11-04-researcher-agent.md 的 5 個 task。"}],"multiSelect":false}],"next":"build：跑 2026-11-04-researcher-agent.md 的 5 個 task"}
```
