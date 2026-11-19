---
status: design-intent
task: task-20261119T071043
---

# 派工量測 A measure Implementation Plan

**Goal:** every registry entry carries `measure.tier`/`measure.tierFrom` from start, route and adopt, `measure.planTasks` from intends, and `measure.files`/`measure.filesFrom` from land — without touching `class`.
**Architecture:** one pure helper `tierFor` in `scripts/task.js` decides the tier from the said class, the TODO list and the route; `cmdStart`, `cmdAdopt` and `cmdRoute` write its result into `d.measure`, and `cmdTask` (which turns one task into the next in the same session) replaces `d.measure` with a fresh tier. `cmdIntends` counts each plan's tasks under its root-relative path, and `cmdLand` reads the land log's merge record (`lib/landlog.js`) to count `git diff --name-only <base> <sha>`, falling back to the claims count.
**Tech Stack:** Node >= 22.13 (`package.json` engines), `node:test`, `node:assert/strict`, git CLI through `execFileSync`; no dependencies.
**Spec:** [2026-11-19-dispatch-measures-design.md](2026-11-19-dispatch-measures-design.md)
**Planned at:** c6588d8

## Global Constraints

- `class` is never written by this group's code. `lib/render.js:694` `dispatchFor` reads it to raise the implementer floor (architectural lifts to opus), so a derived tier in `class` would change dispatch. The existing `d.class` lines at `scripts/task.js:670`, `:1653`, `:1898-1900` stay exactly as they are.
- The shape of `d.measure` is the index's `## 共用介面` row, verbatim: `{ tier: 'spike'|'bounded'|'architectural'|'patrol', tierFrom: 'class'|'todo'|'route', planTasks?: { [planPath: string]: number }, files?: number, filesFrom?: 'merge'|'claims' }`. Group D documents exactly these keys; add no others.
- Every write of `d.measure` merges with what is there (`Object.assign({}, plainMap(d.measure), …)`): tier, planTasks and files are written by different verbs at different times and none may drop another's keys. The one exception is `cmdTask` (`scripts/task.js:1200-1268`): it starts a new task in the same entry and already drops `todo`, `intends`, `claims` and `clock`, so it replaces `d.measure` whole — the old task's `planTasks`, `files` and a stale `tierFrom: 'todo'` must not carry over.
- `package.json` has no `dependencies`; add none. Node floor `>=22.13`.
- `scripts/task.js` is 2200+ lines, over `READ_CAP` (1500, `lib/plantasks.js`): each task names its span as `scripts/task.js:a-b`.
- `scripts/task.js` indents 4 spaces, `'use strict'`, `fail(msg)` to refuse, `registry.update(root, id, fn)` for a locked read-modify-write (`lib/registry.js:472`; `fn` returning `false` writes nothing), `registry.replace` for a fresh record. `plainMap` (`scripts/task.js:315`) and `posix` (`lib/tracked.js:418`) are already in scope.
- Tests follow `tests/task-intends.test.js` / `tests/task-land-stay.test.js`: spawn `scripts/task.js` with `--root <tmp> --claude-dir <tmp>/cfg` and `CLAUDE_CONFIG_DIR` set to the same `cfg`, temp roots from `tests/tmp.js`. Two-space indent in tests.
- `registry.MAX_CLAIMS` is 60 (`lib/registry.js:63`) and claims exclude Bash writes: `filesFrom: 'claims'` is a floor, which the code comment says.
- An implementer runs only its own test file (`node --test tests/<file>`); the parent runs `npm run test:fast` before committing the group.

## Risks

- `cmdRoute` already sets `class` from `classForRoute(given)`; reusing that `cls` for the tier is what makes a preset route read `tierFrom: 'class'` — Task 1 — check `const cls = classForRoute(given);` is still at `scripts/task.js:1898` before inserting after `else delete d.class;`.
- `cmdTask` deletes `d.todo` at `scripts/task.js:1220` and keeps `d.class`; the fresh tier must be computed after both, from `d.class`, no todo and the kept route — Task 1 — insert directly after `d.route = route;` (`:1263`), below every delete.
- `landlog.fileFor(root, data)` builds the path from `data.started` and `baseFor(root, data)`; if `task.js` resolves `--root` differently from the test's tmp dir, the test's log line lands where `cmdLand` does not look — Task 2 — the merge test asserts `landlog.done(...)` returned true and the claims test proves the fallback path separately.
- `path.relative(root, …)` on Windows with a short-name tmp path could yield a key unlike `plan.md` — Task 2 — the intends test asserts the values (`[3]`) and only that the key ends in `plan.md`.
- `git diff` run in `projectRoot` (the main checkout) must see both shas; worktrees share one object store, so it does — Task 2 — on any git failure `mergedFiles` returns null and the claims count stands in rather than throwing.

## Task 1: measure.tier from start, route and adopt

**Files:**
- Modify: `scripts/task.js:590-1902` — add `tierFor` above `cmdStart`; write `measure` in `cmdStart`'s record, `cmdAdopt`'s record and `cmdRoute`'s update; replace it in `cmdTask`'s update (`:1200-1268`)
- Read: `lib/stages.js` — `CLASSES`, `normaliseRoute`, `FULL_ROUTE`, `classForRoute` (`:540`), already imported at `scripts/task.js:38`
- Read: `lib/registry.js` — `todosOf` (`:1453`), `update` (`:472`)
- Read: `tests/task-todo.test.js` — the todo-folder root fixture copied below
- Test: `tests/measure-tier.test.js`

**Interfaces:**
- Consumes: none
- Produces: `tierFor({ cls: string|undefined, todo: string[]|undefined, route: string[] }) → { tier: 'spike'|'bounded'|'architectural'|'patrol', tierFrom: 'class'|'todo'|'route' }` in `scripts/task.js`; `d.measure.tier` and `d.measure.tierFrom` on every entry written by `start`, `route`, `adopt`, `task` (`task` leaves no `planTasks` or `files`)

**Dispatch:** implementer, opus, high — the floor `dispatchFor` resolves for this architectural task (architectural lifts `dispatch.floor` sonnet to opus at high); the code is in the plan.

1. Write the failing test. Create `tests/measure-tier.test.js` with:

```js
'use strict';

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §1: every task
// carries measure.tier and measure.tierFrom, however it started, and `class`
// stays what it was (lib/render.js dispatchFor reads it).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-7777-4777-8777-777777777777';
const B = 'bbbbbbbb-7777-4777-8777-777777777777';

function run(dir, args) {
  const cfg = path.join(dir, 'cfg');
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
      { encoding: 'utf8', cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
  }
}

// A root with a todo folder, as tests/task-todo.test.js builds one.
function root() {
  const dir = tmp('fankeel-measure-tier-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}

const entry = (dir, id) => registry.readSession(dir, id || A);

function start(dir, args, id) {
  const r = run(dir, ['start', '--session', id || A, '--task', 't', ...args]);
  assert.equal(r.code, 0, r.out);
}

test('a hand-written route with plan is architectural from the route, and sets no class', () => {
  const dir = root();
  start(dir, ['--route', 'survey,plan,build,verify,land']);
  assert.deepEqual(entry(dir).measure, { tier: 'architectural', tierFrom: 'route' });
  assert.equal(entry(dir).class, undefined);
});

test('--todo with no class is patrol, from todo, and sets no class', () => {
  const dir = root();
  start(dir, ['--route', 'build,land', '--todo', 'a-1']);
  assert.deepEqual(entry(dir).measure, { tier: 'patrol', tierFrom: 'todo' });
  assert.equal(entry(dir).class, undefined);
});

test('--class bounded is bounded, from class', () => {
  const dir = root();
  start(dir, ['--class', 'bounded']);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'class' });
  assert.equal(entry(dir).class, 'bounded');
});

test('a route with design and no plan or audit is bounded; one with neither is spike', () => {
  const one = root();
  start(one, ['--route', 'survey,design,build']);
  assert.deepEqual(entry(one).measure, { tier: 'bounded', tierFrom: 'route' });
  const two = root();
  start(two, ['--route', 'build,verify']);
  assert.deepEqual(entry(two).measure, { tier: 'spike', tierFrom: 'route' });
});

test('route recomputes the tier; a preset route sets class and tierFrom class', () => {
  const dir = root();
  start(dir, ['--route', 'survey,design,plan,build']);
  assert.deepEqual(entry(dir).measure, { tier: 'architectural', tierFrom: 'route' });
  let r = run(dir, ['route', 'survey,build', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'spike', tierFrom: 'class' });
  assert.equal(entry(dir).class, 'spike');
  r = run(dir, ['route', 'survey,design,build', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'route' });
  assert.equal(entry(dir).class, undefined);
});

test('adopt carries the source measure whole', () => {
  const dir = root();
  start(dir, ['--class', 'spike'], B);
  assert.ok(registry.update(dir, B, (d) => { d.measure.planTasks = { 'p.md': 2 }; }));
  const r = run(dir, ['adopt', B, '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'spike', tierFrom: 'class', planTasks: { 'p.md': 2 } });
});

test('adopt derives a tier for a source written before measure existed', () => {
  const dir = root();
  start(dir, ['--route', 'survey,design,build'], B);
  assert.ok(registry.update(dir, B, (d) => { delete d.measure; }));
  const r = run(dir, ['adopt', B, '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'route' });
});

test('task "next" replaces the measure: the todo is gone, so the tier is from the route, and no planTasks', () => {
  const dir = root();
  start(dir, ['--route', 'build,land', '--todo', 'a-1']);
  assert.deepEqual(entry(dir).measure, { tier: 'patrol', tierFrom: 'todo' });
  assert.ok(registry.update(dir, A, (d) => { d.measure.planTasks = { 'p.md': 2 }; d.measure.files = 4; d.measure.filesFrom = 'claims'; }));
  const r = run(dir, ['task', 'next', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'spike', tierFrom: 'route' });
  assert.equal(entry(dir).todo, undefined);
});

test('task "next" keeps a said class as the tier', () => {
  const dir = root();
  start(dir, ['--class', 'bounded']);
  const r = run(dir, ['task', 'next', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'class' });
});
```

2. Run it and watch it fail:

```sh
node --test tests/measure-tier.test.js
```

All nine tests fail on `measure` being `undefined`.

3. Write the helper. In `scripts/task.js`, directly above `function cmdStart(root, opts) {` (`:596`), add:

```js
// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §1: how hard a
// task is, for analysis only. A class someone said (--class, class.default,
// or a preset route) is the tier; a task started on a TODO list is a patrol,
// its own bucket; anything else is read off the heaviest stage on the route.
// Never written into `class`: lib/render.js dispatchFor reads that to raise
// the implementer's floor, and a derived tier there would change dispatch.
function tierFor({ cls, todo, route }) {
    const said = String(cls || '').trim().toLowerCase();
    if (said && CLASSES[said]) return { tier: said, tierFrom: 'class' };
    if (Array.isArray(todo) && todo.length) return { tier: 'patrol', tierFrom: 'todo' };
    const stages = normaliseRoute(route) || FULL_ROUTE;
    if (stages.includes('plan') || stages.includes('audit')) return { tier: 'architectural', tierFrom: 'route' };
    if (stages.includes('design')) return { tier: 'bounded', tierFrom: 'route' };
    return { tier: 'spike', tierFrom: 'route' };
}
```

4. Write it into `start`. In `scripts/task.js` `cmdStart`, in the `const data = {` literal, directly after the `floor: opts.class ? … : undefined,` line (`:674`), add:

```js
        // §1: every task has a tier, however it started; `class` above is
        // left exactly as it was.
        measure: tierFor({ cls, todo: opts.todo, route }),
```

5. Write it into `adopt`. In `scripts/task.js` `cmdAdopt`, in the `const data = {` literal, directly after `class: classForRoute(adoptedRoute) || undefined,` (`:1653`), add:

```js
        // §1: the source's measure crosses over whole, planTasks with it; a
        // source written before measure existed gets one derived here.
        measure: plainMap(source.measure).tier ? Object.assign({}, source.measure)
            : tierFor({ cls: source.floor, todo: registry.todosOf(source), route: adoptedRoute }),
```

6. Write it into `route`. In `scripts/task.js` `cmdRoute`, inside the `registry.update(root, id, (d) => {` callback, directly after `else delete d.class;` (`:1900`), add:

```js
        // §1: the tier follows the new route. A preset route set `class` just
        // above, so it reads as said (`tierFrom: 'class'`); the other keys of
        // measure (planTasks, files) are kept.
        d.measure = Object.assign({}, plainMap(d.measure), tierFor({ cls, todo: registry.todosOf(d), route: given }));
```

7. Write it into `task`. In `scripts/task.js` `cmdTask`, inside the `registry.update(root, id, (d) => {` callback, directly after `d.route = route;` (`:1263`), add:

```js
        // §1: a new task gets a new measure, not a merge — the old task's
        // planTasks and files are not this one's, and `d.todo` was dropped
        // above, so a patrol tier from it would be stale. `class` is kept,
        // so a said class stays the tier; otherwise the kept route decides.
        d.measure = tierFor({ cls: d.class, todo: undefined, route });
```

8. Run it and watch it pass:

```sh
node --test tests/measure-tier.test.js
```

9. Commit:

```sh
git add scripts/task.js tests/measure-tier.test.js
git commit -m "feat: measure.tier on start, route, adopt and task"
```

## Task 2: measure.planTasks from intends, measure.files from land

**Files:**
- Modify: `scripts/task.js:1917-2203` — add `mergedFiles` above `cmdLand`; write `measure.files`/`filesFrom` in `cmdLand`'s update; count plan tasks in `cmdIntends`
- Read: `lib/landlog.js` — `fileFor(root, data)`, `state(file).merge` (`{ phase, data: { base, sha } }`), `done(file, step, data)` used by the test
- Read: `lib/plantasks.js` — `parsePlan(text).tasks`, `filedPaths(text)`
- Read: `lib/registry.js` — `claimsOf` (`:1139`), `update` (`:472`), `MAX_CLAIMS` (`:63`)
- Read: `scripts/land.js` — `:155-166`, where `landlog.begin/done(log, 'merge', { base, sha })` is written
- Test: `tests/measure-size.test.js`

**Interfaces:**
- Consumes: `d.measure` merged as Task 1 writes it (`Object.assign({}, plainMap(d.measure), …)`), so the tier keys survive
- Produces: `mergedFiles(root: string, data: object, projectRoot: string) → { files: number, filesFrom: 'merge' } | null` in `scripts/task.js`; `d.measure.planTasks[<root-relative posix plan path>] = <task count>`; `d.measure.files: number` and `d.measure.filesFrom: 'merge'|'claims'` on every `task.js land`

**Dispatch:** implementer, opus, high — same floor as Task 1 (architectural task); the code is in the plan.

1. Write the failing test. Create `tests/measure-size.test.js` with:

```js
'use strict';

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §3: intends
// writes measure.planTasks per plan path; land writes measure.files from the
// land log's merge record, or the claims count where there is none.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const landlog = require('../lib/landlog.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-8888-4888-8888-888888888888';

const PLAN = ['# P', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js` — x', '',
  '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js` — y', '',
  '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js` — z', ''].join('\n');
const DESIGN = '# D\n\n| file | why |\n|---|---|\n| `lib/b.js` | y |\n';

function run(dir, args) {
  const cfg = path.join(dir, 'cfg');
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
      { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
  }
}

function started(dir) {
  const r = run(dir, ['start', '--session', A, '--task', 'ship it']);
  assert.equal(r.code, 0, r.out);
}

test('intends counts a plan\'s tasks once per path, and a design adds no count', () => {
  const dir = tmp('fankeel-measure-size-');
  started(dir);
  fs.writeFileSync(path.join(dir, 'plan.md'), PLAN);
  fs.writeFileSync(path.join(dir, 'x-design.md'), DESIGN);
  for (let i = 0; i < 2; i++) {
    const r = run(dir, ['intends', path.join(dir, 'plan.md'), '--session', A]);
    assert.equal(r.code, 0, r.out);
  }
  assert.equal(run(dir, ['intends', path.join(dir, 'x-design.md'), '--session', A]).code, 0);
  const counts = registry.readSession(dir, A).measure.planTasks;
  assert.deepEqual(Object.values(counts), [3]);
  assert.match(Object.keys(counts)[0], /(^|\/)plan\.md$/);
  assert.equal(registry.readSession(dir, A).measure.tierFrom, 'route', 'the tier keys survive');
});

test('land after a logged merge counts the files that merge changed', () => {
  const dir = tmp('fankeel-measure-size-');
  const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args],
    { cwd: dir, encoding: 'utf8' }).trim();
  git(['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
  git(['add', 'a.txt']);
  git(['commit', '-q', '-m', 'base']);
  const base = git(['rev-parse', 'HEAD']);
  fs.writeFileSync(path.join(dir, 'a.txt'), 'two\n');
  fs.writeFileSync(path.join(dir, 'b.txt'), 'b\n');
  fs.writeFileSync(path.join(dir, 'c.txt'), 'c\n');
  git(['add', 'a.txt', 'b.txt', 'c.txt']);
  git(['commit', '-q', '-m', 'merged']);
  const sha = git(['rev-parse', 'HEAD']);
  started(dir);
  assert.ok(landlog.done(landlog.fileFor(dir, registry.readSession(dir, A)), 'merge', { base, sha }));
  const r = run(dir, ['land', 'merge', '--session', A]);
  assert.equal(r.code, 0, r.out);
  const m = registry.readSession(dir, A).measure;
  assert.equal(m.files, 3);
  assert.equal(m.filesFrom, 'merge');
});

test('land with no merge record counts the claims, and says they are the source', () => {
  const dir = tmp('fankeel-measure-size-');
  started(dir);
  assert.ok(registry.update(dir, A, (d) => { d.claims = ['lib/a.js', 'lib/b.js']; }));
  const r = run(dir, ['land', 'stay', '--session', A]);
  assert.equal(r.code, 0, r.out);
  const m = registry.readSession(dir, A).measure;
  assert.equal(m.files, 2);
  assert.equal(m.filesFrom, 'claims');
  assert.equal(m.tier, 'architectural');
});
```

2. Run it and watch it fail:

```sh
node --test tests/measure-size.test.js
```

The first test fails on `planTasks` of `undefined`; the land tests on `files` being `undefined`.

3. Write the merge reader. In `scripts/task.js`, directly above the comment block that opens `// 使用者在 land 選單實際答的` before `function cmdLand(root, opts) {` (`:1928`), add:

```js
// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §3: how many
// files the merge changed, from the land log's merge record (scripts/land.js
// writes `done merge { base, sha }`). Null when there is no such record or git
// cannot answer; cmdLand then counts the claims, which are capped at
// registry.MAX_CLAIMS and blind to Bash writes — a floor, not a count.
function mergedFiles(root, data, projectRoot) {
    const landlog = require('../lib/landlog.js');
    let merge = null;
    try { merge = landlog.state(landlog.fileFor(root, data)).merge; } catch (e) { return null; }
    const ends = merge && merge.phase === 'done' ? merge.data : null;
    if (!ends || !ends.base || !ends.sha) return null;
    try {
        const out = execFileSync('git', ['diff', '--name-only', String(ends.base), String(ends.sha)],
            { windowsHide: true, cwd: projectRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
        return { files: out.split(/\r?\n/).filter((l) => l.trim()).length, filesFrom: 'merge' };
    } catch (e) { return null; }
}
```

4. Write it into `land`. In `scripts/task.js` `cmdLand`, directly above `let data = null;` (`:1972`), add:

```js
    // §3: read outside the lock — git runs here, and the update below only
    // copies the answer in.
    const merged = mergedFiles(root, current, projectRoot);
```

Then, in `scripts/task.js` `cmdLand`'s `registry.update(root, id, (d) => {` callback, directly after `d.land = land;` (`:1980`), add:

```js
        d.measure = Object.assign({}, plainMap(d.measure),
            merged || { files: registry.claimsOf(d).length, filesFrom: 'claims' });
```

5. Write the plan count into `intends`. In `scripts/task.js` `cmdIntends`, replace

```text
    const listed = [];
    for (const file of given) {
        let text = null;
        try {
            text = fs.readFileSync(path.resolve(file), 'utf8');
        } catch (e) { /* named below */ }
        if (text === null) fail('Cannot read ' + file);
        const paths = /-design\.md$/.test(file)
            ? plantasks.filedPaths(text)
            : plantasks.parsePlan(text).tasks.flatMap((t) => t.modify.concat(t.delete, t.test));
```

with this, in `scripts/task.js`:

```js
    const listed = [];
    // §3: each plan's task count, keyed by its path from the root, so the
    // same plan read twice replaces its count rather than adding to it. A
    // design has no tasks and is not counted.
    const counts = {};
    for (const file of given) {
        let text = null;
        try {
            text = fs.readFileSync(path.resolve(file), 'utf8');
        } catch (e) { /* named below */ }
        if (text === null) fail('Cannot read ' + file);
        const isDesign = /-design\.md$/.test(file);
        const tasks = isDesign ? null : plantasks.parsePlan(text).tasks;
        if (tasks) counts[posix(path.relative(root, path.resolve(file)))] = tasks.length;
        const paths = isDesign
            ? plantasks.filedPaths(text)
            : tasks.flatMap((t) => t.modify.concat(t.delete, t.test));
```

Then, in `scripts/task.js` `cmdIntends`, directly after the line `if (!registry.setIntends(root, id, listed.map(…))) fail('Could not write the entry.');` (`:2183`), add:

```js
    if (Object.keys(counts).length && !registry.update(root, id, (d) => {
        const m = plainMap(d.measure);
        d.measure = Object.assign({}, m, { planTasks: Object.assign({}, plainMap(m.planTasks), counts) });
    })) fail('Could not write the entry.');
```

6. Run it and watch it pass, then Task 1's file beside it:

```sh
node --test tests/measure-size.test.js tests/measure-tier.test.js tests/task-intends.test.js tests/task-land-stay.test.js
```

7. Commit:

```sh
git add scripts/task.js tests/measure-size.test.js
git commit -m "feat: measure.planTasks on intends, measure.files on land"
```

## Coverage

| promise | task |
|---|---|
| `task.js start`、`route`、`adopt` 寫入 `measure.tier` 與 `measure.tierFrom`，每個任務都有，不論怎麼起。 | Task 1 |
| `tierFrom: "class"`：有人說了類別（`--class` 或 `class.default`），`tier` 就等於那個類別。 | Task 1 |
| `tierFrom: "todo"`：沒說類別、但帶 TODO 清單起的任務（`--todo`，巡查走這條），`tier` 記 `patrol`，分析時自成一桶。 | Task 1 |
| `tierFrom: "route"`：沒說類別也沒帶 TODO 時從路線推，取路線上最重的一站。 | Task 1 |
| `class` 本身不動。`lib/render.js:694` 的 `dispatchFor` 讀 `class` 決定實作者的最低模型 | Task 1 |
| `route` 指令改路線時重算 `measure.tier`。新路線是預設路線時，`class` 照舊被設上，`tierFrom` 變成 `"class"`。 | Task 1 |
| `task.js task "<下一件>"` 在同一個 session 換任務時，`measure` 整個換新：TODO 已清，`tier` 從 `class` 或保留的路線推，不帶舊任務的 `planTasks`、`files`。 | Task 1 |
| `task.js intends <plan>`：每份 plan 檔寫 `measure.planTasks[<plan 路徑>] = <task 數>`。以路徑為鍵，同一份 plan 讀兩次不會重算；design 檔不算。 | Task 2 |
| `task.js land`：land log 的 merge 記錄同時有 `base` 與 `sha` 時，寫入 `measure.files` | Task 2 |
| 沒有 merge 記錄的（直接在 base 分支上做、`stay`）改寫 `claims` 的數目，`filesFrom: "claims"`。 | Task 2 |
| `tests/measure-tier.test.js`： | Task 1 |
| 用 `--route survey,plan,build,verify,land` 起的任務有 `measure.tier: architectural`、`tierFrom: route`，而且沒有 `class`。 | Task 1 |
| 帶 `--todo` 起、沒說類別的任務有 `tier: patrol`、`tierFrom: todo`。 | Task 1 |
| 用 `--class bounded` 起的任務有 `tier: bounded`、`tierFrom: class`。 | Task 1 |
| `tests/measure-size.test.js`： | Task 2 |
| `intends` 一份有 3 個 task 的 plan，`planTasks` 等於 3；同一份 plan 再 intends 一次仍是 3。 | Task 2 |
| land merge 後 `files` 等於 merge 改到的檔數。 | Task 2 |
