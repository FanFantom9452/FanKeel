---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 — group H guard Implementation Plan

**Goal:** a `find` that starts at `/`, a drive root, `~` or above the repository with no `-maxdepth` is refused, and fankeel gets a line-match ban table with the script that runs it.
**Architecture:** guard-20 is a change inside `recursiveSearchReason` (lib/guard.js): the find branch of `searchOf` reports its `-maxdepth`, a new `diskWalkOf` reads the start word the way Git Bash does before `path.resolve` shrinks it, and `walledOf` stops counting walls deeper than the `-maxdepth`. verify-11 is a zero-dependency `scripts/ban-check.js` reading a `bans` array in `.fankeel/suite.json` — a file `lib/lenses.js` already grades as check config, which is what makes deleting a row a blocked config change — run by the 11-16 task tier unchanged (`{ dir, run }`, lib/suite.js:176, :194).
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:test`, no dependencies, `git ls-files`.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

Upstream binds (design `## Upstream binds`): each implementer reads its TODO entry to its last line first — Task 1 `docs/90-agent/todo/guard-20.md` (完成條件 :31), Task 2 `docs/90-agent/todo/verify-11.md` (完成條件 :31-37, the hole at :22, 不做 at :29) and `docs/90-agent/judgements/2026-11-25-slop-four-slogans.md` §7 (:324-354). Where the entry says more than this plan, the entry wins. The user chose for verify-11: the task tier first, rows `writeSession(` and `renameSync(` (survey-answer.md:86).

## Global Constraints

- No dependencies: package.json has none and `"private": true`; a new script uses `node:` built-ins only (package.json:1-15).
- `'use strict';` at the top of every lib, script and test file; lib and scripts indent 4 spaces, tests/guard-search-scope.test.js 4, tests/suite-task-cli.test.js style (2) for the new test file.
- Tests run under `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js` (package.json:11); an implementer runs only its own file, e.g. `node --test tests/ban-check.test.js`.
- Scratch directories come from `tests/tmp.js` (`tmp(prefix)`, under `os.tmpdir()`, removed at exit); never a hand-made temp path.
- lib/guard.js is a pure string judge for the search rules: `recursiveSearchReason(command, cwd)` returns a `fankeel: …` sentence or null and is exported (lib/guard.js:1479); hooks/guard.js:190 asks it only when `payload.agent_id` is set, and the main thread stays untouched (tests/guard-search-scope.test.js:114-119 asserts it).
- The task tier stays `{ dir, run }`; lib/suite.js, lib/lenses.js and scripts/suite.js do not change (verify-11.md:29, judgement :335).
- A task-tier entry is judged by exit code and line count (lib/suite.js:482-489): exit 0 green; red at base judged `grew` / `fewer` / `held` by non-empty output lines. ban-check therefore prints exactly one line per hit and nothing else on exit 0 or 1.
- Commit style: `type: summary` in English (recent log: `docs: …`, `refactor: …`).

## Risks

- The `task` entry in `.fankeel/suite.json` cannot land inside any task's range — scripts/suite.js:600-604 refuses a range that changes the task tier, and scripts/ledger.js:723-733 (`completeTier`) enforces the tier from the working tree the moment it exists, so every plan of this index still building without a `--task-baseline` would read the 11 `renameSync(` lines as red — Task 2 — Task 2 writes only the `bans` array; the entry goes in `## After the last task`, committed once every group of the index is complete (notes file).
- `walledOf` today blocks any walk of an ancestor of `~/.claude` whatever its depth, so `find / -maxdepth 2 -name x` (guard-20 完成條件 must pass) is refused when `/` resolves to the drive holding the home — Task 1 — Task 1 adds the depth limit to `walledOf` and its test asserts the pass.
- `path.resolve('/')` on win32 is the current drive's root, smaller than what Git Bash's `/` walks (guard-20.md:20) — Task 1 — `diskWalkOf` reads the raw word before resolving; the test covers `/`, `/c`, `C:/`, `cd / && find .`.
- A `bans` top-level key could read as the "新鍵" verify-11.md:29 rules out — Task 2 — that line is about the tier shape (`task 層一條仍是 {dir, run}`); `clean` is the precedent for a non-tier key (lib/suite.js:186-187), `declared()` ignores unknown keys, and the choice is written to the notes file for the plan gate.
- Other groups landing in the same build can add a `renameSync(` (G's lib/reap.js, I's lib/stall.js) — Task 2 — the real-repo test asserts every hit is `renameSync(` and none sits in an allowed path, not an exact count.

## Task 1: guard-20 — find from a disk root, ~ or above the repository needs -maxdepth

**Files:**
- Modify: `lib/guard.js:1197-1435` — `searchOf` find branch returns `depth`; new `DISK_WORD`, `HOME_WORD`, `diskWalkOf`; `walledOf(t, top, depth)`; the find refusal in `recursiveSearchReason`
- Test: `tests/guard-search-scope.test.js`
- Read: `docs/90-agent/todo/guard-20.md` — the entry, 完成條件 at :31
- Read: `docs/90-agent/judgements/2026-11-18-search-scope.md` — the rule this widens
- Read: `hooks/guard.js` — line 190, the only caller; not changed
- Read: `tests/tmp.js` — `tmp(prefix)`

**Interfaces:**
- Consumes: `normPath`, `within`, `expandHome`, `repoTop` (lib/guard.js, same file).
- Produces: `recursiveSearchReason(command, cwd) → string | null` unchanged in shape; a refused find returns a sentence beginning `fankeel: this find starts at `. `searchOf(segment)` gains `depth: number | null` on every result.

**Dispatch:** implementer, opus — architectural floor.

Steps:

1. Write the failing test.

In `tests/guard-search-scope.test.js`, after the line that requires tests/tmp.js, add:

```js
const { recursiveSearchReason } = require('../lib/guard.js');
```

Then append at the end of `tests/guard-search-scope.test.js`:

```js
// guard-20 (docs/90-agent/todo/guard-20.md 完成條件): -name and -path filter
// what find prints, not where it walks. `find / -path *agent-…* -name x` ran
// 2 h 40 min as an orphan on 2026-11-25. Only -maxdepth bounds the walk.
test('guard-20: find from /, a drive root, ~ or above the repository with no -maxdepth is refused', () => {
    const root = repo();
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-guard-scope-cfg-');
    for (const c of [
        'find / -name x',
        "find / -path '*a*' -name b",
        'find /c -name x',
        "find /c -path '*y*'",
        'find /f/ -name ledger.js -path "*fankeel*"',
        'find ~ -name x',
        'find C:/ -name x',
        'find / -name render.js -path "*scripts*" -not -path "*/node_modules/*"',
        'cd / && find . -name x',
        'find .. -name x',
    ]) {
        const why = recursiveSearchReason(c, root);
        assert.ok(why, c);
        assert.match(why, /^fankeel: this find starts at .*-maxdepth.*Glob tool.*git ls-files/, c);
    }
    const h = guard(root, 'find / -name x');
    assert.ok(denied(h));
    assert.match(h.permissionDecisionReason, /guard-20/);
});

test('guard-20: find . -name, a subdirectory, and a root held to -maxdepth all run', () => {
    const root = repo();
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-guard-scope-cfg-');
    for (const c of [
        'find . -name x',
        "find lib -name '*.js'",
        'find station-ui/src -name "*.tsx"',
        'find / -maxdepth 2 -name x',
        'find /c -maxdepth 1 -name x',
        'cd lib && find . -name "*.js"',
    ]) {
        assert.equal(recursiveSearchReason(c, root), null, c);
    }
    assert.equal(guard(root, 'find / -name x', false), null, 'the main thread is not touched');
});
```

2. Run it and watch it fail:

```
node --test tests/guard-search-scope.test.js
```

Expected: the first guard-20 test fails on `find / -name x` (`s.scoped` lets it through at lib/guard.js:1427); the second fails on `find / -maxdepth 2 -name x` where `/` resolves to the drive holding the home .claude directory (walled).

3. Write the implementation. In `lib/guard.js`, replace the find branch of `searchOf` (lib/guard.js:1220-1224):

In `lib/guard.js`, `searchOf`, the `if (kind === 'find')` block becomes:

```js
    if (kind === 'find') {
        const at = rest.findIndex((w) => /^[-(!]/.test(w));
        const paths = at < 0 ? rest : rest.slice(0, at);
        // guard-20: -maxdepth is the one option that bounds where find walks.
        const d = rest.indexOf('-maxdepth');
        const depth = d >= 0 && /^\d+$/.test(rest[d + 1] || '') ? Number(rest[d + 1]) : null;
        return { tool, walks: true, scoped: rest.some((w) => SCOPED.find.test(w)), depth, patterns: [], paths: paths.length ? paths : ['.'] };
    }
```

In `lib/guard.js`, `searchOf`, the last line becomes:

```js
    return { tool, walks, scoped, depth: null, patterns, paths: paths.length ? paths : ['.'] };
```

In `lib/guard.js`, replace `walledOf` (lib/guard.js:1271-1284) with:

```js
function walledOf(t, top, depth = null) {
    // guard-20: a find held to -maxdepth reaches only that many levels below t,
    // so a wall deeper than that is not read (`find / -maxdepth 2` runs).
    const reaches = (w) => depth === null || w.slice(t.replace(/\/$/, '').length).split('/').filter(Boolean).length <= depth;
    const dirs = [path.join(os.homedir(), '.claude')];
    if (process.env.CLAUDE_CONFIG_DIR) dirs.push(process.env.CLAUDE_CONFIG_DIR);
    for (const d of dirs.map((x) => normPath(path.resolve(x)))) {
        for (const [sub, what] of [['plugins/cache', 'every plugin version ever installed'], ['projects', 'every session transcript']]) {
            const w = d + '/' + sub;
            if (within(t, w) || (within(w, t) && reaches(w))) return what;
        }
    }
    if (/(?:^|\/)\.fankeel(?:\/build(?:\/|$)|$)/.test(t)) return 'every task\'s build files';
    if (/(?:^|\/)\.fankeel\/tmp(?:\/|$)/.test(t)) return 'every session\'s scratch under .fankeel/tmp';
    if (/(?:^|\/)\.claude\/worktrees$/.test(t) || (top && t === top + '/.claude')) return 'every agent worktree under .claude/worktrees';
    return null;
}

// guard-20: where a find starts that walks a whole disk, read as Git Bash reads
// the word: `/` is the MSYS root, which mounts every drive (/c, /f), while
// path.resolve('/') on win32 is only the current drive's root (guard-20.md:20).
// `word` is the path as typed, `abs` its path.resolve, `top` the repository's
// top in normPath form or null. What it is, for the refusal, or null.
const DISK_WORD = /^(?:\/+|\/[a-zA-Z]\/*|[a-zA-Z]:[\\/]*|\/cygdrive\/[a-zA-Z]\/*|\/mnt\/[a-zA-Z]\/*)$/;
const HOME_WORD = /^(?:~|\$HOME|\$\{HOME\}|\$env:USERPROFILE|%USERPROFILE%)[\\/]*$/i;
function diskWalkOf(word, abs, top) {
    if (/^\/+$/.test(word)) return 'the root, which under Git Bash holds every drive';
    if (DISK_WORD.test(word) || path.parse(abs).root === abs) return 'a drive root';
    const t = normPath(abs);
    if (HOME_WORD.test(word) || t === normPath(os.homedir())) return 'your home directory';
    if (top && t !== top && within(top, t)) return 'above this repository';
    return null;
}
```

In `lib/guard.js`, `recursiveSearchReason`, right after `const t = normPath(abs);` add:

```js
            if (s.tool === 'find' && s.depth === null) {
                const disk = diskWalkOf(p, abs, top);
                if (disk) {
                    return 'fankeel: this find starts at ' + p + ', ' + disk + ', with no -maxdepth. -name and -path only filter '
                        + 'what it prints; it still walks every directory below (guard-20: an orphaned find / -name … ran 2 h 40 min '
                        + 'and held the machine). Use the Glob tool, git ls-files | grep <name>, node scripts/why.js, or the worktree '
                        + 'path you already know; or add -maxdepth <n>.';
                }
            }
```

In `lib/guard.js`, `recursiveSearchReason`, the walls line becomes:

```js
            const what = walledOf(t, top, s.tool === 'find' ? s.depth : null);
```

4. Run it and watch it pass:

```
node --test tests/guard-search-scope.test.js
```

Expected: every test passes, the four older ones included (`find . -name "*.js"` still runs; `find .claude/worktrees -name "*.md"` is still walled — its wall is `t` itself, not deeper).

5. Commit: `fix: guard refuses find from a disk root, ~ or above the repo without -maxdepth (guard-20)`.

## Task 2: verify-11 — the ban table and scripts/ban-check.js

**Files:**
- Modify: `scripts/ban-check.js` — new file, created by step 3 (the plan parser has no `Create:` entry, lib/plantasks.js:24; a new file goes under `Modify:`, lib/plantasks.js:397-399): reads the table, scans tracked code files, one line per hit
- Test: `tests/ban-check.test.js` — new file, created by step 1
- Modify: `.fankeel/suite.json` — adds the `bans` array, two rows; no `task` entry (see `## After the last task`)
- Read: `docs/90-agent/todo/verify-11.md` — 完成條件 :31-37, the hole :22, 不做 :29
- Read: `docs/90-agent/judgements/2026-11-25-slop-four-slogans.md` — §7 :324-354
- Read: `lib/suite.js` — `declared` :178-208, `verdictOf` :482-489, `runTaskEntry` :455-465
- Read: `scripts/suite.js` — `main`, `taskSetup` :480-495, `taskCheck` :575-620
- Read: `scripts/ledger.js` — `completeTier` :723-733, `taskCheckRefusal` :757-789
- Read: `lib/lenses.js` — `suppressionsFor` :246, `isCheckConfig` :240-242
- Read: `lib/registry.js` — `writeAtomic` :359, `update` :481, `replace` :503, the lock note :409-414
- Read: `tests/suite-task-cli.test.js` — the scratch-repository pattern this copies
- Read: `tests/ledger-task-check.test.js` — how `complete` is run and read
- Read: `tests/tmp.js` — `tmp(prefix)`

**Interfaces:**
- Consumes: `main(argv) → { text, ok, code? }` (scripts/suite.js); `suppressionsFor(diffText, { named }) → { block, list }` (lib/lenses.js); `tmp(prefix)` (tests/tmp.js).
- Produces: `node scripts/ban-check.js [--table <file>] [--root <dir>]` — stdout one line per hit, `<file>:<line>: <pattern> — <instead>`; exit 0 no hit, 1 any hit, 2 a bad table or argument (stderr, `ban-check: …`). Module: `main(argv) → { text, code }`, `readTable(root, file) → { rows } | { error }`, `scan(root, rows) → { file, line, row }[]`. The `bans` row shape: `{ pattern, allow?, instead, incident }`, `allow` exact paths or prefixes ending in `/`.

**Dispatch:** implementer, opus — architectural floor.

Steps:

1. Write the failing test.

In `tests/ban-check.test.js`, write:

```js
'use strict';
// verify-11 (docs/90-agent/todo/verify-11.md 完成條件 1, 2, 4, 5; judgement
// 2026-11-25-slop-four-slogans §7): scripts/ban-check.js reads the line-match
// ban table, `bans` in .fankeel/suite.json, and runs as a task-tier entry
// through scripts/suite.js --task, held by scripts/ledger.js complete. The
// table sits in a file lib/lenses.js already grades as check config, so a
// range that drops a row and does not name the file is blocked (verify-11.md:22).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ban-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;
delete process.env.FANKEEL_TASK_TIMEOUT_MS;

const REPO = path.resolve(__dirname, '..');
const BAN = path.join(REPO, 'scripts', 'ban-check.js');
const LEDGER = path.join(REPO, 'scripts', 'ledger.js');
const ban = require('../scripts/ban-check.js');
const suiteCli = require('../scripts/suite.js');
const { suppressionsFor } = require('../lib/lenses.js');

const ROWS = [
  { pattern: 'writeSession(', allow: ['lib/registry.js'], instead: 'registry.update or registry.replace', incident: 'scripts/task.js used it nine times' },
  { pattern: 'renameSync(', allow: ['lib/registry.js'], instead: 'registry.writeAtomic', incident: '8f74caabf' },
];
const RUN = 'node "' + BAN.replace(/\\/g, '/') + '"';
const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `scripts/b.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

// A scratch repository: the table and, with `tier`, the task entry in
// .fankeel/suite.json, the plan at docs/p.md, `files`, all committed. Only the
// paths written are staged, so the task-check record under the root stays out.
function repo(files, tier = true) {
  const dir = tmp('fankeel-ban-');
  const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  g('init', '-q', '-b', 'main');
  g('config', 'user.name', 't');
  g('config', 'user.email', 't@t');
  g('config', 'commit.gpgsign', 'false');
  const commit = (map, msg) => {
    for (const [f, body] of Object.entries(map)) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), body);
    }
    g('add', '--', ...Object.keys(map));
    g('commit', '-q', '--no-verify', '-m', msg);
    return g('rev-parse', 'HEAD');
  };
  const conf = Object.assign({ bans: ROWS }, tier ? { task: [{ dir: '.', run: RUN }] } : {});
  const base = commit({ ...files, '.fankeel/suite.json': JSON.stringify(conf, null, 2) + '\n', 'docs/p.md': PLAN }, 'base');
  return { dir, base, commit, g };
}

const LIB = 'fs.writeFileSync(t, x);\nfs.renameSync(t, f);\nfunction writeSession(r, i, d) {}\n';
const TWO = 'fs.renameSync(a, b);\nfs.renameSync(c, d);\n';

const suite = (r, ...more) => suiteCli.main([...more, '--plan', 'docs/p.md', '--root', r.dir]);
const check = (r, range) => suite(r, '--task', range, '--n', '1');
const complete = (r, range) => {
  try {
    return { out: execFileSync(process.execPath, [LEDGER, '--root', r.dir, '--plan', 'docs/p.md', '--range', range, 'complete', '1', 'x'], { cwd: r.dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

test('one line per hit with what to write instead; an allowed path and a non-code file are not hits', () => {
  const r = repo({ 'lib/registry.js': LIB, 'scripts/a.js': TWO, 'docs/n.md': 'fs.renameSync(a, b)\n' }, false);
  const got = ban.main(['--root', r.dir]);
  assert.equal(got.code, 1);
  assert.equal(got.text, 'scripts/a.js:1: renameSync( — registry.writeAtomic\nscripts/a.js:2: renameSync( — registry.writeAtomic');
  r.commit({ 'scripts/a.js': 'ok\n' }, 'clean');
  assert.deepEqual(ban.main(['--root', r.dir]), { text: '', code: 0 });
});

test('完成條件 4: a row with no instead or no incident is refused, exit 2, by the script itself', () => {
  const dir = tmp('fankeel-ban-table-');
  for (const drop of ['instead', 'incident']) {
    const row = Object.assign({}, ROWS[0]);
    delete row[drop];
    fs.writeFileSync(path.join(dir, 't.json'), JSON.stringify({ bans: [row] }));
    const got = ban.main(['--root', dir, '--table', 't.json']);
    assert.equal(got.code, 2, drop);
    assert.match(got.text, new RegExp('^ban-check: row 0 \\(writeSession\\(\\) has no ' + drop), drop);
  }
  const cli = (() => {
    try { execFileSync(process.execPath, [BAN, '--table', 't.json'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); return 0; } catch (e) { return e.status; }
  })();
  assert.equal(cli, 2);
});

test('完成條件 1: a planted registry.writeSession( in a scripts file is task-check: red, exit 1, and complete refuses the range', () => {
  const r = repo({ 'lib/registry.js': LIB, 'scripts/a.js': TWO });
  const base = suite(r, '--task-baseline');
  assert.equal(base.ok, true, base.text);
  assert.match(base.text, /^baseline \.: .+ — exit 1, 2 lines, \d+ ms\n/);
  const sha = r.commit({ 'scripts/b.js': 'registry.writeSession(root, id, data);\n' }, 'plant');
  const range = r.base + '..' + sha;
  const got = check(r, range);
  assert.equal(got.ok, false);
  assert.equal(got.code, undefined, 'a red check exits 1, not the usage 2');
  assert.match(got.text, /^grew \.: .+ — exit 1, 3 lines \(base 2\)\ntask-check: red\n/);
  assert.match(got.text, /scripts\/b\.js:1: writeSession\( — registry\.update or registry\.replace/);
  const done = complete(r, range);
  assert.equal(done.code, 1, done.out);
  assert.match(done.out, /task check: red at [0-9a-f]{8}/);
});

test('完成條件 2: the row red from the start passes one fewer and blocks one more', () => {
  const r = repo({ 'lib/registry.js': LIB, 'scripts/a.js': TWO });
  suite(r, '--task-baseline');
  const fewer = r.commit({ 'scripts/a.js': 'fs.renameSync(a, b);\n' }, 'fewer');
  const one = check(r, r.base + '..' + fewer);
  assert.equal(one.ok, true, one.text);
  assert.match(one.text, /^fewer \.: .+ — exit 1, 1 lines \(base 2\)\ntask-check: pass$/);
  const more = r.commit({ 'scripts/b.js': 'fs.renameSync(e, f);\n' }, 'more');
  const two = check(r, fewer + '..' + more);
  assert.equal(two.ok, false);
  assert.match(two.text, /^grew \.: .+ — exit 1, 2 lines \(base 1\)\ntask-check: red\n/);
});

test('verify-11.md:22: a diff that drops a row is a config block unless the task names .fankeel/suite.json', () => {
  const r = repo({ 'lib/registry.js': LIB }, false);
  const sha = r.commit({ '.fankeel/suite.json': JSON.stringify({ bans: ROWS.slice(1) }, null, 2) + '\n' }, 'drop a row');
  const diff = r.g('-c', 'core.quotepath=false', 'diff', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', r.base + '..' + sha);
  assert.deepEqual(suppressionsFor(diff, { named: ['scripts/b.js'] }).block.map((h) => [h.file, h.kind]), [['.fankeel/suite.json', 'config']]);
  assert.deepEqual(suppressionsFor(diff, { named: ['.fankeel/suite.json'] }).block, []);
});

test('完成條件 5: the real table on fankeel names no writeSession( and no allowed path, in under 5 seconds', () => {
  const started = Date.now();
  const got = ban.main(['--root', REPO]);
  const ms = Date.now() - started;
  assert.ok(ms < 5000, ms + ' ms');
  const lines = got.text ? got.text.split('\n') : [];
  assert.ok(lines.length >= 1, 'renameSync( is red from the start');
  for (const l of lines) {
    assert.match(l, /^[^:]+:\d+: renameSync\( — /, l);
    assert.doesNotMatch(l, /^(?:lib\/registry\.js|tests\/)/, l);
  }
  const rows = ban.readTable(REPO, null).rows;
  assert.deepEqual(rows.map((x) => x.pattern), ['writeSession(', 'renameSync(']);
});
```

2. Run it and watch it fail:

```
node --test tests/ban-check.test.js
```

Expected: `Cannot find module '../scripts/ban-check.js'`.

3. Write the implementation.

In `scripts/ban-check.js`, write:

```js
#!/usr/bin/env node
'use strict';
// verify-11 (judgement docs/90-agent/judgements/2026-11-25-slop-four-slogans.md
// §7): a correction about how code is written becomes a row of a table, not
// another sentence of rules. Each row is a literal text matched line by line,
// the paths it is allowed in, what to write instead, and what happened that
// put it there. Zero dependencies, so any project can run it as a task-tier
// entry ({ dir, run }, lib/suite.js) — a hit exits 1, and the tier judges a
// table red from the start by its line count, so one line per hit and no other.
//
//   node scripts/ban-check.js [--table <file>] [--root <dir>]
//
// The table is `bans` in <root>/.fankeel/suite.json — a file lib/lenses.js
// grades as check config, so a range that drops a row without naming the file
// is blocked — or --table <file>, holding { bans: [...] } or a bare array.
// A row: { "pattern": "writeSession(", "allow": ["lib/registry.js", "tests/"],
// "instead": "...", "incident": "..." }; `allow` is exact paths or prefixes
// ending in `/`. Scanned: the tracked files (git ls-files) with a code
// extension. Exit 0 no hit, 1 any hit, 2 the table or an argument is wrong.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const CODE = /\.(?:[cm]?js|jsx|tsx?|py)$/;
const FIELDS = ['pattern', 'instead', 'incident'];

// { rows } or { error }: a row with no instead or no incident is refused
// (verify-11 完成條件 4) — a ban with no reason is a rule nobody can weigh.
function readTable(root, file) {
    const at = file ? path.resolve(root, file) : path.join(root, '.fankeel', 'suite.json');
    let raw;
    try {
        raw = JSON.parse(fs.readFileSync(at, 'utf8'));
    } catch (e) {
        return { error: (e.code === 'ENOENT' ? 'no table at ' : 'the table does not parse: ') + at };
    }
    const rows = Array.isArray(raw) ? raw : raw && raw.bans;
    if (!Array.isArray(rows)) return { error: at + ' has no bans array' };
    const errors = [];
    rows.forEach((r, i) => {
        const name = r && typeof r.pattern === 'string' && r.pattern ? r.pattern : '#' + i;
        for (const f of FIELDS) {
            if (!r || typeof r[f] !== 'string' || !r[f].trim()) {
                errors.push('row ' + i + ' (' + name + ') has no ' + f + ' — every row says what to write instead and what happened');
            }
        }
        if (r && r.allow !== undefined && (!Array.isArray(r.allow) || r.allow.some((a) => typeof a !== 'string' || !a))) {
            errors.push('row ' + i + ' (' + name + '): allow is a list of paths');
        }
    });
    if (errors.length) return { error: errors.join('\n') };
    return {
        rows: rows.map((r) => ({
            pattern: r.pattern,
            allow: (r.allow || []).map((a) => a.replace(/\\/g, '/').replace(/^\.\//, '')),
            instead: r.instead.trim(),
            incident: r.incident.trim(),
        })),
    };
}

const allowed = (file, allow) => allow.some((a) => (a.endsWith('/') ? file.startsWith(a) : file === a));

function tracked(root) {
    const out = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files', '-z'], {
        cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.split('\0').filter((f) => f && CODE.test(f));
}

// Every hit, file by file in git's order and line by line: { file, line, row }.
function scan(root, rows) {
    const hits = [];
    for (const file of tracked(root)) {
        const live = rows.filter((r) => !allowed(file, r.allow));
        if (!live.length) continue;
        let text;
        try {
            text = fs.readFileSync(path.join(root, file), 'utf8');
        } catch (e) {
            continue; // tracked but deleted in the working tree: nothing to read
        }
        if (!live.some((r) => text.includes(r.pattern))) continue;
        text.split(/\r?\n/).forEach((line, i) => {
            for (const r of live) if (line.includes(r.pattern)) hits.push({ file, line: i + 1, row: r });
        });
    }
    return hits;
}

function main(argv) {
    const opts = { table: null, root: process.cwd() };
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--table' && argv[i + 1]) opts.table = argv[++i];
        else if (argv[i] === '--root' && argv[i + 1]) opts.root = path.resolve(argv[++i]);
        else return { text: 'ban-check: unknown argument ' + argv[i] + ' — usage: ban-check.js [--table <file>] [--root <dir>]', code: 2 };
    }
    const t = readTable(opts.root, opts.table);
    if (t.error) return { text: t.error.split('\n').map((l) => 'ban-check: ' + l).join('\n'), code: 2 };
    let hits;
    try {
        hits = scan(opts.root, t.rows);
    } catch (e) {
        return { text: 'ban-check: git ls-files failed in ' + opts.root, code: 2 };
    }
    return { text: hits.map((h) => h.file + ':' + h.line + ': ' + h.row.pattern + ' — ' + h.row.instead).join('\n'), code: hits.length ? 1 : 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    if (r.text) (r.code === 2 ? process.stderr : process.stdout).write(r.text + '\n');
    process.exitCode = r.code;
}

module.exports = { main, readTable, scan };
```

In `.fankeel/suite.json`, the whole file becomes (nightly and docs unchanged, `bans` added, no `task` yet):

```json
{
  "nightly": [
    { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/nightly/drift-check.js tests/nightly/ab-build-verify-run.js" }
  ],
  "docs": [
    { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/sources-doc.test.js" }
  ],
  "bans": [
    {
      "pattern": "writeSession(",
      "allow": ["lib/registry.js", "lib/migrate-pack.js", "tests/"],
      "instead": "registry.update(root, id, change) or registry.replace(root, id, data), which take the session lock (lib/registry.js:481, :503)",
      "incident": "scripts/task.js wrote session records through writeSession nine times, outside the advisory lock (lib/registry.js:409-414)"
    },
    {
      "pattern": "renameSync(",
      "allow": ["lib/registry.js", "tests/"],
      "instead": "registry.writeAtomic(file, contents) (lib/registry.js:359), which retries EPERM and EBUSY and removes its temp file",
      "incident": "8f74caabf folded five hand-rolled atomic writes into registry.writeAtomic; 11 more in 9 files are held to no more"
    }
  ]
}
```

4. Run it and watch it pass:

```
node --test tests/ban-check.test.js
node scripts/ban-check.js
```

Expected: every test passes; the bare run prints 11 `renameSync(` lines (hooks/inject.js, lib/gatereport.js, lib/phone.js, lib/suitelock.js ×2, lib/taskcard.js, scripts/commit.js, scripts/compact-window.js, scripts/migrate.js, scripts/tune.js ×2 at aceb1ea65), no `writeSession(` line, exit 1.

5. Commit: `feat: ban-check.js and the bans table in .fankeel/suite.json (verify-11)`.

## After the last task

Not a task: no task's range can carry it (Risks, first line). It is a post-build step the build ledger carries (Coverage, verify-11 row); verify-11 stays open until it lands. Once every group of docs/90-agent/plans/2026-11-25-todo-patrol-index.md is complete, the session holding build adds the tier entry to `.fankeel/suite.json` — the key `"task"` beside `"docs"`, holding exactly the one entry — in a commit of its own:

```
"task": [
  { "dir": ".", "run": "node scripts/ban-check.js" }
]
```

then checks it:

```
node scripts/suite.js --task-baseline --plan docs/90-agent/plans/2026-11-25-todo-patrol-h-guard.md
```

Expected: `baseline .: node scripts/ban-check.js — exit 1, 11 lines, <n> ms` (the count is whatever `renameSync(` lines the other groups left; `writeSession(` lines are 0), and `task-check baseline: 1 entries at <sha>`. From the next plan on, build's `--task-baseline` records it and every task gets a verdict (verify-11 完成條件 3).

## Coverage

| promise | task |
|---|---|
| guard-20: lib/guard.js:1223 blocks `find` from `/`, a drive root or `~` without `-maxdepth`; `find . -name x` stays allowed. | Task 1 |
| verify-11: .fankeel/suite.json gets a `task` tier running a line-match scan that bans `writeSession(` and `renameSync(` outside their owners. | Task 2 (script, table, task-check proof on a scratch repository). The real `task` entry is a post-build step, `## After the last task`: the build ledger carries it as an open item once every group of the index is complete, and verify-11 stays open until that commit lands. |
| Every other row: the test its line names in the plan, failing before its change. | Task 1 (tests/guard-search-scope.test.js), Task 2 (tests/ban-check.test.js) |
| guard-20.md 完成條件: `find / -name x`, `find / -path '*a*' -name b`, `find /c -name x` refused by `recursiveSearchReason`, `find . -name x` and `find / -maxdepth 2 -name x` run | Task 1 |
| guard-20.md 完成條件: the next `/fankeel-stall` snapshot has no orphan starting `find /` | struck — observed after land, not testable in a task; carried in the notes file |
| guard-20.md 要做: agent files say no find from a root; main-thread Bash too | struck — agents/*.md and hooks/guard.js belong to other groups or none; carried in the notes file |
| verify-11.md 完成條件 1, 2, 4, 5 | Task 2 |
| verify-11.md 完成條件 3 (ten build records carry a verdict) and 6 (30-day review) | struck — observed after land; carried in the notes file |
| verify-11.md 要做 3: retro may propose a table row | struck — agents/fankeel-retro.md is group G's; carried in the notes file |
| verify-11.md 要做 4: editing the table counts as editing check config | Task 2 (table placed in `.fankeel/suite.json`, which `isCheckConfig` already grades; test 5) |
