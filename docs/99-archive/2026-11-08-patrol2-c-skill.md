---
status: current
task: task-20261107T230812
---

# Main skill slim — move the adopted sections Implementation Plan

**Goal:** Move the adopted narrative out of `skills/fankeel/SKILL.md` into three reference pages, re-point every test anchored on the moved lines first, leave a one-line pointer in the skill, then lower `CAPS.fankeel` to the measured size rounded up to the next 100.
**Architecture:** Two tasks, serial because both modify `skills/fankeel/SKILL.md`; the second, the last move, also lowers the cap, so the measurement cannot run before a move lands. Each move is: edit the tests so they read the reference page, append the verbatim text to the reference page, replace the span in the skill with one pointer line. The 18 rules in the design's rule table are all 留, and no moved span overlaps a carrier line they name, so every rule keeps its carrier; Task 2 re-greps them.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), `node:test` + `node:assert/strict`, no dependencies (`package.json` has none). Markdown only otherwise.
**Spec:** 2026-11-08-skill-slim-detail-design.md

## Global Constraints

- No `CLAUDE.md` exists in this repository or above it (checked `F:/ymlab/fankeel/CLAUDE.md`, `F:/ymlab/CLAUDE.md`, `~/.claude/CLAUDE.md`); the conventions below come from the files themselves.
- Line numbers in the design are from 8362cff9c. `git diff 8362cff9c HEAD -- skills/fankeel/SKILL.md` is the one `version:` frontmatter line (0.178.0 → 0.180.1), so every span below is re-measured at HEAD 4c0d09a61 and equal: :68-74 424 B, :174-176 251 B, :178-185 563 B, :187-221 1969 B, :311-314 322 B, :402-406 415 B, :597-607 844 B, :651-686 2311 B, :695-701 695 B. `wc -c skills/fankeel/SKILL.md` is 44096 at HEAD; the file is 746 lines (under `READ_CAP` 1500, so no `Modify:` range is required).
- `tests/skill-size.test.js` `CAPS`: `'fankeel': 44100`, `'fankeel-survey': 24900` (measured 24876 at HEAD — 24 B of headroom, which is why the scanner's long form goes to `docs/90-agent/reference/registry.md` and only the one missing source-note paragraph goes into `skills/fankeel-survey/SKILL.md`, its cap raised to match in Task 2 step 4). Every other cap is untouched.
- `tests/skills.test.js` asserts at :714-735 that the paragraph after the dispatch bullet list starts with `**` (regex `/^(\w+) rules that make it work, each of which fails silently when missed:\r?\n\r?\n([\s\S]*?)\r?\n\r?\n\*\*/m`); the pointer that replaces :651-686 must start with `**`.
- `tests/plugin-path.test.js:48` requires the `## Script paths` text (:76-81) verbatim; not moved.
- `tests/route.test.js:255-266` locks the class table at :147-151; not moved.
- `tests/title-docs.test.js:9-15` anchors the `hooks/title.js` sentence at :638-643; not moved.
- Indentation: two spaces in `tests/skills.test.js`, `tests/inflight-text.test.js`, `tests/surface-threshold-prose.test.js`; four spaces in `tests/skill-size.test.js`. Files are LF, UTF-8.
- `.fankeel/map.md`: `skills` and `docs/90-agent/reference` are filed `reference`; `docs/90-agent/plans` is `plan`. The three target pages carry `status: current` frontmatter; leave it.
- `lib/stages.js` belongs to group A this round — no task here opens it for writing.
- Test commands: an implementer runs only its own files, `node --test --test-force-exit <files>`; the parent runs `node scripts/suite.js --fast` before committing. Baseline in a copy of the tree without `.git`, `.fankeel` and `evals`: the 26 files named in Tasks 1-3 pass except five tests that need those directories (`no live page offers a flag the task script no longer takes`, `the Roles table names every bucket docs.json declares`, `the lifetime table names every ignored path under .fankeel/`, two `security-lens` eval cases); in the real checkout all pass.
- Release (project memory): after land on main, `chore: <version> - …` bumps patch for this change via `scripts/version.js`; no task bumps the version, and the `version:` line in the skill keeps its byte length (0.180.1 → 0.180.2), so the cap measured in Task 3 holds.
- Commits: `<type>: <subject>` (e.g. `docs: …`, `chore: 0.180.1 - flip.js export fix`), ending with the attribution line the session gives. The build loop commits; implementers stage nothing.

## Risks

- A test outside the ones found anchors on a moved sentence — Task 1 and Task 2 — each runs `grep -ln "fankeel/SKILL.md\|read('fankeel')" tests/*.test.js` and runs every file it lists before and after the edit (design 後續 build step 4); the simulated run of all of them on the moved text passed.
- Moving :597-607 takes the no-dispatch ruling ("the user said so this session") out of the main skill — Task 1 — the ruling stays in `skills/fankeel-plan/SKILL.md`, `skills/fankeel-build/SKILL.md` and `docs/90-agent/reference/subagents.md`, all three still asserted by `tests/skills.test.js` (the in-session test), and `lib/plantasks.js` parses it (`tests/plantasks.test.js:478`); the pointer line names it.
- Task 2 runs after Task 1 and edits lines above 597, so Task 1's line numbers stay valid only if Task 1 lands first — Task 2 — anchors on the first and last line text quoted in each step, not on the number.
- The measured size differs from the simulation's 37986 B (pointer text edited, or the version line changed length) — Task 2 — it measures `wc -c` itself and rounds that number, never the estimate.

## Task 1: Move the Subagents paragraphs to subagents.md and the statusline asides to statusline.md

**Files:**
- Modify: `skills/fankeel/SKILL.md:174-701` — three spans of `## Subagents` (:597-607, :651-686, :695-701 at HEAD) and two statusline asides (:174-176, :311-314) each replaced by one pointer line
- Modify: `docs/90-agent/reference/subagents.md:1053-1073` — a new `### From the fankeel skill, at length` before `## Measured in the stage skills, kept here` (:1073), holding the three spans
- Modify: `docs/90-agent/reference/statusline.md:98-100` — a `# From the fankeel skill` section above the closing back-link line
- Test: `tests/skills.test.js` — the in-session test and the Workflow-surface test read subagents.md instead of the skill
- Test: `tests/inflight-text.test.js` — the skill's four `now` anchors move to the subagents.md entry
- Test: `tests/surface-threshold-prose.test.js` — the fankeel-skill test reads subagents.md

**Interfaces:**
- Consumes: none
- Produces: the heading `### From the fankeel skill, at length` in `docs/90-agent/reference/subagents.md` and `# From the fankeel skill` in `docs/90-agent/reference/statusline.md`, which the skill's pointer lines name

**Dispatch:** implementer, opus

1. Re-point the tests first. In `tests/skills.test.js`, in the test `in-session is the user's call for this session, never the host's` (:674), change

```js
  const texts = [read('fankeel'), read('fankeel-plan'), read('fankeel-build'),
```

to, in `tests/skills.test.js`:

```js
  const texts = [read('fankeel-plan'), read('fankeel-build'),
```

and, in `tests/skills.test.js` a few lines below, replace `  const top = read('fankeel');` with:

```js
  // The paragraph moved from skills/fankeel/SKILL.md to subagents.md on
  // 2026-11-08 (docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md).
  const top = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'subagents.md'), 'utf8');
```

2. In `tests/skills.test.js`, in the test at :748, rename `'both dispatch surfaces name the Workflow tool, and bound it'` to `'subagents.md names the Workflow tool, and bounds it'` and delete the line `    ['skills/fankeel/SKILL.md', read('fankeel')],` from `surfaces`, leaving:

```js
test('subagents.md names the Workflow tool, and bounds it', () => {
  // The fankeel skill's copy moved to subagents.md on 2026-11-08.
  const surfaces = [
    ['docs/subagents.md', fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'subagents.md'), 'utf8')],
  ];
```

3. In `tests/inflight-text.test.js`, in the PAGES entry for the fankeel skill (:14-17) keep `gone` and set

```js
    now: [],
```

and in `tests/inflight-text.test.js`, in the PAGES entry for subagents.md (:54-57), make `now`:

```js
    now: [/sends as many `fankeel:fankeel-reader` as `dispatch.inflight` allows/, /unlimited means no cap/, /Eight in one response is the default/, /past eight you are guessing/, /a builtin of 8,/, /how many go in one response, eight by default/, /\(eight by default\) has one exception/, /Eight is where guessing/, /an eight-agent batch/],
```

4. In `tests/surface-threshold-prose.test.js` (:30-31), replace the test's first two lines with:

```js
test('subagents.md, where the fankeel skill\'s surface paragraph went, says two are agents and three or more are one workflow', () => {
  const text = flat('docs/90-agent/reference/subagents.md');
```

5. Run `node --test --test-force-exit tests/skills.test.js tests/inflight-text.test.js tests/surface-threshold-prose.test.js` and watch the in-session, Workflow-surface, inflight and surface tests fail on subagents.md (the text is not there yet).

6. In `docs/90-agent/reference/subagents.md`, insert directly above the line `## Measured in the stage skills, kept here`, with one blank line after it:

````md
### From the fankeel skill, at length

A user who has said, this session, not to dispatch is not a third way: nothing
removes the leftovers, and the work stays here — for this session, and written
down as this session's. The plan writes `in-session — the user said so this
session` on Task 1's `**Dispatch:**` line and `same reason as Task 1` after it,
and the build reviewer runs here as a ruling recorded once.
Nothing else settles it that way — not a host, and not a tool's gate read as
an instruction. The host opens one tool, **Workflow**, on five things:
`ultracode` in the prompt, ultracode on for the session, the user asking for a
workflow in their own words, a skill the user invoked whose instructions say to
run one, or a saved workflow by name; the **Agent** tool has no gate, and the
Workflow tool's own description points at it for anything short of a workflow.

**Profile `dispatch.inflight` sets how many go in one response, eight by
default.** Past that you are guessing at the split rather than deciding it.
Fan out on distinct questions, not on file count: if two readers would return
the same shape of answer about different files, they are one reader with a
list. Its range is 1 to 20.

**Where a plan exists, none of that is guesswork and none of it is yours.**
`lib/plantasks.js` groups a plan's tasks and gives each group its dispatch
surface — one task is `agent`, two are `agents` in one response, three or more
are one `workflow`, and `agents` too where the grouping is unproven or build runs under a stage agent; the
fankeel-plan skill has the rules. `node <plugin>/scripts/ledger.js --plan <f> groups`
prints it beside each group, and `build` reads it there rather than deriving one
from the group's size. A group carrying a diagnostic never reaches `workflow`,
whatever its size.

The surface is the batch shape, not the implementer decision: a task whose own
`**Dispatch:**` line reads `in-session` is not dispatched at all, whatever
surface its group carries.

**`dispatch.inflight` (eight by default) has one exception that is not yours to press.**
Eight is where guessing at the split begins; a script does not guess, because it
holds the list and it holds the join. So the shape an eight-agent batch cannot
express is a fan-out whose
output feeds another fan-out — review six dimensions, then verify each finding
one of them returned. As a `pipeline` in the **Workflow** tool the intermediates
live inside the script and what comes back is the join.

`/fankeel` is the fourth of those five: where a stage's rule names a chain as
one workflow, that rule is the opt-in, and the host's own run dialog is where
the spend is authorised — it lists the phases and the agent count before
anything runs. A shape no rule names is offered, not launched: name it and
roughly what it would cost, and let the user say so. It is
still a job inside a stage rather than the stage itself — a workflow's
`phases` are its own, declared in its script, and none of them is this route's
gate. **Unmeasured against a control here**; the runs are in
[docs/reports/2026-09-04-chains-as-workflows.md](../reports/2026-09-04-chains-as-workflows.md), dated.

The one exception to delegating a job rather than the stage is behind a profile key. Each stage `stage.agents` names goes
to a `fankeel:fankeel-brain` stage agent and this session gets the
controller's block in place of the stage's: the brief carries the stage's
rules and shape, the report and its gate come back as a file under
`.fankeel/build/` (on `build`, `design`, `plan` and `verify`, a commit request comes back first — on `build` each time
none of its implementers is still running, never per task — and this session relays it), and the gate is still asked here: this session copies that file's
gate word for word, and `hooks/gate.js` only checks the copy. The section *A stage agent, behind `stage.agents`* above has how.
````

The second paragraph is skill :651-686 with only its report link re-rooted from the skill's directory to this page's; the third is skill :695-701 with its first sentence and its last link rewritten for this page.

7. In `skills/fankeel/SKILL.md`, replace lines :597-607 (from `A user who has said, this session, not to dispatch is not a third way: nothing` to `Workflow tool's own description points at it for anything short of a workflow.`) with:

```md
A user's no-dispatch ruling for this session, and the five things that open the **Workflow** tool, are in [subagents.md](../../docs/90-agent/reference/subagents.md), `### From the fankeel skill, at length`.
```

8. In `skills/fankeel/SKILL.md`, replace lines :651-686 (from `` **Profile `dispatch.inflight` sets how many go in one response, eight by `` to `[docs/reports/2026-09-04-chains-as-workflows.md](../../docs/90-agent/reports/2026-09-04-chains-as-workflows.md), dated.`) with:

```md
**How many go out in one response, and on which surface,** is in [subagents.md](../../docs/90-agent/reference/subagents.md), `### From the fankeel skill, at length` — `dispatch.inflight`, the surface `ledger.js groups` prints for a plan's groups, and the one shape that needs a **Workflow**.
```

9. In `skills/fankeel/SKILL.md`, replace lines :695-701 (from `` One exception, behind a profile key. Each stage `stage.agents` names goes `` to `` gate word for word, and `hooks/gate.js` only checks the copy. [docs/subagents.md](../../docs/90-agent/reference/subagents.md) has how. ``) with:

```md
One exception, behind a profile key: each stage `stage.agents` names goes to a `fankeel:fankeel-brain` stage agent, and its gate is still asked here, copied word for word — [subagents.md](../../docs/90-agent/reference/subagents.md), `### From the fankeel skill, at length`.
```

Keep the blank lines around each span as they were. Lines :609-650 (the table, the six bullets, the title-hook sentence) and :688-693 (`Delegate a job inside a stage; never the stage itself.`) stay.

10. In `docs/90-agent/reference/statusline.md`, insert directly above its last line (`[Back to the index](../../README.md) · [Back to the front page](../../../README.md)`):

```md
# From the fankeel skill

A fixed route made the progress indicator lie in both directions — a two-stage
task sat at 2 of 5 looking permanently unfinished, and a long one got no credit
for the stages it invented. The route is what `●●●○○` on the statusline counts.

When they advance, run `task.js stage <name>`; the statusline reads it, so
`[FANKEEL:DESIGN]` becoming `[FANKEEL:BUILD]` is how they see the move — and on
a TokenBar from v1.4.1 (observed 2026-09-01), the `▌FANKEEL BUILD` lead line above it as well.
```

The second paragraph is skill :311-314 with its trailing parenthesised link to this same page dropped.

11. In `skills/fankeel/SKILL.md`, replace lines :174-176 (from `A fixed route made the progress indicator lie in both directions — a two-stage` to `` for the stages it invented. The route is what `●●●○○` on the statusline counts. ``) with:

```md
What `●●●○○` on the statusline counts, and why the route is not fixed: [statusline.md](../../docs/90-agent/reference/statusline.md), `# From the fankeel skill`.
```

12. In `skills/fankeel/SKILL.md`, replace lines :311-314 (from `` When they advance, run `task.js stage <name>`; the statusline reads it, so `` to `([docs/statusline.md](../../docs/90-agent/reference/statusline.md)).`) with:

```md
When they advance, run `task.js stage <name>`; what the statusline shows for the move is in [statusline.md](../../docs/90-agent/reference/statusline.md), `# From the fankeel skill`.
```

These two spans sit above Task 2's; Task 2 anchors on quoted text, so the shift is harmless.

13. Run `node --test --test-force-exit tests/skills.test.js tests/inflight-text.test.js tests/surface-threshold-prose.test.js tests/surface-threshold-subagents.test.js tests/title-docs.test.js tests/skill-size.test.js tests/route.test.js` and watch it pass; then run every file `grep -ln "fankeel/SKILL.md\|read('fankeel')" tests/*.test.js` lists and `node --test --test-force-exit tests/agents.test.js tests/judge.test.js tests/cjk-docs.test.js` (they read subagents.md or every reference page; no test names statusline.md) and watch them pass.

14. Stage nothing; the build loop commits after this task's review.

## Task 2: Move the scanner, badge and orient detail, fill the survey skill's gap, then lower CAPS.fankeel

**Files:**
- Modify: `skills/fankeel/SKILL.md:68-406` — three spans (:68-74, :178-220, :402-406 at HEAD; the last two shift up after Task 1) each replaced by one pointer line
- Modify: `docs/90-agent/reference/registry.md:848-853` — three `##` sections inserted above the closing back-link line (:853), ending `# From the fankeel skill, at length`
- Modify: `skills/fankeel-survey/SKILL.md:137-145` — one paragraph after the targeted-scan invocation, the source note the survey skill lacks
- Read: `scripts/survey.js` — `:403-413`, the `source:` note the added paragraph describes
- Read: `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md` — the rule table re-grepped in step 12
- Test: `tests/skills.test.js` — the main-skill tree-first test reads registry.md and checks the pointer
- Test: `tests/skill-size.test.js` — `CAPS.fankeel` and the comment above `CAPS`, set from the size measured after both moves; `CAPS['fankeel-survey']` raised for the added paragraph

**Interfaces:**
- Consumes: `### From the fankeel skill, at length` — the subagents.md section Task 1 produces; step 9 measures the skill only once Task 1's five pointer lines are in it, so this task goes out after Task 1 is complete
- Produces: headings `## The statusline badge, from task.js`, `## What orient reports`, `## The survey scanner, at length` in registry.md, which the pointer lines name; `wc -c skills/fankeel/SKILL.md` ≤ `CAPS.fankeel` (the index's interface for group C)

**Dispatch:** implementer, opus

1. Re-point the test first. Before editing, run `grep -n "Say so rather than promising\|takes the badge down\|where the registry is or would be\|Declarations whose\|which source it used\|FANKEEL:BUILD" tests/*.test.js` and confirm it prints nothing (checked at HEAD; a hit is a test to re-point like the one below). In `tests/skills.test.js`, replace the test `the main skill puts the tree ahead of the terms too` (:831-838) whole with:

```js
// The account moved to registry.md on 2026-11-08 and the main skill points at
// step 4 of the survey skill, which the test above holds to tree-first.
test('the main skill points at the scanner, and its long form puts the tree first', () => {
  assert.match(read('fankeel'), /is step 4 of `\/fankeel-survey`/, 'the main skill no longer points at the survey skill');
  const text = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'registry.md'), 'utf8');
  const treeAt = text.indexOf('**Before the terms, the tree.**');
  const scannerAt = text.indexOf('carries a scanner rather than an instruction to search');
  assert.ok(treeAt > -1, 'registry.md lost the tree note');
  assert.ok(scannerAt > -1, 'the scanner section moved; this test no longer measures anything');
  assert.ok(treeAt < scannerAt, 'the tree note no longer leads the scanner section');
});
```

2. Run `node --test --test-force-exit tests/skills.test.js` and watch that test fail.

3. In `docs/90-agent/reference/registry.md`, insert directly above its last line (`[Back to the index](../../README.md) · [Back to the front page](../../../README.md)`), so the three sections close `# From the fankeel skill, at length`:

````md
## The statusline badge, from task.js

`start`, `task`, `stage`, `route`, `guard`, `adopt` and `down` also set this
session's statusline badge, so it is there on the turn the change happened. The
hook keeps it current from then on.

`clear` is the one that does not. It takes the badge down on the session being
cleared and never touches this one, so a `clash` it resolves stays on this
statusline until the next prompt. Say so rather than promising it has gone.

## What orient reports

`orient.js` reports where the registry is or would be, then the project or projects it
found — each with its git branch, how dirty it is, and how many files — and, for
a single project, the directories inside it with their file counts, and a `todo:`
block — the Ready count, Needs a decision's newest few by last edit, every
Blocked timing, due ones first, and every Watch timing, stale ones first. It writes nothing.

## The survey scanner, at length

**Before the terms, the tree.** `orient` has already listed the directories, the
map says what each of them is for where the project has written that down, and
`survey.js --tree` gives every one of them with its size. Those are the inputs
before the first term is typed, and what decides whether this is one scan here or
three readers with a lens each. Scope and dispatch go out in the **same
response**, saying how many readers and on which model. Neither waits on an
answer; a scope announced in one round and acted on in the next has spent a round
on nothing.

`survey` carries a scanner rather than an instruction to search. The injected
rule names the script as `<plugin>/scripts/survey.js`, and one line above the
rules the block says what `<plugin>` resolves to — stated once rather than spelled
out in every rule that names a script. Run it with the terms you would have
searched for, and quote what came back:

```
node <plugin>/scripts/survey.js badge colour ramp
node <plugin>/scripts/survey.js --root Waypoint badge     # one project of several
```

Pass `--root` whenever the registry covers more than one project and the terms
concern one of them. Without it the scan is the whole workspace, and the answer
comes back buried in projects nobody asked about.

It reads the working tree on every run, so there is no index to go stale. Inside
a repository it uses `git ls-files`; anywhere else it walks the directory,
skipping dot-directories, dependencies, build output and binary documents. A tree
holding a mix of both — which is what a workspace usually is — gets the better
source per subtree.

**The report says which source it used. Repeat that.** A walk only knows a fixed
skip list where git knows the project's own ignore rules, so the two do not cover
the same ground, and a coverage claim that hides the difference is worth less than
no claim. It reports files whose name matches, the declarations it can see —
JavaScript, TypeScript, Vue and Svelte, PowerShell, Python, shell, Go, Rust,
C#/Java/Kotlin/Swift, Ruby, and CSS classes, custom properties and mixins — and
markdown headings. Anything else is matched on filename alone, so say so rather
than reporting a clean sweep.

Declarations whose **name** carries the term are listed before ones that only
share a path with it; when both kinds appear, the heading says how many of each.
The list is capped, so on a large repository the tail is cut — if the count is
far above the cap, say so rather than treating what you see as the whole answer.
````

The orient paragraph is skill :402-406 with `It reports` made `` `orient.js` reports ``; the rest is verbatim. The survey skill already carries the tree step, `--root`, the filename fallback and the cap (`skills/fankeel-survey/SKILL.md:109-160`), and `scripts/survey.js:403-413` prints the `source:` note and `tests/survey.test.js:270-347`, `:384` hold the source line and the name-first count — so this text is the long form, not the only carrier.

4. Fill the survey skill's gap before deleting the scanner text (design 後續 build step 2). Open `skills/fankeel-survey/SKILL.md` and run `grep -n -- "--root\|capped at\|filename alone\|source:" skills/fankeel-survey/SKILL.md`. At HEAD it prints `--root` (:48, :59, :137, :179-182), the cap (:149 `The report is capped at 25 rows a section.`) and the filename fallback (:141) — and no `source:` line: the moved `**The report says which source it used. Repeat that.**` paragraph has no counterpart there. In `skills/fankeel-survey/SKILL.md`, directly after the paragraph ending `rather than reporting a clean sweep.` (:140-142), insert one blank line and:

```md
**Repeat the `source:` line.** It says whether the scan read `git ls-files`
or walked the directory, per subtree in a workspace — a walk knows a fixed skip
list where git knows the project's own ignore rules, so the two do not cover
the same ground (`scripts/survey.js:403-413`).
```

If the grep already prints a `source:` sentence, skip the insert and say so in the report. Then run `wc -c skills/fankeel-survey/SKILL.md` (24876 at HEAD; about 25150 after) and, in `tests/skill-size.test.js`, set `'fankeel-survey'` to that number rounded up to the next 100 with the reason on its line:

```js
    'fankeel-survey': 25200, // raised by the source-note paragraph moved from the main skill (11-08 slim)
```

Use the measured number, not 25200.

5. In `skills/fankeel/SKILL.md`, replace lines :68-74 (from `` `start`, `task`, `stage`, `route`, `guard`, `adopt` and `down` also set this `` to `statusline until the next prompt. Say so rather than promising it has gone.`) with:

```md
Which of `task.js`'s commands set this session's statusline badge, and why `clear` does not: [registry.md](../../docs/90-agent/reference/registry.md), `## The statusline badge, from task.js`.
```

6. In `skills/fankeel/SKILL.md`, replace lines :178-220 (from `` **Before the terms, the tree.** `orient` has already listed the directories, the `` to `far above the cap, say so rather than treating what you see as the whole answer.`) with:

```md
The scanner — the tree before the terms, `--root`, the source it reports and its cap — is step 4 of `/fankeel-survey`; the long form is in [registry.md](../../docs/90-agent/reference/registry.md), `## The survey scanner, at length`.
```

7. In `skills/fankeel/SKILL.md`, replace lines :402-406 (from `It reports where the registry is or would be, then the project or projects it` to `Blocked timing, due ones first, and every Watch timing, stale ones first. It writes nothing.`) with:

```md
What it reports is in [registry.md](../../docs/90-agent/reference/registry.md), `## What orient reports`. It writes nothing.
```

Keep the blank line around each span. The class table (:147-151), the `<plugin>` sentence (:60-62), `## Script paths` (:76-81) and the gate section (:226-309) stay.

8. Run `node --test --test-force-exit tests/skills.test.js tests/route.test.js tests/orient-todo.test.js tests/survey.test.js tests/task-control.test.js tests/skill-size.test.js` and watch it pass; then run every file `grep -ln "fankeel/SKILL.md\|read('fankeel')" tests/*.test.js` lists, and `node --test --test-force-exit tests/task-release.test.js tests/shelf-docs.test.js tests/cjk-docs.test.js tests/away-reference.test.js tests/idle-compaction-doc.test.js tests/init-docs.test.js` (they read registry.md), and watch them pass.

9. Lower the cap. Run `wc -c skills/fankeel/SKILL.md` and round the number up to the next multiple of 100 (`Math.ceil(n / 100) * 100`). The simulation of both moves measured 37986, so expect 38000; use the measured number, not this one.

10. In `tests/skill-size.test.js`, change `    'fankeel': 44100,` to the rounded number, e.g.:

```js
    'fankeel': 38000, // measured after the 2026-11-08 slim moves (skill-slim-detail-design)
```

and in `tests/skill-size.test.js`, replace the comment's lines from `` // multiple of 100, and `fankeel` is capped at its measured size 44100 too: `` through `// TODO entry 主 skill 壓到 30000 詳細設計; so a skill can shrink freely and cannot` with:

```js
// multiple of 100. `fankeel` was capped at 44100 until 2026-11-08, when the
// moves in docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md took it
// to the size measured then, rounded up the same way; the 30000 bar was not
// pursued (the design keeps all 18 rules). So a skill can shrink freely and cannot
```

11. Run `node --test --test-force-exit tests/skill-size.test.js` and watch it pass; then set the cap to 100 below the rounded number, run it again and watch `fankeel is <n> bytes, cap <cap>` fail, and set it back.

12. Re-grep the rule table's carriers (design 後續 build step 6), every command printing at least one line: `grep -n "is two directories up from this file" skills/fankeel/SKILL.md`, `grep -n "^## Script paths\|^## Invariants\|^## Security boundary\|^## The scope guard" skills/fankeel/SKILL.md`, `grep -n "A task's route is these stages in some order" skills/fankeel/SKILL.md`, `grep -n "At the end of a stage, ask" skills/fankeel/SKILL.md`, `grep -n "| field | holds | length |" skills/fankeel/SKILL.md`, `grep -n "| after | option one approves |" skills/fankeel/SKILL.md`, `grep -n "Which of the four holds a rule is decided by tier" skills/fankeel/SKILL.md`, `grep -n "Always pass the model, and the profile's" skills/fankeel/SKILL.md`.

13. Stage nothing; the build loop commits after this task's review.

## Coverage

| promise | task |
|---|---|
| 1. **Subagents（3,850 B）**。先補載體：`tests/inflight-text.test.js:14-16` 的 `now` 錨句與 `tests/surface-threshold-prose.test.js:30-33` 改指 subagents.md，並把 :651-686 原文搬進該頁 | Task 1 |
| 2. **The stages 的 survey 細節（3,105 B）**。先在 `skills/fankeel-survey/SKILL.md` 確認已有 `survey.js` 的 `--root`、來源說明與 cap 說明，缺的照 :187-221 補進去 | Task 2 step 4 (the source note is the gap; the long form goes to registry.md) |
| 2. 進度條與 TokenBar 兩段搬進 `docs/90-agent/reference/statusline.md` | Task 1 |
| 3. **The registry 的 badge 段（424 B）與 orient 輸出說明（415 B）**。搬進 `docs/90-agent/reference/registry.md` | Task 2 |
| 4. 每一步前後跑 `grep -ln "fankeel/SKILL.md\|read('fankeel')" tests/*.test.js` 列出的測試 | Task 1, Task 2 |
| 5. 全部搬完，量 `wc -c skills/fankeel/SKILL.md`，把 `tests/skill-size.test.js` 的 `CAPS.fankeel` 改為該數向上取到 100 的倍數 | Task 2 |
| 6. 規則表的 18 條都是「留」，所以搬完後每條規則的載體不變 | Task 2 |
| TODO skills-8 completion: adopted moves landed, cap lowered, every moved rule still carried by code or a test | Tasks 1-2; the TODO itself is closed at land |
