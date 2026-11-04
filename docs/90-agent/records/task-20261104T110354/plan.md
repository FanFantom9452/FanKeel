# plan — 提煉 71 個設計 skill 進 fankeel-design

docs/90-agent/plans/2026-11-04-design-rule-modules.md — 7 tasks

1. traits pick the modules — lib/designtraits.js, scripts/design-traits.js, tests/design-traits.test.js
2. the operate module — skills/fankeel-design/rules/operate.md, tests/design-rules-operate.test.js
3. the mobile-web module — skills/fankeel-design/rules/mobile-web.md, tests/design-rules-mobile-web.test.js
4. the motion module — skills/fankeel-design/rules/motion.md, tests/design-rules-motion.test.js
5. the a11y module — skills/fankeel-design/rules/a11y.md, tests/design-rules-a11y.test.js
6. the data-extremes module — skills/fankeel-design/rules/data-extremes.md, tests/design-rules-data-extremes.test.js
7. wire into mockup and review — design-guide.md:9-11, agents/fankeel-mockup.md:18-25, skills/fankeel-design/SKILL.md:123, tests/design-rules.test.js

constraints: 7 lines, from map.md, package.json and the design-guide tests
lint: fankeel ledger — lint: clean
reviewer: 5 gaps, fixed（Task 7 行號兩處、CJK 行高跨檔檢查、字級限制改窄、transitions.dev 全樹檢查）

全部 implementer, opus（architectural 的下限）。Task 1–6 互不共用檔案可同時跑，Task 7 等前六個完成。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 提煉 71 個設計 skill 進 fankeel-design","options":[{"label":"Go to Build (Recommended)","description":"照 docs/90-agent/plans/2026-11-04-design-rule-modules.md 開工，7 個任務都用 opus。Task 1–6 同時跑，Task 7 最後接線。"},{"label":"Stay in Plan","description":"沒有未決事項；想調整任務切法、模組內容來源或測試門檻就留在這站。"},{"label":"暫停","description":"先放著，不做任何改動，之後再回來。"}],"multiSelect":false}]}
```
