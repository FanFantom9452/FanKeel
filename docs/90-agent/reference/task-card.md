---
status: current
last_verified: 2026-11-26
source_of_truth: lib/taskcard.js, scripts/record.js, scripts/task.js, scripts/land.js, lib/gatepage.js
---

# The task card, section by section

`card.md` is what a finished task leaves in its records directory
(`docs/90-agent/records/task-<stamp>/card.md`): `lib/taskcard.js` `cardMd`
composes it from `cardInputs`, and `scripts/record.js` `fileClosing` writes and
commits it. This page is its schema; `lib/taskcard.js` `SECTIONS` holds the same
rows and `tests/task-card-schema.test.js` fails when the two disagree.

## When a card is written

- `task.js land` — the land is recorded, then the card is written and committed.
- `land.js clean` — written again, so a land report written after `task.js land` is filed too; only what changed is said.
- `task.js down` at land on a route holding `land`, when `task.js land` never ran — the card is still written, and its head carries the line `land: not recorded`. `land.js clean` on such a task does the same and says `record: land not recorded — card written without it`. Neither blocks the stand-down.

## Above the sections

- `# 任務卡：<task>` — the task name.
- `總耗時：<span>　拆出任務：<n> 個` — the sum of the stage rows, and the task count from the plan report (`無` with no plan stage, `讀不到` when the report cannot be read).
- `land: not recorded` — only on a card written with no land record.

## Sections

`shown` is what a reader of the card puts on the first screen (`default`) or behind a fold (`folded`). Every section is always written; one with nothing in it says `無`.

| section | produced by | when | required | shown |
|---|---|---|---|---|
| `## 要求` | record.fields.ask (record.js write), else the task name | task.js land; land.js clean; task.js down at land | yes | default |
| `## 決定` | handoff.answeredOf: each answered gate, question and answer | task.js land; land.js clean; task.js down at land | yes | default |
| `## 各站` | stageRows: registry moves, spend and burn | task.js land; land.js clean; task.js down at land | yes | folded |
| `## 攔截` | intercepts.summary for task-<stamp> | task.js land; land.js clean; task.js down at land | yes | folded |
| `## Commit` | git log by the Fankeel-Task trailer | task.js land; land.js clean; task.js down at land | yes | default |
| `## 檔案` | git log --name-only by the same trailer | task.js land; land.js clean; task.js down at land | yes | folded |

## Old cards

Cards written before this page are not rewritten. `lib/gatepage.js` `parseCardMd` reads any card by its `##` headings and ignores the lines above the first one, so an old card and one carrying `land: not recorded` read the same.

## Not yet on the card

The board diagram of what changed, a risk-graded evidence section and the design-redo count wait for the board-diagram task (`docs/90-agent/todo/land-23.md`).
