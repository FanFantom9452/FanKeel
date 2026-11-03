# 前端設計：角色分畫面少點擊 — plan

docs/90-agent/plans/2026-11-03-saas-user-map.md — 7 tasks

1. survey writes the user map — skills/fankeel-survey/SKILL.md, lib/stages.js, skills/registry.json, tests/survey-user-map.test.js, tests/stages.test.js
2. design lays out each role's flow before the mockup — skills/fankeel-design/SKILL.md, lib/stages.js, skills/registry.json, tests/design-user-map.test.js, tests/stages.test.js
3. the design guide's Operate section — skills/fankeel-design/design-guide.md, tests/design-guide-operate.test.js
4. the mockup agent marks roles and draws extreme data — agents/fankeel-mockup.md, tests/mockup-roles.test.js
5. render.js --layout measures what does not fit — lib/layout.js, scripts/render.js, tests/render-layout.test.js
6. the render reviewer reads data-roles and the layout — agents/fankeel-render-reviewer.md, tests/render-reviewer-layout.test.js
7. fankeel's own user map, and the pipeline page — docs/02-architecture/users.md, docs/02-architecture/pipeline.md, tests/users-doc.test.js

constraints: 11 lines, from map.md, package.json and the tests that pin the caps
lint: fankeel ledger — lint: clean
reviewer: 3 gaps, fixed（完成標準無對應 → `--layout` 加 `largest`／`firstScreen`，其餘標 verify；非 guest 記 `layout: null` 寫明；Files 標註）
groups: 4 — {1,3,5} {2,7} {4} {6}；dispatch 每 task 一個 implementer, opus
注意：stages.js 的注入離 2400 上限 survey 剩 19、design 剩 49 字元，所以兩站都只改「讀 skill」那句，spec 已同步。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 前端設計：角色分畫面少點擊","options":[{"label":"Go to Build (Recommended)","description":"同意 docs/90-agent/plans/2026-11-03-saas-user-map.md 的 7 個 task（lint clean、reviewer 3 處已修），開始 build：7 個 implementer，opus，分 4 組。"},{"label":"Stay in Plan","description":"沒有待決的 plan 問題；想改拆法或某個 task 時選這個。"},{"label":"暫停","description":"先停在 plan；next 會設成「照 plan 開始 build 7 個 task」。"}],"multiSelect":false}],"next":"照 plan 開始 build 7 個 task"}
```
