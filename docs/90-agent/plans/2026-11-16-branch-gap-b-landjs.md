---
status: design-intent
last_verified: 2026-11-16
---

# land.js 併回、清理、快照 Implementation Plan（branch-gap 組 B）

**Goal:** `land.js merge --branch <b>` merges a no-worktree task's branch into the project repo's base, `land.js clean` sweeps the project repo rather than the state root, and `land.js tag` makes a snapshot tag on the base branch, with a decision page that permits it.
**Architecture:** All code lands in `scripts/land.js`. A new helper `projectRepo(root, data)` resolves the record's `project` the way `closingLines` already does (`docs.projectRootsFor`), and `merge --branch`, `clean`'s sweep and `tag` all run git there. The base branch comes from group A's `baseOf` (`lib/branchgap.js`); the merge message and trailers are built exactly as the `fk/<id8>` path does (`formatMiss`, `taskTrailers`, `Fankeel-Class`).
**Tech Stack:** Node >= 22.13 built-ins only (`node:child_process` `spawnSync('git', …)`, `node:util` `parseArgs`), `node --test`.
**Spec:** [2026-11-16-branch-gap-design.md](2026-11-16-branch-gap-design.md)
**Planned at:** 3b6a5ec12

Index: [2026-11-16-branch-gap-index.md](2026-11-16-branch-gap-index.md), group B. Depends on group A (`lib/branchgap.js` `baseOf`).

## Global Constraints

- `package.json` `engines.node` is `>=22.13`; the package has no `dependencies` and none may be added (`CONTRIBUTING.md:41`, "no new dependency").
- There is no `CLAUDE.md` or `AGENTS.md`; conventions live in `CONTRIBUTING.md` (`CONTRIBUTING.md:8`).
- `scripts/*.js` are thin wrappers over `lib/`; nothing in `lib/` requires `scripts/` (`CONTRIBUTING.md:20`). `scripts/land.js` requiring `lib/branchgap.js` is the allowed direction.
- Every exported name needs an importer, and a new test file has to be `git add`ed before `tests/source.test.js` can see it (`CONTRIBUTING.md:24`). This group adds no export: `scripts/land.js` keeps `module.exports = { main }`.
- A new page gets its `docs/README.md` index row in the same change (`CONTRIBUTING.md:25`). `docs/README.md` is in group B's owns cell for that one row; Task 3 adds it.
- Filing: `docs/03-decisions` is the decision bucket (`.fankeel/map.md:31`); a decision page carries `status: decision` and `last_verified` frontmatter (`docs/03-decisions/2026-10-02-worktree-habit.md:1-4`) and is written in 繁體中文.
- `scripts/land.js` style: `'use strict'`, four-space indent, single quotes, `run(dir, args)` for every git call (`scripts/land.js:66`), results returned as `{ text, code }` from `main(argv)` (`scripts/land.js:226-240`).
- Tests: `node --test`; a test that builds a git fixture carries `@slow` in its name, which `npm run test:fast` skips (`package.json` `test:fast`, `--test-skip-pattern=@slow`). Scratch directories come from `tests/tmp.js`; `CLAUDE_CONFIG_DIR` is pointed at a tmp directory before `scripts/land.js` is required (`tests/land.test.js:12-14`).
- An implementer runs only its own test file (`node --test tests/<file>`), never the full suite.
- Merge message for both merge paths: first `-m` is `merge: <task>`, second `-m` is `taskTrailers(data, sessionId) + '\nFankeel-Class: ' + cls` with `cls = data.class || classForRoute(data.route || []) || 'unknown'` (`scripts/land.js:124-132`).
- Version bumps go through `scripts/version.js` at land (`CONTRIBUTING.md:29`); no task here edits a version number.

## Risks

- `lib/branchgap.js` does not exist until group A builds it — Task 1 and Task 2 — before writing code, run `node -e "console.log(typeof require('F:/ymlab/fankeel/lib/branchgap.js').baseOf)"`; anything but `function` means group A has not landed, and the task stops and says so rather than writing its own `baseOf`.
- `docs/README.md` may carry another session's uncommitted hunk (at plan time: the judgement row `96 — Trovara 的分支管理…` near line 1021), and `git add docs/README.md` would commit it with this task — Task 3 — step 6 runs `git diff docs/README.md` first and stops and reports if any hunk other than its own row is there.
- `parseArgs` with `strict: false` gives `true`, not a string, for `--branch` or `--name` with no value — Task 1 and Task 2 — `main` treats a non-string `branch`/`name` as a usage error (code 2) instead of falling through to the `fk/<id8>` merge.
- `git init -b <name>` needs git >= 2.28 — Task 1 and Task 2 tests — run `git --version` first; on an older git, use `git init -q` then `git symbolic-ref HEAD refs/heads/<name>` in the `repo()` helper.
- `tests/land.test.js:67` asserts the `fk/<id8>` merge makes no tag — Task 2 — `tag` is a separate verb; `merge` must still never tag. Re-run `node --test tests/land.test.js` after Task 2 to confirm.
- Task 2 edits `scripts/land.js` after Task 1 has moved its lines, and Task 3 appends to Task 2's test file — Task 2 and Task 3 — locate by function name (`main`, the header comment, `mergeBranch`), not by line number.

## Task 1: `merge --branch` and `clean` sweeping the project repo

**Files:**
- Modify: `scripts/land.js` — header comment; new `projectRepo(root, data)` and `mergeBranch(root, sessionId, branch)`; `main` parses `--branch` and sweeps `projectRepo(...)` after `clean`
- Read: `lib/branchgap.js` — `baseOf(dir)` (group A; shape in the index's `## 共用介面`)
- Read: `lib/docs.js` — `projectRootsFor(registryRoot, paths, onWarn)` at :312
- Read: `scripts/residue.js` — `sweep(root)` at :467, its cherry check at :475, `sweepable` at :453 (two-hour quiet rule)
- Read: `lib/landlog.js` — `takeLock(root, sessionId)` at :87
- Read: `tests/land.test.js` — fixture style, trailer assertion at :64-66
- Test: `tests/land-branch.test.js`

**Interfaces:**
- Consumes: `baseOf(dir: string) → string | null` from `lib/branchgap.js` (group A, index `## 共用介面` row `baseOf`): `origin/HEAD` minus `origin/`, else `'main'`, else `'master'`, else `null`; never throws.
- Consumes: `formatMiss`, `taskTrailers` (already imported at `scripts/land.js:24`), `classForRoute` (`scripts/land.js:23`), `docs.projectRootsFor` (`lib/docs.js:312`), `sweep`, `sweepLines` (`scripts/land.js:25`).
- Produces: `land.js merge --branch` exactly as the index row says: `node scripts/land.js merge --branch <b> --session <id> [--root <dir>]`; dirty tree → exit 1 `land.js: uncommitted in <repo>: <n> files — nothing merged`; no base → exit 1 `land.js: no base branch in <repo>`; `<b>` is the base → exit 1 `land.js: <b> is the base branch — nothing to merge`; conflict → exit 1, `conflict <file> <file>…` then `land.js: merge aborted, back on <b>`; success → exit 0, `<old base sha>..<new sha>`. One refusal beyond the index row: `<b>` not a local branch → exit 1 `land.js: no branch <b> in <repo>`.
- Produces (for Task 2): `projectRepo(root: string, data: object | null) → string` inside `scripts/land.js`, not exported.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Run `git --version` and the `baseOf` check from Risks. Stop if `baseOf` is not a function.

2. Write the failing test. Create `tests/land-branch.test.js`:

In `tests/land-branch.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3 fifth bullet (land.js
// merge --branch) and §5 second bullet (land.js clean sweeps the project repo,
// TODO land-18).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-branch-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const registry = require('../lib/registry.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository on `branch` with one commit; `.fankeel/` (the registry) and agent worktrees ignored.
function repo(dir, branch) {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q', '-b', branch);
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, '.gitignore'), '.fankeel/\n.claude/worktrees/\n');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nthree\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    return dir;
}

function session(root, extra) {
    registry.writeSession(root, A, Object.assign({ task: 'ship it', stage: 'land', active: true, claims: [],
        class: 'bounded', started: '2026-11-16T10:00:00.000Z', updated: new Date().toISOString() }, extra));
}

function commit(dir, file, text, msg) {
    fs.writeFileSync(path.join(dir, file), text);
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', msg);
}

const mergeBranch = (root, b) => land.main(['merge', '--branch', b, '--session', A, '--root', root]);
const merges = (dir) => git(dir, 'log', '--merges', '--format=%H', 'main').split('\n').filter(Boolean).length;
const on = (dir) => git(dir, 'rev-parse', '--abbrev-ref', 'HEAD');

test('merge --branch joins feat/x into main with --no-ff, the task name and three trailers @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    commit(dir, 'b.txt', 'feature\n', 'feat: on the branch');
    const base = git(dir, 'rev-parse', 'main');
    assert.equal(merges(dir), 0);
    const res = mergeBranch(dir, 'feat/x');
    assert.equal(res.code, 0, res.text);
    assert.equal(res.text, base + '..' + git(dir, 'rev-parse', 'HEAD'));
    assert.equal(on(dir), 'main');
    assert.equal(merges(dir), 1);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'merge: ship it');
    const trailers = execFileSync('git', ['interpret-trailers', '--parse'],
        { cwd: dir, encoding: 'utf8', input: git(dir, 'log', '-1', '--format=%B') + '\n' }).trim();
    assert.equal(trailers, 'Fankeel-Task: task-20261116T100000\nFankeel-Session: ' + A + '\nFankeel-Class: bounded');
});

test('merge --branch refuses a dirty tree, counting the files, and merges nothing @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    commit(dir, 'b.txt', 'feature\n', 'feat: on the branch');
    fs.writeFileSync(path.join(dir, 'loose.txt'), 'x\n');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'changed\n');
    const before = git(dir, 'rev-parse', 'main');
    const res = mergeBranch(dir, 'feat/x');
    assert.deepEqual(res, { text: 'land.js: uncommitted in ' + path.resolve(dir) + ': 2 files — nothing merged', code: 1 });
    assert.equal(on(dir), 'feat/x');
    assert.equal(git(dir, 'rev-parse', 'main'), before);
});

test('a conflict is aborted and the checkout goes back to the branch @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    commit(dir, 'a.txt', 'one\ntwo\nbranch\n', 'feat: line 3 on the branch');
    git(dir, 'switch', '-q', 'main');
    commit(dir, 'a.txt', 'one\ntwo\nmain\n', 'feat: line 3 on main');
    git(dir, 'switch', '-q', 'feat/x');
    const before = git(dir, 'rev-parse', 'main');
    const res = mergeBranch(dir, 'feat/x');
    assert.deepEqual(res, { text: 'conflict a.txt\nland.js: merge aborted, back on feat/x', code: 1 });
    assert.equal(on(dir), 'feat/x');
    assert.equal(git(dir, 'rev-parse', 'main'), before);
    assert.equal(fs.existsSync(path.join(dir, '.git', 'MERGE_HEAD')), false);
});

test('merge --branch refuses the base branch itself, a repo with no base, and a branch that does not exist @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    assert.deepEqual(mergeBranch(dir, 'main'), { text: 'land.js: main is the base branch — nothing to merge', code: 1 });
    assert.deepEqual(mergeBranch(dir, 'feat/none'), { text: 'land.js: no branch feat/none in ' + path.resolve(dir), code: 1 });
    const trunk = repo(tmp('fankeel-land-branch-'), 'trunk');
    session(trunk);
    assert.deepEqual(mergeBranch(trunk, 'trunk'), { text: 'land.js: no base branch in ' + path.resolve(trunk), code: 1 });
    assert.equal(land.main(['merge', '--branch', '--session', A, '--root', dir]).code, 2);
});

// Every file and directory in `dir` dated `ms` ago, so residue's two-hour quiet rule passes.
function backdate(dir, ms) {
    const t = (Date.now() - ms) / 1000;
    const walk = (d) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const f = path.join(d, e.name);
            if (e.isDirectory()) walk(f);
            fs.utimesSync(f, t, t);
        }
    };
    walk(dir);
    fs.utimesSync(dir, t, t);
}

test('clean sweeps a spent agent branch and worktree in the project repo under a non-git registry root @slow', () => {
    const root = tmp('fankeel-land-branch-reg-');
    const proj = repo(path.join(root, 'proj'), 'main');
    session(root, { project: 'proj' });
    const where = path.join(proj, '.claude', 'worktrees', 'agent-spent');
    git(proj, 'worktree', 'add', '-q', '-b', 'worktree-agent-spent', where);
    commit(where, 's.txt', 's\n', 'feat: spent');
    git(proj, 'cherry-pick', git(where, 'rev-parse', 'HEAD'));
    backdate(where, 3 * 3600e3);
    const res = land.main(['clean', '--session', A, '--root', root]);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, /^no worktree — nothing to clean\n/);
    assert.ok(res.text.includes('swept 1 spent agent branch(es): worktree-agent-spent'), res.text);
    assert.doesNotMatch(res.text, /git branch --list failed/);
    assert.equal(git(proj, 'branch', '--list', 'worktree-agent-spent'), '');
    assert.equal(fs.existsSync(where), false);
});
```

The case where the registry root is the repo itself is already pinned by `tests/land.test.js` ('clean appends the sweep lines after a successful clean'); it must stay green.

3. Run it and watch it fail:

```sh
node --test tests/land-branch.test.js
```

Expected: the four merge tests fail (`--branch` is ignored today and the call answers `no worktree — nothing to merge`, code 0); the clean test fails with `kept <root> — git branch --list failed` in the text.

4. Write the implementation in `scripts/land.js`.

In `scripts/land.js`, replace the header comment (the block from `// Lands a task's own worktree.` through `// docs/99-archive/2026-10-02-worktree-habit-design.md §3.`) with:

```js
// Lands a task's own worktree. `merge` joins `fk/<id8>` into the branch the
// main checkout is on with `--no-ff`: the first line `merge: <task>`, then
// three trailers, `Fankeel-Task`, `Fankeel-Session` and `Fankeel-Class`.
// `merge --branch <b>`, for a task with no worktree, joins branch <b> of the
// project repo (the record's `project`, not the state root) into its base
// branch (lib/branchgap.js baseOf) the same way, and on a conflict aborts and
// switches back to <b>. `clean`, run once the suite is green on the merged
// result, removes the worktree and deletes the task branch with `-d`, then
// sweeps spent agent worktrees and branches in the project repo
// (`residue.js --sweep`, which uses `git branch -D` only on branches whose
// commits HEAD already has). It never tags, never pushes and never forces a
// branch holding commits HEAD lacks.
// scripts/commit.js is the other layer: it cherry-picks an implementer's
// agent worktree into the task's checkout, and merges nothing.
// docs/99-archive/2026-10-02-worktree-habit-design.md §3;
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3 and §5.
```

In `scripts/land.js`, below `const landlog = require('../lib/landlog.js');`, add:

```js
const { baseOf } = require('../lib/branchgap.js');
```

In `scripts/land.js`, directly above `function merge(root, sessionId) {`, add:

```js
// The repository a task's work lives in: the record's `project` under the
// registry root, found the way closingLines finds it; the registry root itself
// when the record names none. TODO land-18: the state root may not be a repo.
function projectRepo(root, data) {
    const docs = require('../lib/docs.js');
    return docs.projectRootsFor(root, data && data.project ? [data.project] : [], () => {})[0] || root;
}
```

In `scripts/land.js`, directly below the closing `}` of `function merge(root, sessionId)`, add:

```js
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3: a task with no
// worktree that worked on branch <b> of the project repo. Everything that
// refuses does so before git is moved; on a conflict the merge is aborted and
// the checkout goes back to <b>.
function mergeBranch(root, sessionId, branch) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
    const repo = projectRepo(root, data);
    const status = run(repo, ['status', '--porcelain']);
    if (status.status !== 0) return { text: 'land.js: cannot read ' + repo + ': ' + oneLine(status.stderr), code: 1 };
    const left = status.stdout.split(/\r?\n/).filter(Boolean);
    if (left.length) return { text: 'land.js: uncommitted in ' + repo + ': ' + left.length + ' files — nothing merged', code: 1 };
    const base = baseOf(repo);
    if (!base) return { text: 'land.js: no base branch in ' + repo, code: 1 };
    if (branch === base) return { text: 'land.js: ' + branch + ' is the base branch — nothing to merge', code: 1 };
    if (run(repo, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + branch]).status !== 0) {
        return { text: 'land.js: no branch ' + branch + ' in ' + repo, code: 1 };
    }
    const subject = 'merge: ' + data.task;
    const miss = formatMiss(profile.profileFor(root, data).values, subject);
    if (miss) return { text: 'land.js: ' + miss, code: 1 };
    const lock = landlog.takeLock(root, sessionId);
    if (!lock.ok) {
        const h = lock.holder;
        return { text: 'land.js: land is locked by ' + h.session.slice(0, 8) + ' (' + (h.task || '?') + ', stage ' + (h.stage || '?') + ') — not waiting', code: 1 };
    }
    const switched = run(repo, ['switch', base]);
    if (switched.status !== 0) return { text: 'land.js: git switch ' + base + ' failed: ' + oneLine(switched.stderr || switched.stdout), code: 1 };
    const cls = data.class || classForRoute(data.route || []) || 'unknown';
    const trailers = taskTrailers(data, sessionId) + '\nFankeel-Class: ' + cls;
    const before = run(repo, ['rev-parse', 'HEAD']).stdout.trim();
    // One `-m` per paragraph, as the fk/<id8> merge above.
    const made = run(repo, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, branch]);
    if (made.status !== 0) {
        const unmerged = run(repo, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        run(repo, ['merge', '--abort']);
        run(repo, ['switch', branch]);
        const back = 'land.js: merge aborted, back on ' + branch;
        if (clashed.length) return { text: 'conflict ' + clashed.join(' ') + '\n' + back, code: 1 };
        return { text: 'land.js: git merge failed: ' + oneLine(made.stderr || made.stdout) + '\n' + back, code: 1 };
    }
    const sha = run(repo, ['rev-parse', 'HEAD']).stdout.trim();
    return { text: before + '..' + sha, code: 0 };
}
```

In `scripts/land.js`, replace the whole `function main(argv) { … }` with:

```js
const USAGE = 'land.js: usage: land.js merge [--branch <b>]|clean|resume --session <id> [--root <dir>]';

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true,
        options: { session: { type: 'string' }, root: { type: 'string' }, branch: { type: 'string' } } });
    const verb = positionals[0];
    // strict: false hands back `true` for a string flag given no value.
    const bad = (k) => values[k] !== undefined && typeof values[k] !== 'string';
    if (!['merge', 'clean', 'resume'].includes(verb) || typeof values.session !== 'string' || bad('branch')) {
        return { text: USAGE, code: 2 };
    }
    const root = typeof values.root === 'string' ? path.resolve(values.root) : (registry.findStateRoot(process.cwd()) || process.cwd());
    if (verb === 'merge') return typeof values.branch === 'string' ? mergeBranch(root, values.session, values.branch) : merge(root, values.session);
    if (verb === 'resume') return resume(root, values.session);
    const r = clean(root, values.session);
    if (r.code !== 0) return r;
    // TODO land-18: the sweep runs in the project repo, not the state root.
    const swept = sweepLines(sweep(projectRepo(root, registry.readSession(root, values.session))));
    return swept.length ? { ...r, text: r.text + '\n' + swept.join('\n') } : r;
}
```

5. Run it and watch it pass, then the neighbours that share `scripts/land.js`:

```sh
node --test tests/land-branch.test.js
node --test tests/land.test.js tests/land-sweep.test.js
```

Expected: all pass.

6. Commit: `git add tests/land-branch.test.js scripts/land.js`, message `feat: land.js merge --branch, and clean sweeps the project repo`.

## Task 2: `land.js tag`

**Files:**
- Modify: `scripts/land.js` — header comment's tag sentence; new `tag(root, sessionId, name)`; `main` gains the `tag` verb and `--name`
- Read: `lib/branchgap.js` — `baseOf(dir)` (group A)
- Test: `tests/land-tag.test.js`

**Interfaces:**
- Consumes: `baseOf(dir: string) → string | null` from `lib/branchgap.js` (group A, index row `baseOf`); `projectRepo(root, data) → string` from Task 1 (inside `scripts/land.js`).
- Produces: `land.js tag` exactly as the index row says: `node scripts/land.js tag [--name <n>] --session <id> [--root <dir>]`; project repo not on its base → exit 1 `land.js: tag only from <base>; now on <branch>` (`?` for a null base, `(detached)` for a detached HEAD); default name `snap-YYYY-MM-DD` (local date), then `-2`, `-3`… while taken; `git tag -a <name> -m 'snapshot <name>'`; success → exit 0 `land.js: tagged <name> at <first 8 of sha>`; a `--name` already taken → exit 1 `land.js: tag <name> already exists`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Confirm Task 1 is in (`grep -n "function mergeBranch" scripts/land.js` finds it) and run the `baseOf` check from Risks.

2. Write the failing test. Create `tests/land-tag.test.js`:

In `tests/land-tag.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §6 first and second
// bullets: land.js tag (Task 2), and the decision page that permits it (Task 3).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-tag-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const registry = require('../lib/registry.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository on `branch` with one commit; `.fankeel/` (the registry) ignored.
function repo(dir, branch) {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q', '-b', branch);
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    git(dir, 'config', 'tag.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, '.gitignore'), '.fankeel/\n');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    return dir;
}

function session(root, extra) {
    registry.writeSession(root, A, Object.assign({ task: 'ship it', stage: 'land', active: true, claims: [],
        class: 'bounded', started: '2026-11-16T10:00:00.000Z', updated: new Date().toISOString() }, extra));
}

function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return 'snap-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

const tag = (root, ...more) => land.main(['tag', ...more, '--session', A, '--root', root]);

test('tag on the base branch makes snap-<today> annotated, then -2 and -3 @slow', () => {
    const dir = repo(tmp('fankeel-land-tag-'), 'main');
    session(dir);
    const sha8 = git(dir, 'rev-parse', 'HEAD').slice(0, 8);
    const name = today();
    assert.deepEqual(tag(dir), { text: 'land.js: tagged ' + name + ' at ' + sha8, code: 0 });
    assert.equal(git(dir, 'cat-file', '-t', name), 'tag');
    assert.equal(git(dir, 'tag', '-l', '--format=%(contents:subject)', name), 'snapshot ' + name);
    assert.deepEqual(tag(dir), { text: 'land.js: tagged ' + name + '-2 at ' + sha8, code: 0 });
    assert.deepEqual(tag(dir), { text: 'land.js: tagged ' + name + '-3 at ' + sha8, code: 0 });
    assert.deepEqual(git(dir, 'tag', '-l').split('\n').sort(), [name, name + '-2', name + '-3']);
});

test('--name tags under that name and refuses one already taken @slow', () => {
    const dir = repo(tmp('fankeel-land-tag-'), 'main');
    session(dir);
    const sha8 = git(dir, 'rev-parse', 'HEAD').slice(0, 8);
    assert.deepEqual(tag(dir, '--name', 'before-theme'), { text: 'land.js: tagged before-theme at ' + sha8, code: 0 });
    assert.deepEqual(tag(dir, '--name', 'before-theme'), { text: 'land.js: tag before-theme already exists', code: 1 });
    assert.equal(git(dir, 'tag', '-l'), 'before-theme');
    assert.equal(land.main(['tag', '--name', '--session', A, '--root', dir]).code, 2);
});

test('tag off the base branch refuses and tags nothing @slow', () => {
    const dir = repo(tmp('fankeel-land-tag-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    assert.deepEqual(tag(dir), { text: 'land.js: tag only from main; now on feat/x', code: 1 });
    assert.equal(git(dir, 'tag', '-l'), '');
});

test('tag lands in the project repo under a non-git registry root @slow', () => {
    const root = tmp('fankeel-land-tag-reg-');
    const proj = repo(path.join(root, 'proj'), 'main');
    session(root, { project: 'proj' });
    assert.equal(tag(root).code, 0);
    assert.equal(git(proj, 'tag', '-l'), today());
});
```

3. Run it and watch it fail:

```sh
node --test tests/land-tag.test.js
```

Expected: the four git tests fail with the usage line (code 2, `tag` is not a verb yet).

4. Write the implementation in `scripts/land.js`.

In `scripts/land.js`, in the header comment, replace the two lines

```text
// commits HEAD already has). It never tags, never pushes and never forces a
// branch holding commits HEAD lacks.
```

with, in `scripts/land.js`:

```js
// commits HEAD already has). `tag` makes an annotated snapshot tag at the
// base branch's HEAD of the project repo and nowhere else
// (docs/03-decisions/2026-11-16-snapshot-tag.md); no other verb tags. It never
// pushes and never forces a branch holding commits HEAD lacks.
```

In `scripts/land.js`, directly below the closing `}` of `function mergeBranch(root, sessionId, branch)`, add:

```js
// docs/03-decisions/2026-11-16-snapshot-tag.md: an annotated tag at the base
// branch's HEAD, `snap-YYYY-MM-DD` by local date unless named; a taken default
// gets -2, -3…, a taken given name refuses. Local only: nothing is pushed.
const pad2 = (n) => String(n).padStart(2, '0');
const localDay = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());

function tag(root, sessionId, name) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
    const repo = projectRepo(root, data);
    const base = baseOf(repo);
    const on = run(repo, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    const branch = on.status === 0 ? on.stdout.trim() : '';
    if (!base || branch !== base) return { text: 'land.js: tag only from ' + (base || '?') + '; now on ' + (branch || '(detached)'), code: 1 };
    const taken = (n) => run(repo, ['rev-parse', '--verify', '--quiet', 'refs/tags/' + n]).status === 0;
    let n;
    if (typeof name === 'string') {
        if (taken(name)) return { text: 'land.js: tag ' + name + ' already exists', code: 1 };
        n = name;
    } else {
        const day = 'snap-' + localDay(new Date());
        n = day;
        for (let i = 2; taken(n); i++) n = day + '-' + i;
    }
    const made = run(repo, ['tag', '-a', n, '-m', 'snapshot ' + n]);
    if (made.status !== 0) return { text: 'land.js: git tag failed: ' + oneLine(made.stderr || made.stdout), code: 1 };
    const sha = run(repo, ['rev-parse', 'HEAD']).stdout.trim();
    return { text: 'land.js: tagged ' + n + ' at ' + sha.slice(0, 8), code: 0 };
}
```

In `scripts/land.js`, replace the `USAGE` constant and the whole `function main(argv) { … }` with:

```js
const USAGE = 'land.js: usage: land.js merge [--branch <b>]|clean|resume|tag [--name <n>] --session <id> [--root <dir>]';

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true,
        options: { session: { type: 'string' }, root: { type: 'string' }, branch: { type: 'string' }, name: { type: 'string' } } });
    const verb = positionals[0];
    // strict: false hands back `true` for a string flag given no value.
    const bad = (k) => values[k] !== undefined && typeof values[k] !== 'string';
    if (!['merge', 'clean', 'resume', 'tag'].includes(verb) || typeof values.session !== 'string' || bad('branch') || bad('name')) {
        return { text: USAGE, code: 2 };
    }
    const root = typeof values.root === 'string' ? path.resolve(values.root) : (registry.findStateRoot(process.cwd()) || process.cwd());
    if (verb === 'merge') return typeof values.branch === 'string' ? mergeBranch(root, values.session, values.branch) : merge(root, values.session);
    if (verb === 'resume') return resume(root, values.session);
    if (verb === 'tag') return tag(root, values.session, values.name);
    const r = clean(root, values.session);
    if (r.code !== 0) return r;
    // TODO land-18: the sweep runs in the project repo, not the state root.
    const swept = sweepLines(sweep(projectRepo(root, registry.readSession(root, values.session))));
    return swept.length ? { ...r, text: r.text + '\n' + swept.join('\n') } : r;
}
```

5. Run it and watch it pass, then the neighbours:

```sh
node --test tests/land-tag.test.js
node --test tests/land.test.js tests/land-branch.test.js tests/land-sweep.test.js
```

Expected: all pass.

6. Commit: `git add tests/land-tag.test.js scripts/land.js`, message `feat: land.js tag makes a snapshot tag from the base branch`.

## Task 3: the snapshot-tag decision and its index row

**Files:**
- Modify: `docs/03-decisions/2026-11-16-snapshot-tag.md` — new decision page
- Modify: `docs/03-decisions/2026-10-02-worktree-habit.md` — line 28 `不 push、不打 tag。` narrowed, `last_verified` moved
- Modify: `docs/README.md` — the index row for docs/03-decisions/2026-11-16-snapshot-tag.md
- Read: `docs/90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md` — linked from the decision page
- Read: `scripts/land.js` — the header comment Task 2 rewrote
- Test: `tests/land-tag.test.js` — one test appended

**Interfaces:**
- Consumes: Task 2's header sentence in `scripts/land.js` ("`tag` makes an annotated snapshot tag") and the `land.js tag` usage it documents.
- Produces: `docs/03-decisions/2026-11-16-snapshot-tag.md`, the page group E's land skill can link when it asks about a snapshot tag.

**Dispatch:** implementer, sonnet — the plan carries the page text and the row; transcription plus one test.

1. Confirm Task 2 is in (`grep -n "function tag(" scripts/land.js` finds it).

2. Write the failing test. Append to the end of `tests/land-tag.test.js`:

In `tests/land-tag.test.js`, appended:

```js

const ROOT = path.join(__dirname, '..');

test('the snapshot-tag decision narrows worktree-habit\'s "no tag" to tags from the base branch', () => {
    const page = fs.readFileSync(path.join(ROOT, 'docs', '03-decisions', '2026-11-16-snapshot-tag.md'), 'utf8');
    assert.match(page, /^---\r?\nstatus: decision\r?\n/);
    assert.match(page, /\(2026-10-02-worktree-habit\.md\)/);
    assert.match(page, /land\.js tag \[--name <名>\]/);
    assert.match(page, /hotfix、凍結、release 分支/);
    const habit = fs.readFileSync(path.join(ROOT, 'docs', '03-decisions', '2026-10-02-worktree-habit.md'), 'utf8');
    assert.doesNotMatch(habit, /不 push、不打 tag。/);
    assert.match(habit, /- 不 push。.*\(2026-11-16-snapshot-tag\.md\)/);
    const head = fs.readFileSync(path.join(ROOT, 'scripts', 'land.js'), 'utf8').split('\nconst fs = ')[0];
    assert.doesNotMatch(head, /It never tags/);
    assert.match(head, /`tag` makes an annotated snapshot tag/);
});
```

3. Run it and watch it fail:

```sh
node --test tests/land-tag.test.js
```

Expected: the decision test fails on the missing page; the four git tests still pass.

4. Write the decision page. Create `docs/03-decisions/2026-11-16-snapshot-tag.md`:

In `docs/03-decisions/2026-11-16-snapshot-tag.md`, the whole file:

```md
---
status: decision
last_verified: 2026-11-16
---

# 從基底分支打快照 tag（11-16）

一句話：`scripts/land.js tag` 在專案 repo 基底分支的 HEAD 打 annotated tag，預設名 `snap-YYYY-MM-DD`，同名已存在就依序加 `-2`、`-3`；不在基底分支上就拒絕。這一頁推翻 [2026-10-02 worktree 開發習慣](2026-10-02-worktree-habit.md)「沒做的」裡「不打 tag」那半句，但只放寬到「從基底打快照 tag」這一種。

來由：Trovara 的 `feat/role-workbench` 是刻意開的主題線，領先 main 667 筆、落後 13 筆（[判決](../90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md)）。主題線併回 main 時，沒有一個點可以指著說「併回前的 main 在這裡」。設計見 [branch-gap design](../90-agent/plans/2026-11-16-branch-gap-design.md) §6。

## 決定

- `land.js tag [--name <名>] --session <id>`：專案 repo 是條目的 `project`，不是 state 根；它在 `baseOf` 認出的基底分支上才打，`git tag -a <名> -m 'snapshot <名>'`，印 `land.js: tagged <名> at <sha 前 8 碼>`。
- `--name` 給的名字已存在就拒絕，不移動、不覆寫既有 tag。
- 只在本地打，不 push；推不推仍由 land skill 的推送題決定。
- land skill：併回的分支是 `branch.theme` 宣告過的主題線時，問一次「打快照 tag？」；其餘情況不問，使用者自己說要才打。

## 為什麼

- 2026-10-02 那行「不 push、不打 tag」沒寫理由；那時合併的只有短命的 `fk/<id8>` 分支，沒有值得標記的點。
- 只從基底打，tag 指的永遠是 main 上的一點，不會留下指向沒併回分支的標記。

## 仍然不做

- hotfix、凍結、release 分支，以及它們的 tag。
- `land.js merge` 自己打 tag：兩條合併路徑照舊不打。
- 自動推 tag 到遠端。
```

5. Narrow the old decision. In `docs/03-decisions/2026-10-02-worktree-habit.md`, change the frontmatter line `last_verified: 2026-10-02` to `last_verified: 2026-11-16`, and replace line 28 `- 不 push、不打 tag。` with:

In `docs/03-decisions/2026-10-02-worktree-habit.md`, line 28 becomes:

```md
- 不 push。「不打 tag」已由 [2026-11-16 快照 tag](2026-11-16-snapshot-tag.md) 放寬：從基底分支打快照 tag 可以，其餘仍不打。
```

Line 20 (`… 不打 tag（7e4d7a42）。`) describes what `merge` did in 10-02 and stays: `merge` still makes no tag.

6. Add the index row (`CONTRIBUTING.md:25`). First run:

```sh
git diff docs/README.md
```

If it prints anything, a foreign change is in the file (another session's work; `git add` cannot take one hunk without the other): stop, do not edit or stage `docs/README.md`, and report the hunk in the task report. If it prints nothing, in `docs/README.md` find the decision table row that ends `[decisions/2026-11-15-pane-tab-menu.md](03-decisions/2026-11-15-pane-tab-menu.md) — *decision* |` (the newest decision row in that table, near line 344) and add directly below it:

In `docs/README.md`, the new row:

```md
| 從基底分支打快照 tag（11-16）定了什麼：land.js tag 在專案 repo 基底分支的 HEAD 打 annotated tag，預設 snap-YYYY-MM-DD、同名加 -2，不在基底就拒絕；放寬 10-02「不打 tag」；放棄了什麼 | [decisions/2026-11-16-snapshot-tag.md](03-decisions/2026-11-16-snapshot-tag.md) — *decision* |
```

7. Run it and watch it pass:

```sh
node --test tests/land-tag.test.js
```

Expected: all pass.

8. Commit: `git add tests/land-tag.test.js docs/03-decisions/2026-11-16-snapshot-tag.md docs/03-decisions/2026-10-02-worktree-habit.md docs/README.md`, message `docs: snapshot-tag decision narrows worktree-habit's no-tag line`. If step 6 stopped on a foreign hunk, leave `docs/README.md` out of the `git add` and say in the task report that its row is still owed.

## Coverage

| promise | task |
|---|---|
| `land.js merge --branch <分支>`：工作樹不乾淨就拒絕；`git switch <base>`、`git merge --no-ff <分支>`，訊息與 trailer 和 `fk/<id8>` 那條相同（`scripts/land.js:132`）；衝突時 `merge --abort` 並切回原分支，exit 1。suite 由 skill 在 main 上跑，紅了照 `fk/` 那條的既有退回步驟。 | Task 1 (the suite-on-main half is the land skill's, group E) |
| `land.js clean` 的掃描改看專案 repo（`projectRoot`），不看 state 根（`scripts/land.js:233`，TODO land-18）；仍用 `scripts/residue.js:475` 的 cherry 判斷。 | Task 1 |
| 新決策頁 `docs/03-decisions/2026-11-16-snapshot-tag.md` 推翻 `2026-10-02-worktree-habit.md:28` 的「不打 tag」，只放寬到「從基底打快照 tag」；hotfix、凍結、release 分支仍不做。 | Task 3 |
| `land.js tag [--name <名>]`：在基底分支 HEAD 打 annotated tag，預設名 `snap-YYYY-MM-DD`，同名已存在就加 `-2`；不在基底上拒絕。 | Task 2 |
| `land.js merge --branch feat/x`：合進 main 後 `git log --merges` 多一筆；工作樹髒時拒絕。 | Task 1 |
