---
status: current
last_verified: 2026-11-29
source_of_truth: the split section of skills/fankeel-plan/SKILL.md until 2026-11-29, moved here by docs/90-agent/plans/2026-11-29-handoff-sweep-design.md R3
---

# Splitting a plan that will not fit

Read this when the plan stage judges the plan will not fit, before any task is written; every other rule stays in [SKILL.md](SKILL.md).

Split it, before any task is written, when either holds:

- the plan would run to more than `TASK_CAP` (3) tasks or `LINE_CAP` (800)
  lines of code in its language fences (`lib/planindex.js`) — until
  2026-11-12 the bar was more than 8 tasks in one file group;
- a `context:` line has appeared during this plan stage — `contextLine`
  (`lib/context.js`) prints one once `BUSY` (400000) tokens are in play or
  anything has been dropped.

The shape is an index plus one ordinary plan per group:

- `<plan bucket>/<stem>-index.md` — the same frontmatter and `**Spec:**`
  line, then `## 共用介面` — each name one group takes from another, who
  produces it, who uses it, its exact shape — then the groups table and a
  `build order:` line saying which groups run at once and which wait for which:

  ```markdown
  | 名字 | 產出組 | 使用組 | 精確形狀 |
  |---|---|---|---|
  | `lib/suite.js` | A | B | `declared(tree) → { daily, nightly } \| null` |

  | group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
  |---|---|---|---|---|---|---|
  | A suite | [<stem>-a-suite.md](<stem>-a-suite.md) | §1 | `lib/suite.js`, `tests/suite-tiers.test.js` | 300 | `lib/suite.js` | none |
  ```

  An older index parses the same:
  `| group | plan file | spec sections | files | interface it exposes | depends on |`,
  no `est. lines`; with no `## 共用介面` every crossing lints as a finding.

- `<plan bucket>/<stem>-<group>.md` per row — header, Global Constraints,
  Risks, tasks and a Coverage of its own spec sections, so
  `ledger.js --plan <group file>` reads it unchanged and keeps it a ledger of
  its own (`ledgerPath`, `lib/ledger.js`, keys on the basename).
- The index is this task's own. Before writing `<stem>-index.md`, when that
  file already exists and its frontmatter `task:` names another task, or it
  has no `task:` line, write `<stem>-2-index.md` instead — the smallest
  `<stem>-<n>` from 2 with no index on disk — and name the group plans from
  that stem. The index's frontmatter carries `task: task-<started>`.

A row's `owns` cell is the only place its paths may appear under `Modify:`
or `Test:`; another group lists them under `Read:` and waits for that group
in `depends on`. A directory entry owns what is under it, except a file
another row names inside it. A group over either cap is cut again along the
spec's numbered sections; the number of groups has no cap.

`node <plugin>/scripts/ledger.js --plan <index> lint` checks the written
group plans: `group <g>: <n> tasks > 3`;
`group <g>: est. <n> lines > 800` (the row's number or fence lines, the larger); `<path>: owned by <g1> and <g2>`;
`group <g>: <name> from group <g2> is not in 共用介面`;
`group <X> depends on unknown <Y>` (a `depends on` code no row has — the cell splits on commas, `、` and spaces, and `none`, `—`, backticked text and words in parentheses are no code);
`group <g>: Task <n> runs <command> — <why>; add **Blocked:** <kind> — …` (`## Commands a hook stops`).
Before any of them, an index whose frontmatter `task:` is not the task of the
session running lint — `--session <id>`, else the session the environment
names — stops it with one line and exit 1:
`lint: index <path> belongs to <task>, use <next>`, `<next>` the name the
rule above gives. The `build order:` line is read as batches: `;` or `；`
ends one, and a group written after `等`, `waits for` or `after` waits
rather than joins (`lib/planindex.js` `parseIndex`, `buildOrder`).

**Each group has its own writer.** The session holding the plan stage writes
the index — `## 共用介面` first, every cell filled: a signature, a file
format, a command and its printed line — then
dispatches one `fankeel:fankeel-planner` per group (no model; the file pins opus), at most `dispatch.inflight` per batch (8 by default, never above 19), the rest
as earlier ones return. Its prompt: index path, its row, spec
sections by number, plan path; nothing crosses except through the interface column and `## 共用介面`. It returns one line:
`<plan path> — <n> tasks — lint: <count, all other-group | the ones it could not fix>` (+ ` — notes: <path>`: read it).
A group's lint lists others' promises; only those may stay. A writer
stopped at the budget cap leaves `relay-<id>.md`: a fresh one, same prompt plus it.

Then one reviewer per group plan, batched the same way, the index path added to
its brief, and `task.js intends` once, on the design — each call replaces the
last (`setIntends`, `lib/registry.js`). The gate names the index and the sum
of the tasks; build takes the group plans in the index's build order.
