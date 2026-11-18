---
name: fankeel-design
description: The design stage — one approach with its trade-offs, a success criterion that can fail, and a check against the project map before anything is built. Use for the design stage of a fankeel task, choosing between approaches, writing a spec, or when an approach needs approving before implementation.
version: 0.241.0
status: current
last_verified: 2026-11-18
source_of_truth: lib/stages.js, lib/plantasks.js
---

# fankeel-design

Produces an approach someone agreed to — and for `architectural`, a spec file.

**Done when** one approach, its file table, the criterion that fails now and
passes after, the check against the map and the one unverified thing are all on
screen. A second approach is a catalogue, not more design.

- `<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。

## Not a defect

| Looks like a finding | Why it is not |
|---|---|
| Only one approach presented, no rejected alternative shown | `lib/stages.js:265` asks for `one approach`, so a second is a catalogue — trade-offs on the one approach chosen are the design, not a comparison table. |
| The map check returning `no conflict` with nothing else said | `lib/stages.js:262` allows exactly that (`say none found`) — a stated absence is a complete answer, not a check cut short. |
| Config, error handling or abstraction the ask never requested, left out | `lib/stages.js:260` requires it (`Cut whatever the stated ask does not require`) — the smaller design is the correct one, not an unfinished one. |
| A design with no mockup | `lib/stages.js:269` puts the step behind a condition (`when: 'design.mockup'`) — a project with no front end never reaches it, and on one that does, whether this task touches a screen is step 3's per-task judgement. |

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
menu. For a screen, ask who opens it and in what situation before asking about
constraints.

**Situation before the mockup.** For a screen, that answer goes into
design.md as `## Situation` before any mockup is dispatched: who opens it, in
what situation, and the questions the first screen — then each other screen —
has to answer, most urgent first, one per line as `Q1. …`, `Q2. …`. Its last
line is `confirmed: <the answer the user confirmed>`, written only once the user
confirmed it through AskUserQuestion. hooks/guard.js refuses a
`fankeel:fankeel-mockup` dispatch while design.md has no `## Situation` or no
`confirmed:` line in it (`situationProblem`, `lib/situation.js`), and the
reviewers answer each `Q<n>`. On 2026-11-18 a design that skipped this step
derived its `## Use` from the pages already there and drew two layouts before
the user pointed at the situation the screen is opened in.

If the request describes several independent subsystems, say so **before**
spending questions on the details of one. A project too large for a single design
gets decomposed first, and each piece gets its own cycle.

### 2. One approach

With trade-offs. Lead with it and say why.

Cut ruthlessly: no features beyond the ask, no abstraction for single-use code,
no configurability nobody requested, no error handling for impossible states. If
two hundred lines could be fifty, make it fifty.

Before anything is added, stop at the first rung that holds:

1. It need not exist — the ask does not require it.
2. It is already in this repository — a helper, type or pattern a few files over; reuse it before writing a new one.
3. The standard library already does it.
4. The platform does it natively.
5. A dependency does it — one the project already has before a new one.
6. Then the fewest lines that work.

Where rung 4 or 5 turns on what a platform or library does today, send one
`fankeel:fankeel-researcher` with that question and quote the conclusion it
returns, with its file's path.

### 3. The mockup — frontend work only

Decide per task whether this is frontend work — whether the change puts
something on a screen a person looks at. Say which way you decided; someone can
overturn it, like `class`. `design.mockup` asks whether the project has a front
end at all.

**Flow before screens.** When you judge the task has a screen, design.md begins
with `## Use`, one line per screen: `When <situation>, <who> wants to <verb>, so
that <outcome>`. If the survey report has a `users:` line pointing at a page, read
it and the guide's Operate rules before anything is drawn; if it says `none`, write the roles from the
requirement and mark them `assumed` so the gate can correct them. Then design.md
gets, right after `## Use`, the flow table
`| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |`:
one row per flow the requirement names — not only each role's most frequent
one — numbered `F1`, `F2`… in `#`, with `done when` saying what the screen
shows once the flow worked (target: one click; the task's control marked
`data-action`). The render reviewer walks every row, here, in build and in
verify, and answers each with `walk F<n>: ok` or `stuck: F<n> <step> — <what it saw>`. Per screen,
`| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |`
from the seed, fixtures or tests, else made up. The mockup draws only the
screens on those flows.
Screen kinds are `dashboard`, `pricing`, `sign-in`, `sign-up`, `onboarding`, `integrations` and `phone-home`; a `kind:` in the user map loads `rules/screen-jobs.md`.

The design states its scale, and the user picks it at the gate: refine
(blocks inside existing screens), restructure screens (new, merged or
removed screens and entries), or replace the shell or navigation.

The artefact is one HTML page covering every screen the approach changes — past the first piece below, one per screen — at
`.fankeel/build/<date>-<topic>/mockup.html`, uncommitted. The design file,
plan and ledger take that stem; a `bounded` task, with neither, still takes
it. Every block the approach changes carries `data-block="<name>"`, written in the page's own markup — the
name is how the user, the tuning step and the render reviewer point at it.

**First piece, then the rest.** With two screens or more, the first mockup
agent draws the shell and the screen of `F1` into `mockup.html`; the review
below runs on it and the user sees its url before anything else is drawn.
Once both are clean, the other screens go out in one response, one mockup
agent per screen, each told to copy that page's shell, stylesheet links and
`data-block` names into `mockup-F<n>.html` beside it and to change nothing
outside its own screen. The review and the gate then take every file.

With `dispatch.workflow: true`, run `tune.js serve <dir>` yourself on
the first one's directory in the background, and write each other screen as
`{ "label": "F<n>", "prompt", "agentType": "fankeel:fankeel-mockup", "model":
"opus" }` (the `design.mockup` value if not opus), its prompt has
`served: <url> (<dir>)`. Pipe the array to `node <plugin>/scripts/fanout.js
write --session <id> --stage design --inflight <dispatch.inflight> --items -`, then `Workflow({ scriptPath })`. Otherwise
the Agent dispatch stands.

**The mockup is built from the project's own parts** — its stylesheets
linked, never copied, and the real page's rendered DOM; the agent file says
how. Put the page where a relative path reaches the project's CSS, or
serve it through `tune.js serve --proxy` from the project's own server.
The approach sentence names the part being redesigned; a shell restructure
names the shell.

Dispatch it as `subagent_type: fankeel:fankeel-mockup` and pass no model: the
agent file pins `opus`, and that is the floor. Pass `model` only when
`design.mockup` names something other than `opus`. Visual design does not take
`dispatch.floor`.
Before writing the prompt, run `node <plugin>/scripts/design-traits.js
--project <dir> [--surface operate|persuade|read|experience] [--motion] [--saas] [--nature <list>]`
(`--surface` from the approach's mode, `--motion` when it changes motion, `--saas` only where users.md has no `nature:`) and
copy each line's module path into the prompt, after [design-guide.md](design-guide.md).
The mockup agent dispatches its own reviews (its agent file says how): one `fankeel:fankeel-reviewer` per module
loaded and the render reviewer, in one response, once its lint is clean, so
the shots and the reviewing stay out of this session. Write into its prompt
the module paths, design.md's path and where to save the render review. It
returns the url, the `data-block` lines, and each review's failing checks with
the `data-block` each fails on; list them in design.md above the gate, and let
the user say whether they go to the tune loop as one request. Also name the installed design skills to load: `design.skill` is a list or a single name; every entry when the profile sets it (read it
from `node <plugin>/scripts/task.js profile show`) and otherwise the ones you judge fit, from `taste-skill:taste-skill`, `taste-skill:soft-skill`,
`taste-skill:minimalist-skill`, `frontend-design:frontend-design`,
`ui-ux-pro-max:ui-ux-pro-max` and `impeccable:impeccable`, or none: the guide alone
is a complete brief. **No profile value reaches a subagent**, so the
dispatching session writes the skills and the output path into the prompt —
the `## Use` block verbatim and, where the survey left a user map, its path, every
role's name and the problem it comes to solve in the map's own words, its
`## Frame` section, and step 3's data tables. The user gets the url the agent
returned and checked (every stylesheet `200`, its shot styled), never a serve
of your own on the mockup's directory.

**`design.mockup: auto`**: when you judge the task to be frontend work,
dispatch the mockup without asking, then open the url
the agent returned in the browser (`start` on Windows, `open` on macOS, `xdg-open` elsewhere). Work that puts nothing on a screen draws nothing, whatever the value.

**Widths follow the project.** The mockup is drawn at desktop width alone unless the project declared a
phone: `.fankeel/render.json` holds a page whose `viewport` is 480 pixels
wide or less. The dispatching session asks once, before it writes the prompt:
`node -e "const f='.fankeel/render.json',fs=require('fs');console.log(fs.existsSync(f)&&require('<plugin>/lib/shots.js').mobileDeclared(fs.readFileSync(f,'utf8')))"`
and writes the answer into the prompt: `true` becomes "also draw a phone frame at the declared
viewport width", `false` becomes "desktop only; draw no phone frame". A
project with no `render.json` answers `false`; where its user map has `kind: phone-home`, the session writes `true` itself. A task about the phone
screen itself is the exception only when the user says so at the gate; say which way you decided, as for `class`.

The path goes on the `spec:` line; option one's description points at the page.

**Before the gate, the page can be tuned block by block.** The url the
agent returned is already a `tune.js serve`, overlay and all; give the user
that url: a click reaches the page until the fankeel toolbar, centred at
the bottom, asks for one. Select (V), 新增一則 in its 修改項 panel, or F2
opens an item, and while it is open a click on any element adds it or takes
it back out — the request takes the element's nearest `data-block`
ancestor, and the hover label names both — the wheel or 往外一層 walks out
to its parents, and Esc drops the item. Its pen, shapes and text draw on
the page for the open item. Each item is
one or more elements under one note, and 全部送出 in the panel sends every
item as one request. An item may carry `marks` — what the user drew, each a
`type` with `points` in page coordinates — beside the `scroll` and
`viewport` the page had when it was sent; read them as where the note
points on the screen the user saw. List what you see, block by
block, before asking which one to change. Then loop:
`node <plugin>/scripts/tune.js wait` prints the next request as JSON, with
`items`, one entry per item carrying its own `note`, `block` and, for several
elements, `blocks`;
dispatch one `subagent_type: fankeel:fankeel-mockup` — no model, the same
rule as above — to rewrite only the
elements carrying those `data-block` names in the file it names; then
`node <plugin>/scripts/tune.js done <id>`, which holds the edit to every
item's blocks at once. Either way the page reloads — a
kept edit flashes its blocks, a stray one is put back and the page marks the
blocks it touched.

**A review before the gate.** Once its page's lint is clean, the mockup agent
dispatches `subagent_type: fankeel:fankeel-render-reviewer` on it — on the first piece
alone before the rest are drawn, then each screen's agent on its own file — with design.md's path, so it walks every flow row
and answers each `## Situation` question with `answer Q<n>: <data-block>` or `missing Q<n>`;
a `missing Q<n>` counts as a `stuck:` line. The render reviewer has no Write, so
the mockup agent saves its return as `.fankeel/build/task-<started>/mockup-review.md`
(`mockup-review-F<n>.md` for each later screen); write that path into its prompt.
`polish`, a `stuck:` line and a `missing Q<n>` are fixed once inside that agent
before it returns; `rework` comes back to you and is asked of the user. Only
the conclusions reach this session. The gate carries `quality: <ship|polish|rework> — <file>`.

Where `render.json` declares no seed, suggest one once; it never blocks build.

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
| a step with no stated purpose | write the result it serves first, then the test that measures it: this time's repro, plus one check covering the same kind |

**And one row on the artefact, wherever the change produces one.** A rendered
page, a written file, a printed report — checked against itself, not against a
unit: two figures the artefact derives from one source have to agree. Name the
check rather than the widget it lands on.

If a simpler approach exists, or the ask itself looks wrong, say so before
building it.

### 5. Check against the map

Read `.fankeel/map.md`. Two questions:

- Does this approach contradict a page the map lists as current?
- Is anything here really `design-intent` — something the design describes as
  though it exists?

No other step does this: a spec self-review checks the spec against itself,
and a quiet contradiction of a current page ships.

### 6. Present in sections

Scale each section to its complexity — a few sentences if straightforward, up to
200–300 words if nuanced. Ask after each whether it holds. Cover architecture,
components, data flow, error handling, testing.

**Number the sections whose bullets are promises** — `## 1. The curve`,
`## 2. Discovery` — and write each promise as a first-level bullet. That is
what `plan`'s coverage table is built from and what `ledger.js lint` reads:
a bullet under an unnumbered heading is context, and a nested bullet is
detail of the one above it.

**A task's diagram is a `.board`.** An architecture, flow or dependency
diagram for a task is a Chartroom `.board` in its build directory,
`.fankeel/build/task-<started>/<name>.board` —
one record per line, no coordinates; the station lays it out and draws it on
the session card. Format: lib/chartroom/README.md.
Then run `node <plugin>/scripts/board.js check <file>` and fix every
`error` it prints; the board is written when it exits 0. Give each node a
category in `icon` — `fk:ui`, `fk:service`, `fk:store`, `fk:queue`,
`fk:external`, `fk:step` or `fk:gate` — the station colours and counts it.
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
6. **Use** — for front-end work the `## Use` block is filled, every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md, and every `## Situation` question its `answer Q<n>` or `missing Q<n>` line, and every `stuck:` row carries a fix or a stated trade-off.

Then ask the user to read it, and wait. Write design.md, ending in
its ```json gate``` block, before AskUserQuestion; the gate refuses otherwise.

When the user's answer at the gate widens the scope to a file that already
exists, write one line per such file into design.md, above its gate block:
`added at gate: <path>`. Audit's `survey.js --miss` takes those paths out of
its count, because a file the user brought in was never the survey's to find.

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
`implementer, <model>` with the profile's `dispatch.floor` as the floor, or
`in-session — <why>` — and
the same two exceptions decide it: a pipe already removes the leftovers, or it
is one tool call. Everything else is an implementer, and
a row without one is a design failure, in the same list as a `change` cell that
could not brief a stranger. `build` reads the cell and says how many go out and
on which model. Rows that
share no file and feed nothing to each other are `plan`'s work, not a wider
table.
