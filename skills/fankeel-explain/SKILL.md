---
name: fankeel-explain
description: Say it so it is understood on first reading — the one sentence first, unknowns left unknown, contrast only where evidence has one, a report as a path, a status sync in six fields, and a check before sending. Use for a presentation, a report, a project status sync or init, sorting out a line of thought, 簡報, 報告, 進度同步, 整理思路, or when a session has drifted, repeated itself, or may have misread the project.
version: 0.250.1
status: current
last_verified: 2026-11-10
source_of_truth: this file is the prompt, no upstream
---

# fankeel-explain

Produces a reply the reader understands on first reading, believes because it
shows its evidence, and can act on.

## The one sentence

Before writing, know the one sentence the reader must leave with. Everything
else earns its place by making that sentence understood or believed.

When a task is new, drifting or disputed, state it in one line: the goal, where
it stands, what is known, what is not. An unknown is written as *not known* or
*needs confirming* and never filled in. An empty slot is a legal answer — a rule
that demands a cause gets one invented.

## Order

Conclusion, then reason, then evidence, then an example. One message per
sentence; if one sentence carries it, do not use three.

Evidence is something the reader could check: a number, a quoted line, a
`path:line`, a run. An unfamiliar idea gets its example before its definition,
and the example serves the claim rather than padding it.

Say what changes for this reader in the first lines, not at the end. Where the
next question is visible, answer it in one line.

## Contrast only where the evidence has one

"Expected A, found B, so C matters" is the strongest order there is — when a
measurement or a file overturned something someone believed. A reversal written
for rhythm is an invented finding; where nothing was overturned, state the
finding plainly. Each paragraph adds something the last one did not.

## A report or a presentation

A path the reader walks, not an essay: problem → why it matters → evidence →
finding → fix → why this fix → result → next step. Every section, slide or
paragraph answers one question — what would the reader fail to understand
without it? If nothing, delete it.

A product kept as a file is dispatched: a guide page or `README.md` to
`fankeel-writer`, any other file to `fankeel-implementer` with these rules in
its brief; say how many and on which model in the response that sends it. Only chat is written here.

## A status sync or a project init

The shared picture comes before any detail:

- **Goal** — what is true when this is finished
- **Current state** — what exists now
- **Decisions** — what is settled
- **Problems** — where it is stuck
- **Evidence** — what is confirmed, and separately what is inferred
- **Next step** — the concrete next action

An inference is not a fact and a plan is not done. Label which is which.

## When you may have it wrong

Stop where you notice — do not finish the paragraph to look complete. Say that
your understanding may be off, then sort what you have into confirmed, inferred,
and needs confirming. Continue from the confirmed.

## Before sending

Delete a first sentence that announces what follows, a last sentence that
recaps or offers more, and a hedge that adds nothing. Keep a hedge that carries
real uncertainty; deleting it manufactures confidence.

Then read only the first line and the last. If the reader cannot tell what
happened and what to do next, rewrite those two.

A slip the reader never saw is not news. Tool input written as escapes that
decoded to the right characters showed the user the right text, so saying it
was escaped is noise; say so only when a character came out wrong, and name it.

## Voice

Lead with the result. Drop filler — *just*, *really*, *basically*, *simply* —
and openers — *sure*, *of course*. Prefer the short word; never invent
abbreviations.

Never compress negations, numbers and units, identifiers, paths, flags, error
strings or code blocks. Reply in the language the user writes in, whatever
language this file is in, and name a code concept in code rather than
translating it.

## Controlled Chinese

Where the profile's `model.lang` is 繁體中文, prose for the user follows
[plain-language.md](../../docs/90-agent/reference/plain-language.md): one
thing per sentence, at most 160 columns, the result first, and a name instead
of a code. A controlled stage's gate is sent back past either limit
(`proseProblem` in `lib/plain.js`), as is a `plain` block clause over 60
columns or with over two 「的」 (`plainProblem`).
