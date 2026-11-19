---
status: design-intent
task: task-20261119T071043
---

# 派工量測 Implementation Plan — index

**Spec:** [2026-11-19-dispatch-measures-design.md](2026-11-19-dispatch-measures-design.md)
**Planned at:** c6588d8

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `measure` (registry entry) | A | D | `d.measure = { tier: 'spike'\|'bounded'\|'architectural'\|'patrol', tierFrom: 'class'\|'todo'\|'route', planTasks?: { [planPath: string]: number }, files?: number, filesFrom?: 'merge'\|'claims' }` |
| `gates[].outcome` / `gates[].reason` | B | D | `outcome: 'go'\|'back'\|'stay'\|'other'\|'typed'\|null`；`reason?: string`（typed：picked 原文；back／stay：被選選項的 description，經 `DESCRIPTION_LEN` 截斷） |
| `scripts/task.js` | A | D | D 只讀不改：grep `measure` 的寫入點，核對與上面 `measure` 形狀一致 |
| `lib/gates.js` | B | D | D 只讀不改：grep `outcome`、`reason`，核對與上面 gates 形狀一致 |
| guard 拒絕訊息 | C | D | `fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor <值>）`，PreToolUse deny |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A measure | [2026-11-19-dispatch-measures-a-measure.md](2026-11-19-dispatch-measures-a-measure.md) | §1, §3 | `scripts/task.js`, `tests/measure-tier.test.js`, `tests/measure-size.test.js` | 260 | `measure` | none |
| B gates | [2026-11-19-dispatch-measures-b-gates.md](2026-11-19-dispatch-measures-b-gates.md) | §2 | `lib/gates.js`, `tests/gates-outcome.test.js`, `tests/leave.test.js` | 140 | `gates[].outcome` / `gates[].reason` | none |
| C guard | [2026-11-19-dispatch-measures-c-guard.md](2026-11-19-dispatch-measures-c-guard.md) | §4 | `hooks/guard.js`, `tests/guard-model.test.js`, `tests/guard.test.js` | 140 | guard 拒絕訊息 | none |
| D docs | [2026-11-19-dispatch-measures-d-docs.md](2026-11-19-dispatch-measures-d-docs.md) | §5 | `docs/90-agent/reference/registry.md` | 60 | none | A, B, C |

build order: A, B, C at once; D after all three.
