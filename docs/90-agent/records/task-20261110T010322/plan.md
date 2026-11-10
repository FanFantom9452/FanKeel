# Plan — 依專案性質分流設計規則

docs/90-agent/plans/2026-11-10-design-rules-by-nature.md — 4 tasks

1. Three rule modules — skills/fankeel-design/rules/universal.md, landing.md, app.md, tests/design-rules-nature.test.js, tests/design-rules.test.js
2. Loading by nature — lib/designtraits.js, scripts/design-traits.js, tests/design-traits-nature.test.js, tests/design-traits.test.js, tests/design-traits-saas.test.js
3. Skills name the nature: line — skills/fankeel-survey/SKILL.md, skills/fankeel-design/SKILL.md, tests/design-nature-skills.test.js, tests/skill-size.test.js
4. Decision page（in-session）— docs/03-decisions/2026-11-10-design-rules-by-nature.md, 2026-11-09-saas-webapp-design-rules.md, docs/README.md, tests/design-nature-decision.test.js

constraints: 9 lines, from map.md, package.json and the test suite
lint: fankeel ledger — lint: clean
reviewer: 4 lines — 1 gap fixed (11-09 頁一句話也改原生那句); 2 are the plan format (Files kinds); 1 left (design-guide.md:29 no change, judgement call)
intends: warn — TODO 全表盤點 @ build also writes docs/README.md (Task 4 adds one row)

```json gate
{"plain":{"done":"寫好 4 個任務的 plan，lint 乾淨，reviewer 找到的一處漏改已補","result":"任務 1–3 派 sonnet，任務 4 在這個 session 寫決定頁","decide":"要不要核准 plan 開始 build","risk":"測試都還沒跑過；另一個 session 也在寫 docs/README.md"},"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 依專案性質分流設計規則，核准 plan？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"核准 4 個任務並開始 build：三個規則檔、designtraits 讀 nature:、兩份 skill、決定頁"},{"label":"Stay in Plan","description":"沒有未決的決定；要改規則條文或任務切法時選這個"},{"label":"暫停","description":"停在 plan，next 設為「核准 design-rules-by-nature plan 後進 build」"}]}],"next":"核准 design-rules-by-nature plan 後進 build"}
```
