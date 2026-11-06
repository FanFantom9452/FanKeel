docs/90-agent/plans/2026-11-06-patrol-index.md — 9 組，55 tasks

1. A guard 判讀 — 5 tasks — lib/guard.js、hooks/guard.js、agents/fankeel-brain.md
2. B 渲染審查升級 — 13 tasks — scripts/render.js、lib/layout.js、agents/fankeel-render-reviewer.md、agents/fankeel-mockup.md、skills/fankeel-design/SKILL.md
3. C brief 與注入 — 5 tasks — lib/render.js、hooks/inject.js、hooks/resume.js、lib/tunenote.js
4. D eval — 2 tasks — scripts/eval.js、docs/90-agent/reference/evals.md
5. E 監控站與手機頁 — 9 tasks — assets/station/*、lib/registry.js、scripts/record.js、hooks/pane-bar.ts、lib/mobile.js
6. F todo／task／land — 6 tasks — lib/todo.js、scripts/task.js、scripts/record.js、docs/90-agent/todo/ Blocked 條目
7. G suite／commit／archive／skills — 5 tasks — scripts/suite.js、scripts/commit.js、scripts/archive.js、scripts/skills-check.js
8. H hooks 與 gate 檢查 — 6 tasks — lib/handoff.js、.claude-plugin/plugin.json、hooks/leave.js、hooks/agent-end.js、scripts/await.js、scripts/gate-check.js
9. I survey 與量測小修 — 4 tasks — scripts/orient.js、scripts/survey.js、lib/diagram/measure.js、scripts/design-lint.js

build order: A、D、E、G、H、I 同時開；C 等 A；F 等 E；B 等 C 與 F。
dispatch: 53 個 implementer sonnet；B Task 6 用 opus（CDP 重試與事件狀態要一起推理）；E Task 7 是 user——在真的 iPhone 上掃配對 QR。
constraints: 各組從 CLAUDE.md、測試與 map.md 生成
lint: 9 份都是 `fankeel ledger — lint: clean`
reviewer: 9 位，A 2、B 3、C 2、D 3、E 1、F 2、H 1、I 1 個缺口，已修；G clean
intends: task.js intends 一次只收一份，只記到 A 組的 12 個路徑，其他組沒進 intends（只影響撞檔提醒）。
偏離條目：「brain build 段改依站渲染」只做 worktree 半段，commit 檔半段受 BRIEF_MAX 9500 限制，條目縮小後保持開啟；「短版回 null 的 hook 測試」斷言改為 `Never end a stage silently`。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : TODO 全表盤點","options":[{"label":"Go to Build (Recommended)","description":"核准這 9 份組計畫共 55 個 task，照索引的 build order 開工；53 個 sonnet、1 個 opus（B Task 6），iPhone 掃 QR 那一步由你親手做。"},{"label":"Stay in Plan","description":"沒有懸而未決的決定；選這個代表你要改某組的拆法或某條的做法。"},{"label":"暫停","description":"停在 plan；next 設為「plan 已過 lint 與審查，等核准進 build」。"}],"multiSelect":false}]}
```
