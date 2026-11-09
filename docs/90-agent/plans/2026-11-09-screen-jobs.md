---
status: design-intent
last_verified: 2026-11-09
---

# Screen Jobs Implementation Plan

**Goal:** give fankeel's design stage per-screen job recipes that a mockup marks with `data-job` and that the render layout check and design-lint can fail.
**Architecture:** one new rule module, loaded when `users.md` declares a `kind:`. `lib/layout.js` measures job blocks against their `data-kind` frame, and `scripts/design-lint.js` gets two string-section rules. Pages with no `data-job` behave exactly as today.
**Tech Stack:** Node >=22.13, `node:test`, no dependencies (`package.json` has none and none may be added).
**Spec:** ../../../.fankeel/build/task-20261108T232428/design.md

## Global Constraints

- CommonJS, `'use strict'`, four-space indentation, as in every file under `lib/` and `scripts/`.
- No new dependency: `package.json` `dependencies` is empty.
- `tests/design-rules.test.js:16` requires the files in `skills/fankeel-design/rules/` to equal `MODULES` exactly.
- `tests/design-rules.test.js:18-21` requires every line starting `- ` in a module to end in a tag from `TAGS`.
- `tests/design-rules.test.js:28-29` forbids a module setting a line-height or letter-spacing value.
- `tests/design-guide.test.js:15` caps `design-guide.md` at 150 lines; it is 131 now.
- `tests/skill-size.test.js:25` caps `fankeel-design` at 16900 bytes (16869 now); `tests/skill-size.test.js:20` caps `fankeel-survey` at 25600 (25577 now).
- `tests/render-layout.test.js:135` pins the `classify` keys for a page with no jobs: `jobBelow` must be absent there.
- Commit subject matches `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:` (`commit.format`).
- An implementer runs only its own test command, never the full suite.

## Risks

- A neighbour task (SaaS design rules) is writing `rules/saas.md` and `rules/mobile-web.md`, and has already edited `lib/designtraits.js` and `tests/design-rules.test.js` in this shared checkout — Task 1 and Task 2 — re-read the current `MODULES`, `TAGS` and `traits` before editing, and edit by the anchors given rather than by line number.
- A byte cap fails after the SKILL edits — Task 3 — raises both caps in the same task, with the reason on the cap's comment.

## Task 1: The screen-jobs rule module

**Files:**
- Modify: `skills/fankeel-design/rules/screen-jobs.md` — new module
- Test: `tests/design-rules.test.js`
- Test: `tests/design-rules-screen-jobs.test.js`

**Interfaces:**
- Consumes: none
- Produces: module name `screen-jobs`; job names `first`, `spot`, `compare`, `decide`, `act`, `find`; kinds `dashboard`, `pricing`, `sign-in`, `sign-up`, `onboarding`, `integrations`, `phone-home`

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test, `tests/design-rules-screen-jobs.test.js`:

In `tests/design-rules-screen-jobs.test.js`, write:

```js
'use strict';
// skills/fankeel-design/rules/screen-jobs.md: the six jobs and the kind table.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const text = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'screen-jobs.md'), 'utf8');
const section = (name) => text.split('## ' + name + '\n')[1].split(/\n## /)[0];
const JOBS = ['first', 'spot', 'compare', 'decide', 'act', 'find'];
const KINDS = ['dashboard', 'pricing', 'sign-in', 'sign-up', 'onboarding', 'integrations', 'phone-home'];

test('every job is in Draw and in Review', () => {
    for (const j of JOBS) {
        assert.match(section('Draw'), new RegExp('`' + j + '`'), 'Draw lacks ' + j);
        assert.match(section('Review'), new RegExp('`' + j + '`'), 'Review lacks ' + j);
    }
});

test('the kind table names every kind, and phone-home says where its rule comes from', () => {
    const table = text.split('\n').filter((l) => l.startsWith('|'));
    for (const k of KINDS) assert.ok(table.some((l) => l.startsWith('| `' + k + '`')), k);
    assert.match(table.find((l) => l.startsWith('| `phone-home`')), /rules\/mobile-web\.md/);
});

test('the module states its split from saas.md and the nested-job limit', () => {
    assert.match(text, /saas\.md/);
    assert.match(text, /A `data-job` inside another `data-job` is not supported/);
});
```

2. Run it and watch it fail:

```
node --test tests/design-rules-screen-jobs.test.js
```

3. Write the module.

In `skills/fankeel-design/rules/screen-jobs.md`, write:

```md
---
status: current
last_verified: 2026-11-09
source_of_truth: distilled on 2026-11-09 from the @uxerflow caption corpus; see docs/90-agent/judgements/2026-11-09-uxerflow-frontend.md and docs/90-agent/plans/2026-11-09-screen-jobs.md
---

# screen-jobs — what each screen must let a person do first

Loaded by a mockup when `scripts/design-traits.js` returns `screen-jobs`, after the guide.
The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
This module owns the job of a screen's first view and the order of what is compared. What a page type must contain, such as a full sign-in flow, billing or the app shell, belongs to `saas.md`.
The evidence is a design studio's own captions: it says what was shown, not that it worked for users.

| kind | jobs | note |
|---|---|---|
| `dashboard` | `first`, `spot` | |
| `pricing` | `compare`, `decide` | |
| `sign-in` | `act` | |
| `sign-up` | `act` | |
| `onboarding` | `act` | one step per screen |
| `integrations` | `find` | |
| `phone-home` | `first`, `act` | the primary action sits where a thumb reaches; borrowed from rules/mobile-web.md (which loads when `render.json` declares a phone; read it for this kind), not from the corpus |

Mark each job's block with `data-job` and `data-block` on the same element, and each screen's frame with `data-kind`. A `data-job` inside another `data-job` is not supported: the lint reads a job from its element's opening tag to its closing tag, so a nested job's marks count in both.

## Draw

- `first`: one figure or one status answers why the screen exists, is its largest block and sits inside the first screen, so everything below it could be cut without losing the answer. [uxerflow]
- `spot`: each row of a list shows its status before its text, so where something stopped is visible without opening it. [uxerflow]
- `compare`: the items sit side by side on one axis, and a control that changes the basis of comparison, such as monthly or yearly, comes before them and carries `data-switch` while each item carries `data-compared`. [uxerflow]
- `decide`: exactly one option carries `data-recommended`, and one sentence says why. [menu-engineering]
- `act`: the form asks only what the action needs, has one solid primary button, puts other routes such as social sign-in beside it above the fold, and frames a brand statement around the form rather than above it. [uxerflow]
- `find`: the whole set is visible on the first screen as a grid or a connection map, grouped, with search above it. [uxerflow]
- A `first` block answers before it explains, the way a news story's first paragraph does. [newspaper]

## Review

- `first`: does the block carrying it answer the question the screen exists for, and is it the largest block? [uxerflow]
- `spot`: can you tell which row stopped, and at what, without opening any row? [uxerflow]
- `compare`: does the switch come before the items it changes, and do the items share one axis? [uxerflow]
- `decide`: is exactly one option recommended, with a stated reason? [menu-engineering]
- `act`: does the form hold only the fields its action needs, with exactly one solid primary button? [uxerflow]
- `find`: is the whole set, or its grouped overview, visible without scrolling? [uxerflow]
- `first`: if everything below this block were deleted, would the screen still answer its question? [newspaper]
```

4. Add the module and its tags to `tests/design-rules.test.js`.

In `tests/design-rules.test.js`, add `'screen-jobs'` to the end of the `MODULES` array and `'uxerflow', 'newspaper', 'menu-engineering'` to the `TAGS` array, keeping whatever other entries are there when you edit. The result of the `MODULES` line, if nothing else has been added meanwhile:

```js
const MODULES = ['operate', 'saas', 'mobile-web', 'motion', 'a11y', 'data-extremes', 'screen-jobs'];
```

5. Run and watch it pass:

```
node --test tests/design-rules-screen-jobs.test.js tests/design-rules.test.js
```

6. Commit: `feat: screen-jobs design rule module`.

## Task 2: Load the module from a declared kind

**Files:**
- Modify: `lib/designtraits.js` — `traits` adds `screen-jobs`
- Test: `tests/design-traits.test.js`

**Interfaces:**
- Consumes: none
- Produces: `traits(dir, opts)` returns `{ name: 'screen-jobs', why: 'users.md declares kind:' }` when a `users.md` under `docs/` has a line matching `/^.*\bkind:\s*\S/m`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/design-traits.test.js`, append:

```js
test('a users.md declaring kind: loads screen-jobs after operate; one with no kind: does not', () => {
    const dir = project({ 'docs/01-guide/users.md': '# users\n\n## Screens\n\n- Billing — kind: pricing\n' });
    assert.deepEqual(names(traits(dir, {})), ['operate', 'screen-jobs', 'a11y', 'data-extremes']);
    assert.equal(traits(dir, {}).find((t) => t.name === 'screen-jobs').why, 'users.md declares kind:');
    const none = project({ 'docs/01-guide/users.md': '# users\n' });
    assert.deepEqual(names(traits(none, {})), ['operate', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(project({}), {})), ['a11y', 'data-extremes']);
});
```

2. Run it and watch it fail:

```
node --test tests/design-traits.test.js
```

3. Make `hasUserMap` return the file.

In `lib/designtraits.js`, rename `hasUserMap` to `userMap` and change its two return statements, so a found file is returned as a path:

```js
            } else if (e.name === 'users.md') {
                return path.join(d, e.name);
            }
        }
    }
    return null;
}
```

4. Use it in `traits`.

In `lib/designtraits.js`, replace the opening of `traits`, through the closing brace of the `operate` block, and keep the rest of the function as it is:

```js
function traits(dir, opts = {}) {
    const out = [];
    const map = userMap(dir);
    if (opts.surface ? opts.surface === 'operate' : map) {
        out.push({ name: 'operate', why: opts.surface ? 'surface: operate' : 'users.md under docs/' });
    }
    if (map && /^.*\bkind:\s*\S/m.test(fs.readFileSync(map, 'utf8'))) {
        out.push({ name: 'screen-jobs', why: 'users.md declares kind:' });
    }
```

5. Run and watch it pass:

```
node --test tests/design-traits.test.js tests/design-traits-saas.test.js
```

6. Commit: `feat: load screen-jobs when users.md declares a kind`.

## Task 3: Tell the stages about kind

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — `users.md` gains a `## Screens` list
- Modify: `skills/fankeel-design/SKILL.md` — names the kinds and the phone frame case
- Modify: `skills/fankeel-design/design-guide.md` — one line pointing at the module
- Test: `tests/skill-size.test.js`
- Test: `tests/design-screen-jobs-docs.test.js`

**Interfaces:**
- Consumes: the kind names from Task 1
- Produces: `users.md` line form `- <screen> — kind: <kind>`

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test.

In `tests/design-screen-jobs-docs.test.js`, write:

```js
'use strict';
// The stages that write and read users.md name kind:, and the guide points at the module.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\s+/g, ' ');

test('survey writes kind: per screen', () => {
    assert.match(read('skills', 'fankeel-survey', 'SKILL.md'), /`## Screens`: one line per screen, `- <screen> — kind: <kind>`/);
});

test('design names the kinds and the phone-home frame', () => {
    const s = read('skills', 'fankeel-design', 'SKILL.md');
    assert.match(s, /Screen kinds are `dashboard`, `pricing`, `sign-in`, `sign-up`, `onboarding`, `integrations` and `phone-home`/);
    assert.match(s, /where its user map has `kind: phone-home`, the session writes `true` itself/);
});

test('the guide points operate screens at the module', () => {
    assert.match(read('skills', 'fankeel-design', 'design-guide.md'), /rules\/screen-jobs\.md/);
});
```

2. Run it and watch it fail:

```
node --test tests/design-screen-jobs-docs.test.js
```

3. Add the survey list.

In `skills/fankeel-survey/SKILL.md`, directly after the bullet beginning `- under the table, one line:` (it runs two lines), add this bullet to the same list:

```md
- `## Screens`: one line per screen, `- <screen> — kind: <kind>`, the kinds as `skills/fankeel-design/rules/screen-jobs.md` lists them; a screen of no listed kind has no `kind:`;
```

4. Name the kinds in design.

In `skills/fankeel-design/SKILL.md`, directly after the sentence ending `The mockup draws only the screens on those flows.`, add:

```md
Screen kinds are `dashboard`, `pricing`, `sign-in`, `sign-up`, `onboarding`, `integrations` and `phone-home`; a `kind:` in the user map loads `rules/screen-jobs.md`.
```

5. Close the phone frame case.

In `skills/fankeel-design/SKILL.md`, replace the sentence `A project with no `render.json` answers `false`.` (it wraps across two lines) with:

```md
A project with no `render.json` answers `false`; where its user map has `kind: phone-home`, the session writes `true` itself.
```

6. Point the guide at the module.

In `skills/fankeel-design/design-guide.md`, directly after the line beginning `- The three-click rule is not a rule`, add:

```md
- A screen with a `kind:` takes its jobs from `rules/screen-jobs.md`, and each job block is measured against the first screen. [ops]
```

7. Raise the two caps, each with its reason.

In `tests/skill-size.test.js`, change only the number and comment on these two entries:

```js
    'fankeel-survey': 25800, // raised by the ## Screens kind: bullet in the user map (11-09 screen-jobs)
    'fankeel-design': 17200, // raised by the screen kinds and phone-home sentences (11-09 screen-jobs)
```

8. Run and watch it pass:

```
node --test tests/design-screen-jobs-docs.test.js tests/skill-size.test.js tests/design-guide.test.js tests/design-guide-operate.test.js tests/design-skill.test.js tests/design-widths.test.js
```

9. Commit: `feat: survey and design declare screen kinds`.

## Task 4: Mark and measure job blocks

**Files:**
- Modify: `agents/fankeel-mockup.md` — the markup rule
- Modify: `lib/layout.js` — `collect` and `classify`
- Modify: `agents/fankeel-render-reviewer.md` — `jobBelow` is a fix
- Test: `tests/render-layout.test.js`

**Interfaces:**
- Consumes: job names from Task 1
- Produces: `classify(raw).jobBelow`, an array of `'<job>:<block>'`, present only when some block has jobs; `collect` adds `jobs: [{ job, block, below }]` per top-level block

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/render-layout.test.js`, append:

```js
test('classify: jobBelow lists first and find blocks below the first screen, and is absent with no jobs', () => {
    const jobs = [{ job: 'first', block: 'kpi', below: true }, { job: 'find', block: 'tools', below: true }, { job: 'first', block: 'ok', below: false }, { job: 'compare', block: 'plans', below: true }];
    assert.deepEqual(classify({ page: fit, blocks: [box({ jobs })] }).jobBelow, ['first:kpi', 'find:tools']);
    assert.deepEqual(classify({ page: fit, blocks: [box({ jobs: [{ job: 'first', block: 'ok', below: false }] })] }).jobBelow, []);
    assert.equal('jobBelow' in classify({ page: fit, blocks: [box({})] }), false);
});

test('--layout measures a job against its data-kind frame @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-jobs-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><html><body style="margin:0">'
        + '<div data-kind="dashboard" data-block="one" style="position:absolute;top:0;left:0;width:300px;height:100px"><div data-job="first" data-block="top" style="height:20px"></div></div>'
        + '<div data-kind="integrations" data-block="two" style="position:absolute;top:3000px;left:0;width:300px;height:2000px"><div data-job="first" data-block="near" style="height:20px"></div><div data-job="find" data-block="late" style="position:absolute;top:1500px;height:20px;width:20px"></div></div>'
        + '</body></html>');
    const out = path.join(dir, 'out');
    const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', out, '--size', '800,600'], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8')).jobBelow, ['find:late']);
});
```

2. Run it and watch it fail:

```
node --test tests/render-layout.test.js
```

3. Collect the jobs.

In `lib/layout.js`, inside the object returned for each block in `collect`, directly after the `act:` property, add:

```js
                jobs: (e.matches('[data-job]') ? [e] : []).concat(Array.from(e.querySelectorAll('[data-job]'))).map((j) => {
                    const frame = j.closest('[data-kind]');
                    const top = j.getBoundingClientRect().top - (frame ? frame.getBoundingClientRect().top : 0);
                    return { job: j.getAttribute('data-job'), block: j.getAttribute('data-block') || '', below: top >= window.innerHeight };
                }),
```

4. Classify them.

In `lib/layout.js`, in `classify`, directly after the `for (const b of boxes)` loop that fills `firstScreen`, add:

```js
    // A job block is measured against its own data-kind frame, because one mockup page stacks several screens.
    const jobs = raw.blocks.flatMap((b) => b.jobs || []);
    if (jobs.length) out.jobBelow = jobs.filter((j) => j.below && (j.job === 'first' || j.job === 'find')).map((j) => j.job + ':' + j.block);
```

5. Add the markup rule.

In `agents/fankeel-mockup.md`, directly after the sentence ending `task carries `data-action="<task>"`.`, add this bullet:

```md
- Where the prompt loads `rules/screen-jobs.md`, each screen's frame carries
  `data-kind="<kind>"` and each job's block carries `data-job="<job>"` beside
  its `data-block`. In a `compare` block the control that changes the basis
  carries `data-switch` and each compared item `data-compared`; in a `decide`
  block exactly one option carries `data-recommended`.
```

6. Make `jobBelow` a finding.

In `agents/fankeel-render-reviewer.md`, directly after the sentence ending `read them as notes; they never decide the disposition.`, add to the same paragraph:

```md
A page with `data-job` blocks also carries `jobBelow` (`<job>:<block>`): any entry is a fix naming that block, and it never lets the disposition be `ship`.
```

7. Run and watch it pass, with the browser path set so the slow test runs:

```
node --test tests/render-layout.test.js tests/mockup-roles.test.js
```

8. Commit: `feat: measure screen job blocks against the first screen`.

## Task 5: Lint the compare order and the single recommendation

**Files:**
- Modify: `scripts/design-lint.js` — two rules
- Test: `tests/design-lint-jobs.test.js`

**Interfaces:**
- Consumes: attributes `data-job`, `data-switch`, `data-compared`, `data-recommended` from Task 1
- Produces: rules `job-compare-order` and `job-decide-one` in `RULES`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/design-lint-jobs.test.js`, write:

```js
'use strict';
// scripts/design-lint.js: the two rules that read data-job sections.
const test = require('node:test');
const assert = require('node:assert/strict');
const { lint } = require('../scripts/design-lint.js');

const hits = (html) => lint(html, null).filter((h) => h.rule.startsWith('job-')).map((h) => h.rule);

test('a switch after the compared items hits, before them is clean', () => {
    assert.deepEqual(hits('<div data-job="compare" data-block="p"><div data-compared>A</div><button data-switch>y</button></div>'), ['job-compare-order']);
    assert.deepEqual(hits('<div data-job="compare" data-block="p"><button data-switch>y</button><div data-compared>A</div></div>'), []);
});

test('decide needs exactly one recommended option', () => {
    assert.deepEqual(hits('<div data-job="decide" data-block="d"><b data-recommended>A</b><b data-recommended>B</b></div>'), ['job-decide-one']);
    assert.deepEqual(hits('<div data-job="decide" data-block="d"><b>A</b></div>'), ['job-decide-one']);
    assert.deepEqual(hits('<div data-job="decide" data-block="d"><b data-recommended>A</b><b>B</b></div>'), []);
});

test('two decide sections are judged apart, and a page with no data-job has no hits', () => {
    const one = '<b data-recommended>A</b>';
    assert.deepEqual(hits('<div data-job="decide" data-block="a">' + one + '</div><div data-job="decide" data-block="b">' + one + '</div>'), []);
    assert.deepEqual(hits('<button data-switch>y</button><b data-recommended>A</b><b data-recommended>B</b>'), []);
});
```

2. Run it and watch it fail:

```
node --test tests/design-lint-jobs.test.js
```

3. Add the helper.

In `scripts/design-lint.js`, directly above `const RULES = {`, add:

```js
// One section runs from a data-job attribute to the next, so a job nested in another is not supported (rules/screen-jobs.md).
const jobSections = (html, job) => html.split(/(?=\sdata-job\s*=\s*")/).filter((s) => s.trimStart().startsWith('data-job="' + job + '"'));
```

4. Add the rules.

In `scripts/design-lint.js`, inside `RULES`, directly after the `filler:` entry, add:

```js
    'job-compare-order': (_rs, html) => jobSections(html, 'compare').filter((s) => {
        const sw = s.search(/\sdata-switch\b/);
        const item = s.search(/\sdata-compared\b/);
        return sw >= 0 && item >= 0 && sw > item;
    }).map(() => 'data-switch after data-compared'),
    'job-decide-one': (_rs, html) => jobSections(html, 'decide').map((s) => (s.match(/\sdata-recommended\b/g) || []).length).filter((n) => n !== 1).map((n) => n + ' data-recommended'),
```

5. Run and watch it pass:

```
node --test tests/design-lint-jobs.test.js tests/design-lint.test.js
```

6. Commit: `feat: lint compare order and the single recommendation`.

## Coverage

| promise | task |
|---|---|
| 新增 `skills/fankeel-design/rules/screen-jobs.md`，格式同 `operate.md`：`## Draw`、`## Review`，每條結尾標來源 tag。 | Task 1 |
| Draw 定義六種任務：`first` 決定先看什麼、`spot` 發現異常、`compare` 比較、`decide` 下決定、`act` 完成一個動作、`find` 找到並接上。 | Task 1 |
| 模組內有種類對任務表：`dashboard`＝first＋spot；`pricing`＝compare＋decide；`sign-in`、`sign-up`、`onboarding`＝act；`integrations`＝find；`phone-home`＝first＋act。 | Task 1 |
| `phone-home` 那列註明規則借自 `rules/mobile-web.md`，不是來自 @uxerflow 語料。 | Task 1 |
| 每種任務在 `## Review` 至少有一題。 | Task 1 |
| 模組開頭寫明與 `saas.md` 計畫的分工：`screen-jobs` 只管畫面第一眼的任務與順序；登入流程的完整性、帳務、導覽外殼等頁型內容歸 `saas.md`。 | Task 1 |
| `lib/designtraits.js`：`docs/` 下的 `users.md` 含 `kind:` 行時，回傳 `{ name: 'screen-jobs', why: 'users.md declares kind:' }`。 | Task 2 |
| 沒有 `users.md` 或沒有 `kind:` 的專案，輸出與現在相同。 | Task 2 |
| `skills/fankeel-design/SKILL.md`：user map 每個畫面加一行 `kind:`，並列出可用的值。 | Task 3 |
| `skills/fankeel-design/SKILL.md` 的寬度段：沒有 `render.json`、但 user map 有 `kind: phone-home` 的專案，要畫手機框。 | Task 3 |
| `skills/fankeel-design/design-guide.md` 的 Operate 段末加一行指向此模組。 | Task 3 |
| `agents/fankeel-mockup.md`：每個畫面的外框加 `data-kind`；任務區塊同一個元素同時帶 `data-job` 與 `data-block`。 | Task 4 |
| `compare` 區塊裡，切換控制項帶 `data-switch`，被比較的項目帶 `data-compared`。 | Task 4 |
| `decide` 區塊裡，恰好一個項目帶 `data-recommended`。 | Task 4 |
| `lib/layout.js` 的 `collect` 收集每個 `[data-job]`，位置以所在 `[data-kind]` 外框的頂端為基準；沒有外框時以視窗為基準。一頁畫多個畫面時，後面的畫面才不會誤報。 | Task 4 |
| `classify` 只在頁面有 `data-job` 時多回傳 `jobBelow`，內容是不在第一屏的 `first`、`find` 區塊，格式 `<job>:<block>`。沒有 `data-job` 的頁面，輸出的鍵與現在相同。 | Task 4 |
| `agents/fankeel-render-reviewer.md`：`jobBelow` 非空時判 `fix`。 | Task 4 |
| `scripts/design-lint.js` 新增 `job-compare-order`：`data-job="compare"` 區段內，第一個 `data-switch` 在第一個 `data-compared` 之後就命中。 | Task 5 |
| `scripts/design-lint.js` 新增 `job-decide-one`：`data-job="decide"` 區段內，`data-recommended` 不是恰好一個就命中。 | Task 5 |
| 沒有 `data-job` 的頁面，lint 結果與現在相同。 | Task 5 |
| `tests/design-rules.test.js` 的 `MODULES` 加 `screen-jobs`，`TAGS` 加實際使用的來源。 | Task 1 |
| 新增測試：模組有 Draw、Review，六種任務都在兩段出現，種類對任務表的每個種類都在。 | Task 1 |
| `tests/design-traits.test.js`：`users.md` 有 `kind:` 時回傳 `screen-jobs`，沒有時不回傳。 | Task 2 |
| `tests/render-layout.test.js`：`first` 區塊在第一屏外時 `jobBelow` 有它；第二個外框裡相對位置在第一屏內時沒有；無 `data-job` 時沒有 `jobBelow` 鍵。 | Task 4 |
| design-lint 測試：切換在方案之後命中；兩個 `data-recommended` 命中；零個命中；切換在前且恰一個時乾淨。 | Task 5 |
