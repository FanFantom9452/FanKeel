# Plan — 畫面任務配方

docs/90-agent/plans/2026-11-09-screen-jobs.md — 5 tasks

1. 規則模組 — skills/fankeel-design/rules/screen-jobs.md, tests/design-rules.test.js, tests/design-rules-screen-jobs.test.js
2. 依 kind 載入 — lib/designtraits.js, tests/design-traits.test.js
3. 站別規則 — skills/fankeel-survey/SKILL.md, skills/fankeel-design/SKILL.md, skills/fankeel-design/design-guide.md, tests/skill-size.test.js, tests/design-screen-jobs-docs.test.js
4. 標記與量測 — agents/fankeel-mockup.md, lib/layout.js, agents/fankeel-render-reviewer.md, tests/render-layout.test.js
5. 兩條 lint — scripts/design-lint.js, tests/design-lint-jobs.test.js

constraints: 10 lines，來自專案測試與 package.json
lint: clean
reviewer: 無缺漏；1 項不採用（新檔標 `Modify:`，但 Files 區塊只有 Modify、Read、Test 三種，文字已註明 new module）

與其他進行中的 task 重疊：TODO 全表盤點（land）— `tests/skill-size.test.js`；@janm_ux（build）— `tests/design-rules.test.js`、`lib/designtraits.js`。計畫的編輯都以內容定位，不靠行號。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 畫面任務配方，要照這 5 個任務開始 build 嗎？","options":[{"label":"Go to Build (Recommended)","description":"開始實作 5 個任務，各派 1 個 sonnet implementer；有兩個 task 正改到相同檔案。"},{"label":"Stay in Plan","description":"沒有待決事項；想改任務切分或範圍時選這項。"},{"label":"暫停","description":"停在 plan，不動程式，之後再接手。"}],"multiSelect":false}],"next":"plan 完成，等你決定是否進 build"}
```
