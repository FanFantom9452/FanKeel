# TODO 全表盤點 — plan

docs/90-agent/plans/2026-11-03-patrol-spend.md — 4 tasks

1. 「主對話 1h cache write 佔 29%」補 11-03 重量與結論 — docs/90-agent/todo/spend-6.md
2. Blocked 重新蓋章（一）— station-70.md, audit-1.md, build-1.md
3. Blocked 重新蓋章（二）— docs-1.md, foreign-1.md, model-4.md
4. Blocked 重新蓋章（三）— security-1.md

constraints: 7 lines, from the survey record, profile and spend-6's body (no CLAUDE.md; map.md carries none for todo entries)
lint: fankeel ledger — lint: clean
reviewer: clean
rule conflict: FILE_CAP 3 beats the patrol's one-commit-per-batch rule; the seven restamps land as three commits in one stage.

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : TODO 全表盤點","options":[{"label":"Go to Build (Recommended)","description":"核准這份 4 個 task 的計畫並開始 build：spend-6 補 11-03 重量（28% → 15%）並寫結論可結案，七條 Blocked 蓋今天的章，分三個 commit；結案留給 land。"},{"label":"Stay in Plan","description":"沒有待決的事；只有你想改 spend-6 結論的寫法或不結案時才留下。"},{"label":"暫停","description":"先停在 plan；next 會設成「照 2026-11-03-patrol-spend.md 開始 build」。"}],"multiSelect":false}]}
```
