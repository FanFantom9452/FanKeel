---
status: design-intent
last_verified: 2026-11-16
---

# 過期的 git 鎖：commit.js 自己清 Implementation Plan

**Goal:** While a handover is in force and no git process is running, `scripts/commit.js` removes a stale 0-byte `index.lock`, says so in one line and retries the add or commit once — in this checkout and in a `worktree <path>` block alike; `commit.js --unlock` makes the same decision for git commands commit.js did not run.
**Architecture:** The existing stale test (0 bytes, older than `STALE_LOCK_MS`) moves into `staleLockAt`; `unlockStale` adds the two new conditions — `awayInForce` on the session record and an injected `running()` process query (`gitRunning`, tasklist or pgrep, "cannot tell" counts as running) — and is the one function the commit path, the worktree path and `--unlock` call. `main(argv, cwd, opts)` takes `opts.sessionId`, `opts.gitRunning` and `opts.now` so tests never touch the real process list or environment session.
**Tech Stack:** Node >=22.13, `node:child_process` `spawnSync`, `node --test`; no dependencies.
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)
**Planned at:** f0d5061e9

Index: [2026-11-16-away-stuck-index.md](2026-11-16-away-stuck-index.md), group E. Produces `commit.js --unlock` exactly as its `## 共用介面` row says.

Line numbers cited for `scripts/commit.js` are its original numbering at f0d5061e9. Task 1 grows the file, so every edit step in Task 2 is anchored by function name and the exact text it replaces, never by line number.

## Global Constraints

- `package.json` `engines.node` is `>=22.13`; `package.json` has no `dependencies` — none may be added (CONTRIBUTING.md `## Issue first`, Maintenance: "no new dependency").
- `lib/` never requires `scripts/` or `hooks/` — only the other direction (CONTRIBUTING.md, Core logic row). `scripts/commit.js` requiring `lib/guard.js` and `lib/registry.js` is that direction.
- Tests run with `node --test` (`package.json` `scripts.test`); a test that spawns git is tagged `@slow` in its name, as every test in `tests/commit-lock.test.js` already is (`test:fast` skips `@slow`).
- Every exported name needs an importer (CONTRIBUTING.md, Tests row) — the new exports `gitRunning` and `unlockStale` are imported by `tests/commit-lock.test.js`.
- `'use strict'`, 4-space indentation, as `scripts/commit.js` is written.
- `tests/commit.test.js:155-157` asserts `commit.main([]).code === 2` and text matching `/^commit\.js: usage: /` — the usage line may grow but must keep that prefix and code.
- The hint `staleLockHint` prints keeps everything up to its last clause; only the ending changes, from `— commit.js never deletes it` to `— commit.js removes it itself only during a handover with no git running` (the index's `commit.js --unlock` row). `staleLockHint(git, dir, text, now)` keeps its signature and itself never deletes (`tests/commit-lock.test.js:45-52`).
- `commit.js --unlock` exits 0 inside a git repository whatever it found, 1 outside one (the index's `commit.js --unlock` row).
- Tests never run the real `tasklist`/`pgrep` (design 完成條件): the process query is a parameter.

## Risks

- The spec's own unverified point (design `## 沒驗過`): an editor's git integration starts git briefly and exits, and "no git process now" was never measured as safe — a git could take the lock between the process query and the unlink — Task 1 — `unlockStale` stats the lock a second time right before `unlinkSync` and keeps it when its size or mtime moved; `gitRunning` returns `true` on any doubt, so the failure mode is the old hint, not a deletion. The window between the second stat and the unlink is not closed; nothing on Windows closes it cheaply.
- Claude Code itself, a statusline or an editor may poll git often enough that `tasklist` shows `git.exe` most of the time, so removal could rarely fire in practice — Task 1 — not measured; the hint path is unchanged, so this costs effectiveness, not safety.
- How commit.js learns the session: there is no `--session` flag. `scripts/commit.js:327` uses `envSession(profile.configDirOf(), process.env)` (`lib/live.js:190-198`: `CLAUDE_CODE_SESSION_ID` plus a live `CLAUDE_PID`). A shell without those reads as "not away" and only hints — Task 1 — `sessionOf(opts)` takes `opts.sessionId` first so tests pin it; the CLI shape stays `node scripts/commit.js --unlock` as the index specifies.
- `tasklist` prints its no-match line in the system language and OEM code page — Task 1 — only the ASCII image name `git.exe` is matched, never the "no tasks" sentence; a test feeds a Chinese no-match line.
- A removal followed by a failure that has nothing to do with the lock (nothing to commit, a hook refusing the commit) used to be silent about the removal — Task 2 — `removedLine` is set the moment the lock goes and `fail` appends it to every failure of that block, so the removal is said whatever happens next.
- `worktree <path>` blocks (`landWorktree`, `scripts/commit.js:153-213`) run their own add (`:167`) and commit (`:171`) in the worktree, whose index lock is a different file (`git rev-parse --git-path index.lock` there) — Task 2 — `landWorktree` takes the same `lockRetry` as a parameter and passes its own `here` runner and worktree directory. Today that path gives not even the hint; after Task 2 it gets the hint or the removal like the checkout path. Its cherry-pick (`:178`) gets no retry: the design asks for "這次的 add／commit", and `--unlock` is the route for a cherry-pick stuck on a lock.
- `docs/90-agent/reference/collisions.md:365` says "`commit.js` never deletes it", which Task 1 makes false — Task 1 — step 5 replaces that one sentence; no test asserts it (`tests/init-docs.test.js:24-25` matches other sentences of the page). The same bullet's "does not wait or retry" stays: it is about a lock a live git holds, which is never removed.

## Task 1: `gitRunning`, `unlockStale` and `commit.js --unlock`

**Files:**
- Modify: `scripts/commit.js` — split `staleLockHint` (`:224-240` at f0d5061e9) into `staleLockAt` + `lockHintText` (new hint ending); add `gitRunning`, `unlockStale`, `sessionOf`, `awayFor`, `unlockMain`; `main(argv, cwd, opts = {})` routes `--unlock` and reads the session through `sessionOf`; exports grow by `gitRunning`, `unlockStale`
- Read: `lib/guard.js` — `awayInForce(data)` at `:931-934`, exported at `:1001`; unchanged
- Read: `lib/registry.js` — `readSession(projectRoot, sessionId)` at `:209`, `writeSession(projectRoot, sessionId, data)` at `:362` (tests), `SESSION_ID` at `:69`; unchanged
- Read: `lib/live.js` — `envSession(configDir, env)` at `:190`; unchanged
- Read: `lib/tracked.js` — `repoRoot(dir)` (tests write the session record under it)
- Read: `tests/tmp.js` — the temp-dir helper the test file already uses; its directories sit under `os.tmpdir()`, outside any repository
- Modify: `docs/90-agent/reference/collisions.md` — the last sentence of the `.git/index.lock` bullet (`:365`)
- Read: `tests/init-docs.test.js` — asserts other sentences of collisions.md (`:24-25`); unchanged
- Test: `tests/commit-lock.test.js`

**Interfaces:**
- Consumes: `awayInForce(data) → boolean` (`lib/guard.js`, existing); `registry.readSession(projectRoot, sessionId) → object | null` and `registry.writeSession(projectRoot, sessionId, data) → boolean` (existing)
- Produces: `gitRunning(spawn = spawnSync, platform = process.platform) → boolean` — `true` when a git process runs or the query fails; `unlockStale(git, dir, { away = false, running = gitRunning, now = Date.now() } = {}) → { removed: boolean, text: string | null }`; `awayFor(home, sessionId) → boolean` (file-local, used by Task 2); `sessionOf(opts) → string | null` (file-local, used by Task 2); `main(argv, cwd, opts = {})` with `opts.sessionId` (string | null; `undefined` means the environment's), `opts.gitRunning` (`() => boolean`), `opts.now` (ms); the hint now ends `— commit.js removes it itself only during a handover with no git running`; CLI `node scripts/commit.js --unlock` — prints `commit.js: removed stale <path> (0 bytes, <N> min, no git running)`, or the hint, or `commit.js: no stale index.lock`; exit 0 inside a git repository, 1 outside one

**Dispatch:** implementer, opus — the floor for this class; the delete-or-hint decision and its race with a live git have to be reasoned about.

1. Write the failing tests. In `tests/commit-lock.test.js`, the header comment (the two lines after `'use strict';`) becomes:

   ```js
   // commit-5: a 0-byte .git/index.lock older than a few minutes, named by git's own failure, gets
   // the one PowerShell line that removes it. Only while a handover is in force and the injected
   // process query says no git is running does commit.js remove it itself (away-stuck design §4).
   ```

   In `tests/commit-lock.test.js`, in the first test (`staleLockHint prints the Remove-Item line ...`), below `assert.ok(hint.includes("Remove-Item -Force '" + lock + "'"), hint);` add:

   ```js
       assert.ok(hint.endsWith('— commit.js removes it itself only during a handover with no git running'), hint);
   ```

   In `tests/commit-lock.test.js`, below the `runner` constant, add:

   ```js
   const registry = require('../lib/registry.js');
   const { repoRoot } = require('../lib/tracked.js');
   const SID = '0123abcd-0000-4000-8000-00000000e10c';
   const SIX_MIN = 6 * 60 * 1000;
   const HINT_END = '— commit.js removes it itself only during a handover with no git running';

   // A session record under the repository with a handover in force (lib/guard.js awayInForce).
   function handedOver(dir) {
       const ok = registry.writeSession(repoRoot(dir), SID, {
           active: true,
           handoverAt: new Date().toISOString(),
           preanswer: { answers: {}, stops: [], at: Date.now(), rules: null },
       });
       assert.equal(ok, true);
   }

   test('gitRunning reads tasklist or pgrep, and says yes whenever it cannot look', () => {
       const fake = (out) => () => out;
       assert.equal(commit.gitRunning(fake({ status: 0, stdout: 'git.exe                      4812 Console    1     12,345 K\r\n' }), 'win32'), true);
       assert.equal(commit.gitRunning(fake({ status: 0, stdout: 'INFO: No tasks are running which match the specified criteria.\r\n' }), 'win32'), false);
       assert.equal(commit.gitRunning(fake({ status: 0, stdout: '資訊: 沒有執行中的工作符合指定的準則。\r\n' }), 'win32'), false);
       assert.equal(commit.gitRunning(fake({ status: 1, stdout: '' }), 'win32'), true);
       assert.equal(commit.gitRunning(fake({ status: null, error: new Error('ENOENT') }), 'win32'), true);
       assert.equal(commit.gitRunning(() => { throw new Error('boom'); }, 'linux'), true);
       assert.equal(commit.gitRunning(fake(null), 'linux'), true);
       assert.equal(commit.gitRunning(fake({ status: 0, stdout: '4812\n' }), 'linux'), true);
       assert.equal(commit.gitRunning(fake({ status: 1, stdout: '' }), 'linux'), false);
       assert.equal(commit.gitRunning(fake({ status: 2, stdout: '' }), 'linux'), true);
       const seen = [];
       commit.gitRunning((cmd, args) => { seen.push([cmd].concat(args).join(' ')); return { status: 1 }; }, 'darwin');
       commit.gitRunning((cmd, args) => { seen.push([cmd].concat(args).join(' ')); return { status: 0, stdout: '' }; }, 'win32');
       assert.deepEqual(seen, ['pgrep -x git', 'tasklist /FI IMAGENAME eq git.exe /NH']);
   });

   test('unlockStale removes an old empty lock only when away and no git runs @slow', () => {
       const dir = repo();
       let lock = lockOf(dir, SIX_MIN);
       const kept = commit.unlockStale(runner(dir), dir, { away: true, running: () => true });
       assert.equal(kept.removed, false);
       assert.ok(kept.text.includes("Remove-Item -Force '" + lock + "'"), kept.text);
       assert.ok(kept.text.endsWith(HINT_END), kept.text);
       assert.ok(fs.existsSync(lock), 'a running git keeps the lock');
       const here = commit.unlockStale(runner(dir), dir, { away: false, running: () => false });
       assert.equal(here.removed, false);
       assert.match(here.text, /index\.lock is 0 bytes and 6 min old/);
       assert.ok(fs.existsSync(lock), 'a user who is here deletes it themselves');
       const gone = commit.unlockStale(runner(dir), dir, { away: true, running: () => false });
       assert.equal(gone.removed, true);
       assert.equal(gone.text, 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
       assert.ok(!fs.existsSync(lock));
       assert.deepEqual(commit.unlockStale(runner(dir), dir, { away: true, running: () => false }), { removed: false, text: null });
       lock = lockOf(dir, 10 * 1000);
       assert.deepEqual(commit.unlockStale(runner(dir), dir, { away: true, running: () => false }), { removed: false, text: null });
       assert.ok(fs.existsSync(lock), 'a young lock is nobody\'s to remove');
   });

   test('commit.js --unlock removes the lock during a handover and only hints otherwise, exit 0 in a repo and 1 outside @slow', () => {
       const dir = repo();
       const lock = lockOf(dir, SIX_MIN);
       const here = commit.main(['--unlock'], dir, { sessionId: null, gitRunning: () => false });
       assert.equal(here.code, undefined);
       assert.ok(here.text.includes("Remove-Item -Force '" + lock + "'"), here.text);
       assert.ok(here.text.endsWith(HINT_END), here.text);
       assert.ok(fs.existsSync(lock));
       handedOver(dir);
       const busy = commit.main(['--unlock'], dir, { sessionId: SID, gitRunning: () => true });
       assert.equal(busy.code, undefined);
       assert.ok(fs.existsSync(lock), 'a running git keeps it even during a handover');
       const away = commit.main(['--unlock'], dir, { sessionId: SID, gitRunning: () => false });
       assert.equal(away.code, undefined);
       assert.equal(away.text, 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
       assert.ok(!fs.existsSync(lock));
       assert.deepEqual(commit.main(['--unlock'], dir, { sessionId: SID, gitRunning: () => false }), { text: 'commit.js: no stale index.lock' });
       const outside = commit.main(['--unlock'], tmp('fankeel-commit-lock-out-'), { sessionId: null, gitRunning: () => false });
       assert.equal(outside.code, 1);
       assert.match(outside.text, /^commit\.js: not inside a git repository/);
   });
   ```

2. Run them and watch them fail:

   ```
   node --test tests/commit-lock.test.js
   ```

   Expected: the three new tests fail (`commit.gitRunning is not a function`, `commit.unlockStale is not a function`, and `--unlock` reading as a commit file it cannot read), and the first existing test fails on the new `endsWith` assertion (the hint still ends `commit.js never deletes it`); the other two existing tests pass.

3. Write the implementation. In `scripts/commit.js`, below `const { envSession } = require('../lib/live.js');`, add:

   ```js
   const { awayInForce } = require('../lib/guard.js');
   ```

   In `scripts/commit.js`, replace the whole commit-5 block — from the comment line `// commit-5: a 0-byte .git/index.lock left behind (no git running, nothing to finish) stops every` through the closing `}` of `function staleLockHint` (`:224-240` at f0d5061e9) — with:

   ```js
   // commit-5: a 0-byte .git/index.lock left behind (no git running, nothing to finish) stops every
   // add and commit, and the controller's guard will not let it delete the file. A lock that is empty
   // and older than STALE_LOCK_MS is stale. While a handover is in force (lib/guard.js awayInForce)
   // and no git process is running (gitRunning), unlockStale removes it and says so in one line;
   // otherwise the PowerShell line that removes it is said, and the user runs it. Both conditions,
   // because a live git on another worktree or an editor's git integration can hold a young lock and
   // Windows cannot tell cheaply — commit 4e9d85d80 answered "never"; the process list is the half
   // it lacked (docs/90-agent/plans/2026-11-16-away-stuck-design.md §4).
   const STALE_LOCK_MS = 5 * 60 * 1000;

   // The stale lock git would take in `dir`, as { lock, minutes, mtimeMs }, or null.
   function staleLockAt(git, dir, now) {
       const where = git(['rev-parse', '--git-path', 'index.lock']);
       if (where.status !== 0) return null;
       const lock = path.resolve(dir, where.stdout.trim());
       let stat;
       try { stat = fs.statSync(lock); } catch (e) { return null; }
       if (stat.size !== 0 || now - stat.mtimeMs < STALE_LOCK_MS) return null;
       return { lock, minutes: Math.floor((now - stat.mtimeMs) / 60000), mtimeMs: stat.mtimeMs };
   }

   function lockHintText(found) {
       return 'commit.js: ' + found.lock + ' is 0 bytes and ' + found.minutes + ' min old; if no git is running, remove it yourself (PowerShell): Remove-Item -Force \'' + found.lock.replace(/'/g, "''") + '\' — commit.js removes it itself only during a handover with no git running';
   }

   // The hint alone, for a failure whose text names index.lock. It never deletes.
   function staleLockHint(git, dir, text, now = Date.now()) {
       if (!/index\.lock/.test(text || '')) return null;
       const found = staleLockAt(git, dir, now);
       return found ? lockHintText(found) : null;
   }

   // True when a git process is running now, or when that cannot be told: the process list is the
   // only evidence that a stale lock is nobody's live one. `spawn` has spawnSync's shape; tests pass
   // their own and never run the real tasklist or pgrep.
   function gitRunning(spawn = spawnSync, platform = process.platform) {
       let r;
       try {
           r = platform === 'win32'
               ? spawn('tasklist', ['/FI', 'IMAGENAME eq git.exe', '/NH'], { windowsHide: true, encoding: 'utf8' })
               : spawn('pgrep', ['-x', 'git'], { encoding: 'utf8' });
       } catch (e) {
           return true;
       }
       if (!r || r.error) return true;
       // tasklist exits 0 with or without a match and words the no-match line in the system's
       // language and code page; only the image name is ASCII, so only that is read.
       if (platform === 'win32') return r.status !== 0 || /\bgit\.exe\b/i.test(String(r.stdout || ''));
       // pgrep: 0 matched, 1 matched nothing, anything else could not look.
       return r.status !== 1;
   }

   // One stale-lock decision for `dir`: { removed: false, text: null } with no stale lock;
   // { removed: true, text: <the removed line> } when `away` holds and `running()` says no git runs;
   // otherwise { removed: false, text: <the hint> }.
   function unlockStale(git, dir, { away = false, running = gitRunning, now = Date.now() } = {}) {
       const found = staleLockAt(git, dir, now);
       if (!found) return { removed: false, text: null };
       const hint = { removed: false, text: lockHintText(found) };
       if (!away || running()) return hint;
       // Looked at again just before the unlink: a git that took the lock since has written it or touched it.
       let again;
       try { again = fs.statSync(found.lock); } catch (e) { return { removed: false, text: null }; }
       if (again.size !== 0 || again.mtimeMs !== found.mtimeMs) return hint;
       try { fs.unlinkSync(found.lock); } catch (e) { return hint; }
       return { removed: true, text: 'commit.js: removed stale ' + found.lock + ' (0 bytes, ' + found.minutes + ' min, no git running)' };
   }

   // The session this run is for: opts.sessionId when a caller (a test) passes one, else the
   // environment's own (lib/live.js envSession). commit.js takes no --session flag.
   function sessionOf(opts) {
       return opts && opts.sessionId !== undefined ? opts.sessionId : envSession(profile.configDirOf(), process.env);
   }

   // design §4: only a handover may remove a stale lock; a user who is here gets the hint.
   function awayFor(home, sessionId) {
       const entry = sessionId ? registry.readSession(home, sessionId) : null;
       return Boolean(entry && entry.active === true && awayInForce(entry));
   }

   // --unlock: the same decision a failed add or commit gets, for a git command commit.js did not
   // run (a cherry-pick, a rebase). Exit 0 inside a repository whatever it found, 1 outside one.
   function unlockMain(cwd, opts) {
       const home = repoRoot(cwd);
       if (!home) return { text: 'commit.js: not inside a git repository — run --unlock from the repository whose index.lock is stuck', code: 1 };
       const git = (args) => spawnSync('git', args, { windowsHide: true, cwd: home, encoding: 'utf8' });
       const u = unlockStale(git, home, { away: awayFor(home, sessionOf(opts)), running: opts.gitRunning, now: opts.now });
       return { text: u.text || 'commit.js: no stale index.lock' };
   }
   ```

   In `scripts/commit.js`, replace the first two lines of `main`:

   ```js
   function main(argv, cwd) {
       if (argv.length !== 1) return { text: 'commit.js: usage: commit.js <commit file>', code: 2 };
   ```

   with, in `scripts/commit.js`:

   ```js
   function main(argv, cwd, opts = {}) {
       if (argv.length === 1 && argv[0] === '--unlock') return unlockMain(cwd, opts);
       if (argv.length !== 1) return { text: 'commit.js: usage: commit.js <commit file> | commit.js --unlock', code: 2 };
   ```

   In `scripts/commit.js`, inside `main`, replace the line

   ```js
       const sessionId = envSession(profile.configDirOf(), process.env);
   ```

   with, in `scripts/commit.js`:

   ```js
       const sessionId = sessionOf(opts);
   ```

   In `scripts/commit.js`, replace the `module.exports = { main, taskTrailers, foldRenames, formatMiss, stagedGone, stagedModes, staleLockHint };` line with:

   ```js
   module.exports = { main, taskTrailers, foldRenames, formatMiss, stagedGone, stagedModes, staleLockHint, gitRunning, unlockStale };
   ```

4. Run them and watch them pass:

   ```
   node --test tests/commit-lock.test.js
   ```

   Expected: six tests pass. Then `node --test tests/commit.test.js` stays green (usage prefix and code 2 unchanged).

5. Correct the reference page. In `docs/90-agent/reference/collisions.md`, in the `.git/index.lock` bullet (`:365`), replace the sentence

   ```
   A lock left behind by a git that crashed blocks every commit the same way until someone deletes it; `commit.js` never deletes it.
   ```

   with:

   ```
   A lock left behind by a git that crashed blocks every commit the same way until someone deletes it; `commit.js` removes it itself only while a handover is in force, the lock is 0 bytes and older than 5 minutes, and no git process is running, and otherwise only prints the hint with the PowerShell line that removes it.
   ```

   Then `node --test tests/init-docs.test.js` stays green.

6. Commit `scripts/commit.js`, `tests/commit-lock.test.js` and `docs/90-agent/reference/collisions.md`: `feat: commit.js --unlock removes a stale index.lock during a handover`.

## Task 2: Retry the add or commit once after the lock is removed, here and in a `worktree <path>` block

**Files:**
- Modify: `scripts/commit.js` — in `main`, compute `away` once beside `entry` (the session block, `:327-332` at f0d5061e9); in the block loop, declare `removedLine` before `fail` and have `fail` append it; replace `lockNote` (`:342-345` at f0d5061e9) and its two uses (the `git add failed` and `git commit failed` lines) with a one-retry `lockRetry` around `unlockStale`; the removed line goes out after the block's range on success. `landWorktree(top, block, run, oneLine)` (`:153-213` at f0d5061e9) takes a fifth parameter `lockRetry` and wraps its add (`:167`) and commit (`:171`) in it with its own `here` runner and worktree directory; the worktree branch of `main`'s block loop passes `lockRetry`, pushes `removedLine` after the range and adds it to the `conflict` return
- Read: `lib/guard.js` — `awayInForce` (`:931`); unchanged
- Read: `lib/registry.js` — `readSession` (`:209`), `writeSession` (`:362`); unchanged
- Read: `lib/tracked.js` — `repoRoot`
- Read: `tests/commit-worktree.test.js` — `worktreeRepo` (`:74-87`) shows the worktree setup the new tests follow; unchanged
- Test: `tests/commit-lock.test.js`

**Interfaces:**
- Consumes: `unlockStale`, `staleLockHint`, `sessionOf`, `awayFor` from Task 1 (same file); the test helpers `handedOver`, `SID`, `SIX_MIN`, `HINT_END`, `lockOf`, `repo`, `request`, `git` already in `tests/commit-lock.test.js`
- Produces: `commit.js <commit file>` during a handover with no git running: on an add or commit that failed naming `index.lock` — in this checkout or in a `worktree <path>` block's own worktree — the stale lock is removed, the step runs once more, and the output is the range line followed by `commit.js: removed stale <path> (0 bytes, <N> min, no git running)`; when any later step of that block fails, the removed line follows the failure line; otherwise a worktree block's add or commit failure now ends with the hint, as the checkout path's does, and every other output is as today. File-local: `lockRetry(r, again, g = git, dir = topDir) → { r, note }` inside `main`; `landWorktree(top, block, run, oneLine, lockRetry = (r) => ({ r, note: '' }))`

**Dispatch:** implementer, opus — the floor for this class; the retry sits inside the block loop whose ranges the reviewers are pinned to, and a worktree's lock is a different file from the checkout's, so the wrong runner would look at the wrong lock.

1. Write the failing tests. In `tests/commit-lock.test.js`, at the end of the file, add:

   ```js
   test('during a handover with no git running, a commit blocked by a stale lock removes it, retries and lands @slow', () => {
       const dir = repo();
       const lock = lockOf(dir, SIX_MIN);
       handedOver(dir);
       const file = request('a.txt\n\nfix: a\n');
       const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
       assert.equal(r.code, undefined, r.text);
       const lines = r.text.split('\n');
       assert.match(lines[0], /^[0-9a-f]{40}\.\.[0-9a-f]{40}$/);
       assert.equal(lines[1], 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
       assert.ok(!fs.existsSync(lock));
       assert.equal(git(dir, 'log', '-1', '--format=%s'), 'fix: a');
       assert.ok(!fs.existsSync(file), 'a landed request file is renamed to .done.md');
   });

   test('a lock removed before a later step fails is still said after the failure @slow', () => {
       const dir = repo();
       fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
       const lock = lockOf(dir, SIX_MIN);
       handedOver(dir);
       const file = request('a.txt\n\nfix: a\n');
       const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
       assert.equal(r.code, 1);
       const lines = r.text.split('\n');
       assert.equal(lines[0], 'commit.js: nothing to commit in a.txt');
       assert.equal(lines[1], 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
       assert.ok(!fs.existsSync(lock));
       assert.ok(fs.existsSync(file), 'the request file stays for the retry');
   });

   test('a running git, or nobody handed over, keeps the lock and the old failure @slow', () => {
       for (const opts of [{ sessionId: SID, gitRunning: () => true }, { sessionId: null, gitRunning: () => false }]) {
           const dir = repo();
           const lock = lockOf(dir, SIX_MIN);
           handedOver(dir);
           const file = request('a.txt\n\nfix: a\n');
           const r = commit.main([file], dir, opts);
           assert.equal(r.code, 1);
           assert.match(r.text, /git add failed/);
           assert.ok(r.text.includes("Remove-Item -Force '" + lock + "'"), r.text);
           assert.ok(r.text.endsWith(HINT_END), r.text);
           assert.ok(!r.text.includes('removed stale'), r.text);
           assert.ok(fs.existsSync(lock));
           assert.ok(fs.existsSync(file), 'the request file stays for the retry');
       }
   });
   ```

   In `tests/commit-lock.test.js`, below those, add:

   ```js
   // A worktree of repo() on branch wt1 with a.txt changed there, and a lock at the worktree's own index.
   function worktreeOf(dir) {
       git(dir, 'commit', '-qam', 'a2');
       const wt = path.join(tmp('fankeel-commit-lock-wt-'), 'wt');
       git(dir, 'worktree', 'add', '-q', '-b', 'wt1', wt);
       fs.writeFileSync(path.join(wt, 'a.txt'), 'a3\n');
       return wt;
   }

   function lockIn(wt, ageMs) {
       const lock = path.resolve(wt, git(wt, 'rev-parse', '--git-path', 'index.lock'));
       fs.writeFileSync(lock, '');
       const at = new Date(Date.now() - ageMs);
       fs.utimesSync(lock, at, at);
       return lock;
   }

   test('a worktree block blocked by its own stale lock during a handover removes it, retries and lands @slow', () => {
       const dir = repo();
       const wt = worktreeOf(dir);
       const lock = lockIn(wt, SIX_MIN);
       handedOver(dir);
       const file = request('worktree ' + wt + '\na.txt\n\nfix: a3\n');
       const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => false });
       assert.equal(r.code, undefined, r.text);
       const lines = r.text.split('\n');
       assert.match(lines[0], /^[0-9a-f]{40}\.\.[0-9a-f]{40}$/);
       assert.equal(lines[1], 'commit.js: removed stale ' + lock + ' (0 bytes, 6 min, no git running)');
       assert.equal(git(dir, 'log', '-1', '--format=%s'), 'fix: a3');
       assert.equal(fs.readFileSync(path.join(dir, 'a.txt'), 'utf8'), 'a3\n');
   });

   test('a worktree block with a running git keeps its lock and its failure ends with the hint @slow', () => {
       const dir = repo();
       const wt = worktreeOf(dir);
       const lock = lockIn(wt, SIX_MIN);
       handedOver(dir);
       const file = request('worktree ' + wt + '\na.txt\n\nfix: a3\n');
       const r = commit.main([file], dir, { sessionId: SID, gitRunning: () => true });
       assert.equal(r.code, 1);
       assert.match(r.text, /git add failed/);
       assert.ok(r.text.includes("Remove-Item -Force '" + lock.replace(/'/g, "''") + "'"), r.text);
       assert.ok(r.text.endsWith(HINT_END), r.text);
       assert.ok(fs.existsSync(lock));
       assert.ok(fs.existsSync(wt), 'the worktree is kept for the resend');
   });
   ```

   The second test relies on `git add` taking `index.lock` even for a path with no change — it does, so the first add fails on the lock, the retry succeeds, and `git diff --cached --quiet` then finds nothing to commit.

2. Run them and watch them fail:

   ```
   node --test tests/commit-lock.test.js
   ```

   Expected: the first two and the fourth new tests fail with `r.code` 1 and `git add failed` (the lock is hinted, not removed); the fifth fails because a worktree failure line carries no hint today (`landWorktree` never called `lockNote`); the third passes already — it pins today's behaviour.

3. Write the implementation. In `scripts/commit.js`, inside `main`, below the session block that ends

   ```js
       if (entry && entry.active === true) {
           const trailers = taskTrailers(entry, sessionId);
           for (const b of parsed.blocks) b.message = withTrailers(b.message, trailers);
       }
   ```

   add, in `scripts/commit.js`:

   ```js
       const away = awayFor(home, sessionId);
   ```

   In `scripts/commit.js`, inside the block loop of `main`, replace the `fail` and `lockNote` lines:

   ```js
           const fail = (why) => ({ text: out.concat('commit.js: ' + (many ? 'block ' + (i + 1) + ': ' : '') + why, notice).join('\n'), code: 1 });
           const lockNote = (r) => {
               const hint = staleLockHint(git, topDir, (r.stderr || '') + (r.stdout || ''));
               return hint ? '\n' + hint : '';
           };
   ```

   with, in `scripts/commit.js`:

   ```js
           // One stale-lock removal per block (design §4). Once it happened it is said whatever
           // follows: after the range when the block lands, after the failure line when it does not.
           let removedLine = null;
           const fail = (why) => ({ text: out.concat('commit.js: ' + (many ? 'block ' + (i + 1) + ': ' : '') + why, removedLine || [], notice).join('\n'), code: 1 });
           // A failure naming index.lock: unlockStale decides, in `dir` with runner `g` (a worktree
           // block passes its own). Removed, the same step runs once more; kept, its hint ends the
           // failure line as before. A second lock in the same block only gets the hint.
           const lockRetry = (r, again, g = git, dir = topDir) => {
               const said = (r.stderr || '') + (r.stdout || '');
               if (r.status === 0 || !/index\.lock/.test(said)) return { r, note: '' };
               if (removedLine) {
                   const hint = staleLockHint(g, dir, said, opts.now);
                   return { r, note: hint ? '\n' + hint : '' };
               }
               const u = unlockStale(g, dir, { away, running: opts.gitRunning, now: opts.now });
               if (!u.removed) return { r, note: u.text ? '\n' + u.text : '' };
               removedLine = u.text;
               return { r: again(), note: '' };
           };
   ```

   In `scripts/commit.js`, inside the block loop of `main`, replace the add lines:

   ```js
           const add = toAdd.length ? git(['add', '--'].concat(toAdd)) : { status: 0 };
           if (add.status !== 0) return fail('git add failed: ' + oneLine(add.stderr) + lockNote(add));
   ```

   with, in `scripts/commit.js`:

   ```js
           const addOnce = () => (toAdd.length ? git(['add', '--'].concat(toAdd)) : { status: 0 });
           const added = lockRetry(addOnce(), addOnce);
           const add = added.r;
           if (add.status !== 0) return fail('git add failed: ' + oneLine(add.stderr) + added.note);
   ```

   In `scripts/commit.js`, inside the block loop of `main`, replace the commit lines:

   ```js
           const made = commitPaths(git, topDir, withOld, message);
           if (made.status !== 0) return fail('git commit failed: ' + oneLine(made.stderr || made.stdout) + lockNote(made));
           out.push((many ? paths.join(', ') + ': ' : '') + base + '..' + git(['rev-parse', 'HEAD']).stdout.trim());
   ```

   with, in `scripts/commit.js`:

   ```js
           const commitOnce = () => commitPaths(git, topDir, withOld, message);
           const committed = lockRetry(commitOnce(), commitOnce);
           const made = committed.r;
           if (made.status !== 0) return fail('git commit failed: ' + oneLine(made.stderr || made.stdout) + committed.note);
           out.push((many ? paths.join(', ') + ': ' : '') + base + '..' + git(['rev-parse', 'HEAD']).stdout.trim());
           if (removedLine) out.push(removedLine);
   ```

   `staleLockHint(g, dir, said, opts.now)` and `unlockStale(..., { now: opts.now, running: opts.gitRunning })` with those `undefined` take their own defaults (`Date.now()`, `gitRunning`).

   In `scripts/commit.js`, replace the `landWorktree` signature line

   ```js
   function landWorktree(top, block, run, oneLine) {
   ```

   with, in `scripts/commit.js`:

   ```js
   // `lockRetry` is main's (r, again, g, dir) → { r, note }: a stale index.lock in the worktree's
   // own git dir is decided there with this worktree's runner, so the right file is looked at.
   function landWorktree(top, block, run, oneLine, lockRetry = (r) => ({ r, note: '' })) {
   ```

   In `scripts/commit.js`, inside `landWorktree`, replace the add lines:

   ```js
       const add = toAdd.length ? here(['add', '--'].concat(toAdd)) : { status: 0 };
       if (add.status !== 0) return { error: 'git add failed: ' + oneLine(add.stderr) };
   ```

   with, in `scripts/commit.js`:

   ```js
       const addOnce = () => (toAdd.length ? here(['add', '--'].concat(toAdd)) : { status: 0 });
       const added = lockRetry(addOnce(), addOnce, here, wt);
       const add = added.r;
       if (add.status !== 0) return { error: 'git add failed: ' + oneLine(add.stderr) + added.note };
   ```

   In `scripts/commit.js`, inside `landWorktree`, replace the commit lines:

   ```js
       const made = commitPaths(here, wt, withOld, block.message);
       if (made.status !== 0) return { error: 'git commit failed: ' + oneLine(made.stderr || made.stdout) };
   ```

   with, in `scripts/commit.js`:

   ```js
       const commitOnce = () => commitPaths(here, wt, withOld, block.message);
       const committed = lockRetry(commitOnce(), commitOnce, here, wt);
       const made = committed.r;
       if (made.status !== 0) return { error: 'git commit failed: ' + oneLine(made.stderr || made.stdout) + committed.note };
   ```

   In `scripts/commit.js`, inside the worktree branch of `main`'s block loop, replace:

   ```js
               const r = landWorktree(topDir, parsed.blocks[i], run, oneLine);
               if (r.error) return fail(r.error);
               if (r.conflict) return { text: out.concat(label + 'conflict ' + r.conflict.join(' '), notice).join('\n'), code: 1 };
               out.push(label + base + '..' + git(['rev-parse', 'HEAD']).stdout.trim());
   ```

   with, in `scripts/commit.js`:

   ```js
               const r = landWorktree(topDir, parsed.blocks[i], run, oneLine, lockRetry);
               if (r.error) return fail(r.error);
               if (r.conflict) return { text: out.concat(label + 'conflict ' + r.conflict.join(' '), removedLine || [], notice).join('\n'), code: 1 };
               out.push(label + base + '..' + git(['rev-parse', 'HEAD']).stdout.trim());
               if (removedLine) out.push(removedLine);
   ```

   `fail` already appends `removedLine` (above), so an error after a removal in the worktree is said too. The cherry-pick (`run(top, ['-c', 'core.autocrlf=false', 'cherry-pick', sha])`) is left without a retry.

4. Run them and watch them pass:

   ```
   node --test tests/commit-lock.test.js tests/commit-worktree.test.js
   ```

   Expected: eleven tests pass in `tests/commit-lock.test.js`; `tests/commit.test.js` (run it too) and `tests/commit-worktree.test.js` stay green — their blocks take no lock, so `lockRetry` returns at its first line.

5. Commit `scripts/commit.js` and `tests/commit-lock.test.js`: `feat: commit.js retries once after removing a stale index.lock during a handover`.

## Coverage

| promise | task |
|---|---|
| `scripts/commit.js` 的 `staleLockHint`（`:230`）保留現有判準：0 位元組、超過 `STALE_LOCK_MS`（5 分鐘）。 | Task 1 (`staleLockAt` keeps the test; `staleLockHint` keeps its signature; its ending follows the index row) |
| 交棒中，且當下沒有任何 git 程序（Windows `tasklist /FI "IMAGENAME eq git.exe" /NH`，其他平台 `pgrep -x git`；查不了就當作有）時，commit.js 刪掉鎖、印一行 `commit.js: removed stale <path> (0 bytes, N min, no git running)`，重試一次這次的 add／commit。任一條件不成立就照舊只印提示。 | Task 1 (`gitRunning`, `unlockStale`), Task 2 (retry in `main`, removed line said on success and on any later failure, and the same retry in `worktree <path>` blocks) |
| `node scripts/commit.js --unlock` 走同一個函式，給 cherry-pick 等非 commit.js 的 git 指令卡鎖時用；人在時（不是交棒中）它只印提示、不刪。 | Task 1 |
| 這推翻 commit 4e9d85d80「永不刪鎖」的一半：理由是當時查不了有沒有 git 在跑；這裡多查一次程序清單，且只在交棒中。 | Task 1 (the commit-5 comment says so; the hint's ending and `collisions.md:365` say when it removes; the hint path for a user who is here is unchanged) |
| `tests/commit-lock.test.js`（新）：交棒中、0 位元組 6 分鐘的鎖、程序查詢回「沒有 git」→ 鎖被刪、重試；程序查詢回「有 git」或不在交棒中 → 只印提示、鎖還在。程序查詢以參數注入，測試不碰真的 tasklist。 | Task 1 (`gitRunning` fakes, `unlockStale`, `--unlock`), Task 2 (commit path retry, removal said after a later failure, the two keep cases, worktree retry and keep) |
