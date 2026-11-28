---
name: fankeel-plan
description: The plan stage — decompose an approved design into tasks someone with no context could execute, with constraints generated from the project rather than remembered. Use for the plan stage of a fankeel task, writing an implementation plan, or breaking a spec into tasks before any code is written.
version: 0.266.1
status: current
last_verified: 2026-11-12
source_of_truth: lib/stages.js, scripts/map.js, lib/plantasks.js, lib/planindex.js, scripts/ledger.js
---

# fankeel-plan

Produces a decomposition someone with no context could execute.

**Done when** every task carries its own test cycle, its `**Files:**` block and
its `Dispatch:` line,
`## Global Constraints` has been generated from the project rather than
remembered, and the plan file is written. The decomposition is the denominator,
the same way the ledger is `build`'s wherever this stage ran: when no task is
missing one of those, the stage is finished.

- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| Setup, config or docs with no task of their own | `lib/stages.js:296` folds them in on purpose (`Fold setup and docs into the task needing them`) — a task with no matching bullet was never meant to have one. |
| A `**Dispatch:**` line naming the floor — the profile's `dispatch.floor` — with no reason given | Only the tiers above the floor owe one — `lib/stages.js:299` (`and anything above it names why on that line`); the floor needing no argument is the rule working. |
| A plan reviewer's return holding only two kinds of line | `lib/stages.js:298` names its whole charter (`returning only promises with no task and Files blocks that disagree with their task.`) — nothing else is in its scope, so nothing else missing is a gap. |

Why each rule is what it is, under the same headings: [rationale-plan.md](../../docs/90-agent/reference/rationale-plan.md).

Write it assuming the engineer is skilled, has never seen this codebase, and will
read the tasks out of order.

## Where it goes

`<plan bucket>/YYYY-MM-DD-<topic>.md` — the `role: plan` bucket in `docs.json`, `docs/plans/` where none is declared — , `status: design-intent` frontmatter,
committed. It becomes `status: current` when the work lands and is archived after
that — an unarchived plan gets read as current.

## Splitting a plan that will not fit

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

## The header

Every plan starts with it:

```markdown
# <Feature> Implementation Plan

**Goal:** one sentence.
**Architecture:** two or three sentences on the approach.
**Tech Stack:** the versions and libraries that actually constrain the work.
**Spec:** path to the design this argues from.
**Planned at:** the short sha of HEAD when the plan is written.

## Global Constraints

## Risks
- <what could make a task wrong> — <which task it would hit> — <what that task checks first>, or `none found`
```

**Risks** sit between Global Constraints and the first task; `ledger.js lint` reports a plan whose header has no `## Risks` heading. `none found` is an answer — the heading is what says the question was asked.

`**Spec:**` is read by a script: `ledger.js lint` opens the design it names —
a bare path or a markdown link, relative to the plan's own directory — and a
plan with no such line is refused.

`**Planned at:** <sha>` (7 to 40 hex) is the commit the plan's `path:line`s
were read at. `ledger.js lint` reports a header without it — a plan dated
before 2026-11-14 by its file name is exempt — and `ledger.js brief` puts a
line under the brief's title naming the task's Files that changed since.

## Global Constraints is generated, not remembered

**This is the whole reason the stage exists on its own.**

```
node <plugin>/scripts/map.js [--root <dir>]
```

Then take the constraints from the project itself:

| Source | What it yields |
|---|---|
| `CLAUDE.md` | conventions, indentation, commit style, what is forbidden |
| `.fankeel/map.md` | the filing, the index, which pages are design-intent |
| `package.json` / lockfile / manifest | version floors, whether dependencies may be added at all |
| the test suite | caps and invariants already asserted, with their file and line |

**Copy exact values.** A constraint restated approximately is a constraint that
gets violated precisely.

## File structure before tasks

Map which files are created or modified and what each is responsible for. This is
where decomposition gets locked in — one clear responsibility per file, files
that change together living together, split by responsibility rather than by
technical layer.

In an existing codebase, follow the patterns already there. Do not unilaterally
restructure; if a file you are modifying has grown unwieldy, a split can be part
of the plan.

## Task right-sizing

A task is **the smallest unit that carries its own test cycle and is worth a
fresh reviewer's gate.**

Fold setup, configuration, scaffolding and documentation into the task whose
deliverable needs them. Split only where a reviewer could meaningfully reject one
task while approving its neighbour. Each task ends with an independently testable
deliverable.

Every task opens with a heading, and its shape is a contract rather than a style:

```markdown
## Task 1: <name>
```

Every task carries a **Files** block, in four kinds (a new file is `Modify:`):

```markdown
**Files:**
- Modify: `path` — what changes in it
- Read: `path` — what it depends on there, and does not change
- Test: `path`
- Delete: `path` — a file this task removes
```

`Test:` lists the test files this task **writes**. A suite it merely has to keep
green is not an entry: two tasks that both have to leave `npm test` passing are
not in conflict, and listing it as though they were is how a plan serialises
work that could have run at once.

`Read:` lists the files the task must open and will not change — the module a
helper it calls lives in, the fixture it copies. It is what keeps an
implementer from walking the disk for a definition. A `Read:` of a file a neighbour lists under
`Modify:`, `Delete:` or `Test:` **serialises the pair** — a file mid-edit is not a file to
read — and two tasks reading one file do not conflict. Only the first
backticked token on the line is the path, as for the other kinds.

`Delete:` lists the files the task removes, one path per line. `conflict()`
counts it as it counts `Modify:` — two tasks touching one file are a pair
whatever the verb — and `deletesOf` (`lib/plantasks.js`) collects every
`Delete:` in the plan for the handover question, which shows the list so the
user approves it once before leaving. A deletion the plan does not list is
refused after handover as it always was, and waits on the 收工清單.

A `Modify:` entry may end in a line range, `path:a-b` — a file over
`READ_CAP` lines (1500, `lib/plantasks.js`) must be written this way,
counting only that span rather than the file whole. A task that cannot name
a range narrow enough to fit under the cap has to be split rather than one
that gets to skip it. `ledger.js lint` counts the range, not the file, and
treats `path:a-b` as `path` everywhere a shared file is asked about — a
`conflict()` between two tasks, a design's file table, a fence naming its
file. More than three `Modify:` entries (`FILE_CAP`, 3) is the same finding
by a different measure.

**And it decides how they go out.** `lib/plantasks.js` groups tasks by disjoint
`**Files:**` (under a stage agent, by dependency depth; see fankeel-build) and by whether one consumes what another produces, then gives each
group a dispatch surface: one task is `agent`, two are `agents` in one response,
three or more are one `workflow` (`agents` too when a prose `Consumes:` or a
missing `Files:` or `Interfaces:` block
leaves the grouping unproven), except that when build runs under a stage
agent (`stage.agents` names build) `groups` prints `agents` for it, because that
agent has no Workflow tool. `node <plugin>/scripts/ledger.js --plan <f>
groups` prints it, and `build` sends from `ledger.js ready`, which asks the same
predicates per task: a task goes out once every earlier task it conflicts with
is complete, and `TODO.md` and `docs/README.md` do not count as a shared file
there.

`ledger.js lint` reports a file that three or more tasks write, and a `Read:`
of a file a neighbour writes, one line each: those are what cut a plan into a
chain of small groups that build one after another. Give each task its own test
file, or fold the tasks, and the lines go.

Every task carries an **Interfaces** block, and `none` is an answer — the block
is what says so. A task without it has declared nothing, and `ledger.js groups`
keeps its group off `workflow` for exactly that reason:

```markdown
**Interfaces:**
- Consumes: what this uses from earlier tasks — exact signatures, backticked as in that task's `Produces:`
- Produces: what later tasks rely on — exact names, parameter and return types
```

A **dispatched** implementer sees only their own task, and this block is how they
learn the names their neighbours use. An `in-session` task is implemented in the
session that wrote the plan, which has all of it — the block is still written,
because which tasks are dispatched can change after the plan is approved and a
reviewer reads it either way.

A task that draws or changes a screen also carries `**Flows:** F1, F3` — the
rows of design.md's flow table it walks; a task with no screen writes none.
`ledger.js lint` prints `flow F3 (…): no task claims it` per unclaimed row;
with render.json, `flow F3 (…): entry screen …` unless it opens with
a page in it or `new:<name>` (register it).

Where the design numbers its promises `R<n>`, every task carries
`**Covers:** R1, R3` — the ids it serves — or `**Covers:** none — <why>`.
`ledger.js lint` lists a task with neither, a `none` with no why, and an id the
spec lacks. `ledger.js brief` prints `Covers: R1, R3` (or `Covers: none`)
under the brief's title, and `ledger.js complete <n>` on a task that covers an
id stops without `--range` with
`ledger: Task <n> covers R… — pass --range <base>..<head>`. A design with no
`R` bullet asks for none of this.

And one line saying whether that implementer is dispatched at all.
Four alternatives, one of which every task carries:

```markdown
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.
```

```markdown
**Dispatch:** in-session — badge.js and render.js interlock here, and splitting
one change across two contexts costs more than the reading saves.
```

```markdown
**Dispatch:** implementer, opus — the lock protocol has to be reasoned about,
not transcribed.
```

```markdown
**Dispatch:** implementer, sonnet, high — the retry protocol has to be reasoned about; sonnet at high effort is cheaper than opus for it.
```

A third field after the model raises the effort: `high` or `xhigh`. The
implementer goes out as `fankeel:fankeel-implementer` with
`effort: "<the field>"` on the dispatch, and the task's reviewer as
`fankeel:fankeel-reviewer` with the same: the call's `effort` overrides the
agent file's, measured on 2026-10-15
(`docs/90-agent/reference/model-choice.md`). Leave it off for the agent
files' own `medium`. It is above the floor like a stronger
model, so it names why on that line, and the user approves it at the plan
gate; `ledger.js lint` lists any other value by task number.

```markdown
**Dispatch:** user — run `/doctor` in this session and say when it is done; no
subagent can run a slash command.
```

A fifth form goes below the floor rather than above it, so it carries no
`— why`:

```markdown
**Dispatch:** implementer, haiku — a mechanical rename.
```

`implementer, haiku` passes `ledger.js lint` only when both hold: its
`Modify:` files read at most `READ_CAP / 2` lines, and every numbered step
whose text begins `Write` sits above a real code fence, one for one. Either
miss and lint lists the task by number; a task that cannot clear both stays
on the floor.

Four rules about that line:

1. **Every task carries one.** A task without it is a plan failure, in the same
   list as `TBD` and "similar to Task N".
2. **The profile's `dispatch.floor` is the floor** — as `dispatchFor`
   (`lib/profile.js`) resolves it for the task's class — and the floor needs no
   argument. The unit
   that matters is not token price but whether the task finishes on the first
   dispatch: a model that needs two attempts re-reads everything the first one
   read, and costs more in wall-clock and attention than the tier above it.
3. **Anything above the floor names why on that same line.** "Complex" is not a
   why. A protocol to reason about, a design judgement, a change whose shape is
   not in the plan — those are.
4. **Where it says `implementer`, this line is what `build` says out loud.** The
   loop names the dispatch in the response that sends it — how many, and on
   which model — and for a task that sentence comes from here, so write it as a
   statement of what the task costs rather than as a note to yourself.

**One dispatch per task, and no batch form of the line.** The build loop records
a BASE, reviews one range and marks one `complete <n>` per task; a dispatch
spanning Tasks 4-5 has no shape it can record, and a half-finished batch leaves
the ledger saying both are open.

**`user` is the task the user does with their own hands** — a slash command, a
browser, an interactive probe `claude -p` cannot stand in for. `build` never
dispatches it: `ledger.js ready` leaves it out, `ledger.js hands` lists it, and
the session holding `AskUserQuestion` asks about it the moment build opens and
runs it with the user after every dispatched task and before build's gate. So
no dispatched task may depend on it: put it last.

**A user who has said, this session, not to dispatch settles the line for every
task.** Each one reads `in-session — the user said so this session` on Task 1
and `same reason as Task 1` after it — that is where the implementer's half of
the ruling is written, and the build loop reads it there rather than re-deriving
it per task. Nothing goes out, so nothing is announced. The reviewer's half is
recorded once in the ledger: step 5 of the fankeel-build skill has it, with what
it costs and how to buy half of it back. Nothing else settles the line that way:
not a host, and not a tool's gate read as an instruction — the Agent tool has no
gate, and the one on the Workflow tool is the Workflow tool's own.

## Commands a hook stops

A step whose command fence (`sh`, `bash`, `shell`, `console`, `powershell`,
`pwsh` or none) runs something a hook stops during build — `git push`,
`git merge`, `git stash`, a delete (`rm`, `git checkout -- <path>`,
`git clean`), launching a program, or `station.js` — carries one line per
kind saying how it gets run anyway:

```markdown
**Blocked:** stash — script `scripts/commit.js`
**Blocked:** station — role fankeel-verifier
**Blocked:** delete — land
```

`script` names a script the hook lets through, `role` an agent type allowed
to run it, `land` the 收工清單 that runs it at land. A `**Dispatch:** user` task needs
none: the user is there to answer the prompt.

## Steps are two to five minutes

- Write the failing test
- Run it and watch it fail
- Write the minimal implementation
- Run it and watch it pass — an implementer dispatched to build this runs
  only its own test file; the parent runs the fast suite (`suite.js --fast`) before committing
  a group, matching the brief footer in `<plugin>/scripts/ledger.js`: "Run only your
  own test command, never the full suite."
- Commit

## Every code fence names its file

A fence whose info string is a language — `js`, `json`, `md`, anything but
none, `sh`, `bash`, `shell`, `console` or `text` — is code that lands in a
file, and the three non-blank lines above it say which, in backticks, naming a
path from the task's own Files block:

```markdown
In `lib/station.js`, in `gather()` beside `burn:`, add:
```

`ledger.js lint` names every such fence, and every path named above
a fence that the task does not own. A fence with no info string, or one of the
five exempt ones, holds a command or its output and names nothing.

## No placeholders

These are **plan failures**, not shorthand:

- `TBD`, `TODO`, "implement later", "fill in details"
- "add appropriate error handling", "add validation", "handle edge cases"
- "write tests for the above" without the test code
- "similar to Task N" — repeat the code; they may be reading out of order
- a step that says what to do without showing how
- a reference to a type or function no task defines
- a task with no `**Dispatch:**` line
- a task with no `**Files:**` block, or one whose `Modify:` list is empty
- a language fence with no file named in the three lines above it
- a `Read:` left off when the task calls a helper from a file it does not modify,
  or names a backticked path or glob its Files lacks

## Coverage, then lint, then a reviewer — before the gate

1. **Coverage, bullet by bullet.** Under a `## Coverage` heading, one table
   row per promise the design makes: every first-level bullet under its
   numbered `## N.` sections, and every row of its `## What proves it done`
   table. Quote the promise's opening — its first line at least — and name the
   task:

   ```markdown
   ## Coverage

   | promise | task |
   |---|---|
   | x is milliseconds since `started`. This is the "how long it ran" axis. | Task 4 |
   | the maximum is printed at the top of the box in that series' colour | struck — the label carries it; see the ruling |
   ```

   A struck promise is quoted too, with `struck — <why>` in the task cell: the
   design's own `Struck:` convention, kept where `lint` can read it.

   Where the design's promises carry `R<n>` ids (fankeel-design step 6), the
   table opens with the id and the row is matched by it, not by its opening
   words:

   ```markdown
   | R | promise | task |
   |---|---|---|
   | R1 | 推播失敗要重試三次 | Task 4 |
   | R2 | retry forever | struck — the user dropped it |
   ```

   `ledger.js lint` (`reqsOf` and `coverageOf`, `lib/plantasks.js`) lists a
   spec `R` with no row, a row whose `R` the spec lacks, and an id the spec
   uses twice.
2. **Placeholder scan** — the list above.
3. **Type consistency** — a helper named `clearLayers` in Task 3 and
   `clearFullLayers` in Task 7 is a bug, and only the implementer of Task 7
   will meet both names.
4. **Lint**, and it must be clean:

   ```
   node <plugin>/scripts/ledger.js --plan <plan bucket>/<file>.md lint
   ```

   It reads the design off the plan's `**Spec:**` line and reports, one line
   each: a promise whose first eight words appear nowhere in the plan, a path
   in the design's file table that no task modifies or tests, a language fence
   naming no file from its task's Files block, and a path named above a fence
   that the task does not own. It exits non-zero on any of them, and the
   output line goes on the report's `lint:` slot.
5. **One reviewer over the plan**, `subagent_type: fankeel:fankeel-reviewer` — its file
   pins `sonnet`, so no model is typed here — dispatched before the gate and
   said out loud: one, `fankeel-reviewer`. It gets three paths and a question:
   the design, the plan, the lint output, and *which promises in the design
   have no task, and which task's Files block disagrees with its own text*.
   It returns only those lines, or `clean` — say why: every line it returns
   stays in this context for the rest of the session. Fix what it finds
   inline, and put the count on the `reviewer:` slot.
   Where the project's profile says `sensitive.review` is `true`
   (`task.js profile show`), its brief also asks for the `## Sensitive` lens of
   its agent file over the plan and the design.

**Neighbours, before the gate.** `node <plugin>/scripts/task.js intends <plan bucket>/<file>.md --session <id>`
records every `Modify:` and `Test:` path as this task's `intends` and compares
them with each live neighbour's claims and intends: `warn` for a neighbour at
build, verify, audit or land, which is already writing there; `note` for one at
an earlier stage; `none` when nothing meets. It blocks nothing. Say each `warn`
line in the report above the question, naming the neighbour's task; a `note`
needs no word.

Fix inline. If a requirement has no task, add the task.

## Output

```
<plan path> — <n> tasks

1. <name> — path, path
2. <name> — path

constraints: <n> lines, from map.md
lint: <its line>
reviewer: clean | <n> gaps, fixed
then AskUserQuestion
```

Under 100 words of your own. The file is the output. Option one on the question
approves the plan and starts `build` — say that, rather than naming the stage.
Run in session, plan writes this report to `.fankeel/build/task-<started>/plan.md`, ending in a ```json gate``` block with the exact questions, before its AskUserQuestion.
