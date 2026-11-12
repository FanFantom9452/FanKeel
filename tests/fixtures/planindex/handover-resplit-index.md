---
status: design-intent
---

# 攔截日誌、誤判清理、plan 關卡交棒 — 依 2026-11-12 規則重拆的索引

**Spec:** [2026-11-11-plan-handover-design.md](2026-11-11-plan-handover-design.md)

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/intercepts.js` | A1 | A2、B | `record(root, row) → boolean`；`summary(root, opts) → {total, byRule, recent}` |
| registry 欄 `handoverAt` | A4 | A2、A5 | `handover(root, sid, answers, rules)`；`handedOver(data) → boolean` |

## 分組

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A1 日誌 | [a1.md](a1.md) | §1 日誌、掛點、彙總 | `lib/intercepts.js`、`lib/hook.js`、`hooks/stop.js`、`scripts/sessions.js`、`tests/intercepts.test.js`、`tests/sessions-intercepts.test.js` | 600 | `lib/intercepts.js` | none |
| A2 誤判 | [a2.md](a2.md) | §2 | `lib/guard.js`、`hooks/guard.js`、`lib/plain.js`、`lib/askreply.js`、`tests/guard-false-positives.test.js`、`tests/stop-ask-reply.test.js`、`tests/guard-scratch-writes.test.js`、`tests/guard-split.test.js` | 700 | none | A1、A4 |
| A3 交棒選項 | [a3.md](a3.md) | §3 關卡選項 | `lib/stages.js`、`lib/render.js`、`lib/handoff.js`、`tests/stages-preanswer.test.js` | 500 | none | none |
| A4 交棒寫入與換站 | [a4.md](a4.md) | §3 resume、換站順序 | `lib/registry.js`、`hooks/resume.js`、`scripts/task.js`、`tests/gate-preanswer.test.js`、`tests/task-stage-order.test.js` | 700 | `handoverAt` | A3 |
| A5 收工清單與站內題 | [a5.md](a5.md) | §3 收工清單、站內題 | `lib/queued.js`、`hooks/gate.js`、`skills/fankeel-build/SKILL.md`、`tests/gate-plain.test.js`、`tests/land-queue.test.js`、`tests/gate-handover.test.js` | 600 | none | A4 |
| B station 攔截摘要 | [b.md](b.md) | §1 第五個 bullet | `lib/station.js`、`assets/station/session-page.js`、`assets/station/session-page.css`、`assets/station/live-page.js`、`assets/station/live-page.css` | 500 | none | A1 |
| C 決定頁與規則頁 | [c.md](c.md) | §3 最後兩個 bullet | `docs/03-decisions/2026-11-11-plan-handover.md`、`docs/90-agent/reference/enforcement.md` | 200 | none | A1、A2、A3、A4、A5 |

build order: A1、A3、B 同時開工；A4 等 A3；A2 與 A5 等 A4；C 最後。
