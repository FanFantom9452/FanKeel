---
status: current
last_verified: 2026-11-28
source_of_truth: skills/fankeel-design/SKILL.md step 3 until 2026-11-27, moved here by docs/90-agent/plans/2026-11-27-station-v3-design.md §8
---

# Step 3: the mockup — frontend work only

Read this when design judges the task to be front-end work, before step 2 of [SKILL.md](SKILL.md); every other step stays there.

**Flow before screens.** When you judge the task has a screen, design.md begins
with `## Use`, one line per screen: `When <situation>, <who> wants to <verb>, so
that <outcome>`. If the survey report has a `users:` line pointing at a page, read
it and the guide's Operate rules before anything is drawn; if it says `none`,
write the roles from the
requirement and mark them `assumed` so the gate can correct them. Right after
`## Use` comes the flow table
`| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |` ([scenes](scenes/README.md)):
one row per flow the requirement names — not only each role's most frequent
one — numbered `F1`, `F2`… in `#`, with `done when` saying what the screen
shows once the flow worked (target: one click; the task's control marked
`data-action`). The render reviewer walks every row, here, in build and in
verify, and answers each with `walk F<n>: ok` or `stuck: F<n> <step> — <what it saw>`.
The `entry screen` cell opens with the backticked `name` of a `.fankeel/render.json` page — `` `f-board` 站台 gate 頁 `` — or `` `new:<name>` `` for a page the plan registers; where the project has a render.json, `ledger.js lint` names any other row with the pages to choose from.
Per screen,
`| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |`
from the seed, fixtures or tests, else made up. The mockup draws only the
screens on those flows.
Screen kinds are `dashboard`, `pricing`, `sign-in`, `sign-up`, `onboarding`, `integrations` and `phone-home`;
a `kind:` in the user map loads `rules/screen-jobs.md`.

The design states its scale, and the user picks it at the gate: refine
(blocks inside existing screens), restructure screens (new, merged or
removed screens and entries), or replace the shell or navigation.

The artefact is one HTML page covering every screen the approach changes — past the first piece below,
one per screen — at
`.fankeel/build/<date>-<topic>/mockup.html`, uncommitted. The design file,
plan and ledger take that stem; a `bounded` task, with neither, still takes
it. Every block the approach changes carries `data-block="<name>"`, written in the page's own markup —
how the user, the tuning step and the render reviewer point at it.

**First piece, then the rest.** With two screens or more, the first mockup
agent draws the shell and `F1`'s screen into `mockup.html`; the review below
runs on it and the user sees its url before anything else is drawn. Once both
are clean, the other screens go out in one response, one mockup agent each,
told to copy that page's shell, stylesheet links and `data-block` names into
`mockup-F<n>.html` beside it and change nothing outside its own screen. The
review and the gate then take every file.

With `dispatch.workflow: true`, run `tune.js serve <dir>` yourself in the
background on the first one's directory and write each other screen as
`{ "label": "F<n>", "prompt", "agentType": "fankeel:fankeel-mockup", "model":
"opus" }` (the `design.mockup` value if not opus), its prompt has
`served: <url> (<dir>)`. Pipe the array to `node <plugin>/scripts/fanout.js
write --session <id> --stage design --inflight <dispatch.inflight> --items -`, then `Workflow({ scriptPath })`.
Past 6000 characters of items, a Bash command is cut before fanout.js reads
it: send them in parts, `fanout.js add --session <id> --stage <stage>
--items -` once per part, then the same `write` with `--pending` in place of
`--items -`. Otherwise the Agent dispatch stands.

**The mockup is built from the project's own parts** — its stylesheets
linked, never copied, and the real page's rendered DOM; the agent file says
how. Put the page where a relative path reaches the project's CSS, or
serve it through `tune.js serve --proxy` from the project's server.
The approach sentence names the part being redesigned; a shell restructure
names the shell.

Dispatch it as `subagent_type: fankeel:fankeel-mockup` with no model — the agent
file pins `opus`, the floor — unless `design.mockup` names another. Visual
design does not take `dispatch.floor`.
Before writing the prompt, run `node <plugin>/scripts/design-traits.js
--project <dir> [--surface operate|persuade|read|experience] [--motion] [--saas] [--nature <list>] [--phone] [--scene <list>]`
(`--surface` from the approach's mode, `--phone` whenever the `mockup:` line says `phone <width>`, `--motion` when it changes motion,
`--saas` only where users.md has no `nature:`, `--scene` from the scenes column) and
copy each line's module path into the prompt, after [design-guide.md](design-guide.md).
The mockup agent dispatches its own reviews (its agent file says how):
one `fankeel:fankeel-reviewer` per module
loaded and the render reviewer, so the shots stay out of this session; write
design.md's path and the review's save path into its prompt too.
List the failing checks it returns, each with its `data-block`, in design.md
above the gate, and let the user say whether they go to the tune loop as one request.
Also name the installed design skills to load:
`design.skill` is a list or a single name; every entry when the profile sets it (read it
from `node <plugin>/scripts/task.js profile show`) and otherwise the ones you judge fit, from `taste-skill:taste-skill`, `taste-skill:soft-skill`,
`taste-skill:minimalist-skill`, `frontend-design:frontend-design`,
`ui-ux-pro-max:ui-ux-pro-max` and `impeccable:impeccable`, or none: the guide alone
is a complete brief. **No profile value reaches a subagent**, so write the
skills and the output path into the prompt —
the `## Use` block verbatim and, where the survey left a user map, its path, every
role's name and the problem it comes to solve in the map's own words, its
`## Frame` section, and step 3's data tables. The user gets the url the agent
returned and checked (every stylesheet `200`, its shot styled), never a serve
of your own on the mockup's directory.

**`design.mockup: auto`** still sends gate A; once it is answered nothing more is asked
before drawing, and the mockup's url opens in the browser (`start` on Windows, `open` on macOS, `xdg-open` elsewhere). Work that puts nothing on a screen draws nothing, whatever the value.

**Widths follow the project.** The mockup is drawn at desktop width alone unless the
`mockup:` line says `phone <width>`: the narrowest `.fankeel/render.json` page of 480 or less
(`mobileDeclared`), else 390. 關卡 A 題 2 decides the phone; `design.phone` decides only which of its two options is Recommended,
as a user map's `kind: phone-home` does (it Recommends `加畫手機版`).
A narrow page in `render.json` is build's check, not an answer. The session writes the answer into the prompt:
`phone <width>` becomes "also draw a phone frame at <width> pixels wide" on the full mockup; a sketch
draws one, and the session puts `rules/mobile-web.md` in its prompt's paths, only when the task is itself a phone screen; `phone no` becomes "desktop only; draw no phone frame". Say at the gate which
way it went. `phone <width>` with no phone page in `render.json`: the plan adds one, so build's and
verify's render reviewer can shoot it.

The path goes on the `spec:` line; option one's description points at the page.

**Before the gate, the page can be tuned block by block.** The url the
agent returned is already a `tune.js serve` with the overlay; give the user
that url. A click reaches the page until the fankeel toolbar, centred at
the bottom, asks for one. Select (V), 新增一則 in its 修改項 panel, or F2
opens an item; while it is open a click on an element adds or removes it —
the request takes its nearest `data-block` ancestor, and the hover label
names both — the wheel or 往外一層 walks out to its parents, Esc drops the
item, and its pen, shapes and text draw on the page. Each item is one or
more elements under one note; 全部送出 sends every item as one
request. An item may carry `marks` — what the user drew, each a `type` with
`points` in page coordinates — beside the page's `scroll` and `viewport`
when sent: where the note points on the screen the user saw. List what you
see, block by block, before asking which one to change. Then loop:
`node <plugin>/scripts/tune.js wait` prints the next request as JSON, its
`items` each carrying its own `note`, `block` and, for several elements,
`blocks`; dispatch one `subagent_type: fankeel:fankeel-mockup` — no model, as
above — to rewrite only the elements carrying those `data-block` names in
the file it names; then `node <plugin>/scripts/tune.js done <id>`, which
holds the edit to every item's blocks at once. The page reloads — a kept edit
flashes its blocks, a stray one is put back and the blocks it touched marked.

**A review before the gate.** Once its page's lint is clean, the mockup agent
dispatches `subagent_type: fankeel:fankeel-render-reviewer` on it — the first piece
alone, then each screen's agent on its own file — with design.md's path, so it walks every flow row
and answers each `## Situation` question with `answer Q<n>: <data-block>` or `missing Q<n>`.
It has no Write: the mockup agent saves its return as `.fankeel/build/task-<started>/mockup-review.md`
(`mockup-review-F<n>.md` for later screens) and fixes `polish`, `stuck:` and `missing Q<n>`
once; `rework` comes back to be asked of the user. The gate carries `quality: <ship|polish|rework> — <file>`.

Where `render.json` declares no seed, suggest one once; it never blocks build.

**One way through the gate.** A frontend design draws the mockup gate A agreed to, which
always carries the tune overlay; the OK at the gate approves
it as it stands, with nothing asked about how far it binds. Once build has
written the real page it is tuned block by block on that page, in `tune.js`'s
live mode, before verify. Give a block meant to be tuned a literal
`data-block="<name>"` in the source that draws it: live mode ranks that string
first; without one it falls back to class names, less precisely, the only way
a concatenated name is found.

**Changing a screen that already ships.** When the approach changes a screen
the project already renders, the user sees the current screen and the proposed
one side by side before the gate: the current one rendered from the real code
at HEAD, or at the commit before the change being reconsidered, and the
proposed one from the mockup, at the same width on one page beside the mockup;
option one's description points at that page. A render reviewer's `ship` is a
verdict on the page's quality, not the user's approval: design.md records the
screen as approved only with the user's own answer quoted on its line, as its
`direction:` and `pane:` lines do.

A front-end design's author writes a block table in design.md (a markdown table whose first header is `區塊` or `block`, one row per block naming the Q it answers) or, for a fix to an existing block, `fix: <page>#<block> · Q<n> — <what>` lines, because `hooks/guard.js` refuses every front-end edit (`station-ui/**` or a `.fankeel/render.json` page's `src`) otherwise.
