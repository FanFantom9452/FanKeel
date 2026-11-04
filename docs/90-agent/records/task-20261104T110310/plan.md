# plan — 處理審查結論

docs/90-agent/plans/2026-11-04-review-findings.md — 7 tasks

1. sensitive.js 的 git 呼叫加 timeout — lib/sensitive.js, hooks/pane-bar.ts
2. 末站 approval 句子改通順、brief context 標頭註明是事實 — lib/render.js, tests/render.test.js
3. inject.js 首次寫入改成帶鎖 — hooks/inject.js
4. brain 的 git add/commit 被 deny、唯讀 agent 可跑 context.js add — lib/guard.js, hooks/guard.js
5. budget.js 只在手機接上時寫入 — hooks/budget.js, tests/phone-steps.test.js
6. 修兩處 skill 文字 — skills/fankeel/SKILL.md, skills/fankeel-land/SKILL.md
7. dist 開 sparse-checkout — README.md

constraints: 6 lines, from CLAUDE.md and the test suite
lint: fankeel ledger — lint: clean
reviewer: 6 gaps, fixed. {{NEXT}} 維持原樣，改成在 render.js 裡替換末站句子；補上 phone-steps 測試；context.js clear 的子句改為必要；移除不存在的 reference-size glob；SKILL.md:408 一併修正；Task 7 加上快取檢查。
struck: skill 瘦身另開一個任務處理。它會動到 17 個檔，需要先有 eval baseline，也要等設計 skill 那個 session land。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : 處理審查結論與 pstack 比較","options":[{"label":"Go to Build (Recommended)","description":"7 個任務：1–5 派 sonnet implementer，6、7 在 session 內直接做。build 由站 agent 執行。計畫：docs/90-agent/plans/2026-11-04-review-findings.md"},{"label":"Stay in Plan","description":"沒有未決的決定；skill 瘦身已定為另開任務。"},{"label":"暫停","description":"先放著，不做任何改動。"}],"multiSelect":false}],"next":"build：7 個任務，瘦身另開任務"}
```
