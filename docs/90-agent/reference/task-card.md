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
- `task.js down` — every stand-down, at any stage, writes the card again and files the `land.md` that exists at that moment beside it. A second write of the same card is `unchanged`.

## Above the sections

- `# 任務卡：<task>` — the task name.
- `狀態：已收尾` | `狀態：停在 <stage>` | `狀態：收尾沒記錄` — 已收尾 when the registry has a land record and `land.md` exists; 收尾沒記錄 at land with no land record; else the stage the task stopped at. It replaces the old `land: not recorded` line.
- `停下原因：<reason>` — only when not 已收尾: what `task.js down --reason` was given, else `沒寫原因`.
- `最後一題：<header>→<picked>` — only when not 已收尾: the newest gate, from the transcript, else from the registry's `gates`; `未回` when it was never answered, `無` with no gate.
- `總耗時：<span>　拆出任務：<n> 個` — the sum of the stage rows, and the task count from the plan report (`無` with no plan stage, `讀不到` when the report cannot be read).

Under the `## 各站` table, beside `收尾距離`, `設計重來：<n> 次（停留|退回）` when the route has design: `lib/redocount.js` `redoCount`, the `Stay in Design` answers (停留) or the returns to design in `moves` (退回).

## Sections

`shown` is what a reader of the card puts on the first screen (`default`) or behind a fold (`folded`). Every section is always written; one with nothing in it says `無`, except the two below that say it in words.

| section | produced by | when | required | shown |
|---|---|---|---|---|
| `## 要求` | record.fields.ask (record.js write), else the task name | task.js land; land.js clean; task.js down | yes | default |
| `## 做到了沒` | promisesOf: the R bullets of design.md, lib/thread.js commits and evidence | task.js land; land.js clean; task.js down | yes | default |
| `## 還欠` | owedOf: promises neither run nor struck, reports not written, the stop | task.js land; land.js clean; task.js down | yes | default |
| `## 決定` | handoff.answeredOf, the transcript design gates, then d.gates | task.js land; land.js clean; task.js down | yes | default |
| `## 各站` | stageRows: registry moves, spend and burn | task.js land; land.js clean; task.js down | yes | folded |
| `## 攔截` | intercepts.summary for task-<stamp> | task.js land; land.js clean; task.js down | yes | folded |
| `## Commit` | git log by the Fankeel-Task trailer | task.js land; land.js clean; task.js down | yes | folded |
| `## 檔案` | git log --name-only by the same trailer | task.js land; land.js clean; task.js down | yes | folded |

`## 做到了沒` has one row per `- R<n>` of the task's design.md, `- R<n>｜<state>｜<promise>｜<proof>`. The state is 有實跑 when a verify evidence table (`| R | 主張 | 證據 |`) names the id, and the proof is that verify report's repo-relative path in the records directory, `<records>/task-<stamp>/verify-<n>.md`; 只有 commit when only a commit reaches it, and the proof is its sha — `<sha9>` when the commit's `Fankeel-Req` trailer names the id, `<sha9> (Covers)` when the commit has no trailer and reached the id through its task's `**Covers:**` line; 劃掉 for `- ~~R<n> …~~ — <why>`, with the why; else 沒做. A design with no `R` bullet prints `這個任務沒有列出承諾`. Commit moved behind the fold: a commit shows the code changed, not that the promise was met.

`## 還欠` has one row per thing still owed, `- <你|agent>｜<what>｜<link>`: a promise only committed (agent), one not done (你, to do or strike), a stage report not written (agent), and the stop of a task that did not land (你, linked to `[關卡](#/work/<id8>/gate)`). A row with no gate link takes the first TODO id the task closes (the registry's `todo`, from `task.js start --todo`). A link is one of four forms — a TODO id, `gate` or words ending in 關卡, `[text](#/…)`, a repo-relative file path — else `無`. With none it prints `沒有還欠`.

## Old cards

Cards written before this page are not rewritten. `parseCardMd` (lib/gatepage.js) reads any card by its `##` headings and ignores the lines above the first one, so an old card and one with the `狀態：` head read the same in every old field; the head adds `status`, and a stopped task adds a stop row under `## 還欠`, which an old card reads as empty.
