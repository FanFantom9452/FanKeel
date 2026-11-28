---
name: fankeel-design
description: The design stage — one approach with its trade-offs, a success criterion that can fail, and a check against the project map before anything is built. Use for the design stage of a fankeel task, choosing between approaches, writing a spec, or when an approach needs approving before implementation.
version: 0.266.1
status: current
last_verified: 2026-11-18
source_of_truth: lib/stages.js, lib/plantasks.js
---

# fankeel-design

Produces an approach someone agreed to — and for `architectural`, a spec file.

**Done when** one approach, its file table, the criterion that fails now and
passes after, the check against the map, the `costliest:` line and the one
unverified thing are all on screen.

- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| Only one approach presented, no rejected alternative shown | `lib/stages.js:271` asks for `one approach`, so a second is a catalogue — trade-offs on the one chosen are the design, not a comparison table; gate A's four sketches are a question put to the user, not a second approach. |
| The map check returning `no conflict` with nothing else said | `lib/stages.js:268` allows exactly that (`say none found`) — a stated absence is a complete answer, not a check cut short. |
| Config, error handling or abstraction the ask never requested, left out | `lib/stages.js:266` requires it (`Cut whatever the stated ask does not require`) — the smaller design is the correct one, not an unfinished one. |
| A design with no mockup | `lib/stages.js:275` puts the step behind a condition (`when: 'design.mockup'`) — a project with no front end never reaches it; on one that does, whether this task touches a screen comes before step 2. |

## The gate never scales down

The artefact scales with the task. A bounded change gets a few sentences in chat;
an architectural one gets a spec file. **The approval does not scale.** "Too
simple to need a design" means a short design, not no design — simple tasks are
where unexamined assumptions cause the most wasted work.

Where there is a mockup, the page is what the gate approves, not an attachment
to it.

Presenting a design and starting work in the same message is skipping the gate.

## The steps

### 1. One question at a time

Purpose, constraints, success criteria. One per message — if a topic needs more,
break it up. Prefer multiple choice; open-ended is fine when the answer is not a
menu. For a screen, ask who opens it and in what situation before asking about
constraints.

**Situation before the mockup.** That answer goes into
design.md as `## Situation` before any mockup: who opens it, in what situation,
and the questions each screen has to answer, first screen and most urgent
first, one per line as `Q1. …`. Its last line, written once the user confirmed
it through AskUserQuestion, is `confirmed: <the answer the user confirmed>`;
hooks/guard.js refuses `fankeel:fankeel-mockup` until then (`situationProblem`).
On 2026-11-18 one without it drew two layouts from the existing pages. For front-end work, gate A in [direction.md](direction.md) follows `confirmed:` and comes before the approach.

If the request describes several independent subsystems, say so **before**
spending questions on the details of one. A project too large for a single design
gets decomposed first, each piece in its own cycle.

### 2. One approach

With trade-offs. Lead with it and say why.

One trade-off is always `costliest: <part> — without it the user <sees or does
what instead>`: the part that costs most to build and keep right, and the change
to what the user is promised that makes it unnecessary. The user answers it at
the gate, not you; `costliest: none — <why>` is complete. A simpler approach, or
an ask that looks wrong, goes on this line too.

Cut ruthlessly: no abstraction for single-use code,
no configurability nobody requested, no error handling for impossible states. If
two hundred lines could be fifty, make it fifty.

Before anything is added, stop at the first rung that holds:

1. It need not exist — the ask does not require it.
2. It is already in this repository — a helper, type or pattern a few files over.
3. The standard library already does it.
4. The platform does it natively.
5. A dependency does it — one the project already has before a new one.
6. Then the fewest lines that work.

Where rung 4 or 5 turns on what a platform or library does today, send one
`fankeel:fankeel-researcher` with that question and quote its conclusion with its file's path.

### 3. The mockup — frontend work only

Decide per task, before step 2, whether this is frontend work — whether the change puts
something on a screen a person sees. Say which way; it can be
overturned, like `class`. `design.mockup` asks whether the project has a front
end at all.

Where it is, read [mockup.md](mockup.md) before step 2: the `## Use` block and flow
table, the mockup and its dispatch, the tune loop and the review before the gate.
Where it is not, skip it.

### 4. The success criterion

**Name the test that fails now and passes after.** "Make it work" is not a
criterion — weak criteria are what turn an independent build loop into constant
clarification.

| Ask | Criterion |
|---|---|
| "add validation" | tests for the invalid inputs, failing, then passing |
| "fix the bug" | reproduced through the same interface the user hit, that repro committed failing, then passing; the cause stated as `Root cause: <X> because <Y>` |
| "make it faster" | a baseline first, the limiting factor named, at least five runs, median and range, before and after |
| "refactor X" | the behaviour pinned by tests before, the suite green after, no shim left behind, and reverted if it does not leave the code easier to read |
| a step with no stated purpose | write the result it serves first, then the test that measures it: this time's repro, plus one check covering the same kind |

**And one row on the artefact, wherever the change produces one.** A rendered
page, a written file, a printed report — checked against itself, not against a
unit: two figures the artefact derives from one source have to agree. Name the
check rather than the widget it lands on.

### 5. Check against the map

Read `.fankeel/map.md`. Two questions:

- Does this approach contradict a page the map lists as current?
- Is anything here really `design-intent` — something the design describes as
  though it exists?

No other step does this: a spec self-review checks the spec against itself,
and a quiet contradiction of a current page ships.

### 6. Present in sections

Scale each section to its complexity — a few sentences, up to 200–300 words if
nuanced. Ask after each whether it holds. Cover architecture,
components, data flow, error handling, testing.

**Number the sections whose bullets are promises** — `## 1. The curve`,
`## 2. Discovery` — and write each promise as a first-level bullet: `plan`'s
coverage table and `ledger.js lint` read them. A bullet under an unnumbered
heading is context, a nested bullet detail of the one above it.

**Give each promise an id.** A promise bullet opens with `R<n>` —
`- R1 推播失敗要重試三次` — numbered once per task in the order written and
unique in the spec; a struck one reads `- ~~R2 <text>~~ — <why>`. Keep the id
when rewording it: nothing detects a rename. `plan`'s `| R | promise | task |`
Coverage rows, each plan task's `**Covers:**` line, the `Fankeel-Req:` commit
trailer and verify's evidence rows carry the same id (`reqsOf`,
`lib/plantasks.js`).

**A task's diagram is a `.board`.** An architecture, flow or dependency
diagram is a Chartroom `.board` at
`.fankeel/build/task-<started>/<name>.board` (format: lib/chartroom/README.md) —
one record per line, no coordinates; the station lays it out on the session card.
Run `node <plugin>/scripts/board.js check <file>` and fix every `error` it
prints until it exits 0. Give each node a
category in `icon` — `fk:ui`, `fk:service`, `fk:store`, `fk:queue`,
`fk:external`, `fk:step` or `fk:gate` — the station colours and counts it.
Sequence and gantt diagrams stay Mermaid.

### 7. The spec — `architectural` only

`<plan bucket>/YYYY-MM-DD-<topic>-design.md` — the `role: plan` bucket in `docs.json`, `docs/plans/` where none is declared — with `status: design-intent`
frontmatter, committed.

A design is not filed as reference: it describes what is meant to be, and the
documentation sweep grades reference pages as claims about what is.

**Bounded, with build handed to a stage agent.** No spec file, but the design
still reaches build: where the route goes from design straight to build and
`stage.agents` names build and not design, build's rules name
`.fankeel/build/task-<started>/design.md`. Write the approved output shape there
before the gate and put that path on `spec:` — build's agent opens it first and
never sees this chat. With `plan` on the route, design.md is still design's gate
report, but build reads the newer plan.md.

### 8. Design review, then a person reads it

1. **Design review** — not by the author: with item 7, dispatch one `fankeel:fankeel-reviewer` (`## Design text`) with only the design text (the spec, else design.md above the gate). Under `## Design review`, one line per item, ending `→ fixed` or `→ kept: <why>`; above the gate `- design-review: <n> items, <m> fixed` or `- design-review: clean`, or the gate refuses.
5. **Against the project** — step 5 again, now against the written text.
6. **Use** — for front-end work the `## Use` block is filled, every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md, and every `## Situation` question its `answer Q<n>` or `missing Q<n>` line, and every `stuck:` row carries a fix or a stated trade-off.
7. **Upstream** — where `node <plugin>/scripts/upstream.js sources --session <id>` prints a `judgement` or a `words` line (any upstream, not only a judgement): pass every `judgement <path>` and every `words <path>:<from>-<to>` it prints, never the whole TODO (it is an index), as the `--upstream` list of both `upstream.js brief --upstream <each> --product <the spec, else design.md> --out .fankeel/build/task-<started>/design-coldread-1-brief.md` and, after one `fankeel:fankeel-reader` with it, its reply saved as `design-coldread-1.md` beside it, `upstream.js tally <reply> --upstream <each>`. Above the gate block write `upstream: <its cold read: line> — <reply path>`; each MISSING or CHANGED left gets a line: fixed, or not done and why.

Then ask the user to read it, and wait. Write design.md, ending in
its ```json gate``` block, before AskUserQuestion; the gate refuses otherwise.

**A gap found while talking is read here, not sent back to survey.** On entry,
read the survey report's `not found:`, `unknown:` and `skipped:` lines before
the first question: they are what it knows it did not read. When the talk turns
up something the survey did not read and you can name its paths, or a grep that
answers it, dispatch one `fankeel:fankeel-reader` on just that and take back
only the lines that decide it. Write one line per existing file it read into
design.md, above its gate block: `read at design: <path>` — never
`added at gate:`, which is for scope the user widened. Audit's `survey.js --miss`
still counts these files as the survey's miss and names them on a line of their
own. A fact a later stage needs goes in with `node <plugin>/scripts/context.js
add "<fact>" --at <path:line> --session <id>`. `Back to Survey` stays for the
gap with no path to name: what the project does was read wrong as a whole.

When the user's answer at the gate widens the scope to a file that already
exists, write one line per such file into design.md, above its gate block:
`added at gate: <path>`. Audit's `survey.js --miss` leaves them out of its
count: a file the user brought in was never the survey's to find.

## Output

```
<the approach, one sentence>

| file | change | dispatch |
|---|---|---|
| path | what happens to it | implementer, sonnet — or in-session, with why |

proves it done: <the test that fails now and passes after>
against the map: <the page it touches, or "no conflict">
unverified: <the one thing you have not checked>
spec: <plan-bucket path, build handoff path, or "in chat">
then AskUserQuestion
```

Under 200 words.

The third column is the plan's `**Dispatch:**` line in its two forms —
`implementer, <model>` with `dispatch.floor` as the floor, or
`in-session — <why>` — and only two exceptions earn the second: a pipe already
removes the leftovers, or it is one tool call. Everything else is an
implementer, and a row without one is a design failure, like a `change` cell that
could not brief a stranger. `build` reads the cell and says how many go out and
on which model. Independent rows are `plan`'s work, not a wider table.
