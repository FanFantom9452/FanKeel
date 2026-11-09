---
status: design-intent
---

# TODO patrol 3 — plan index

**Goal:** build the 15 entries survey marked `do now`, plus the 30-file mutation sample the user chose for test-22.
**Spec:** [../records/task-20261109T165529/survey.md](../records/task-20261109T165529/survey.md)

The route has no design stage, so the survey report and each `docs/90-agent/todo/<id>.md` are the spec: "spec sections" below are TODO ids.

User decisions at the survey gate:

- phone-qr-1 and phone-qr-2 stay open, to be verified the next time a phone is in use anyway. No task here.
- test-22: sample 30 test files, measure the kill rate and list the results. The user decides which tests go; this plan deletes none.

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A station | [2026-11-10-todo-patrol-3-a-station.md](2026-11-10-todo-patrol-3-a-station.md) | gate-28, station-83, station-84, station-85, station-86, station-87, station-a11y-1, station-a11y-3, station-layout-1, station-layout-2 | `assets/station/*`, `lib/handoff.js`, `skills/fankeel-survey/SKILL.md` and the tests each entry names | none — no other group calls into these files | none |
| B rules | [2026-11-10-todo-patrol-3-b-rules.md](2026-11-10-todo-patrol-3-b-rules.md) | judge-7, record-3, test-22, test-23, todo-8, spend-6 | `scripts/judge.js`, `lib/gatepage.js`, `scripts/migrate.js`, `lib/act.js`, `lib/todo.js`, `scripts/todo-check.js`, `scripts/usage-compare.js` and the tests each entry names | none — no other group calls into these files | none |

build order: A and B run at once; neither waits for the other.
