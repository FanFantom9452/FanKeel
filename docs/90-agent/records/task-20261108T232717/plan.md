docs/90-agent/plans/2026-11-09-saas-webapp-design-rules.md — 3 tasks

1. saas 規則模組 — skills/fankeel-design/rules/saas.md, tests/design-rules.test.js, tests/design-rules-saas.test.js
2. --saas 載入 — lib/designtraits.js, scripts/design-traits.js, skills/fankeel-design/SKILL.md, tests/design-traits-saas.test.js
3. 網頁版 App 規則 — skills/fankeel-design/rules/mobile-web.md, tests/design-rules-webapp.test.js

constraints: 7 lines, from package.json and tests (no CLAUDE.md in the repo)
lint: clean
reviewer: 3 gaps; 2 fixed, 1 kept (`Create:` is not a kind lint accepts, so the line stays `Modify:` and says it is a new file)

規則有 84 條 SaaS、21 條 PWA，來自 saas-sources.md；空白表格欄沿用 operate.md 的灰色破折號，未採 Primer。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 強化 SaaS 與網頁版 App 設計規則，3 個任務，要開工嗎？","options":[{"label":"Go to Build (Recommended)","description":"批准 plan 並開工，三個 implementer（sonnet）依序完成 3 個任務。"},{"label":"Stay in Plan","description":"留在 plan 站調整任務或規則範圍。"},{"label":"暫停","description":"先停在這裡，plan 保留，之後再決定。"}],"multiSelect":false}],"next":"暫停：plan 完成，待決定進 build"}
```
