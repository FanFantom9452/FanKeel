---
status: design-intent
last_verified: 2026-11-10
---

# Patrol group D — scripts Implementation Plan

**Goal:** close five ready TODO entries in the scripts layer: await's page line for every gate stage, commit files that do not collide between plans, three `nature:` gaps, `task.js intends` over several plans, and `why.js` saying when there is no docs tree.
**Architecture:** five independent edits, each with its own test file, so the five tasks go out together. Each is a few lines in an existing function; the only new behaviour that crosses a file boundary is the plan stem in a group's commit file name (`lib/handoff.js` produces it, `lib/render.js` names it in the brief, `scripts/await.js` already watches it through `markFiles`).
**Tech Stack:** Node >=22.13, `node --test`, no dependencies added.
**Spec:** [../records/task-20261110T050424/survey.md](../records/task-20261110T050424/survey.md)

## Global Constraints

Copied from `CONTRIBUTING.md` (there is no `CLAUDE.md` in this repository) and `package.json`:

- `"engines": { "node": ">=22.13" }`; no dependency is added.
- Core logic | `lib/*.js` | Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.
- CLI entry points | `scripts/*.js` | Thin wrappers over `lib/`. A new flag on the station CLI needs a row on `docs/90-agent/reference/station.md`, or `tests/station-doc.test.js` fails.
- Tests | `tests/*.test.js` | `node --test`. Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.
- Hooks | `hooks/*.js` | Every hook exits `0` on every path, including its own errors.
- Skills | `skills/*/SKILL.md` | Keep an operation's skill thin.
- Documentation | A new or renamed page gets its index row in the same change.
- TODO entries | the entry files under `docs/90-agent/todo/`, written by `scripts/todo.js`; there is no `TODO.md` here.
- Version numbers | `scripts/version.js` moves the number; never hand-edit one of the files it keeps in agreement.
- An implementer runs only its own test file; the parent runs `suite.js --fast` before committing a group.

## Risks

- The group-brain brief (`lib/render.js`) and the await watcher (`markFiles`) must name the same commit file, or the `commit` state is never seen — Task 2 — all three call sites (`lib/render.js`, `scripts/await.js:88`, `hooks/agent-end.js:52`) call `newestPlan(root, started)` with the session root, not `projectRootOf`, so they cannot disagree where the task's project differs from root; the test compares the brief-side name with `markFiles`.
- `newestPlan` can change between the brief and a later await (a new plan written mid-build) — Task 2 — the ledger-directory candidate stays watched, so the commit is still found; the test pins that the old plain name is unchanged when no plan exists.
- Moving `plan` to the gate tab changes an existing assertion in `tests/await.test.js` — Task 1 — it rewrites those two tests in the same task.
- Existing `tests/why.test.js` "a failed git call" builds a repo with `docs/x.md` and no docs tree; Task 5 adds a new notice line there — Task 5 — it gives that test a `docs.json` so its closing-line assertion stays true.
- `parsePlan` reading several plans must not duplicate a path two plans both name — Task 4 — it de-duplicates with a `Set`.

## Task 1: await prints a page line for every gate stage

**Files:**
- Modify: `scripts/await.js:195-201` — `PAGE_TAB` gains verify and audit, plan points at the gate tab, comment says so
- Modify: `tests/await.test.js:535-582` — the plan-tab test and the five-stage test follow the new table
- Test: `tests/await.test.js`

**Interfaces:**
- Consumes: `fixture`, `at`, `station`, `serveRecord`, `planWith`, `SID`, `awaitCli` already defined at the top of `tests/await.test.js`
- Produces: `PAGE_TAB` maps every one of survey, design, plan, build, verify, audit, land to `'gate'`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Update the tests so they fail.** In `tests/await.test.js`, replace the test starting `test('plan page: an answering station puts the session\'s plan tab on a second line'` (its title and the `/plan` in its `assert.equal`) with:

```js
test('plan page: an answering station puts the session\'s gate tab on a second line', async () => {
    const { f, s } = await planWith(true, 'x\n');
    try {
        const lines = (await awaitCli.main(['--session', SID, '--root', f.root], f.env)).text.split('\n');
        assert.match(lines[0], new RegExp('^handoff ' + f.task + '/plan\\.md — '));
        assert.equal(lines[1], 'page: ' + s.url + 'f/' + SID + '/gate');
        assert.match(lines[2], /^no questions: /);
        assert.equal(lines.length, 3);
    } finally {
        await s.close();
    }
});
```

- [ ] **Step 2:** In `tests/await.test.js`, replace the comment above the land-stage test and the test `gate page: survey, design and build print the gate tab; verify and audit print the handoff line alone` with:

```js
// gate tab §1 (docs/90-agent/plans/2026-10-18-gate-tab-design.md): every
// stage that stops at a gate has the station's gate tab; the handoff line
// says to open the page.
test('gate page: every gate stage prints the gate tab', async () => {
    const s = await station();
    try {
        for (const stage of ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land']) {
            const f = fixture({ stage, moves: [[stage, 1]] });
            at(path.join(f.task, stage + '.md'), Date.now());
            serveRecord(f.config, s);
            const lines = (await awaitCli.main(['--session', SID, '--root', f.root], f.env)).text.split('\n');
            assert.equal(lines[1], 'page: ' + s.url + 'f/' + SID + '/gate', stage);
        }
    } finally {
        await s.close();
    }
});
```

(The land-stage test stays as it is between them; delete only the old five-stage test and the old comment lines `// gate tab §1 ... verify and audit have none.`.)

- [ ] **Step 3:** Run `node --test tests/await.test.js` and watch the plan, verify and audit assertions fail.

- [ ] **Step 4: Make them pass.** In `scripts/await.js`, replace lines 195-201 (the comment and the `PAGE_TAB` line) with:

```js
// gate tab §1 (docs/90-agent/plans/2026-10-18-gate-tab-design.md): a stage
// that stops at a gate the station draws gets its focus page, `/f/<id>/gate`,
// for every one of survey, design, plan, build, verify, audit and land — with a station
// answering (the record in `<configDir>/fankeel/serve.json`, probed for half a
// second), on a line of its own. No record, no answer, a group brain's
// report, or a workflow hand-over: nothing more.
const PAGE_TAB = { survey: 'gate', design: 'gate', plan: 'gate', build: 'gate', verify: 'gate', audit: 'gate', land: 'gate' };
```

- [ ] **Step 5:** Run `node --test tests/await.test.js`; all pass. Then close the entry: `node F:/ymlab/fankeel/scripts/todo.js done await-24 --sha <sha that landed this> --session <session id>` (usage: `todo.js done <id> --sha <sha> [--session <id>]`; run after the commit).

## Task 2: a group's commit file carries the plan's stem

**Files:**
- Modify: `lib/handoff.js:87-101` — `fileFor` and `commitPath` take an optional plan, and a grouped commit file name gains its stem
- Modify: `lib/handoff.js:1056-1060` — `commitCandidates` passes the plan to `commitPath`
- Modify: `lib/render.js:722-726` — the group brief names the same stem-bearing path
- Test: `tests/handoff-commit-stem.test.js`

**Interfaces:**
- Consumes: `newestPlan(projectRoot, started)` already defined in `lib/render.js:631`; `scripts/await.js` and `hooks/agent-end.js` already call it as `newestPlan(root, started)` and stay unchanged
- Produces: `commitPath(root, data, stage, lap, group, plan)` — `plan` is a plan file path or stem; with a positive integer `group` and a `plan` it returns the task directory's `build-g<N>-<stem>-commit.md`, otherwise the name it always returned; `fileFor(root, data, stage, suffix, lap, group, plan)` likewise

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test.** Create `tests/handoff-commit-stem.test.js`:

```js
'use strict';
// lib/handoff.js: a group's commit file carries the plan's stem, so two plans' group 1 do not share one.
const test = require('node:test');
const assert = require('node:assert/strict');
const { commitPath, handoffPath, markFiles } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const DATA = { stage: 'build', started: '2026-11-10T05:04:24.000Z' };
const DIR = '/r/.fankeel/build/task-20261110T050424/';
const A = '/p/docs/plans/2026-11-10-patrol-a-guard.md';
const B = '/p/docs/plans/2026-11-10-patrol-b-render.md';

test('two plans\' group 1 get two commit files', () => {
  const a = commitPath('/r', DATA, 'build', undefined, 1, A);
  const b = commitPath('/r', DATA, 'build', undefined, 1, B);
  assert.equal(a, DIR + 'build-g1-2026-11-10-patrol-a-guard-commit.md');
  assert.equal(b, DIR + 'build-g1-2026-11-10-patrol-b-render-commit.md');
  assert.notEqual(a, b);
});

test('without a plan, or without a group, the name is what it was', () => {
  assert.equal(commitPath('/r', DATA, 'build', undefined, 1, null), DIR + 'build-g1-commit.md');
  assert.equal(commitPath('/r', DATA, 'build', undefined, undefined, A), DIR + 'build-commit.md');
  assert.equal(commitPath('/r', DATA, 'build', 2, 3, A), DIR + 'build-2-g3-2026-11-10-patrol-a-guard-commit.md');
});

test('the report file does not take the stem', () => {
  assert.equal(handoffPath('/r', DATA, 'build', undefined, 1), DIR + 'build-g1.md');
});

test('await watches the stem-bearing file for a group mark', () => {
  const root = tmp('fankeel-commit-stem-');
  const got = markFiles(root, DATA, { kind: 'group', group: 1 }, null, A);
  assert.ok(got.commit.some((f) => f.endsWith('/build-g1-2026-11-10-patrol-a-guard-commit.md')), got.commit.join(','));
});
```

- [ ] **Step 2:** `git add tests/handoff-commit-stem.test.js`, run `node --test tests/handoff-commit-stem.test.js`, watch it fail.

- [ ] **Step 3: Implement.** In `lib/handoff.js`, replace `fileFor` (line 87 to its closing brace) and `commitPath` with:

```js
function fileFor(root, data, stage, suffix, lap, group, plan) {
    const dir = dirFor(root, data);
    if (!dir || !stage) return null;
    const n = Number.isInteger(lap) && lap > 0 ? lap : lapOf(data, stage);
    const g = Number.isInteger(group) && group > 0 ? '-g' + group : '';
    // Two plans each have a group 1; the plan's stem keeps their files apart.
    const stem = g && plan ? path.basename(String(plan), '.md') : '';
    return dir + '/' + stage + (n > 1 ? '-' + n : '') + g + (stem ? '-' + stem : '') + suffix;
}
```

and, also in `lib/handoff.js`:

```js
function commitPath(root, data, stage, lap, group, plan) {
    return fileFor(root, data, stage, '-commit.md', lap, group, plan);
}
```

- [ ] **Step 4:** In `lib/handoff.js`, in `commitCandidates`, change the first line of the body to:

```js
    const candidates = [commitPath(root, data, data.stage, lap, group, plan)];
```

- [ ] **Step 5:** In `lib/render.js`, in the `if (stage === 'build')` block, replace the line `const commit = rel(commitPath(root, data, stage, undefined, group));` with:

```js
        const commit = rel(commitPath(root, data, stage, undefined, group, newestPlan(root, data.started)));
```

- [ ] **Step 6:** Run `node --test tests/handoff-commit-stem.test.js tests/handoff.test.js tests/handoff-parked.test.js tests/brief.test.js`; all pass (the existing brief test has no plan file, so it still sees `build-g1-commit.md`). Close the entry after the commit: `node F:/ymlab/fankeel/scripts/todo.js done build-18 --sha <sha> --session <session id>`.

## Task 3: nature: is read without case, and --nature refuses a flag

**Files:**
- Modify: `lib/designtraits.js:1-15` — header comment names `nature:`, `--nature` and `--saas`; `natures()` lowercases
- Modify: `scripts/design-traits.js:8-12` — `--nature` followed by another flag is an error
- Test: `tests/design-traits-nature-gaps.test.js`

**Interfaces:**
- Consumes: `traits(dir, opts)` from `lib/designtraits.js`
- Produces: `natures(line)` accepts `SaaS`; `design-traits.js --nature --saas` prints `--nature needs a value.` to stderr and exits 1

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test.** Create `tests/design-traits-nature-gaps.test.js`:

```js
'use strict';
// design-15: nature: is case-insensitive, --nature never swallows a flag, and --nature landing --saas loads saas without operate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');
function project(line) {
  const dir = tmp('traits-gaps-');
  fs.mkdirSync(path.join(dir, 'docs', '01-guide'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', '01-guide', 'users.md'), '# users\n\n' + line + '\n');
  return dir;
}
const names = (list) => list.map((t) => t.name);

test('nature: SaaS is read as saas', () => {
  assert.deepEqual(names(traits(project('nature: SaaS'), {})), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
});

test('--nature followed by another flag is refused, not read as a value', () => {
  const dir = project('nature: saas');
  const r = spawnSync(process.execPath, [SCRIPT, '--project', dir, '--nature', '--saas'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--nature needs a value/);
});

test('--nature landing --saas loads landing then saas, with no operate', () => {
  const dir = project('nature: tool');
  const out = execFileSync(process.execPath, [SCRIPT, '--project', dir, '--nature', 'landing', '--saas'], { encoding: 'utf8' });
  assert.deepEqual(out.trim().split('\n').map((l) => l.split('\t')[0]), ['landing', 'saas', 'universal', 'a11y', 'data-extremes']);
});
```

- [ ] **Step 2:** `git add tests/design-traits-nature-gaps.test.js`, run `node --test tests/design-traits-nature-gaps.test.js`; the first two fail (the third may already pass; it pins the load list).

- [ ] **Step 3:** In `lib/designtraits.js`, replace lines 1-18 (the header comment through `natures`) with:

```js
'use strict';
// Which rule modules under skills/fankeel-design/rules/ a mockup loads,
// read from the project: a declared phone, a user map, the surface and
// whether the approach changes motion. `nature:` in users.md (any case) or
// `--nature` on the command line says what the project is; `--saas` loads the
// saas module whatever the nature, which is how `--nature landing --saas`
// loads saas without operate.
const fs = require('node:fs');
const path = require('node:path');
const { mobileDeclared } = require('./shots.js');

const ALWAYS = ['universal', 'a11y', 'data-extremes'];
// What a project is, declared once in users.md as `nature: saas, landing`.
const NATURES = ['tool', 'saas', 'app', 'landing'];

function natures(line) {
    return String(line || '').toLowerCase().split(/[,\s]+/).filter((n) => NATURES.includes(n));
}
```

- [ ] **Step 4:** In `scripts/design-traits.js`, replace the `opt` definition (the five lines starting `const opt = (k) => {`) with:

```js
const opt = (k) => {
    const i = args.indexOf(k);
    if (i < 0) return undefined;
    const value = args[i + 1];
    if (value !== undefined && value.startsWith('--')) {
        console.error(k + ' needs a value.');
        process.exit(1);
    }
    return value;
};
```

- [ ] **Step 5:** Run `node --test tests/design-traits-nature-gaps.test.js tests/design-traits-nature.test.js tests/design-traits.test.js tests/design-traits-saas.test.js`; all pass.

## Task 4: the rules say what --nature landing --saas loads

**Files:**
- Modify: `skills/fankeel-design/rules/saas.md:9` — the load sentence names the case with no operate
- Modify: `skills/fankeel-design/rules/app.md:9` — the same
- Test: `tests/design-rules-load-note.test.js`

**Interfaces:**
- Consumes: none
- Produces: both rule modules state that `--nature landing --saas` loads them without `operate`

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus a test.

- [ ] **Step 1: Write the failing test.** Create `tests/design-rules-load-note.test.js`:

```js
'use strict';
// design-15: saas.md and app.md say what loads when --nature landing is given without operate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RULES = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules');

for (const name of ['saas', 'app']) {
  test(name + '.md names the --nature landing --saas case', () => {
    const text = fs.readFileSync(path.join(RULES, name + '.md'), 'utf8');
    assert.match(text, /--nature landing --saas/);
    assert.match(text, /without `operate`/);
  });
}
```

- [ ] **Step 2:** `git add tests/design-rules-load-note.test.js`, run it, watch it fail.

- [ ] **Step 3:** In `skills/fankeel-design/rules/saas.md`, replace the sentence on line 9 `after the guide and \`operate\`.` with the following (the rest of the line stays):

```md
after the guide and `operate` — or without `operate` when `--nature landing --saas` is given, since `--saas` loads this module whatever the nature says.
```

- [ ] **Step 4:** In `skills/fankeel-design/rules/app.md`, replace the sentence on line 9 `after the guide and \`operate\`.` with:

```md
after the guide and `operate` — or without `operate` when `--nature landing --saas` is given: the surface is then persuade, `operate` is not loaded, and this module is not loaded either, so read `saas.md` alone.
```

- [ ] **Step 5:** Run `node --test tests/design-rules-load-note.test.js tests/design-rules-saas.test.js`; both pass. Then close the entry covering Tasks 3 and 4: `node F:/ymlab/fankeel/scripts/todo.js done design-15 --sha <sha> --session <session id>`.

## Task 5: task.js intends takes several plans

**Files:**
- Modify: `scripts/task.js:1842-1880` — `cmdIntends` reads every positional, merges the paths and names every file in the header line
- Modify: `scripts/task.js:1927` — the usage line shows `<plan-or-design>...`
- Test: `tests/task-intends-many.test.js`

**Interfaces:**
- Consumes: `plantasks.filedPaths(text)`, `plantasks.parsePlan(text)`, `registry.setIntends`, `registry.intendsOf` as `cmdIntends` already uses them
- Produces: `task.js intends <file>... --session <id>` — one `intends` list, the union of every file's `Modify:`/`Test:` paths (design files by file table), first-seen order, no duplicates; header `fankeel — intends: <n> paths from <file>, <file>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test.** Create `tests/task-intends-many.test.js`:

```js
'use strict';
// task-4: intends over several plans records the union of their files.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const ONE = '# P\n\n## Task 1: one\n\n**Files:**\n- Modify: `lib/a.js` — x\n- Test: `tests/a.test.js`\n';
const TWO = '# Q\n\n## Task 1: two\n\n**Files:**\n- Modify: `lib/b.js` — y\n- Modify: `lib/a.js` — z\n- Test: `tests/b.test.js`\n';

function setup() {
  const dir = tmp('fankeel-intends-many-');
  const sessions = path.join(dir, '.fankeel', 'sessions');
  fs.mkdirSync(sessions, { recursive: true });
  fs.writeFileSync(path.join(sessions, A + '.json'), JSON.stringify({ task: 't', stage: 'plan', active: true,
    started: new Date(Date.now() - 3600e3).toISOString(), updated: new Date().toISOString() }) + '\n');
  fs.writeFileSync(path.join(dir, 'one.md'), ONE);
  fs.writeFileSync(path.join(dir, 'two.md'), TWO);
  return dir;
}

function intends(dir, files) {
  const cfg = path.join(dir, 'cfg');
  return execFileSync(process.execPath, [SCRIPT, 'intends', ...files, '--session', A, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

test('two plans\' files are both recorded, a shared path once', () => {
  const dir = setup();
  const out = intends(dir, [path.join(dir, 'one.md'), path.join(dir, 'two.md')]);
  assert.deepEqual(registry.readSession(dir, A).intends, ['lib/a.js', 'tests/a.test.js', 'lib/b.js', 'tests/b.test.js']);
  assert.match(out, /^fankeel — intends: 4 paths from .*one\.md, .*two\.md$/m);
});

test('one plan still works as before', () => {
  const dir = setup();
  intends(dir, [path.join(dir, 'one.md')]);
  assert.deepEqual(registry.readSession(dir, A).intends, ['lib/a.js', 'tests/a.test.js']);
});

test('a file that cannot be read stops the whole call and records nothing', () => {
  const dir = setup();
  assert.throws(() => intends(dir, [path.join(dir, 'one.md'), path.join(dir, 'missing.md')]));
  assert.deepEqual(registry.intendsOf(registry.readSession(dir, A)), []);
});
```

- [ ] **Step 2:** `git add tests/task-intends-many.test.js`, run `node --test tests/task-intends-many.test.js`, watch the first test fail.

- [ ] **Step 3: Implement.** In `scripts/task.js`, replace the start of `cmdIntends` — from `function cmdIntends(root, opts) {` through the `const sub = registry.projectOf(mine)...` line — with:

```js
function cmdIntends(root, opts) {
    const id = requireSession(opts);
    const given = opts.positional;
    if (!given.length) fail('Give the plan or design file: intends <file>... --session <id>');
    const listed = [];
    for (const file of given) {
        let text = null;
        try {
            text = fs.readFileSync(path.resolve(file), 'utf8');
        } catch (e) { /* named below */ }
        if (text === null) fail('Cannot read ' + file);
        const paths = /-design\.md$/.test(file)
            ? plantasks.filedPaths(text)
            : plantasks.parsePlan(text).tasks.flatMap((t) => t.modify.concat(t.test));
        for (const p of paths) if (!listed.includes(p)) listed.push(p);
    }
    const mine = registry.readSession(root, id);
    if (!mine || mine.active !== true) fail('No active entry for this session under ' + root);

    const sub = registry.projectOf(mine).replace(/\\/g, '/').replace(/\/+$/, '');
```

and, in `scripts/task.js`, change the header line `const lines = ['fankeel — intends: ' + held.length + ' path' + (held.length === 1 ? '' : 's') + ' from ' + given];` to:

```js
    const lines = ['fankeel — intends: ' + held.length + ' path' + (held.length === 1 ? '' : 's') + ' from ' + given.join(', ')];
```

- [ ] **Step 4:** In `scripts/task.js` line 1927, change the usage text `intends <plan-or-design>          the files it names become this task\'s intends;` to `intends <plan-or-design>...       the files they name become this task\'s intends;` keeping the quote style of the surrounding string.

- [ ] **Step 5:** Run `node --test tests/task-intends-many.test.js tests/task-intends.test.js tests/stages-intends.test.js`; all pass. Close the entry after the commit: `node F:/ymlab/fankeel/scripts/todo.js done task-4 --sha <sha> --session <session id>`.

## Task 6: why.js says when there is no docs tree

**Files:**
- Modify: `scripts/why.js:151-154` — `why()` notes a missing docs tree in `skipped`
- Modify: `tests/why.test.js:126-134` — the failed-git test gets a `docs.json`, so its closing line stays what it asserts
- Test: `tests/why-no-tree.test.js`

**Interfaces:**
- Consumes: `docs.read(dir).tree` and `docs.detect(dir)` from `lib/docs.js`, the pair `treeOf` in `lib/docsearch.js` uses
- Produces: `why(dir, terms).skipped` holds `docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）` when neither is present; `format` already prints `skipped` after `頁（`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test.** Create `tests/why-no-tree.test.js`:

```js
'use strict';
// why-1: with no docs tree, why.js says the pages were not scanned.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { why, format } = require('../scripts/why.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');

function bare() {
  const dir = tmp('fankeel-why-notree-');
  fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
  return dir;
}

test('no docs tree: the closing line names the pages as not scanned', () => {
  const dir = bare();
  const rows = why(dir, ['zzz-nothing']);
  assert.ok(rows.skipped.some((s) => s.startsWith('docs 樹')), rows.skipped.join(';'));
  const last = format(['zzz-nothing'], rows, 20).split('\n').pop();
  assert.match(last, /^沒掃的：.*頁（docs 樹（沒有 \.fankeel\/docs\.json，也認不出 docs\/ 的樣式））/);
});

test('the command prints the same line in a repo without docs/', () => {
  const dir = bare();
  const out = execFileSync(process.execPath, [SCRIPT, 'zzz-nothing', '--project', dir], { encoding: 'utf8' });
  assert.match(out, /沒掃的：.*docs 樹/);
});

test('a declared tree adds no such note', () => {
  const dir = tmp('fankeel-why-tree-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [{ path: 'docs/decisions', role: 'decision' }] }));
  assert.deepEqual(why(dir, ['zzz-nothing']).skipped, []);
});
```

- [ ] **Step 2:** `git add tests/why-no-tree.test.js`, run it, watch the first two fail.

- [ ] **Step 3:** In `scripts/why.js`, inside `why()`, directly after `const skipped = [];` add:

```js
    if (!docs.read(dir).tree && !docs.detect(dir)) skipped.push('docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）');
```

- [ ] **Step 4:** In `tests/why.test.js`, in the test `a failed git call is named on the closing line instead of reading as no hits`, replace the line `put(dir, 'docs/x.md', '# x\n');` with:

```js
    put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/reference', role: 'reference' }] }));
    put(dir, 'docs/reference/x.md', '# x\n');
```

- [ ] **Step 5:** Run `node --test tests/why-no-tree.test.js tests/why.test.js tests/why-skills.test.js`; all pass. Close the entry after the commit: `node F:/ymlab/fankeel/scripts/todo.js done why-1 --sha <sha> --session <session id>`.

## Coverage

| promise | task |
|---|---|
| await-24：`scripts/await.js:200` 的 `PAGE_TAB` 仍沒有 verify、audit；do now | Task 1 |
| build-18：`lib/handoff.js:87-101` 的檔名只有階段、輪次、組別，兩份計畫的 group 1 會撞檔；do now | Task 2 |
| design-15：`lib/designtraits.js` 與 `scripts/design-traits.js` 的缺口仍在（rules md 與測試檔未驗）；do now | Task 3, Task 4 |
| task-4：`scripts/task.js` 的 `cmdIntends` 只讀第一個位置參數；do now | Task 5 |
| why-1：`scripts/why.js` 在沒有 docs 樹時不說「沒掃的」；do now | Task 6 |
