# Plan — 主控機器輪瘦身

docs/90-agent/plans/2026-11-06-controller-machine-turns.md — 3 tasks

1. 從 transcript 判斷這輪是不是機器事件 — lib/context.js, tests/context-machine.test.js
2. 機器輪的短版 controller 區塊 — lib/render.js, tests/render-machine.test.js
3. inject.js 分流、registry `machine` 欄、registry.md — hooks/inject.js, lib/registry.js, docs/90-agent/reference/registry.md, tests/inject-machine.test.js

constraints: 10 lines, from map.md, CLAUDE.md, package.json and the tests
lint: fankeel ledger — lint: clean
reviewer: 6 lines — 3 fixed (docs-check step, tests/tmp.js Read, design note on the threshold); 1 not a gap (suites kept green are not Test entries); 1 kept (lib/stages.js Read is what HUMAN_ONLY matches); 1 handed to verify (SKILL.md:132/:504 "every prompt" wording)
intends: none

D 已撤（使用者在 plan 站選定）；design 的門檻 900 改為 1,400／1,600（build 實測 1,279）。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 主控機器輪瘦身","options":[{"label":"Go to Build (Recommended)","description":"核准 docs/90-agent/plans/2026-11-06-controller-machine-turns.md 的 3 個任務：context.js 判斷機器輪、render.js renderMachine、inject.js 分流加 registry machine 欄；只做 A，D 已撤。"},{"label":"Stay in Plan","description":"沒有待決的決定。"},{"label":"暫停","description":"next 設為「Build：照 2026-11-06-controller-machine-turns.md 跑 3 個任務」。"}],"multiSelect":false}]}
```
