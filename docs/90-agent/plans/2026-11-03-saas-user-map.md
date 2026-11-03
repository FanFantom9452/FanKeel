---
status: design-intent
last_verified: 2026-11-03
---

# User map for frontend design — Implementation Plan

**Goal:** survey writes a user map (`users.md`) for a project with a front end, the user confirms it at the survey gate, design lays out each role's flow before drawing, the mockup marks who sees each block and draws extreme data, and `render.js --layout` reports what does not fit.
**Architecture:** One markdown page per project is the shared interface: survey writes it (`skills/fankeel-survey/SKILL.md`), design and the mockup agent read it, the render reviewer checks shots against the mockup's `data-roles`. `lib/layout.js` holds the one piece of new code — an in-page collector sent over DevTools and a pure `classify` — which `scripts/render.js` calls behind a new `--layout` flag. The stage pointers in `lib/stages.js` name the map; everything else lives in the skills and agent files they point to.
**Tech Stack:** Node >= 22.13, CommonJS, `node --test`, zero dependencies; Chrome DevTools Protocol through the existing `connect()` in `scripts/render.js`.
**Spec:** [2026-11-03-saas-user-map-design.md](2026-11-03-saas-user-map-design.md)
**Later change:** the restructure-scale rule landed afterwards in `ededf6f6` (design states refine / restructure screens / replace the shell or navigation, the user picks it at the design gate; the flow table gains a `screens on the flow (new / merged / removed)` column). It landed after this plan was built. The prose, the flow-table header, the Operate bullet and the mockup shell sentence below were updated to it; the whole-file test blocks and the SKILL.md / mockup insert snippets in Tasks 2-4 are as first built. The later additions (two tests in `tests/design-user-map.test.js`, one each in `tests/design-guide-operate.test.js` and `tests/mockup-roles.test.js`, the "approach sentence names the part being redesigned" sentence and the "The part may be the whole page" sentence) live in the repo's current files, not here.

## Global Constraints

1. `package.json` has no `dependencies` and none may be added; `engines.node` is `>=22.13`.
2. `lib/` and `scripts/` files are CommonJS, open with `'use strict';`, indent four spaces. A test file follows the indentation already in it (`tests/stages.test.js` two spaces, `tests/render-act.test.js` four).
3. A test that needs a browser carries `@slow` in its name and `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }` (`tests/render-act.test.js:75`).
4. Every stage's injected block stays under 2400 characters at the 59-character reference root (`tests/render.test.js:569`); today survey is 2381 and design 2351. A stage's rules stay under 2000 characters (`tests/stages.test.js:102`); its last rule starts `Output: ` (`tests/stages.test.js:332`).
5. `skills/registry.json` is regenerated, never hand-edited: `node scripts/stage-registry.js` (`tests/stage-registry.test.js:21`); each stage's `prompt_bytes` stays at or under `prompt_byte_budget` — survey 2423 of 2450, design 2389 of 2500 today.
6. The stage pointer lines are pinned: `tests/stages.test.js:682` (design) and `:708` (survey). A pointer that changes changes its test in the same task.
7. `tests/pipeline-doc.test.js:20` pins `every path:line checked before it returns` as a contiguous substring of a survey rule; that rule is not touched.
8. `skills/fankeel-design/design-guide.md` stays at most 150 lines and keeps its six sections (`tests/design-guide.test.js:15-17`); it is 112 lines today.
9. `scripts/render.js` keeps printing only file paths on stdout (`render.js:237` for `--config`, `:449` for `--act`).
10. Never stage or commit these files, which another session owns and has not committed: `docs/README.md`, `tests/station-docs-page.test.js`, `tests/station-gate-mark.test.js`, `tests/station-mobile-shell.test.js`, `docs/90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.md`, `docs/90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.html`.
11. Commit subjects follow the log: `feat: …`, `docs: …`, `test: …`, lower case after the colon, ending with the `Co-Authored-By:` line.

## Risks

- A pointer change pushes survey's block over 2400 — Task 1 — Step 4 runs `tests/render.test.js` and reads the `survey` diagnostic before committing; the change is 10 characters against 19 of headroom.
- `getComputedStyle(e).webkitLineClamp` reads `'none'` in Chrome when unset, and `scrollWidth` of an `inline` element is 0 — Task 5 — the `@slow` test's page uses block elements only, and `classify` treats `0 > 0 + 1` as false, so an inline block reports nothing rather than a false overflow.
- `--config --layout` on a non-guest role has no login profile under DevTools — Task 5 — that cell keeps the `--screenshot` path and records `layout: null`; only the guest path is covered by a browser test, so verify runs `--config --layout` once on this repository's `.fankeel/render.json`.
- The fankeel example's cells could claim what the station cannot do — Task 7 — Step 3 checks each cell against `assets/station/` and writes `unknown` where the code does not show it.

## Task 1: survey writes the user map

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — step 4c, the gate confirmation, the `users:` line in Output
- Modify: `lib/stages.js` — survey's pointer line names the user map
- Modify: `skills/registry.json` — regenerated
- Test: `tests/survey-user-map.test.js`
- Test: `tests/stages.test.js` — the survey pointer assertion at :708

**Interfaces:**
- Consumes: none
- Produces: the page `users.md` with sections `## Frame` and `## Roles`; its table header `| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |`; the line `roles ↔ render.json: match` or `roles ↔ render.json: missing <names>`; the survey report line `users: <path>` or `users: none — <why>`.

**Dispatch:** implementer, opus

**Steps:**

1. Write the failing test, `tests/survey-user-map.test.js`:

In `tests/survey-user-map.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §1-§2: survey writes
// the user map for a project with a front end, the user confirms it at the
// survey gate, and the report says where it is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rulesFor } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const SURVEY = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-survey', 'SKILL.md'), 'utf8');

test('survey has a user-map step between the second pass and the class', () => {
    const at = SURVEY.indexOf('\n### 4c. The user map');
    const next = SURVEY.indexOf('\n### 5. Classify');
    assert.ok(at > SURVEY.indexOf('\n### 4b.') && at < next, 'no 4c between 4b and 5');
    const step = SURVEY.slice(at, next);
    for (const s of ['`users.md`', '`## Frame`', '`## Roles`', '`unknown`', 'roles ↔ render.json', 'Stay in Survey', '`package.json`', '`lib/shots.js`', 'optional']) {
        assert.ok(step.includes(s), 'step 4c does not name ' + s);
    }
    assert.ok(step.includes('| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |'), 'step 4c has no table header');
});

test('the survey report carries a users: line', () => {
    const out = SURVEY.slice(SURVEY.indexOf('\n## Output'));
    assert.match(out, /^users: <path, or "none — <why>">$/m);
});

test('survey\'s pointer names the user map', () => {
    assert.match(rulesFor('survey').join(' '), /Read the fankeel-survey skill on entry: ratchet the class with task\.js route; user map\./);
});
```

2. Run it and watch it fail:

```
node --test tests/survey-user-map.test.js
```

Expect three failures: no step 4c, no `users:` line, the old pointer.

3. Write the change.

In `skills/fankeel-survey/SKILL.md`, insert directly above the line `### 5. Classify, out loud`:

```md
### 4c. The user map — a project with a front end

Only where the project has a front end: `design.mockup` is not `false`
(`task.js profile show`), or `.fankeel/render.json` exists. Anywhere else
the report says `users: none — no front end` and this step is done.

The map is one page, `users.md`, in the project's own docs tree: the
bucket `.fankeel/docs.json` gives `role: reference` with
`audience: human`, else `docs/`. It outlives the task, so it is never under
`.fankeel/build/`, and it is never in `render.json`, whose reader keeps only
`name` and `pages` (`lib/shots.js`). The first survey writes it; every
later survey checks it against the code and updates it.

Read the README, `package.json`, the route files, the login and permission
checks, `render.json`'s pages and the navigation as it renders. Then write:

- one line: what the project does;
- `## Frame`: the front-end framework and component library, from
  `package.json`'s dependencies, and the app shell and main navigation as
  they render;
- `## Roles`: one row per role —

  | role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |
  |---|---|---|---|---|

- under the table, one line: `roles ↔ render.json: match`, or
  `roles ↔ render.json: missing <names>`.

A role is spelled as `render.json`'s `roles[].name`. A cell the code cannot
answer says `unknown`: the problem a role comes to solve and the three
things it looks at first are usually only in the user's head, and a guessed
map is worse than none — the render reviewer enforces it. A cell under
"cannot see or do" says `disabled — <why>` or `hidden`.

**The user confirms the map at this stage's gate.** Option one's
description lists every row as `role: problem / three things / most
frequent task`, so choosing it is the confirmation; a change is
Stay in Survey. Where any role's problem is `unknown`, the gate call carries
one more question asking it. A `context.js add` per role is optional.
```

In `skills/fankeel-survey/SKILL.md`, in the `## Output` fence, insert after the line `skipped: <what, and why — not N>`:

```text
users: <path, or "none — <why>">
```

In `lib/stages.js`, in the survey entry's `rules`, replace:

```text
            'Read the fankeel-survey skill on entry: ratchet the class with task.js route.',
```

with:

```text
            'Read the fankeel-survey skill on entry: ratchet the class with task.js route; user map.',
```

In `tests/stages.test.js`, replace line 708:

```text
  assert.match(rules('survey'), /Read the fankeel-survey skill on entry: ratchet the class with task\.js route\./);
```

with:

```text
  assert.match(rules('survey'), /Read the fankeel-survey skill on entry: ratchet the class with task\.js route; user map\./);
```

Then regenerate the registry:

```
node scripts/stage-registry.js
```

4. Run it and watch it pass, with the tests that pin the caps:

```
node --test tests/survey-user-map.test.js tests/stages.test.js tests/stage-registry.test.js tests/render.test.js tests/pipeline-doc.test.js
```

Read the `survey` diagnostic line of `tests/render.test.js`: it must say under 2400 at the 59-character root.

5. Commit `skills/fankeel-survey/SKILL.md`, `lib/stages.js`, `skills/registry.json`, `tests/survey-user-map.test.js`, `tests/stages.test.js`: `feat: survey writes a user map for a project with a front end`.

## Task 2: design lays out each role's flow before the mockup

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — step 3's flow-before-screens paragraph and the mockup prompt
- Modify: `lib/stages.js` — design's pointer line names the user map
- Modify: `skills/registry.json` — regenerated
- Test: `tests/design-user-map.test.js`
- Test: `tests/stages.test.js` — the design pointer assertion at :682

**Interfaces:**
- Consumes: Task 1's `users.md` sections and the report line `users: <path>`.
- Produces: design.md's two tables — `| role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block |` and `| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |`; the attribute `data-action` on the control for a role's most frequent task.

**Dispatch:** implementer, opus

**Steps:**

1. Write the failing test, `tests/design-user-map.test.js`:

In `tests/design-user-map.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §3: design reads the
// user map and lays out each role's flow before the mockup is drawn, and the
// mockup prompt carries what the map says.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rulesFor } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const DESIGN = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
const FLAT = DESIGN.replace(/\s+/g, ' ');

test('flow before screens sits in step 3, before the mockup is built', () => {
    const at = DESIGN.indexOf('**Flow before screens.**');
    assert.ok(at > DESIGN.indexOf('### 3. The mockup'), 'not in step 3');
    assert.ok(at < DESIGN.indexOf('**The mockup is built from the project'), 'after the mockup is built');
    for (const s of ['| role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block |', '| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |', '`data-action`', '`users:` line', 'one click']) {
        assert.ok(DESIGN.includes(s), 'step 3 does not carry ' + s);
    }
});

test('the mockup prompt carries the map, in its own words', () => {
    assert.match(FLAT, /where the survey left a user map, its path, every role's name and the problem it comes to solve in the map's own words, its `## Frame` section, and step 3's data tables/);
});

test('design\'s pointer names the user map', () => {
    assert.match(rulesFor('design').join(' '), /Read the fankeel-design skill on entry: user map, spec file, self-review\./);
});
```

2. Run it and watch it fail:

```
node --test tests/design-user-map.test.js
```

Expect three failures.

3. Write the change.

In `skills/fankeel-design/SKILL.md`, insert after the paragraph ending `different question: whether the project has a front end at all.` (step 3's first paragraph) and its blank line:

```md
**Flow before screens.** Where the survey report has a `users:` line naming
a page, read that page before anything is drawn. Write each role's most
frequent task as its steps, entry screen to done, and count them: the
target is one click from the role's entry screen. design.md carries the
result as one table:

| role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block |
|---|---|---|---|---|---|

The design states its scale, and the user picks it at the gate: refine (blocks inside existing screens), restructure screens (new, merged or removed screens and entries), or replace the shell or navigation.

The largest block of a role's entry screen is the answer to the problem
that role comes to solve, and it holds the control for the role's most
frequent task, marked `data-action`. Then one table per screen for the data
it shows:

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|

taken from the project's seed, then its fixtures, then its tests; where none
has it, make the extreme up. The mockup draws only the screens on those
flows, each with one main task.
```

In `skills/fankeel-design/SKILL.md`, replace:

```text
dispatching it. The agent returns a served url it has already checked — every
```

with:

```text
dispatching it — and, where the survey left a user map, its path, every
role's name and the problem it comes to solve in the map's own words, its
`## Frame` section, and step 3's data tables. The agent returns a served url
it has already checked — every
```

In `lib/stages.js`, in the design entry's `rules`, replace:

```text
            'Read the fankeel-design skill on entry: spec file, self-review.',
```

with:

```text
            'Read the fankeel-design skill on entry: user map, spec file, self-review.',
```

In `tests/stages.test.js`, replace line 682:

```text
  assert.match(rules('design'), /Read the fankeel-design skill on entry: spec file, self-review\./);
```

with:

```text
  assert.match(rules('design'), /Read the fankeel-design skill on entry: user map, spec file, self-review\./);
```

Then regenerate the registry:

```
node scripts/stage-registry.js
```

4. Run it and watch it pass, with the tests that pin the caps:

```
node --test tests/design-user-map.test.js tests/design-skill.test.js tests/design-guide.test.js tests/stages.test.js tests/stage-registry.test.js tests/render.test.js
```

Read the `design` diagnostic lines of `tests/render.test.js`: each under 2400.

5. Commit `skills/fankeel-design/SKILL.md`, `lib/stages.js`, `skills/registry.json`, `tests/design-user-map.test.js`, `tests/stages.test.js`: `feat: design lays out each role's flow before the mockup`.

## Task 3: the design guide's Operate section

**Files:**
- Modify: `skills/fankeel-design/design-guide.md` — the tag list, the frontmatter, a `## Operate` section after Direction
- Test: `tests/design-guide-operate.test.js`

**Interfaces:**
- Consumes: none
- Produces: the section heading `## Operate` and the source tag `[ops]`.

**Dispatch:** implementer, opus

**Steps:**

1. Write the failing test, `tests/design-guide-operate.test.js`:

In `tests/design-guide-operate.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §4: operate screens
// get their own rules in the one guide, not a second guide beside it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GUIDE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'design-guide.md');

test('the guide has an Operate section between Direction and Type, and stays one page', () => {
    const text = fs.readFileSync(GUIDE, 'utf8');
    const at = text.indexOf('\n## Operate\n');
    assert.ok(at > text.indexOf('\n## Direction\n') && at < text.indexOf('\n## Type\n'), 'no Operate between Direction and Type');
    const section = text.slice(at, text.indexOf('\n## Type\n'));
    for (const s of ['`users.md`', 'largest block', 'one click from its entry screen', 'two levels deep', 'disabled, with the reason', 'Seven top-level blocks', '6 to 25', 'never truncated', 'longest and shortest value and with 0, 1 and many rows', 'its app shell', 'three-click rule']) {
        assert.ok(section.includes(s), 'Operate does not say ' + s);
    }
    assert.match(text, /\[ops\] for the 2026-11-03 survey/);
    assert.ok(text.split('\n').length <= 150, 'the guide is over one page');
    assert.doesNotMatch(fs.readdirSync(path.dirname(GUIDE)).join(' '), /saas/i);
});
```

2. Run it and watch it fail:

```
node --test tests/design-guide-operate.test.js
```

3. Write the change.

In `skills/fankeel-design/design-guide.md`, in the frontmatter's `source_of_truth`, replace:

```text
designer-skills with the user's picks on the rows where they disagree (docs/90-agent/plans/2026-10-27-design-catalog-design.md); no file
```

with:

```text
designer-skills with the user's picks on the rows where they disagree (docs/90-agent/plans/2026-10-27-design-catalog-design.md); Operate added on 2026-11-03 from taste-skill 2.1.5 references/app-screens.md and the SaaS skill survey (docs/90-agent/judgements/2026-11-03-saas-design-workflow.md); no file
```

and set `last_verified: 2026-11-03`.

In `skills/fankeel-design/design-guide.md`, replace:

```text
designer-skills, or [all] where every one of them says it.
```

with:

```text
designer-skills, [ops] for the 2026-11-03 survey of SaaS design skills, or
[all] where every one of them says it.
```

In `skills/fankeel-design/design-guide.md`, insert directly above the line `## Type`:

```md
## Operate

For operate screens of a project whose survey wrote a user map, `users.md`; the prompt carries its roles.

- List the roles first, and the three things each one looks at first. [ops]
- The largest block on a screen holds the answer to the question the screen is for; a block that answers no question is cut. [taste]
- One task per screen and one primary action; a role's most frequent task is one click from its entry screen. [taste] [ops]
- Progressive disclosure goes two levels deep at most. [ops]
- An action a role may not take on its main flow shows disabled, with the reason; only a secondary feature is hidden. [ops]
- Seven top-level blocks a screen at most, and data points within the band for the screen's kind: 6 to 25, 25 to 50, or about 120. [taste] [ops]
- Tables: bulk actions appear once rows are selected, five global actions at most, fewer than three row actions as icons and more in a menu. [ops]
- An identity column, a name or an id, is never truncated; other cells take one line and an ellipsis, the full text reachable; numbers use tabular figures and fit the largest value. [taste]
- Draw every data block with its longest and shortest value and with 0, 1 and many rows. [ops]
- A new block uses the project's own components inside its app shell; the mockup draws its own navigation or shell only where the design states a redesign of them, as [Direction](#direction) asks of every redesign. [ops]
- The three-click rule is not a rule: what is judged is whether the next step is visible at a glance. [ops]

```

4. Run it and watch it pass:

```
node --test tests/design-guide-operate.test.js tests/design-guide.test.js
```

5. Commit `skills/fankeel-design/design-guide.md`, `tests/design-guide-operate.test.js`: `feat: design guide gains an Operate section`.

## Task 4: the mockup agent marks roles and draws extreme data

**Files:**
- Modify: `agents/fankeel-mockup.md` — Before drawing, Built from the project's own parts, Check it served, Return
- Test: `tests/mockup-roles.test.js`

**Interfaces:**
- Consumes: Task 2's `data-action` and data tables; Task 5's flag `--layout` and its file `render.layout.json` holding `{ "overflow": [], "clipped": [], "overlap": [], "largest": …, "firstScreen": [] }`.
- Produces: the attributes `data-roles="<role> <role>"`, `data-action="<task>"`, `data-long`, `data-rows`, and the url query `?state=extreme`.

**Dispatch:** implementer, opus

**Steps:**

1. Write the failing test, `tests/mockup-roles.test.js`:

In `tests/mockup-roles.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §5: the mockup reads
// the user map, says who sees each block, and is drawn with extreme data.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-mockup.md'), 'utf8').replace(/\s+/g, ' ');

test('the mockup agent reads the map and marks roles and the main action', () => {
    for (const s of ['`.fankeel/map.md`', '`## Frame`', '`data-roles="<role> <role>"`', '`data-action="<task>"`', 'the class names `render.html` already uses']) {
        assert.ok(AGENT.includes(s), 'the agent does not say ' + s);
    }
});

test('a data block is one copy of markup with a typical and an extreme state', () => {
    for (const s of ['`data-long`', '`data-rows`', '`?state=extreme`', 'one copy of its markup']) assert.ok(AGENT.includes(s), s);
});

test('the served check measures the extreme state, and the return names each screen\'s largest block', () => {
    assert.match(AGENT, /render\.js <the served url>\?state=extreme --layout/);
    assert.match(AGENT, /any `overflow` or `overlap` in it is a failure/);
    assert.match(AGENT, /its main task, its largest block, the actions one click away, and its count of top-level blocks/);
    assert.match(AGENT, /more than seven is fixed before you return/);
});
```

2. Run it and watch it fail:

```
node --test tests/mockup-roles.test.js
```

3. Write the change.

In `agents/fankeel-mockup.md`, set `last_verified: 2026-11-03`.

In `agents/fankeel-mockup.md`, insert directly above the line `The prompt also names the output path, under \`.fankeel/build/\`. Nothing you`:

```md
Where the prompt names a user map, read it and `.fankeel/map.md` before
drawing: the roles, the problem each comes to solve, the `## Frame`
section — the component library and the app shell — and the data tables
the prompt carries. A new block uses the class names `render.html` already
uses for the same kind of element, inside the project's own shell; where the prompt names the shell or navigation as being redesigned, it goes inside the shell the design draws, still built from the project's own components.

```

In `agents/fankeel-mockup.md`, under `## Built from the project's own parts`, insert after the bullet that ends `all point at a block by that name.`:

```md
- Where there is a user map, every `data-block` names who sees it in
  `data-roles="<role> <role>"`, spelled as the map spells them; leave it
  off for a block every role sees. The control for a role's most frequent
  task carries `data-action="<task>"`.
- A block that shows data holds one copy of its markup. The extreme values
  from the prompt's data tables go on it in `data-long` (the longest text)
  and `data-rows` (the most rows, as JSON), and one switch on the page —
  typical, extreme — swaps them in with the page's own script;
  `?state=extreme` in the url starts the page on extreme. Empty states
  follow the guide's loading, empty and error rule.
```

In `agents/fankeel-mockup.md`, under `## Check it served`, insert after step 4 (the paragraph ending `so the project's linked stylesheets never fail it.`):

```md
5. Where there is a user map, shoot the extreme state:
   `node <plugin>/scripts/render.js <the served url>?state=extreme --layout`,
   and read the `render.layout.json` it writes beside `render.png`: any
   `overflow` or `overlap` in it is a failure; `clipped` is a block cut
   short with no ellipsis, named in the return.
```

In `agents/fankeel-mockup.md`, replace the `## Return` paragraph's last sentence:

```text
page's path; then one line per `data-block` on it. Nothing else: the
```

with:

```text
page's path; then one line per `data-block` on it, with its `data-roles`.
Where there is a user map, one line per screen: its main task, its largest
block, the actions one click away, and its count of top-level blocks — a
screen with more than seven is fixed before you return. Nothing else: the
```

4. Run it and watch it pass:

```
node --test tests/mockup-roles.test.js tests/design-guide.test.js tests/agents.test.js
```

5. Commit `agents/fankeel-mockup.md`, `tests/mockup-roles.test.js`: `feat: mockup marks roles and draws extreme data`.

## Task 5: render.js --layout measures what does not fit

**Files:**
- Modify: `lib/layout.js` — new file: the in-page collector and `classify`
- Modify: `scripts/render.js` — the `--layout` flag, `runAct` writes `<stem>.layout.json`, `--config` rows carry `layout`
- Test: `tests/render-layout.test.js`

**Interfaces:**
- Consumes: `connect()` and `runAct()` already in `scripts/render.js`.
- Produces: `lib/layout.js` exports `{ classify, EXPRESSION }` (`collect` and `SLACK` stay internal to the file); `classify({ page: { sw, cw, vh }, blocks: [{ block, sw, cw, sh, ch, ox, oy, cut, act: string[], rect: [x, y, w, h] }] }) → { overflow: string[], clipped: string[], overlap: string[], largest: string | null, firstScreen: string[] }`, entries `'page'`, `'<block> x'`, `'<block> y'` and `'<a>|<b>'`; `render.js <page> --layout` writes and prints `<out>/render.layout.json`; `render.js --config --layout` gives each index row a `layout` field, that object or `null`.

**Dispatch:** implementer, opus

**Steps:**

1. Write the failing test, `tests/render-layout.test.js`:

In `tests/render-layout.test.js`, the whole file:

```js
'use strict';
// scripts/render.js --layout (docs/90-agent/plans/2026-11-03-saas-user-map-design.md §7):
// the top-level data-blocks of a rendered page are measured in the page and
// judged here — overflow that shows, a cut with no ellipsis, two blocks that cross.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify, EXPRESSION } = require('../lib/layout.js');
const { findBrowser } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const box = (o) => Object.assign({ block: 'b', sw: 100, cw: 100, sh: 50, ch: 50, ox: 'visible', oy: 'visible', cut: false, act: [], rect: [0, 0, 100, 50] }, o);
const fit = { sw: 1600, cw: 1600, vh: 1000 };

test('classify: visible overflow is overflow, hidden with no ellipsis is clipped, a scroller is neither', () => {
    assert.deepEqual(classify({ page: fit, blocks: [
        box({ block: 'wide', sw: 300 }),
        box({ block: 'cut', sw: 300, ox: 'hidden', rect: [0, 60, 100, 50] }),
        box({ block: 'dots', sw: 300, ox: 'hidden', cut: true, rect: [0, 120, 100, 50] }),
        box({ block: 'roll', sw: 300, ox: 'auto', rect: [0, 180, 100, 50] }),
        box({ block: 'tall', sh: 90, rect: [0, 240, 100, 50] }),
    ] }), { overflow: ['wide x', 'tall y'], clipped: ['cut x'], overlap: [], largest: 'wide', firstScreen: [] });
});

test('classify: a page wider than its viewport and two crossing boxes say so; a 1px seam and an empty box do not', () => {
    assert.deepEqual(classify({ page: { sw: 1700, cw: 1600, vh: 1000 }, blocks: [
        box({ block: 'a', rect: [0, 0, 100, 100], act: ['answer'] }),
        box({ block: 'b', rect: [50, 50, 100, 100] }),
        box({ block: 'c', rect: [300, 0, 120, 100] }),
        box({ block: 'd', rect: [419, 0, 100, 100] }),
        box({ block: 'gone', rect: [0, 0, 0, 0] }),
    ] }), { overflow: ['page'], clipped: [], overlap: ['a|b'], largest: 'c', firstScreen: ['answer'] });
});

test('EXPRESSION calls the in-page collector', () => {
    assert.match(EXPRESSION, /^\(function collect\(\)/);
    assert.match(EXPRESSION, /\)\(\)$/);
});

test('--layout shoots the page and writes what does not fit @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-layout-');
    const page = path.join(dir, 'p.html');
    const long = 'x'.repeat(80);
    const words = Array(40).fill('word').join(' ');
    fs.writeFileSync(page, '<!doctype html><html><body style="margin:0;font:16px monospace">'
        + '<div data-block="wide" style="width:200px;white-space:nowrap">' + long + '</div>'
        + '<div data-block="cut" style="width:200px;white-space:nowrap;overflow:hidden">' + long + '</div>'
        + '<div data-block="dots" style="width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + long + '</div>'
        + '<div data-block="tall" style="width:200px;height:20px">' + words + '</div>'
        + '<div data-block="a" style="position:absolute;left:600px;top:0;width:100px;height:100px"></div>'
        + '<div data-block="b" style="position:absolute;left:650px;top:50px;width:100px;height:100px"><button data-action="go">go</button></div>'
        + '<div data-block="low" style="position:absolute;left:0;top:2000px;width:50px;height:30px"><button data-action="later">later</button></div>'
        + '</body></html>');
    const out = path.join(dir, 'out');
    const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', out], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    const file = path.join(out, 'render.layout.json');
    assert.ok(r.stdout.split(/\r?\n/).includes(file), r.stdout);
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { overflow: ['wide x', 'tall y'], clipped: ['cut x'], overlap: ['a|b'], largest: 'a', firstScreen: ['go'] });
});
```

2. Run it and watch it fail:

```
node --test tests/render-layout.test.js
```

Expect it to stop at `Cannot find module '../lib/layout.js'`.

3. Write the change.

In `lib/layout.js`, the whole file:

```js
'use strict';
// scripts/render.js --layout (docs/90-agent/plans/2026-11-03-saas-user-map-design.md §7).
// `collect` runs inside the rendered page — its source goes over DevTools as
// EXPRESSION — and returns plain numbers; `classify` judges them here, so the
// judgement is tested without a browser. Only top-level data-blocks are
// measured: a block's scroll size already includes whatever its children spill.

// Runs in the page; nothing outside its own body is in scope there.
function collect() {
    const de = document.documentElement;
    const tops = Array.from(document.querySelectorAll('[data-block]'))
        .filter((e) => !(e.parentElement && e.parentElement.closest('[data-block]')));
    return {
        page: { sw: de.scrollWidth, cw: de.clientWidth, vh: window.innerHeight },
        blocks: tops.map((e) => {
            const s = getComputedStyle(e);
            const r = e.getBoundingClientRect();
            const clamp = s.webkitLineClamp;
            return {
                block: e.getAttribute('data-block'),
                sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight,
                ox: s.overflowX, oy: s.overflowY,
                cut: s.textOverflow === 'ellipsis' || (!!clamp && clamp !== 'none'),
                act: Array.from(e.querySelectorAll('[data-action]')).filter((a) => a.getBoundingClientRect().top < window.innerHeight).map((a) => a.getAttribute('data-action')),
                rect: [r.left + window.scrollX, r.top + window.scrollY, r.width, r.height],
            };
        }),
    };
}

const EXPRESSION = '(' + collect.toString() + ')()';

// Sub-pixel layout leaves a pixel of rounding between scroll and client sizes.
const SLACK = 1;

function classify(raw) {
    const out = { overflow: [], clipped: [], overlap: [], largest: null, firstScreen: [] };
    if (raw.page.sw > raw.page.cw + SLACK) out.overflow.push('page');
    for (const b of raw.blocks) {
        for (const [axis, over, mode] of [['x', b.sw > b.cw + SLACK, b.ox], ['y', b.sh > b.ch + SLACK, b.oy]]) {
            if (!over || mode === 'auto' || mode === 'scroll') continue;
            if (mode === 'visible') out.overflow.push(b.block + ' ' + axis);
            else if (!b.cut) out.clipped.push(b.block + ' ' + axis);
        }
    }
    const boxes = raw.blocks.filter((b) => b.rect[2] > 0 && b.rect[3] > 0);
    for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i].rect;
            const c = boxes[j].rect;
            const w = Math.min(a[0] + a[2], c[0] + c[2]) - Math.max(a[0], c[0]);
            const h = Math.min(a[1] + a[3], c[1] + c[3]) - Math.max(a[1], c[1]);
            if (w > SLACK && h > SLACK) out.overlap.push(boxes[i].block + '|' + boxes[j].block);
        }
    }
    // The largest top-level block by area, and the data-action controls whose top
    // is inside the first screen: what the spec's 完成標準 reads for each role.
    let most = 0;
    for (const b of boxes) {
        if (b.rect[2] * b.rect[3] > most) { most = b.rect[2] * b.rect[3]; out.largest = b.block; }
        for (const a of b.act || []) out.firstScreen.push(a);
    }
    return out;
}

module.exports = { collect, classify, EXPRESSION, SLACK };
// Note: collect and SLACK were later made internal; the shipped file exports only { classify, EXPRESSION }.
```

In `scripts/render.js`, add beside the other requires at the top of the file:

```js
const layout = require('../lib/layout.js');
```

In `scripts/render.js`, in the header comment, replace:

```text
//   node scripts/render.js <url-or-file> [--viewport W,H] [--theme light|dark] [--out <dir>]
```

with:

```text
//   node scripts/render.js <url-or-file> [--viewport W,H] [--theme light|dark] [--out <dir>]
//   node scripts/render.js <url-or-file> --layout [--out <dir>]
//
// `--layout` shoots through DevTools and writes `<stem>.layout.json` beside the
// PNG: `overflow`, `clipped` and `overlap` for the page's top-level data-blocks,
// the `largest` of them by area and the `firstScreen` data-action controls (lib/layout.js). With `--config`, each guest row gets that object as `layout`;
// a role with a login profile keeps the `--screenshot` path and gets `layout: null`.
```

In `scripts/render.js`, in `OPTIONS`, after the line `    theme: { type: 'string' },`, add:

```js
    layout: { type: 'boolean' },
```

In `scripts/render.js`, in `parseArgs`'s returned object, after the line `        theme: values.theme,`, add:

```js
        layout: values.layout === true,
```

In `scripts/render.js`, in `runAct`, replace:

```text
    const { viewport, theme, stem = 'render' } = look || {};
```

with:

```text
    const { viewport, theme, stem = 'render', layout: measure } = look || {};
```

In `scripts/render.js`, in `runAct`, replace:

```text
        fs.writeFileSync(html, '<!doctype html>\n' + dom.result.value);
        wrote.push(html);
```

with:

```text
        fs.writeFileSync(html, '<!doctype html>\n' + dom.result.value);
        wrote.push(html);
        if (measure) {
            const got = await cdp.send('Runtime.evaluate', { expression: layout.EXPRESSION, returnByValue: true });
            if (got.exceptionDetails) throw new Error('layout: ' + ((got.result && got.result.description) || got.exceptionDetails.text));
            const file = path.join(outDir, stem + '.layout.json');
            fs.writeFileSync(file, JSON.stringify(layout.classify(got.result.value), null, 2) + '\n');
            wrote.push(file);
        }
```

In `scripts/render.js`, in `runConfig`, replace:

```text
        } else if (look.viewport || look.theme) {
            err = await runAct(browser, toUrl(c.url), [], dir, args.size, Object.assign({ stem: c.page }, look)).then(() => null, (e) => ({ label: 'screenshot', status: 1, message: e.message }));
```

with:

```text
        } else if (look.viewport || look.theme || (args.layout && c.role === 'guest')) {
            err = await runAct(browser, toUrl(c.url), [], dir, args.size, Object.assign({ stem: c.page, layout: args.layout }, look)).then(() => null, (e) => ({ label: 'screenshot', status: 1, message: e.message }));
```

The `if` above this branch still sends a non-guest role with a `viewport` or `theme` to its error; a non-guest role with only `--layout` falls through to the `--screenshot` path below, which has its login profile.

In `scripts/render.js`, in `runConfig`, after the line `        if (look.theme) row.theme = look.theme;`, add:

```js
        if (args.layout) row.layout = (!err && c.role === 'guest') ? JSON.parse(fs.readFileSync(path.join(dir, c.page + '.layout.json'), 'utf8')) : null;
```

In `scripts/render.js`, in `main`, replace:

```text
    if (steps || args.viewport || args.theme) {
        runAct(browser, toUrl(target), steps || [], outDir, args.size, { viewport: args.viewport, theme: args.theme }).then((files) => {
```

with:

```text
    if (steps || args.viewport || args.theme || args.layout) {
        runAct(browser, toUrl(target), steps || [], outDir, args.size, { viewport: args.viewport, theme: args.theme, layout: args.layout }).then((files) => {
```

4. Run it and watch it pass, with the render tests beside it:

```
FANKEEL_BROWSER="C:\Program Files\Google\Chrome\Application\chrome.exe" node --test tests/render-layout.test.js tests/render-act.test.js tests/render-cli.test.js tests/render-look.test.js
```

5. Commit `lib/layout.js`, `scripts/render.js`, `tests/render-layout.test.js`: `feat: render.js --layout reports blocks that do not fit`.

## Task 6: the render reviewer reads data-roles and the layout

**Files:**
- Modify: `agents/fankeel-render-reviewer.md` — Input, Matrix, Return
- Test: `tests/render-reviewer-layout.test.js`

**Interfaces:**
- Consumes: Task 4's `data-roles` and `?state=extreme`; Task 5's `--layout` flag, the index row field `layout` and the file `render.layout.json`, each `{ overflow, clipped, overlap, largest, firstScreen }`.
- Produces: none

**Dispatch:** implementer, opus

**Steps:**

1. Write the failing test, `tests/render-reviewer-layout.test.js`:

In `tests/render-reviewer-layout.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §6: the render
// reviewer judges "must not see" from the mockup's data-roles, recaptures on a
// role-name mismatch, and sends overflow and overlap back as fixes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-render-reviewer.md'), 'utf8').replace(/\s+/g, ' ');

test('both shots take --layout, and the mockup is shot at its extreme state', () => {
    assert.match(AGENT, /`--layout`/);
    assert.match(AGENT, /`\?state=extreme`/);
});

test('must-not-see comes from data-roles first, and a name mismatch is a recapture', () => {
    assert.match(AGENT, /whose `data-roles` in the mockup leaves a role out/);
    assert.match(AGENT, /names the user map/);
    assert.match(AGENT, /a role name in it that `render\.json` does not spell the same is `disposition: recapture`/);
});

test('overflow and overlap make a fix; clipped is listed, not counted', () => {
    assert.match(AGENT, /`fix` when any cell is `missing`, `contradicted` or `added`, or any `layout` lists an `overflow` or an `overlap`/);
    assert.match(AGENT, /`clipped` is listed among the fixes and never decides the disposition/);
});
```

2. Run it and watch it fail:

```
node --test tests/render-reviewer-layout.test.js
```

3. Write the change.

In `agents/fankeel-render-reviewer.md`, set `last_verified: 2026-11-03` and `source_of_truth: scripts/render.js, lib/shots.js, lib/layout.js`.

In `agents/fankeel-render-reviewer.md`, replace:

```text
The brief names the ask, the approved mockup's path, and either
`.fankeel/render.json` or a single page. Say in one line at the top of your
return which of these was missing.
```

with:

```text
The brief names the ask, the approved mockup's path, and either
`.fankeel/render.json` or a single page. Say in one line at the top of your
return which of these was missing. Where the brief also names the user map
(`users.md`), read its `## Roles` table first: a role name in it that
`render.json` does not spell the same is `disposition: recapture`, one line
naming both spellings.

Add `--layout` to every shot below. Each guest row of `index.json` then
carries `layout`, and a single page writes `render.layout.json` beside its
PNG — `overflow`, `clipped` and `overlap`, each a list of block names.
```

In `agents/fankeel-render-reviewer.md`, in step 2, replace:

```text
   `--theme` (a width under 500 is a true layout only that way).
```

with:

```text
   `--theme` (a width under 500 is a true layout only that way). Where the
   mockup has the typical / extreme switch, shoot it once more at
   `?state=extreme` with `--layout`.
```

In `agents/fankeel-render-reviewer.md`, under `## Matrix`, replace:

```text
- A block the ask or `render.json` says a role must not see, present in that
  role's shot, is `contradicted`.
```

with:

```text
- A block whose `data-roles` in the mockup leaves a role out, present in
  that role's shot, is `contradicted`. Where the mockup has no `data-roles`,
  the ask or `render.json` decides who must not see it.
```

In `agents/fankeel-render-reviewer.md`, under `## Return`, replace:

```text
`fix` when any cell is `missing`, `contradicted` or `added`, `ship` only when
none is. Then the matrix as a markdown table, then at most eight fixes, most
```

with:

```text
`fix` when any cell is `missing`, `contradicted` or `added`, or any `layout`
lists an `overflow` or an `overlap`, `ship` only when none is. `clipped` is
listed among the fixes and never decides the disposition. Then the matrix as
a markdown table, then at most eight fixes, most
```

4. Run it and watch it pass:

```
node --test tests/render-reviewer-layout.test.js tests/agents.test.js
```

5. Commit `agents/fankeel-render-reviewer.md`, `tests/render-reviewer-layout.test.js`: `feat: render reviewer reads data-roles and the layout`.

## Task 7: fankeel's own user map, and the pipeline page

**Files:**
- Modify: `docs/02-architecture/users.md` — new file: fankeel's own user map
- Modify: `docs/02-architecture/pipeline.md` — the survey and design sections
- Read: `.fankeel/render.json` — the role names
- Read: `assets/station/index.html` — what the station's shell and first screen show
- Read: `lib/station.js` — what the station's pages render, to check each cell
- Read: `scripts/station.js` — the server the station's pages come from, named in the page's `source_of_truth`
- Test: `tests/users-doc.test.js`

**Interfaces:**
- Consumes: Task 1's `users.md` format — `## Frame`, `## Roles`, the table header, the `roles ↔ render.json:` line.
- Produces: none

**Dispatch:** implementer, opus

**Steps:**

1. Write the failing test, `tests/users-doc.test.js`:

In `tests/users-doc.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §1 and §8: fankeel's
// own user map is the example of the format survey writes, and its roles are
// exactly the roles .fankeel/render.json shoots.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const HEADER = '| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |';

test('docs/02-architecture/users.md is a user map whose roles are render.json\'s', () => {
    const text = fs.readFileSync(path.join(ROOT, 'docs', '02-architecture', 'users.md'), 'utf8');
    assert.match(text, /^status: current$/m);
    assert.ok(text.includes('\n## Frame\n') && text.includes('\n## Roles\n'), 'no Frame or Roles section');
    assert.ok(text.includes(HEADER), 'no roles table header');
    const table = text.slice(text.indexOf(HEADER)).split('\n').slice(2).filter((l) => l.startsWith('| '));
    const declared = JSON.parse(fs.readFileSync(path.join(ROOT, '.fankeel', 'render.json'), 'utf8')).roles.map((r) => r.name);
    assert.deepEqual(table.map((l) => l.split('|')[1].trim()), declared);
    assert.match(text, /^roles ↔ render\.json: match$/m);
});

test('the pipeline page says where the map is written, confirmed and read', () => {
    const text = fs.readFileSync(path.join(ROOT, 'docs', '02-architecture', 'pipeline.md'), 'utf8');
    const survey = text.slice(text.indexOf('\n### survey\n'), text.indexOf('\n### design\n'));
    const design = text.slice(text.indexOf('\n### design\n'), text.indexOf('\n### plan\n'));
    assert.match(survey, /`users\.md`/);
    assert.match(survey, /confirm/);
    assert.match(design, /flow before screens/i);
    assert.match(design, /`data-roles`/);
});
```

2. Run it and watch it fail:

```
node --test tests/users-doc.test.js
```

3. Write the change.

In `docs/02-architecture/users.md`, the whole file:

```md
---
status: current
last_verified: 2026-11-03
source_of_truth: .fankeel/render.json, assets/station/index.html, lib/station.js, scripts/station.js
---

# Users

fankeel keeps long Claude Code tasks on a route of stages; its front end is the station, a page on this machine listing every session and the gate each one waits at.

## Frame

- Framework and components: none — plain HTML, CSS and JavaScript under `assets/station/`; `package.json` has no `dependencies`.
- Shell: the station page's header and tab row (`assets/station/index.html`), and the phone page at `/m`.

## Roles

| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |
|---|---|---|---|---|
| guest | which of my sessions needs me now, and what it is asking | the sessions waiting at a gate; each one's task and stage; the gate's question | answer a gate: home → the waiting session's gate page → read the report and pick an option (2) | nothing hidden — the station serves this machine's one user |

roles ↔ render.json: match
```

Then check each `guest` cell against `assets/station/index.html` and `lib/station.js`: where the station does not show it — the gate's option picked from the page, for one — the cell says `unknown` instead, and the step count with it.

In `docs/02-architecture/pipeline.md`, set `last_verified: 2026-11-03`.

In `docs/02-architecture/pipeline.md`, in `### survey`, insert after the paragraph that ends `route, and nothing downgrades it.`:

```md
Step 4c runs only where the project has a front end — `design.mockup` is not
`false`, or `.fankeel/render.json` exists. It writes the user map, `users.md`,
in the project's own docs tree: what the project does, its `## Frame` (the
component library and the app shell), and one row per role — the problem it
comes to solve, the three things it sees first, its most frequent task in
steps, and what it cannot see or do. A cell the code cannot answer says
`unknown`. The user confirms the map at survey's gate: option one lists every
row, so choosing it is the confirmation. The report's `users:` line names the
page; [users.md](users.md) is fankeel's own.
```

In `docs/02-architecture/pipeline.md`, in `### design`, insert after the paragraph that ends `so a project with no frontend pays nothing for it.`:

```md
Before the mockup, a project with a user map gets its flows first — flow before
screens: each role's most frequent task in steps from its entry screen, aiming
at one click, and the largest block of that screen holding the answer to the
role's problem. The mockup marks who sees each block with `data-roles` and the
main control with `data-action`, draws each data block with typical and extreme
values, and `scripts/render.js --layout` reports any block that overflows,
is clipped without an ellipsis, or crosses another.
```

4. Run it and watch it pass:

```
node --test tests/users-doc.test.js tests/pipeline-doc.test.js
```

5. Commit `docs/02-architecture/users.md`, `docs/02-architecture/pipeline.md`, `tests/users-doc.test.js`: `docs: fankeel's own user map, and the pipeline page names it`.

## Coverage

| promise | task |
|---|---|
| 一頁 markdown `users.md`，存在專案自己的 docs 樹（docs.json 的 architecture 或 reference bucket）；不放 `.fankeel/build/`（任務結束就失聯），不塞 `render.json`（`lib/shots.js:72` 只留 `name` 與 `pages`）。 | Task 1 |
| 第一行一句話：這個專案在做什麼。 | Task 1 |
| 「畫面骨架」一段：前端框架與元件庫（讀 `package.json` 的 dependencies），既有 app shell 與主導覽（讀 render.html）。 | Task 1 |
| 一張表，一角色一列：角色｜要解決的問題｜一進來先看到的三件事｜最常做的事：入口→步驟→完成（步數）｜看不到／不能做（標「disabled＋原因」或「隱藏」）。 | Task 1 |
| 程式碼讀不到的格寫「不知道」，不硬推；「要解決的問題」和「三件事」通常只有使用者知道。 | Task 1 |
| 角色名必須等於 `.fankeel/render.json` 的 `roles[].name`；表下一行寫 `roles ↔ render.json` 的對齊狀態。 | Task 1 |
| fankeel 自己的範例放 `docs/02-architecture/users.md`（guest 一列）。 | Task 7 |
| `skills/fankeel-survey/SKILL.md` 加步驟「使用者地圖」：只在專案有前端（profile `design.mockup` 不是 false，或專案有 `.fankeel/render.json`）時做；讀 README、`package.json`、路由檔、登入與權限檢查、render.json 的 pages、既有導覽；第一次寫 users.md，之後每次 survey 核對並更新。 | Task 1 |
| survey 報告加一行 `users: <path>`，或 `users: none — <why>`。 | Task 1 |
| survey gate 選項一的說明列出地圖每一列（角色：問題／三件事／最常做的事），選它就是確認；要改就選 Stay in Survey。任一角色的「要解決的問題」是「不知道」時，gate 多一題問使用者。 | Task 1 |
| 每個角色用 `context.js add` 記一條是可選，不是必做。 | Task 1 |
| `lib/stages.js` 的 survey 讀 skill 那句改成 `Read the fankeel-survey skill on entry: ratchet the class with task.js route; user map.`：注入內容離 2400 字元上限只剩 19 字元（`tests/render.test.js:569`），第 5 條規則的每一段都被測試或文件鎖住，加一整句或一個模板欄位都放不下；`users:` 行的格式寫在 skill 的 Output。 | Task 1 |
| `skills/fankeel-design/SKILL.md` 在 mockup 步驟前加 3a「流程先於畫面」：讀 survey 報告 `users:` 指的頁；把每個角色最常做的事寫成步驟並數步數，目標是從該角色的入口畫面一次點擊就到。 | Task 2 |
| design.md 加一張「角色 × 流程 × 步數 × 入口畫面 × 流程上的畫面（新增／合併／刪除）× 最大區塊」表（ededf6f6 加畫面欄；設計寫明規模 refine／restructure screens／換 shell 或導覽，使用者在 design gate 選）：最大區塊是該角色「要解決的問題」的答案，裡面放最常做的事的控制項（標 `data-action`）。 | Task 2 |
| design.md 每個畫面加一張資料範例表：欄位｜常見範例｜極端範例（最長、最大位數）｜0／1／很多筆；來源依序是 seed、fixture、tests，都沒有就自己造極端值。 | Task 2 |
| mockup 只畫流程上會經過的畫面，每個畫面標一個主要任務。 | Task 2 |
| 給 mockup agent 的 prompt 帶 users.md 路徑、角色名、每個角色的「要解決的問題」原句、畫面骨架，以及資料範例表（profile 的值不會自己傳到 subagent，必須寫進 prompt）。 | Task 2 |
| `lib/stages.js` 的 design 讀 skill 那句改成 `Read the fankeel-design skill on entry: user map, spec file, self-review.`（只剩 49 字元，加一整句放不下）。 | Task 2 |
| `skills/fankeel-design/design-guide.md` 在 Direction 後加「Operate」小節： | Task 3 |
| 不另起一份 SaaS 指南：現有 guide 只有 5–7 條是 landing 限定，另起一份會複製其餘規則，兩份會漂移。 | Task 3 |
| `agents/fankeel-mockup.md` 的 Before drawing 加：讀 prompt 指的 users.md 與 `.fankeel/map.md`；照畫面骨架，預設沿用 render.html 既有的元件 class 與 shell；提示詞點名 shell 或導覽在重設計時，才畫在設計書畫的 shell 裡，元件仍取自專案元件庫；整頁可為 tuning 的一個 part。 | Task 4 |
| 每個 `data-block` 加 `data-roles="a b"`，省略代表所有角色都看得到；最常做的事的控制項加 `data-action`。 | Task 4 |
| 每個資料區塊只有一份 DOM：極端值放在 `data-long`、`data-rows` 屬性，頁面一個切換（常見／極端），用 script 換字；URL 帶 `?state=extreme` 時預設切到極端。空態照 guide 既有的三態規則畫。 | Task 4 |
| 每個畫面回報：主要任務、最大區塊名、一擊可達的操作、頂層區塊數；頂層區塊 >7 時，自己改到合格再回（`data-roles` 省略本來就代表所有角色都看得到，所以不算缺）。 | Task 4 |
| `agents/fankeel-render-reviewer.md` 判「某角色不該見」時，優先讀 mockup 的 `data-roles`，其次才是 ask 和 render.json。 | Task 6 |
| users.md 的角色名和 render.json 對不上時，disposition 是 `recapture`。 | Task 6 |
| 讀 index.json 每個 cell 的 `overflow`、`overlap`：有任何一項就判 `fix`；`clipped` 只列出，不擋。 | Task 6 |
| Input 加 users.md 路徑；矩陣的欄仍然來自 render.json roles。 | Task 6 |
| `scripts/render.js` 每張截圖後用 `Runtime.evaluate` 量三層，結果寫進 `<stem>.layout.json`，`--config` 時 guest 的 cell 帶 `layout` 欄（`render.js:228-232`；要登入的角色沒有 DevTools 用的登入 profile，記 `layout: null`），另記面積最大的頂層區塊 `largest` 與首屏內的 `data-action`（`firstScreen`）；stdout 照舊只印檔案路徑： | Task 5 |
| 對 mockup 的 `?state=extreme` 頁也能跑（`render.js:142-148` 保留 query）。 | Task 5 |
| `docs/02-architecture/pipeline.md` 的 survey 與 design 段記下地圖的欄位、確認方式與流向。 | Task 7 |
| `tests/` 加測試： | Tasks 1, 2, 3, 4, 5, 6, 7 |
| 完成標準：survey.md 的 `users:` 行、≥2 角色、角色名對上 render.json、畫面骨架段、gate 選項一列出地圖 | verify — run survey in the other project (Tasks 1, 7 write the rules; fankeel's own map has one role, so ≥2 is checked there only) |
| 完成標準：design.md 每角色一列的流程、步數與入口畫面最大區塊 | verify — run design in the other project (Task 2) |
| 完成標準：入口畫面最大區塊、`data-action` 在首屏 | verify — `render.js --layout` on each role's entry screen gives `largest` and `firstScreen` (Task 5), held against users.md |
| 完成標準：頂層 `data-block` ≤7；至少兩個角色的入口畫面最大區塊不同 | verify — Task 4's return per screen, and `largest` across roles (Task 5) |
| 完成標準：`?state=extreme` 的 `overflow`／`overlap` | verify — `render.js --layout` (Task 5); a role with a login profile records `layout: null`, see Risks |
| 完成標準：render-reviewer 矩陣每角色一欄、無 `contradicted` | verify — Task 6 |
