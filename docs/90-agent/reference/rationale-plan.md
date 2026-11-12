---
status: current
last_verified: 2026-11-12
source_of_truth: lib/stages.js, scripts/map.js, lib/plantasks.js, lib/planindex.js, scripts/ledger.js, skills/fankeel-plan/SKILL.md
---

# fankeel-plan — why

The reasons behind the rules in [SKILL.md](../../../skills/fankeel-plan/SKILL.md), under the same headings.
Read the skill for what to do; read this when a rule looks wrong and you want
to know what it cost to learn it.

## Splitting a plan that will not fit

On 2026-11-01 a professor reported a frontend-refactor plan that grew to
about 350K tokens and was compacted while it was still being written, and a
design that did not fit one context (TODO 「plan 超過 context 時的拆組」).
Two finished entries sit next to this and are not redone: build already
sends a plan's independent groups at once (「brain 模式照相依圖派組」), and
an agent stopped at the budget cap already hands off through a relay file
(「stage brain 撞上限沒規則」). Neither keeps one writer from carrying the
whole plan — a relay writer re-reads all of it. Splitting does, because a
group's writer needs only the index and its own spec sections.

Groups reach each other through the index's `## 共用介面` table and each
row's interface cell, so that what one writer had to conclude is written
where the next can read it, rather than assumed by a writer that never saw
it. Until 2026-11-12 the interface column was the only channel, and a writer
inferred a neighbour's names from one cell; the table names each crossing
once, with the group producing it. The first index written to the older
shape is `docs/99-archive/2026-11-02-professor-index.md`.

The cap is on size — 3 tasks and 800 lines of code a group, with as many
groups as that takes (docs/90-agent/plans/2026-11-12-todo-batch-design.md
§3). It replaced a trigger of more than 8 tasks in one file group, the
design's own number then
(`docs/99-archive/2026-11-01-professor-ci-tiers-design.md` §5), which on
2026-11-11 left one group
(`docs/99-archive/2026-11-11-plan-handover-a-core.md`) at 12 tasks and
1,438 lines of code while the other two writers finished and waited: the
plan stage ran about 55 minutes and the waiting session's cache lapsed
twice (TODO plan-3). Writing a plan needs no build order, so nothing kept
that group's three parts in one writer. Ownership replaces "two groups
naming one path are one group", the rule that had made the large group
large; a file named inside another group's directory is carved out rather
than reported, because that is how an index writes 「除 X 以外」.

## Global Constraints is generated, not remembered

Every task's requirements implicitly include this section, which is why a
constraint missing from it never reaches the work.

The failure this replaces: a person copying what they remembered out of a spec,
so anything true of the project but absent from the spec never arrives.

## Task right-sizing

`lib/plantasks.js` matches that line and nothing else — the number, then a
colon. A dash or an em dash in place of the colon parses as prose, so the task
is not in the plan at all as far as every tool downstream is concerned. `init`
says so, naming the file and showing a conforming heading, and it is the only
one that says so early: `show` reads the ledger and never the plan, so over a
plan holding no tasks it still answers `complete: nothing yet` and tells you to
resume at the first task not listed. `groups` is what is left for whoever did
not read what `init` printed.

This block is what decides whether two tasks may be implemented at the same
time, and it is what the parent stages when the task lands. A path missing from
it is a file nobody may write.

So a `**Files:**` block left off does not merely fail this stage's own rule — it
serialises that task against every other, because a task declaring no files
conflicts with all of them. And a `Consumes:` written as prose rather than as a
backticked identifier declares nothing for another task's `Produces:` to match,
which downgrades its whole group from `workflow` to `agents`: `conflict()` fails
open by design, and a group it could not confirm is not one to spend a Workflow
on. Both are silent from inside this stage. `groups` names them, and it is the
last place before the work goes out that anyone sees them.

An `in-session` task announces nothing: nothing goes out, so there is no spend
to disclose.

2026-09-06: a reviewer that needed `tokens` and was not told it lived in
`lib/context.js` ran `find /` and sat 38 minutes. That is what a `Read:` line
keeps an implementer from.

## Every code fence names its file

The fence rule is mechanical on purpose. A person reading the plan knows that
`render()` lives in `lib/station.js`; the implementer, given only the task, did
not, and the Files block was the contract it held to. Naming the file beside
the code costs the author one backticked path and gives `lint` something it
can check, which is the tier this belongs at.

2026-09-06: a fence introduced with a function name alone — "In `gather()`,
add:" — is how Task 7 of the 2026-09-06 station plan carried a `render()`
snippet for a file its Files block never listed, and how the implementer,
correctly, built around it.

## Coverage, then lint, then a reviewer — before the gate

Three things, in cost order. The table is the author's own reading, and it is
what turned area-level coverage — one line per section of the design — into
bullet-level, because the three promises dropped on 2026-09-06 all sat inside
areas the plan had ticked. `lint` is the part a script can hold: it cannot
judge whether a task implements a promise, but it can refuse a plan that never
quotes one, and eight normalised words is enough to tell two bullets apart on
every design in `docs/90-agent/plans`. The reviewer is the judgement the other two
cannot make, and it is the one superpowers already runs at this point — a
plan-document reviewer for completeness and spec alignment. It costs a sonnet
dispatch of a few minutes; the return trips it replaces cost hours.

2026-09-06: area-level coverage — "Curve → Task 4" — is what let three bullets
of one area drop on 2026-09-06 while the area read as covered.
