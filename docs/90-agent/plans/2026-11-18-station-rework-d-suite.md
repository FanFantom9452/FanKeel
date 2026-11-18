---
status: design-intent
last_verified: 2026-11-18
---

# suite-10 — a neighbour's uncommitted line no longer stops the suite — Implementation Plan

**Goal:** `scripts/suite.js` refuses a clean run only for this session's own uncommitted claimed files, and `tests/land.test.js` stays green when the suite runs under `--tree <copy>`.
**Architecture:** `uncommittedClaims` splits git's dirty list into `mine` (refuses, as today) and `shared` — a file a live neighbour also claims (`suite.aliveOthers`), or one of the two index files every session appends to — which `main` notes on stderr and lets through. In `tests/land.test.js` the clean assertions compare the lines with `left <pid> ...` dropped: `land.js clean` lists every node process naming the plugin root, and under `--tree` the running `suite.js` is one.
**Tech Stack:** Node >=22.13 (package.json `engines`), CommonJS, `node --test`, git CLI; no dependencies.
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

Source of the work: `.fankeel/build/task-20261118T051205/survey.md:37` (suite-10, do now) and `docs/90-agent/todo/suite-10.md`.

## Global Constraints

- No CLAUDE.md in the repository; constraints come from `.fankeel/map.md` (HEAD d33c7abd4) and `package.json`.
- `package.json` `engines.node` is `>=22.13`; `package.json` has no `dependencies` and no `devDependencies` — add none.
- `'use strict';` CommonJS, 4-space indent, single quotes, as in `scripts/suite.js` and `tests/suite-clean.test.js`.
- `lib/` never reaches into `scripts/` or `hooks/` (`.fankeel/map.md` tree row for `lib/`); this group changes no `lib/` file.
- Tests are `node --test`, one file per behaviour; every scratch directory comes from `tests/tmp.js`. A test that spawns git worktrees or lists processes carries `@slow` in its name — `test:fast` runs with `--test-skip-pattern=@slow`.
- The suite command is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`; a synchronous child gets 120 s (`tests/subprocess-timeout.js`).
- A test of `scripts/suite.js` sets `process.env.FANKEEL_SUITE_LOCK` to a tmp file and deletes `FANKEEL_SUITE_HELD` before requiring it (`tests/suite-clean.test.js:12-13`).
- The refusal text stays `suite: 先 commit — 這些你認領的檔案還沒提交，clean run 看不到它們: <a>; <b>` — `tests/suite-clean.test.js:82` matches `/^suite: 先 commit .*: wip\.js$/`.
- Implementers run only their own test file; the parent runs `suite.js --fast` before committing the group.

## Risks

- A claim and a git porcelain path can differ in form (absolute, backslashes, a directory claim) — Task 1 — the unit test with a directory claim `notes/` runs first and pins the forward-slash, prefix-matching form.
- `lib/live.js:150` `isLive` returns `true` when the live state is unknown, so a neighbour may count as live without proof — Task 1 — acceptable: it only turns a refusal into a stderr note, never hides a red; the note names the neighbour so the user can see it.
- Exempting `docs/README.md` and `TODO.md` leaves this session's own index line out of the clean run — Task 1 — the stderr note says so, and the `@docs` tests that read the live docs tree are skipped by `--fast`; Task 1 checks first that `tests/suite-clean.test.js` still passes unchanged.
- Listing processes on Windows can fail (`could not list processes: <why>`) — Task 2 — the new test asserts a `left <pid>` line; it runs the existing clean test at line 105 first to see the listing works on this machine.

## Task 1: uncommittedClaims refuses only this session's own files

**Files:**
- Modify: `scripts/suite.js` — `uncommittedClaims` (lines 389-395) returns `{ mine, shared }`; `main` (lines 647 and 668-669) passes the live neighbours in, refuses on `mine`, notes `shared` on stderr; `module.exports` adds `uncommittedClaims`
- Read: `lib/suite.js` — `aliveOthers(root, selfId)` at line 72 returns `[{ sessionId, data }]`
- Read: `lib/registry.js` — `claimsOf(data)` at line 1139, `writeSession(root, id, data)`
- Read: `lib/plantasks.js` — `INDEX_FILES` at line 305, the list `SHARED_INDEX` copies (not exported)
- Read: `docs/README.md` — one of the two shared index files `SHARED_INDEX` names; not changed
- Read: `tests/suite-clean.test.js` — the repo fixture and the live-neighbour setup (lines 94-105) the new file copies
- Test: `tests/suite-neighbour-claims.test.js`

**Interfaces:**
- Consumes: `suite.aliveOthers(root: string, selfId: string) → { sessionId: string, data: object }[]` (lib/suite.js:72); `registry.claimsOf(data) → string[]` (lib/registry.js:1139)
- Produces: `uncommittedClaims(tree: string, data: object, alive?: { sessionId: string, data: object }[]) → { mine: string[], shared: { path: string, by: string }[] }` exported from `scripts/suite.js`; `by` is `'<id8> (<task>)'` for a neighbour, `'shared index'` for `TODO.md` / `docs/README.md`

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/suite-neighbour-claims.test.js`:

In `tests/suite-neighbour-claims.test.js`, the whole file:

```js
'use strict';
// suite-10: a claimed file whose uncommitted change a live neighbour also claims,
// or a shared index (TODO.md, docs/README.md), does not refuse the clean run;
// this session's own uncommitted file still does, named alone.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main, uncommittedClaims } = require('../scripts/suite.js');

const ID = 'abcdef0151';
const OTHER = 'abcdef99-3456-7890';
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const green = (name) => "require('node:test')(" + JSON.stringify(name) + ", () => {});\n";
const worktrees = (dir) => git(dir, ['worktree', 'list', '--porcelain']).split('\n').filter((l) => l.startsWith('worktree ')).length;

// Both sessions live: one config dir whose sessions list both ids under this pid.
const cfg = tmp('fankeel-cfg-');
fs.mkdirSync(path.join(cfg, 'sessions'));
[ID, OTHER].forEach((id, i) => fs.writeFileSync(path.join(cfg, 'sessions', i + '.json'), JSON.stringify({ sessionId: id, pid: process.pid })));
process.env.CLAUDE_CONFIG_DIR = cfg;

function repo(claims, otherClaims) {
    const dir = tmp('fankeel-suite-nb-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.mkdirSync(path.join(dir, 'docs'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
    fs.writeFileSync(path.join(dir, 'ok.test.js'), green('ok'));
    fs.writeFileSync(path.join(dir, 'docs', 'README.md'), '# docs\n');
    fs.writeFileSync(path.join(dir, 'shared.md'), 'one\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const now = new Date().toISOString();
    registry.writeSession(dir, ID, { task: 't', stage: 'build', active: true, started: '2026-01-01T00:00:00.000Z', updated: now, claims });
    if (otherClaims) registry.writeSession(dir, OTHER, { task: 'theirs', stage: 'build', active: true, started: now, updated: now, claims: otherClaims });
    return dir;
}

test('a claimed file whose uncommitted change a live neighbour also claims does not refuse the clean run', () => {
    const dir = repo(['shared.md'], ['shared.md']);
    fs.appendFileSync(path.join(dir, 'shared.md'), 'their line\n');
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, true, r.text);
    assert.doesNotMatch(r.text, /先 commit/);
    assert.equal(worktrees(dir), 1);
});

test('an uncommitted line in docs/README.md, a shared index, does not refuse the clean run', () => {
    const dir = repo(['docs/README.md']);
    fs.appendFileSync(path.join(dir, 'docs', 'README.md'), '- a neighbour\'s judgement\n');
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, true, r.text);
    assert.equal(worktrees(dir), 1);
});

test('this session\'s own uncommitted file still refuses, named alone beside the neighbour\'s', () => {
    const dir = repo(['shared.md', 'wip.js'], ['shared.md']);
    fs.appendFileSync(path.join(dir, 'shared.md'), 'their line\n');
    fs.writeFileSync(path.join(dir, 'wip.js'), 'module.exports = 1;\n');
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, false);
    assert.match(r.text, /^suite: 先 commit .*: wip\.js$/);
    assert.doesNotMatch(r.text, /shared\.md/);
});

test('a neighbour claiming a directory covers the files under it; an unclaimed file stays mine', () => {
    const dir = repo(['notes/a.md', 'b.md']);
    fs.mkdirSync(path.join(dir, 'notes'));
    fs.writeFileSync(path.join(dir, 'notes', 'a.md'), 'x\n');
    fs.writeFileSync(path.join(dir, 'b.md'), 'y\n');
    const alive = [{ sessionId: OTHER, data: { task: 'theirs', claims: ['notes/'] } }];
    const got = uncommittedClaims(dir, registry.readSession(dir, ID), alive);
    assert.deepEqual(got, { mine: ['b.md'], shared: [{ path: 'notes/a.md', by: 'abcdef99 (theirs)' }] });
});
```

2. Run it and watch it fail:

```
node --test tests/suite-neighbour-claims.test.js
```

Expected: the first two tests red with `suite: 先 commit — ...: shared.md` / `docs/README.md`; the fourth red with `uncommittedClaims is not a function`.

3. Write the implementation. In `scripts/suite.js`, replace lines 389-395 (the comment and `function uncommittedClaims`) with:

In `scripts/suite.js`, replacing `uncommittedClaims`:

```js
// The index files every session appends a line to — lib/plantasks.js INDEX_FILES,
// which that module does not export: an uncommitted line there is as likely a
// neighbour's as this session's.
const SHARED_INDEX = ['TODO.md', 'docs/README.md'];

// Claimed files git sees as changed, untracked or staged but not committed: a clean
// run cannot see them. suite-10: git cannot say whose an uncommitted line is, so a
// file a live neighbour also claims (a directory claim covers what is under it), or a
// shared index, goes under `shared` — said on stderr, not refused; `mine` is the rest,
// which refuses. Paths are relative to tree, with forward slashes.
function uncommittedClaims(tree, data, alive = []) {
    const relOf = (c) => path.relative(tree, path.resolve(tree, c));
    const inside = (c) => Boolean(c) && c !== '..' && !c.startsWith('..' + path.sep) && !path.isAbsolute(c);
    const slash = (c) => c.split(path.sep).join('/').replace(/\/+$/, '');
    const rel = registry.claimsOf(data).map(relOf).filter(inside);
    if (!rel.length) return { mine: [], shared: [] };
    const st = execFileSync('git', ['-c', 'core.quotepath=false', 'status', '--porcelain', '--untracked-files=all', '--', ...rel], { cwd: tree, encoding: 'utf8', windowsHide: true });
    const theirs = [];
    for (const o of alive) {
        const by = String(o.sessionId).slice(0, 8) + ' (' + ((o.data && o.data.task) || '?') + ')';
        for (const c of registry.claimsOf(o.data)) {
            const r = relOf(c);
            if (inside(r)) theirs.push({ at: slash(r), by });
        }
    }
    const out = { mine: [], shared: [] };
    for (const p of st.split(/\r?\n/).filter(Boolean).map((l) => l.slice(3))) {
        const hit = theirs.find((t) => p === t.at || p.startsWith(t.at + '/'));
        const by = hit ? hit.by : SHARED_INDEX.includes(p) ? 'shared index' : null;
        if (by) out.shared.push({ path: p, by });
        else out.mine.push(p);
    }
    return out;
}
```

In `scripts/suite.js` `main`, replace line 647 `const others = suite.aliveOthers(root, values.session).length;` with:

```js
    const alive = suite.aliveOthers(root, values.session);
    const others = alive.length;
```

In `scripts/suite.js` `main`, replace lines 668-669 (`const dirty = ...` and the `if (dirty.length) return ...` line) with:

```js
        const dirty = uncommittedClaims(tree, data, alive);
        if (dirty.mine.length) return { text: 'suite: 先 commit — 這些你認領的檔案還沒提交，clean run 看不到它們: ' + dirty.mine.join('; '), ok: false };
        for (const s of dirty.shared) {
            const whose = s.by === 'shared index' ? '它是共用索引' : '鄰座 ' + s.by + ' 也認領它';
            process.stderr.write('suite: ' + s.path + ' 有未提交的改動，' + whose + ' — 不擋，clean run 不含這些改動\n');
        }
```

In `scripts/suite.js`, line 699, the exports become:

```js
module.exports = { main, waitLine, browserProblem, stallOf, stallLine, busiestNow, uncommittedClaims };
```

4. Run it and watch it pass, with the neighbouring clean test file unchanged:

```
node --test tests/suite-neighbour-claims.test.js tests/suite-clean.test.js
```

Expected: all green; `suite-clean.test.js`'s `a claimed file that is not committed refuses the clean run and names it` still matches `: wip.js$`.

5. Commit: `fix: suite.js refuses only this session's own uncommitted claims (suite-10)`.

## Task 2: land.test.js compares clean lines without another process's `left` line

**Files:**
- Modify: `tests/land.test.js` — an `own(text)` helper after line 47; the exact clean assertions at lines 111, 123, 218, 252 and 255 go through it; one new `@slow` test after line 256
- Read: `scripts/land.js` — `procLines` (lines 58-76) lists `left <pid> <age> <cmd>` for node processes naming the root or `PLUGIN` (line 54, the plugin root); `clean` appends them after its text (lines 345-354)
- Read: `lib/reap.js` — `carrying(procs, paths)` at line 63: case-insensitive, slash-normalised, the path followed by end, `/`, a quote or whitespace
- Test: `tests/land.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/land.test.js`, after line 47 (`const clean = ...`), add:

In `tests/land.test.js`, after `const clean`:

```js
// suite-10: land.js clean lists, as `left <pid> ...`, every node process whose command
// line names the plugin root (scripts/land.js procLines) — and under
// `suite.js --tree <a copy>` that is the suite.js running this file. No test here
// starts such a process, so the clean lines are compared without those.
const own = (text) => text.split('\n').filter((l) => !/^left \d+ /.test(l)).join('\n');
```

In `tests/land.test.js`, after the test ending at line 256 (`clean removes the task's scratch directory and keeps its reports`), add:

```js
test('a node process naming the plugin root is listed as left and leaves the clean lines as they were @slow', (t) => {
    const plugin = path.join(__dirname, '..');
    const child = require('node:child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 120000)', plugin], { stdio: 'ignore', windowsHide: true });
    t.after(() => { try { child.kill(); } catch (e) { /* already gone */ } });
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    assert.ok(res.text.split('\n').some((l) => l.startsWith('left ' + child.pid + ' ')), res.text);
    assert.equal(own(res.text), 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa');
    assert.ok(fs.existsSync(wt) === false);
});
```

2. Run it and watch the new test pass and show the helper is needed — the raw text carries the `left` line, so the old exact form would be red:

```
node --test --test-name-pattern="plugin root|clean after a merge" tests/land.test.js
```

Expected: both pass; if the new one fails on `left <pid>`, the machine could not list processes — read `res.text` for `could not list processes:` before changing anything.

3. Write the implementation: route the exact clean assertions through `own`.

In `tests/land.test.js`, line 111 becomes:

```js
    assert.equal(own(res.text), 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa');
```

In `tests/land.test.js`, line 123 becomes:

```js
    assert.equal(own(res.text), 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa\nswept 1 spent agent branch(es): worktree-agent-spent');
```

In `tests/land.test.js`, line 217 (`const lines = res.text.split('\n');`) becomes:

```js
    const lines = own(res.text).split('\n');
```

In `tests/land.test.js`, line 252 becomes:

```js
    assert.equal(own(res.text), 'no worktree — nothing to clean\nremoved scratch ' + scratch + ' (1 files)');
```

In `tests/land.test.js`, line 255 becomes:

```js
    assert.equal(own(clean(dir).text), 'no worktree — nothing to clean');
```

4. Run the whole file and watch it pass, then the same from a copy given by absolute path, the run that was red:

```
node --test tests/land.test.js
```

Expected: every test green. Then the `--tree` form the TODO names, from the session holding this task: `node scripts/suite.js --session <id> --tree <absolute copy> --command "node --test tests/land.test.js"` — green.

5. Commit: `test: land.test.js compares clean lines without another process's left line (suite-10)`.

## Coverage

| promise | task |
|---|---|
| suite-10 suite｜鄰座的改動擋下整套 — scripts/suite.js:390-395 `uncommittedClaims` 把認領檔裡任何人的未提交行都算進去 — do now | Task 1 |
| 要做成：uncommittedClaims 只算這個 session 自己的 hunk（或只算鄰座沒認領的檔） | Task 1 — file level: a file a live neighbour also claims, or a shared index, is noted not refused; git cannot attribute an uncommitted hunk |
| 並讓 --tree 的路徑不會讓 land.test.js 變紅 | Task 2 |
| 完成條件：一個測試擺出「認領檔只有鄰座的未提交行」時，suite.js 照常開跑 | Task 1 |
| land.test.js 在 --tree 跑法下為綠 | Task 2 |
