---
name: fankeel-design
description: The design stage — one approach with its trade-offs, a success criterion that can fail, and a check against the project map before anything is built. Use for the design stage of a fankeel task, choosing between approaches, writing a spec, or when an approach needs approving before implementation.
version: 0.154.1
status: current
last_verified: 2026-10-09
source_of_truth: lib/stages.js, lib/plantasks.js
---

# fankeel-design

Produces an approach someone agreed to — and for `architectural`, a spec file.

**Done when** one approach, its file table, the criterion that fails now and
passes after, the check against the map and the one unverified thing are all on
screen. A second approach is a catalogue, not more design.

- **One path, never a search.** `<plugin>` is two directories up from this
  file; resolve every script this skill names against that root and nowhere
  else. One exception, and it is a different root rather than a search for
  one: where the registry root's own `package.json` names `fankeel`, the
  scripts to run are the working tree's, because the installed copy lags it
  by a release.
- **No fallback path.** Never the working directory, a home directory, a
  global skill root, or another copy found by name — that one path resolves,
  or none does.
- **A missing script stops the stage, named.** Say which path you resolved
  and that it is not in this plugin install — never a guess at where it
  moved, never a workaround.

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| Only one approach presented, no rejected alternative shown | `lib/stages.js:261` asks for `one approach`, so a second is a catalogue — trade-offs on the one approach chosen are the design, not a comparison table. |
| The map check returning `no conflict` with nothing else said | `lib/stages.js:258` allows exactly that (`say none found`) — a stated absence is a complete answer, not a check cut short. |
| Config, error handling or abstraction the ask never requested, left out | `lib/stages.js:256` requires it (`Cut whatever the stated ask does not require`) — the smaller design is the correct one, not an unfinished one. |
| A design with no mockup | `lib/stages.js:265` puts the step behind a condition (`when: 'design.mockup'`) — a project with no front end never reaches it, and on one that does, whether this task touches a screen is step 3's per-task judgement. |

## The gate never scales down

The artefact scales with the task. A bounded change gets a few sentences in chat;
an architectural one gets a spec file. **The approval does not scale.** "Too
simple to need a design" means a short design, not no design — simple tasks are
where unexamined assumptions cause the most wasted work.

Where there is a mockup, the page is what the gate approves — the object of the
approval, not an attachment to it.

Presenting a design and starting work in the same message is skipping the gate.

## The steps

### 1. One question at a time

Purpose, constraints, success criteria. One per message — if a topic needs more,
break it up. Prefer multiple choice; open-ended is fine when the answer is not a
menu.

If the request describes several independent subsystems, say so **before**
spending questions on the details of one. A project too large for a single design
gets decomposed first, and each piece gets its own cycle.

### 2. One approach

With trade-offs. Lead with it and say why.

Cut ruthlessly: no features beyond the ask, no abstraction for single-use code,
no configurability nobody requested, no error handling for impossible states. If
two hundred lines could be fifty, it should be fifty.

Before anything is added, stop at the first rung that holds:

1. It need not exist — the ask does not require it.
2. It is already in this repository — a helper, type or pattern a few files over; reuse it before writing a new one.
3. The standard library already does it.
4. The platform does it natively.
5. A dependency does it — one the project already has before a new one.
6. Then the fewest lines that work.

### 3. The mockup — frontend work only

Decide per task whether this is frontend work — whether the change puts
something on a screen a person looks at. Say which way you decided, because it
is a judgement someone can overturn, like `class`. `design.mockup` answers a
different question: whether the project has a front end at all.

**Flow before screens.** Where the survey report has a `users:` line naming
a page, read that page before anything is drawn. Write each role's most
frequent task as its steps, entry screen to done, and count them: the
target is one click from the role's entry screen. design.md carries the
result as one table:

| role | most frequent task | steps | entry screen | largest block |
|---|---|---|---|---|

The largest block of a role's entry screen is the answer to the problem
that role comes to solve, and it holds the control for the role's most
frequent task, marked `data-action`. Then one table per screen for the data
it shows:

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|

taken from the project's seed, then its fixtures, then its tests; where none
has it, make the extreme up. The mockup draws only the screens on those
flows, each with one main task.

The artefact is one HTML page covering every screen the approach changes (where the survey left a user map, the screens on those flows come first and each has one main task), at
`.fankeel/build/<date>-<topic>/mockup.html`, uncommitted. The design file, the
plan and the plan's ledger all take that stem, so where a ledger appears later
the page is already beside it. A `bounded` task gets no plan and no ledger, and
still takes the stem from the date and the topic. Every block the approach
changes carries `data-block="<name>"`, written in the page's own markup — the
name is how the user, the tuning step below and the render reviewer point at
it.

**The mockup is built from the project's own parts.** It links the project's
real stylesheets with `<link>` rather than copying them — a copy drifts the
day the original changes — and starts from the DOM of the real page as it
renders, captured with `node <plugin>/scripts/render.js <the page's url>`, with
only the part being redesigned rewritten. New styles are written only for
what is new. Put the page where a relative path reaches the project's CSS, or
serve it through `tune.js serve --proxy` from the project's own server.

Dispatch it as `subagent_type: fankeel:fankeel-mockup` and pass no model: the
agent file pins `opus`, and that is the floor. Pass `model` only when
`design.mockup` names something other than `opus`. Visual design does not take
`dispatch.floor`, which is why the key carries a model at all. Every mockup
reads [design-guide.md](design-guide.md) — fankeel's own page of
design rules — before it draws; the agent file says so, and the prompt
need not. On top of it, name the installed design skills the agent should
load: every entry of `design.skill` when the profile sets it — the injected
mockup rule names them all; copy each one — and otherwise the ones you judge
fit, from `taste-skill:taste-skill`, `taste-skill:soft-skill`,
`taste-skill:minimalist-skill`, `frontend-design:frontend-design`,
`ui-ux-pro-max:ui-ux-pro-max` and `impeccable:impeccable`, or none: the guide
alone is a complete brief. **No profile value reaches a subagent**, so the
skills and the output path have to be written into the prompt by the session
dispatching it — and, where the survey left a user map, its path, every
role's name and the problem it comes to solve in the map's own words, its
`## Frame` section, and step 3's data tables. The agent returns a served url
it has already checked — every
stylesheet answering `200` and its shot styled — and that is the url the user
gets: the url the agent returned, never a serve of your own on the mockup's
directory, which cannot reach a stylesheet linked from above it.

`design.skill` is a list, and a single name reads as a list of one.
**`design.mockup: auto`** takes the question out: when you judge the task to
be frontend work, dispatch the mockup without asking first, then open the url
the agent returned in the browser (`start` on Windows, `open` on macOS,
`xdg-open` elsewhere). Work that puts nothing on a screen draws nothing,
whatever the value.

**Widths follow the project.** Not every project has a phone screen, so the
mockup is drawn at the desktop width alone unless the project declared a
phone: `.fankeel/render.json` holds a page whose `viewport` is 480 pixels
wide or less (fankeel's own file lists `412,900`). The session dispatching
the mockup asks once, before it writes the prompt:
`node -e "const f='.fankeel/render.json',fs=require('fs');console.log(fs.existsSync(f)&&require('<plugin>/lib/shots.js').mobileDeclared(fs.readFileSync(f,'utf8')))"`
and writes the answer into the prompt, because no profile value or file
reaches a subagent: `true` becomes "also draw a phone frame at the declared
viewport width", `false` becomes "desktop only; draw no phone frame". A
project with no `render.json` answers `false`. A task that is itself about
the phone screen is the exception only when the user says so at the gate;
say which way you decided, as for `class`.

Then the path goes on the `spec:` line, and option one's description points at
the page. The gate approves the page, not the paragraph.

**Before the gate, the page can be tuned block by block.** The url the
agent returned is already a `tune.js serve`, overlay and all; give the user
that url: a click reaches the page until the fankeel toolbar, centred at
the bottom, asks for one. Select (V), 新增一則 in its 修改項 panel, or F2
opens an item, and while it is open a click on any element adds it or takes
it back out — the request takes the element's nearest `data-block`
ancestor, and the hover label names both — the wheel or 往外一層 walks out
to its parents, and Esc drops the item. The pen (P), the shape menu (S:
line, arrow, rectangle, ellipse, numbered step) and text (T) draw on the
page for the open item, and X folds the toolbar into the logo. Each item is
one or more elements under one note, and 全部送出 in the panel sends every
item as one request. An item may carry `marks` — what the user drew, each a
`type` with `points` in page coordinates — beside the `scroll` and
`viewport` the page had when it was sent; read them as where the note
points on the screen the user saw. List what you see, block by
block, before asking which one
to change — a list is easier to answer than an empty question. Then loop:
`node <plugin>/scripts/tune.js wait` prints the next request as JSON, with
`items`, one entry per item carrying its own `note`, `block` and, for several
elements, `blocks`;
dispatch one `subagent_type: fankeel:fankeel-mockup` — no model, the same
rule as above — to rewrite only the
elements carrying those `data-block` names in the file it names; then
`node <plugin>/scripts/tune.js done <id>`, which holds the edit to every
item's blocks at once. Either way the page reloads — a
kept edit flashes its blocks, a stray one is put back and the page marks the
blocks it touched. In this form the page is static HTML: a block has to be
written literally in the served file.

**One way through the gate.** A frontend design always draws the mockup, and
the mockup always carries the tune overlay; the user's OK at the gate approves
it as it stands, and nothing is asked about how far it binds. Once build has
written the real page it is tuned block by block on that page, in `tune.js`'s
live mode, before the work goes on to verify. A block meant to be tuned should
carry a literal `data-block="<name>"` in the source that draws it, because live
mode ranks that exact string first; an element without one is still found
through its class names, less precisely, and a concatenated name is found only
that way.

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

**And one row on the artefact, wherever the change produces one.** A rendered
page, a written file, a printed report — checked against itself, not against a
unit: two figures the artefact derives from one source have to agree. Unit
tests each passed on 2026-09-06 while a station row's cost cell and the curve
under it disagreed by a factor of three, because no criterion had named the
artefact.

Name the check rather than the widget it lands on. That curve was deleted on
2026-09-08 and the criterion outlived it: the same row was met by reading a
total out of the rendered page and summing the field it came from, which is a
sentence the redesign could not falsify.

If a simpler approach exists, or the ask itself looks wrong, say so before
building it.

### 5. Check against the map

Read `.fankeel/map.md`. Two questions:

- Does this approach contradict a page the map lists as current?
- Is anything here really `design-intent` — something the design describes as
  though it exists?

This is the step with no counterpart anywhere else. A spec self-review checks the
spec against itself; a design that quietly contradicts a page marked current is a
contradiction that ships.

### 6. Present in sections

Scale each section to its complexity — a few sentences if straightforward, up to
200–300 words if nuanced. Ask after each whether it holds. Cover architecture,
components, data flow, error handling, testing.

**Number the sections whose bullets are promises** — `## 1. The curve`,
`## 2. Discovery` — and write each promise as a first-level bullet. That is
what `plan`'s coverage table is built from and what `ledger.js lint` reads:
a bullet under an unnumbered heading is context, and a nested bullet is
detail of the one above it.

Break the system into units with one clear purpose each, communicating through
defined interfaces. For each: what does it do, how is it used, what does it
depend on? If someone cannot answer those without reading its internals, the
boundaries need work.

**A task's diagram is a `.board`.** An architecture, flow or dependency
diagram for a task is a Chartroom `.board` in its build directory,
`.fankeel/build/task-<started>/<name>.board` —
one record per line, no coordinates; the station lays it out and draws it on
the session card. Format: lib/chartroom/README.md.
Then run `node <plugin>/scripts/board.js check <file>` and fix every
`error` it prints; the board is written when it exits 0. Give each node a
category in `icon` — `fk:ui`, `fk:service`, `fk:store`, `fk:queue` or
`fk:external` — and the station colours it and counts it in the legend.
Sequence and gantt diagrams stay Mermaid.

### 7. The spec — `architectural` only

`<plan bucket>/YYYY-MM-DD-<topic>-design.md` — the `role: plan` bucket in `docs.json`, `docs/plans/` where none is declared — , with `status: design-intent`
frontmatter, committed.

A design is not filed as reference: it describes what is meant to be, and the
documentation sweep grades reference pages as claims about what is.

**Bounded, with build handed to a stage agent.** There is no spec file, but the
design still has to reach build: where the route goes from design straight to
build and the profile's `stage.agents` names build and not design, the stage's
rules name `.fankeel/build/task-<started>/design.md`. Write the approved output
shape there before the gate and put that path on `spec:` — build's agent opens
that file first and never sees this chat. With `plan` on the route, design.md
is still written as design's gate report, but build reads the newer plan.md.

### 8. Self-review, then a person reads it

1. **Placeholders** — any TBD, incomplete section, or vague requirement. Fix them.
2. **Internal consistency** — do sections contradict each other?
3. **Scope** — focused enough for one plan, or does it need decomposing?
4. **Ambiguity** — could a requirement be read two ways? Pick one, make it explicit.
5. **Against the project** — step 5 again, now against the written text.

Record what this stage read that plan and build will need again, one fact a
line: `node <plugin>/scripts/context.js add "<fact>" --at <path:line> --session <id>`.

Then ask the user to read it, and wait. Write design.md, ending in
its ```json gate``` block, before AskUserQuestion; the gate refuses otherwise.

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

Under 200 words. One approach, not a catalogue.

The third column is the plan's `**Dispatch:**` line in its two forms —
`implementer, <model>` with the profile's `dispatch.floor` as the floor, or
`in-session — <why>` — and
the same two exceptions decide it: a pipe already removes the leftovers, or it
is one tool call. Everything else is an implementer, and
a row without one is a design failure, in the same list as a `change` cell that
could not brief a stranger. `build` reads the cell and says how many go out and
on which model, so the count is decided here and announced there. Rows that
share no file and feed nothing to each other are `plan`'s work, not a wider
table.
