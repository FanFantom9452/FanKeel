---
status: design-intent
---

# Neighbour Waiter Implementation Plan

**Goal:** a session stopped at land by a neighbour's red test waits on that neighbour with `wait.js --for`, wakes when the neighbour stands down, goes away or `main` moves, and the neighbour sees who waits on it.
**Architecture:** `lib/live.js` gains `presumedGone` (unmeasurable liveness and stale past 12 h), `lib/registry.js` gains `waitersOn`/`waitersLine` reading a `waitingFor` marker the waiter writes on its own entry; `scripts/wait.js` gains a `--for` mode that writes and removes that marker; `hooks/inject.js` and `scripts/task.js` (`down`, `land`, `show`, `collisions`) read it. `lib/guard.js`, `hooks/carry.js` and `lib/suite.js` are not touched.
**Tech Stack:** Node >= 22.13 (`package.json` engines), no dependencies, `node:test` with `node:assert/strict`.
**Spec:** 2026-11-13-neighbour-waiter-design.md

## Global Constraints

- Node `>=22.13` (`package.json` `engines.node`); `package.json` lists no dependencies, so none may be added.
- Tests are `node:test` + `node:assert/strict`; an implementer runs only its own test file (`node --test tests/<file>`), the controller runs `npm run test:fast` (`node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js`).
- 4-space indentation in `lib/`, `scripts/`, `hooks/`; a test file keeps its own indentation (`tests/wait.test.js` and `tests/live.test.js` use 2 spaces).
- Invariant 1: never write another session's entry (exceptions adopt, clear, release); invariant 3: never edit `updated` or `claims` by hand (`skills/fankeel/SKILL.md:82-90`). The marker goes on the waiter's own entry, through `registry.update` (it takes the lock; `writeSession` does not touch `updated`).
- `lib/guard.js`, `hooks/carry.js` and `lib/suite.js` keep "unknown means live": `presumedGone` is not called from them, and `tests/guard.test.js` "when liveness cannot be measured, every active claim blocks" stays unchanged and passing.
- `registry.isStale` (12 h, `STALE_MS`, `lib/registry.js:24`) is the only threshold; no new constant.
- `skills-check.js` reads every flag a SKILL.md names off the script's own `parseArgs` options, so each flag the land skill names for `wait.js` must be in its options table.
- Plans live in `docs/90-agent/plans` (`.fankeel/map.md` filing, role plan).

## Risks

- A `wait.js --for` killed by its Bash task (Atomics.wait blocks the event loop, so no signal handler can run) leaves `waitingFor` on the waiter's entry, and the holder's `down` would be refused forever — Task 1 — `waitersOn` drops a marker whose `pid` is not running (`live.running`); this adds `pid` to the spec's `{ session, why, since }`.
- `lib/live.js` (which requires only `fs`, `os`, `path`, `json.js`) and `lib/registry.js` (which never requires `live.js` today) would form a load-time cycle if either required the other at the top — Task 1 — both new functions `require` the other module inside the function body, so neither file's top changes.
- The land red stop's `owned by <id8>` line names only eight characters, so `--for` with a full id alone would not be usable from it — Task 2 — `--for` resolves a unique prefix of 8 or more characters, and refuses an ambiguous one with exit 1.
- A test's temp root may sit inside a git checkout whose `main` resolves — Task 2 — only the `moved` test commits, and it runs `git init` in its own root; the other tests never move a branch, so a fixed head reads as not moved.

## Task 1: presumedGone and waitersOn

**Files:**
- Modify: `lib/live.js` — add `measurable` and `presumedGone` after `isLive`, export `presumedGone`
- Modify: `lib/registry.js:1125-1394` — add `waitersOn` and `waitersLine` after `isStale`, export both
- Test: `tests/live.test.js`
- Test: `tests/waiters.test.js`

**Interfaces:**
- Consumes: `registry.isStale(data, now)`, `registry.readActive(projectRoot)`, `live.isLive(state, sessionId, theirConfigDir)`, `live.running(pid)`, `live.runningIds(configDir)` — all existing.
- Produces: `live.presumedGone(state, sessionId, theirConfigDir, data, now) → boolean`; `registry.waitersOn(projectRoot, sessionId, liveState, now?) → Array<{ sessionId: string, task: string, why: string, since: string }>`; `registry.waitersLine(waiters) → string`, exactly `有 <N> 個 session 在等你：<id8> <why>` with entries joined by `、`; the entry field `waitingFor: { session: string, why: string, since: ISO string, pid: number }`.

**Dispatch:** implementer, opus, high — class architectural sets high effort on every dispatch of this task; the liveness rules have to be reasoned about against guard's "unknown means live", not transcribed.

1. Write the failing tests. In `tests/live.test.js`, append at the end of the file:

```js
// neighbour-waiter: presumedGone is the one place a 12 h threshold applies, and
// only where liveness could not be read at all.
test('presumedGone is false for a measured-live session however idle', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seed(dir, process.ppid, OTHER);
  const state = live.readLive(dir, SID);
  const idle = { updated: new Date(Date.now() - 48 * 3600e3).toISOString() };
  assert.equal(state.known, true);
  assert.equal(live.presumedGone(state, OTHER, undefined, idle, Date.now()), false);
});

test('presumedGone is true for an unmeasurable entry silent past 12 h, false for a fresh one', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, OTHER);
  const state = live.readLive(dir, SID);
  const now = Date.now();
  const stale = { updated: new Date(now - 13 * 3600e3).toISOString() };
  const fresh = { updated: new Date(now - 3600e3).toISOString() };
  assert.equal(state.known, false);
  assert.equal(live.presumedGone(state, OTHER, undefined, stale, now), true);
  assert.equal(live.presumedGone(state, OTHER, undefined, fresh, now), false);
  assert.equal(live.presumedGone(null, OTHER, undefined, stale, now), true);
});

test('presumedGone measures a neighbour in its own config dir: unreadable and stale is presumed gone', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  const state = live.readLive(dir, SID);
  const now = Date.now();
  const stale = { updated: new Date(now - 13 * 3600e3).toISOString() };
  assert.equal(live.presumedGone(state, OTHER, path.join(dir, 'no-such-config'), stale, now), true);
  const theirs = tmpConfig();
  seed(theirs, process.ppid, OTHER);
  assert.equal(live.presumedGone(state, OTHER, theirs, stale, now), false);
});
```

   Then create `tests/waiters.test.js`:

```js
'use strict';

// docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §3: the sessions
// waiting on this one, read off the `waitingFor` each waiter wrote on its own entry.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const tmp = require('./tmp.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const WAITER = 'bbbbbbbb-0000-4000-8000-000000000002';
const KILLED = 'cccccccc-0000-4000-8000-000000000003';
const ELSEWHERE = 'dddddddd-0000-4000-8000-000000000004';
const DOWN = 'eeeeeeee-0000-4000-8000-000000000005';
const GHOST = 'ffffffff-0000-4000-8000-000000000006';
// A pid no operating system hands out: signalling it is ESRCH.
const GONE_PID = 2147483646;

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'fix the red',
    claims: [],
    stage: 'land',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(60e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

const waiting = (session, over) => ({
  waitingFor: Object.assign({ session, why: 'red on main', since: ago(30e3), pid: process.pid }, over),
});

// An empty config dir: liveness cannot be measured, so every entry counts as
// live and only presumedGone (13 h silent) and a dead wait pid drop one.
test('waitersOn lists the active, live entries waiting on this session, and only those', () => {
  const root = tmp('fankeel-waiters-');
  seed(root, MINE, {});
  seed(root, WAITER, waiting(MINE));
  seed(root, KILLED, waiting(MINE, { pid: GONE_PID }));
  seed(root, ELSEWHERE, waiting(DOWN));
  seed(root, DOWN, Object.assign({ active: false }, waiting(MINE)));
  seed(root, GHOST, Object.assign({ updated: ago(13 * 3600e3) }, waiting(MINE)));
  const state = live.readLive(tmp('fankeel-waiters-cfg-'), MINE);
  const got = registry.waitersOn(root, MINE, state, Date.now());
  assert.deepEqual(got.map((w) => w.sessionId), [WAITER]);
  assert.equal(got[0].why, 'red on main');
  assert.equal(got[0].task, 'fix the red');
  assert.equal(registry.waitersLine(got), '有 1 個 session 在等你：bbbbbbbb red on main');
});

test('nobody waiting is an empty list', () => {
  const root = tmp('fankeel-waiters-');
  seed(root, MINE, {});
  seed(root, WAITER, {});
  const state = live.readLive(tmp('fankeel-waiters-cfg-'), MINE);
  assert.deepEqual(registry.waitersOn(root, MINE, state), []);
});
```

2. Run them and watch them fail:

```
node --test tests/live.test.js tests/waiters.test.js
```

   Expected: `live.presumedGone is not a function` and `registry.waitersOn is not a function`.

3. Write the implementation. In `lib/live.js`, directly after the closing brace of `isLive`, add:

```js
// neighbour-waiter (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §4):
// the one place a timestamp may say a session is gone, and only where the
// process could not be read at all — no scan, a scan this session is missing
// from, or a config dir of its own that does not read. A session measured
// live is never presumed gone however idle (the 0.1h-268.5h above). Read by
// scripts/wait.js and the display readers; lib/guard.js and hooks/carry.js
// keep "unknown means live" and never call it.
function measurable(state, theirConfigDir) {
    if (!state) return false;
    const theirs = String(theirConfigDir || '');
    if (theirs && theirs !== state.configDir && state.others) {
        if (!state.others.has(theirs)) state.others.set(theirs, runningIds(theirs));
        return Boolean(state.others.get(theirs));
    }
    return state.known === true;
}

function presumedGone(state, sessionId, theirConfigDir, data, now) {
    if (measurable(state, theirConfigDir)) return false;
    return require('./registry.js').isStale(data, now === undefined ? Date.now() : now);
}
```

   In `lib/live.js`, replace the export line with:

```js
module.exports = { sightOf, keyAlive, liveHostId, liveConfigDir, runningSessions, runningIds, readLive, isLive, presumedGone, running, envSession, accountOf };
```

   In `lib/registry.js`, directly after the closing brace of `isStale`, add:

```js
// neighbour-waiter (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §3):
// the sessions waiting on this one. scripts/wait.js --for writes `waitingFor`
// on the waiter's own entry (invariant 1) and removes it on every exit it gets
// to run; `pid` is that wait process, so a wait killed before it could clean
// up stops counting once its process is gone. A waiter whose own session is
// not live, or is presumed gone, does not count either.
function waitersOn(projectRoot, sessionId, liveState, now) {
    const live = require('./live.js');
    const t = now === undefined ? Date.now() : now;
    const out = [];
    for (const e of readActive(projectRoot)) {
        const w = e.data.waitingFor;
        if (e.sessionId === sessionId || !w || typeof w !== 'object' || w.session !== sessionId) continue;
        if (w.pid !== undefined && !live.running(Number(w.pid))) continue;
        const dir = e.data.configDir;
        if (!live.isLive(liveState, e.sessionId, dir) || live.presumedGone(liveState, e.sessionId, dir, e.data, t)) continue;
        out.push({
            sessionId: e.sessionId,
            task: (typeof e.data.task === 'string' && e.data.task.trim()) || 'untitled',
            why: typeof w.why === 'string' ? w.why : '',
            since: typeof w.since === 'string' ? w.since : '',
        });
    }
    return out;
}

function waitersLine(waiters) {
    return '有 ' + waiters.length + ' 個 session 在等你：'
        + waiters.map((w) => w.sessionId.slice(0, 8) + (w.why ? ' ' + w.why : '')).join('、');
}
```

   In `lib/registry.js`, in `module.exports`, replace the two lines `    isStale,` and `    ageText,` with:

```js
    isStale,
    waitersOn,
    waitersLine,
    ageText,
```

4. Run them and watch them pass:

```
node --test tests/live.test.js tests/waiters.test.js
```

5. Commit: `feat: presumedGone and waitersOn for the neighbour waiter`.

## Task 2: wait.js --for and the land red stop

**Files:**
- Modify: `scripts/wait.js` — the `--for`, `--why`, `--branch` mode beside `--path`
- Modify: `skills/fankeel-land/SKILL.md` — the red stop runs `wait.js --for` in the background after `通知鄰座`
- Modify: `docs/03-decisions/2026-11-06-red-owner-notify.md` — its `next` sentence follows the skill
- Read: `lib/live.js` — `presumedGone`, `isLive`, `readLive`, `liveConfigDir`
- Read: `lib/registry.js` — `update`, `readSession`, `readAll`, `ageText`, `resolveRoot`, `rootFor`
- Read: `lib/guard.js` — `blockers`, used unchanged by `--path`
- Test: `tests/wait.test.js`

**Interfaces:**
- Consumes: `live.presumedGone(state, sessionId, theirConfigDir, data, now) → boolean` (Task 1); `registry.update(projectRoot, sessionId, change)`.
- Produces: `node scripts/wait.js --for <session-id or 8+ char prefix> --session <id> [--why <text>] [--branch <name>] [--root <dir>] [--max <seconds>] [--poll <ms>]`, printing one line and exiting `0` with `wait: <task> (<id8>) is down — rerun the suite`, `wait: <task> (<id8>) is gone — rerun the suite` or `wait: <branch> moved <old8>..<new8> — rerun the suite`; `3` with `wait: still waiting on <task> (<id8>) @ <stage> after <n> s — run the same command again`; `4` with `wait: <task> (<id8>) presumed gone — its liveness cannot be read and it was last seen <age> ago; ask the user, then: node <task.js> clear <id> --force --session <me>`; `1` with `wait: no session <id> under <root>`. While it runs, the caller's entry carries `waitingFor: { session, why, since, pid }` (why defaults to `red on main`).

**Dispatch:** implementer, opus, high — class architectural sets high effort on every dispatch of this task; the marker's write-and-remove has to hold on every exit path.

1. Write the failing tests. In `tests/wait.test.js`, at the top, replace the line `const { spawn, spawnSync } = require('node:child_process');` with:

```js
const { spawn, spawnSync, execFileSync } = require('node:child_process');
```

   and append at the end of `tests/wait.test.js`:

```js
// --for (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §1-2): waits
// on a session rather than a file, and marks the wait on this session's entry.
const forArgs = (root, extra) => [WAIT, '--root', root, '--session', MINE, '--for', THEIRS, '--poll', '200'].concat(extra);
const entryOf = (root, id) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), 'utf8'));

function run(child) {
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  return new Promise((resolve) => child.on('exit', (code) => resolve({ code, out })));
}

test('--for a live neighbour is still waiting at --max, exit 3, and takes an 8-character prefix', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const r = spawnSync(process.execPath, [WAIT, '--root', root, '--session', MINE, '--for', 'bbbbbbbb', '--poll', '200', '--max', '1'],
    { encoding: 'utf8', env: env() });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: still waiting on first task \(bbbbbbbb\) @ build after \d+ s — run the same command again/);
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});

test('--for marks waitingFor on its own entry while waiting, ends exit 0 down once the neighbour stands down, and clears it', async () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const done = run(spawn(process.execPath, forArgs(root, ['--max', '20', '--why', 'tests/a.test.js red']), { env: env() }));
  let seen = null;
  for (let i = 0; i < 50 && !seen; i++) {
    await new Promise((r) => setTimeout(r, 100));
    seen = entryOf(root, MINE).waitingFor || null;
  }
  assert.ok(seen, 'waitingFor never appeared');
  assert.equal(seen.session, THEIRS);
  assert.equal(seen.why, 'tests/a.test.js red');
  assert.ok(Number.isInteger(seen.pid) && !Number.isNaN(Date.parse(seen.since)), JSON.stringify(seen));
  seed(root, THEIRS, { active: false });
  const { code, out } = await done;
  assert.equal(code, 0, out);
  assert.match(out, /wait: first task \(bbbbbbbb\) is down — rerun the suite/);
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});

test('--for ends exit 0 moved when a commit lands on the branch mid-wait', async () => {
  const root = mkTmp('fankeel-wait-');
  const git = (args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
  git(['init', '-q', '-b', 'main']);
  git(['commit', '-q', '--allow-empty', '-m', 'one']);
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const done = run(spawn(process.execPath, forArgs(root, ['--max', '20']), { env: env() }));
  await new Promise((r) => setTimeout(r, 1000));
  git(['commit', '-q', '--allow-empty', '-m', 'two']);
  const { code, out } = await done;
  assert.equal(code, 0, out);
  assert.match(out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
});

test('--for a neighbour whose liveness cannot be read and silent past 12 h is presumed gone, exit 4, with the clear command', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { updated: ago(13 * 3600e3) });
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '5']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: first task \(bbbbbbbb\) presumed gone — its liveness cannot be read and it was last seen 13h ago/);
  assert.match(r.stdout, new RegExp('task\\.js clear ' + THEIRS + ' --force --session ' + MINE));
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});

test('--for a session that is not there is exit 1, and --path with --for is a usage error', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '1']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, new RegExp('wait: no session ' + THEIRS));
  const both = spawnSync(process.execPath, forArgs(root, ['--path', 'web/a.js']), { encoding: 'utf8', env: env() });
  assert.equal(both.status, 2);
});
```

2. Run it and watch the new tests fail:

```
node --test tests/wait.test.js
```

   Expected: the five `--for` tests fail with exit 2 (usage), the four existing ones pass.

3. Write the implementation. Replace the whole of `scripts/wait.js` with:

```js
#!/usr/bin/env node
'use strict';

// Waits on a neighbour and prints one line when it has stopped being in the
// way. guard's refusal (lib/guard.js reasonFor) prints the `--path` form, and
// the land skill's red stop runs the `--for` form: a controller runs it with
// Bash run_in_background and ends its turn, so the exit is the
// task-notification that wakes it — before this, a session told to "wait for
// that task" ended its turn and nothing ever woke it
// (docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md). A stage
// agent runs it in the foreground; --max stays under the 10-minute cap on a
// foreground Bash call, and exit 3 says to run it again.
//
// `--path <rel>`: what blocks is decided by the same `blockers()` the guard
// uses, re-read every --poll ms: the holder's entry going inactive, its
// process going away, or its claim no longer covering the path each ends the
// wait. Writes nothing.
//
// `--for <session-id>` (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md):
// waits on the session a red test belongs to. Exit 0 when its entry stands
// down (`down`), its process is gone (`gone`), or --branch's head moves
// (`moved`) — a neighbour's fix reaches main only as a commit, so a moved
// head is the moment to rerun the suite; 3 still waiting at --max; 4 when
// live.presumedGone says nobody can tell it is there, which is not a release;
// 1 when either session is not in the registry. It writes one thing,
// `waitingFor` on this session's own entry, so the holder sees who waits
// (registry.waitersOn), and removes it on every exit it gets to run.

const path = require('node:path');
const util = require('node:util');
const { spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { blockers } = require('../lib/guard.js');

const TASK_SCRIPT = path.join(__dirname, 'task.js').replace(/\\/g, '/');
const USAGE = 'wait.js: usage: wait.js --path <rel> --session <id> [--root <dir>] [--max <seconds>] [--poll <ms>]\n'
    + '       wait.js --for <session-id> --session <id> [--why <text>] [--branch <name>] [--root <dir>] [--max <seconds>] [--poll <ms>]';

function parse(argv) {
    let values;
    try {
        ({ values } = util.parseArgs({
            args: argv,
            strict: true,
            options: {
                path: { type: 'string' },
                for: { type: 'string' },
                why: { type: 'string' },
                branch: { type: 'string' },
                session: { type: 'string' },
                root: { type: 'string' },
                max: { type: 'string' },
                poll: { type: 'string' },
            },
        }));
    } catch {
        return null;
    }
    const max = values.max === undefined ? 540 : Number(values.max);
    const poll = values.poll === undefined ? 3000 : Number(values.poll);
    if (!values.session || !(max > 0) || !(poll > 0)) return null;
    if (Boolean(values.path) === Boolean(values.for)) return null;
    return {
        rel: values.path ? values.path.replace(/\\/g, '/') : null,
        for: values.for || null,
        why: values.why || 'red on main',
        branch: values.branch || 'main',
        session: values.session,
        root: values.root,
        max,
        poll,
    };
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const taskOf = (data) => (data && typeof data.task === 'string' && data.task.trim()) || 'untitled';
const stageOf = (data) => (data && typeof data.stage === 'string' && data.stage.trim()) || '?';
const say = (line) => process.stdout.write(line + '\n');

function holdersNow(root, opts) {
    const mine = registry.readSession(root, opts.session);
    if (!mine) return null;
    const others = registry.readActive(root).filter((e) => e.sessionId !== opts.session);
    return blockers(mine, others, opts.rel, live.readLive(live.liveConfigDir(), opts.session));
}

// Why the last holder stopped blocking: its entry stood down, or it is still
// active and its process is gone, or it is live and its claim moved off.
function howLetGo(root, holder, mySession) {
    const now = registry.readSession(root, holder.sessionId);
    if (!now || now.active !== true) return 'down';
    const liveState = live.readLive(live.liveConfigDir(), mySession);
    return live.isLive(liveState, holder.sessionId, now.configDir) ? 'released' : 'gone';
}

function waitPath(root, opts) {
    const start = Date.now();
    let last = [];
    for (;;) {
        const held = holdersNow(root, opts);
        if (held === null) {
            say('wait: no session ' + opts.session + ' under ' + root);
            return 1;
        }
        if (!held.length) {
            const why = last.map((h) => taskOf(h.data) + ' is ' + howLetGo(root, h, opts.session)).join(', ');
            say('wait: ' + opts.rel + ' is free' + (why ? ' — ' + why : ''));
            return 0;
        }
        last = held;
        const spent = Date.now() - start;
        if (spent >= opts.max * 1000) {
            const h = held[0];
            say('wait: ' + opts.rel + ' still held by ' + taskOf(h.data) + ' @ ' + stageOf(h.data)
                + ' after ' + Math.round(spent / 1000) + ' s — run the same command again; if that session is gone: node '
                + TASK_SCRIPT + ' clear ' + h.sessionId + ' --force --session ' + opts.session);
            return 3;
        }
        sleep(Math.min(opts.poll, opts.max * 1000 - spent));
    }
}

// The red stop's `owned by <id8>` line names the neighbour by its first eight
// characters, so a unique prefix of eight or more is taken as the whole id.
function resolveFor(root, given) {
    if (registry.readSession(root, given)) return given;
    if (given.length < 8) return null;
    const hits = registry.readAll(root).entries.filter((e) => e.sessionId.startsWith(given));
    return hits.length === 1 ? hits[0].sessionId : null;
}

function headOf(root, branch) {
    const r = spawnSync('git', ['-C', root, 'rev-parse', '--verify', '--quiet', branch + '^{commit}'], { encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
}

function watch(root, opts, theirs, head) {
    const start = Date.now();
    const id8 = theirs.slice(0, 8);
    for (;;) {
        const data = registry.readSession(root, theirs);
        const name = taskOf(data) + ' (' + id8 + ')';
        if (!data || data.active !== true) {
            say('wait: ' + name + ' is down — rerun the suite');
            return 0;
        }
        const liveState = live.readLive(live.liveConfigDir(), opts.session);
        if (!live.isLive(liveState, theirs, data.configDir)) {
            say('wait: ' + name + ' is gone — rerun the suite');
            return 0;
        }
        if (live.presumedGone(liveState, theirs, data.configDir, data, Date.now())) {
            say('wait: ' + name + ' presumed gone — its liveness cannot be read and it was last seen '
                + registry.ageText(data, Date.now()) + ' ago; ask the user, then: node '
                + TASK_SCRIPT + ' clear ' + theirs + ' --force --session ' + opts.session);
            return 4;
        }
        const moved = head ? headOf(root, opts.branch) : null;
        if (moved && moved !== head) {
            say('wait: ' + opts.branch + ' moved ' + head.slice(0, 8) + '..' + moved.slice(0, 8) + ' — rerun the suite');
            return 0;
        }
        const spent = Date.now() - start;
        if (spent >= opts.max * 1000) {
            say('wait: still waiting on ' + name + ' @ ' + stageOf(data) + ' after ' + Math.round(spent / 1000)
                + ' s — run the same command again');
            return 3;
        }
        sleep(Math.min(opts.poll, opts.max * 1000 - spent));
    }
}

function waitFor(root, opts) {
    if (!registry.readSession(root, opts.session)) {
        say('wait: no session ' + opts.session + ' under ' + root);
        return 1;
    }
    const theirs = resolveFor(root, opts.for);
    if (!theirs || theirs === opts.session) {
        say('wait: no session ' + opts.for + ' under ' + root);
        return 1;
    }
    const head = headOf(root, opts.branch);
    registry.update(root, opts.session, (d) => {
        d.waitingFor = { session: theirs, why: opts.why, since: new Date().toISOString(), pid: process.pid };
    });
    try {
        return watch(root, opts, theirs, head);
    } finally {
        registry.update(root, opts.session, (d) => {
            if (!d.waitingFor || d.waitingFor.pid !== process.pid) return false;
            delete d.waitingFor;
        });
    }
}

function main(argv) {
    const opts = parse(argv);
    if (!opts) {
        process.stderr.write(USAGE + '\n');
        return 2;
    }
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    return opts.for ? waitFor(root, opts) : waitPath(root, opts);
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
```

4. In `skills/fankeel-land/SKILL.md`, in the paragraph that opens `On \`owned by <id8> (<task>) @ <stage> — host local_…\` lines before the last`, replace its last two sentences, which read:

```md
ask the owner to report back once fixed. `next`: `等 <id8> 回覆後重跑 suite`. Never edit the neighbour's files (invariant 1).
```

   with (in `skills/fankeel-land/SKILL.md`):

```md
ask the owner to report back once fixed. Then run `node <plugin>/scripts/wait.js --for <id8> --why "<test>" --session <id>` with Bash `run_in_background` and end the turn: its exit wakes you, and it marks `waitingFor` on your own entry so the owner's prompts, `task.js land` and `task.js down` show you waiting. Exit 0 (`down`, `gone`, `moved`): rerun the suite. Exit 3: run it again. Exit 4 (`presumed gone`): ask the user about the clear command it prints. `next`: `等 <id8>（wait.js --for 已在背景）後重跑 suite`. Never edit the neighbour's files (invariant 1).
```

   In `docs/03-decisions/2026-11-06-red-owner-notify.md`, line 17, replace the sentence

```md
`next` 設成等對方回覆後重跑。
```

   with (in `docs/03-decisions/2026-11-06-red-owner-notify.md`):

```md
`next` 設成 `等 <id8>（wait.js --for 已在背景）後重跑 suite`，並在背景跑 `wait.js --for <id8>`，它的退出就是叫醒（docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §5）。
```

5. Run them and watch them pass, then the skills check:

```
node --test tests/wait.test.js
node scripts/skills-check.js
```

   Expected: all nine tests pass; `skills-check.js` exits 0.

6. Commit: `feat: wait.js --for wakes a session waiting on a neighbour`.

## Task 3: the holder sees who waits

**Files:**
- Modify: `hooks/inject.js` — the `alive` filter drops a presumed-gone neighbour; the block ends with the waiters line
- Modify: `scripts/task.js:380-530` — `collisions` and `cmdShow` drop a presumed-gone neighbour
- Modify: `scripts/task.js:1410-1930` — `cmdDown` refuses with a waiter unless `--force`; `cmdLand` prints the waiters line; `cmdIntends` drops a presumed-gone neighbour
- Read: `lib/live.js` — `presumedGone`, `readLive`, `liveConfigDir`
- Read: `lib/registry.js` — `waitersOn`, `waitersLine`
- Read: `tests/gate-answered.js` — `answerGate`, the helper `task()` calls
- Test: `tests/task-waiters.test.js`

**Interfaces:**
- Consumes: `live.presumedGone(state, sessionId, theirConfigDir, data, now) → boolean`, `registry.waitersOn(projectRoot, sessionId, liveState, now?) → Array<{ sessionId, task, why, since }>`, `registry.waitersLine(waiters) → string` (all Task 1).
- Produces: `task.js down --session <id>` exits 1 printing `fankeel — not stood down. 有 <N> 個 session 在等你：…` while a waiter is live, and stands down with `--force`; `task.js land` output gains a last line `有 <N> 個 session 在等你：…` when any wait; every prompt's injected block gains that line.

**Dispatch:** implementer, opus, high — class architectural sets high effort on every dispatch of this task; four readers (inject, collisions, show, intends) have to agree on one liveness filter.

1. Write the failing test. Create `tests/task-waiters.test.js`:

```js
'use strict';
// docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §3-4: the session
// a waiter waits on sees it — on every prompt, at land, and at down, which
// refuses while one waits — and a neighbour presumed gone drops out of the
// display readers.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const ROOT = path.join(__dirname, '..');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const HOOK = path.join(ROOT, 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const WAITER = 'bbbbbbbb-0000-4000-8000-000000000002';
const GHOST = 'cccccccc-0000-4000-8000-000000000003';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(dir, sessionId, over) {
    const sessions = path.join(dir, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const data = Object.assign({
        task: 'owns the red test',
        claims: [],
        stage: 'build',
        active: true,
        started: ago(2 * 3600e3),
        updated: ago(60e3),
    }, over);
    fs.writeFileSync(path.join(sessions, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config dir: liveness cannot be measured, so every fresh entry is
// live; the waiter's `pid` is this test process, which is running.
const waitingOnMine = () => ({
    task: 'waits on the red',
    stage: 'land',
    waitingFor: { session: MINE, why: 'red on main', since: ago(30e3), pid: process.pid },
});

function task(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}
const entry = (dir, id) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', id + '.json'), 'utf8'));
const refused = (fn, re) => assert.throws(fn, (e) => re.test(String(e.stdout)));

test('down refuses while a live session waits on this one, and --force stands down anyway', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, waitingOnMine());
    refused(() => task(dir, ['down', '--session', MINE]), /fankeel — not stood down\. 有 1 個 session 在等你：bbbbbbbb red on main/);
    assert.equal(entry(dir, MINE).active, true);
    assert.match(task(dir, ['down', '--session', MINE, '--force']), /fankeel — stood down: owns the red test/);
    assert.equal(entry(dir, MINE).active, false);
});

test('down with nobody waiting stands down as before', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, { task: 'waits on someone else' });
    assert.match(task(dir, ['down', '--session', MINE]), /fankeel — stood down: owns the red test/);
});

test('every prompt of the holder says who waits on it', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, waitingOnMine());
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: dir }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    assert.match(out, /有 1 個 session 在等你：bbbbbbbb red on main/);
});

test('show drops a neighbour presumed gone from other live sessions, and keeps a fresh one', () => {
    const dir = tmp('fankeel-waiters-');
    seed(dir, MINE, {});
    seed(dir, WAITER, { task: 'fresh neighbour' });
    seed(dir, GHOST, { task: 'silent neighbour', updated: ago(13 * 3600e3) });
    const out = task(dir, ['show', '--session', MINE]);
    const section = (out.split('other live sessions:')[1] || '').split('\n\n')[0];
    assert.match(section, /fresh neighbour/);
    assert.doesNotMatch(section, /silent neighbour/);
});
```

2. Run it and watch it fail:

```
node --test tests/task-waiters.test.js
```

   Expected: the down refusal, the inject line and the show filter fail; `down with nobody waiting` passes.

3. Write the implementation. In `hooks/inject.js`, replace the line

```js
    const alive = others.filter((o) => live.isLive(liveState, o.sessionId, o.data && o.data.configDir));
```

   with (in `hooks/inject.js`):

```js
    // neighbour-waiter: a neighbour nobody can measure and silent past 12 h is
    // presumed gone here and in task.js collisions and show, so the three agree.
    const alive = others.filter((o) => live.isLive(liveState, o.sessionId, o.data && o.data.configDir)
        && !live.presumedGone(liveState, o.sessionId, o.data && o.data.configDir, o.data, now));
```

   In `hooks/inject.js`, directly above the comment block that opens `// Output first, side effects after.` (the main path's write, not the init branch's indented one), add:

```js
    // neighbour-waiter: who waits on this session, on every prompt, so the
    // holder knows its fix is someone else's wake-up.
    let waiting = '';
    try {
        const waiters = registry.waitersOn(root, sessionId, liveState, now);
        if (waiters.length) waiting = '\n' + registry.waitersLine(waiters);
    } catch (e) { /* housekeeping */ }
```

   and in `hooks/inject.js` replace the line

```js
            additionalContext: block + (back ? '\n' + BACK : '') + queued + tune,
```

   with (in `hooks/inject.js`):

```js
            additionalContext: block + (back ? '\n' + BACK : '') + queued + tune + waiting,
```

4. In `scripts/task.js`, in `collisions`, replace

```js
    const alive = registry.readActive(root).filter((o) => o.sessionId !== sessionId
        && live.isLive(liveState, o.sessionId, o.data && o.data.configDir));
```

   with (in `scripts/task.js`, `collisions`):

```js
    const now = Date.now();
    const alive = registry.readActive(root).filter((o) => o.sessionId !== sessionId
        && live.isLive(liveState, o.sessionId, o.data && o.data.configDir)
        && !live.presumedGone(liveState, o.sessionId, o.data && o.data.configDir, o.data, now));
```

   In `scripts/task.js`, in `cmdShow`, replace

```js
    const others = active.filter((e) => e.sessionId !== id && !shown.has(e.sessionId)
        && live.isLive(liveState, e.sessionId, e.data && e.data.configDir));
```

   with (in `scripts/task.js`, `cmdShow`):

```js
    const others = active.filter((e) => e.sessionId !== id && !shown.has(e.sessionId)
        && live.isLive(liveState, e.sessionId, e.data && e.data.configDir)
        && !live.presumedGone(liveState, e.sessionId, e.data && e.data.configDir, e.data, Date.now()));
```

   In `scripts/task.js`, in `cmdIntends`, replace

```js
    const alive = registry.readActive(root).filter((o) => o.sessionId !== id
        && live.isLive(liveState, o.sessionId, o.data && o.data.configDir));
```

   with (in `scripts/task.js`, `cmdIntends`):

```js
    const alive = registry.readActive(root).filter((o) => o.sessionId !== id
        && live.isLive(liveState, o.sessionId, o.data && o.data.configDir)
        && !live.presumedGone(liveState, o.sessionId, o.data && o.data.configDir, o.data, Date.now()));
```

   In `scripts/task.js`, in `cmdDown`, directly after `const id = requireSession(opts);`, add:

```js
    // neighbour-waiter: a holder that stands down mid-fix releases its waiters
    // onto the same red, so standing down while one waits takes --force.
    const before = registry.readSession(root, id);
    if (before && before.active === true && opts.force !== true) {
        const waiters = registry.waitersOn(root, id, live.readLive(live.liveConfigDir(), id));
        if (waiters.length) {
            fail('fankeel — not stood down. ' + registry.waitersLine(waiters) + NL
                + 'Finish the fix they wait on, or pass --force to stand down anyway.');
        }
    }
```

   In `scripts/task.js`, in `cmdLand`, directly above its final `return 'fankeel — land: ' …` line, add:

```js
    // neighbour-waiter: land is where a holder's fix reaches main, so who
    // waits on it is said here too. Said, never blocking.
    let waiting = '';
    try {
        const waiters = registry.waitersOn(root, id, live.readLive(live.liveConfigDir(), id));
        if (waiters.length) waiting = NL + registry.waitersLine(waiters);
    } catch (e) { /* said, never blocking */ }
```

   and in `scripts/task.js` replace that final line with:

```js
    return 'fankeel — land: ' + (landedOn ? 'direct (already on ' + landedOn + ', nothing to merge)' : verb) + (opts.push === true ? ', push' : opts.push === false ? ', no push' : '') + reds + asBase + swept + closing + waiting;
```

5. Run it and watch it pass, then the neighbours this touches:

```
node --test tests/task-waiters.test.js
node --test tests/guard.test.js tests/inject-live.test.js tests/task-away.test.js
```

   Expected: all pass; `tests/guard.test.js` "when liveness cannot be measured, every active claim blocks" passes unchanged.

6. Commit: `feat: the holder sees who waits on it; down refuses with a waiter`.

## Coverage

| promise | task |
|---|---|
| **`wait.js --for <session-id>`** — a second mode beside `--path`. It exits when the neighbour stops being in the way | Task 2 |
| `0 down` — its entry is inactive or missing | Task 2 |
| `0 gone` — active, liveness measured, process not running | Task 2 |
| `0 moved` — `main`'s HEAD (`git rev-parse <--branch, default main>`) differs from the one read at start | Task 2 |
| `3 still held` after `--max` (540 s default) — run it again | Task 2 |
| `4 presumed gone` — `live.presumedGone` is true: prints the `task.js clear <id> --force` line | Task 2 |
| `1` no such session (mine or theirs) | Task 2 |
| **The marker, on the waiter's own entry** (invariant 1 forbids writing the holder's). `wait.js --for` writes `waitingFor: { session, why, since }` | Task 2 (written), Task 1 (`pid` added so a killed wait stops counting) |
| **The holder sees it.** A helper `waitersOn(root, myId, liveState)` in `lib/registry.js` returns the active, live entries | Task 1 (helper), Task 3 (shown) |
| `hooks/inject.js` — every prompt of the holder | Task 3 |
| `task.js land` output | Task 3 |
| `task.js down` — refuses while N > 0, naming them, unless `--force` | Task 3 |
| **`live.presumedGone(state, sessionId, theirConfigDir, data, now)`** — true only when liveness *cannot be measured* | Task 1 (function), Task 3 (the three display readers, plus `cmdIntends` at `task.js:1925`, which runs the same filter) |
| **The land skill's red stop.** After the `通知鄰座` SendMessage, the controller runs `node <plugin>/scripts/wait.js --for <id>` | Task 2 |
| `tests/wait.test.js`: a waiter started `--for` a seeded live neighbour stays (exit 3 at a short `--max`), and exits 0 `down` | Task 2 |
| `--for` exits 0 `moved` when a commit lands on the branch mid-wait. | Task 2 |
| `tests/live.test.js`: `presumedGone` is false for a measured-live idle entry, true for an unmeasurable stale one | Task 1 |
| `task.js down` refuses with a live waiter, passes with `--force`; inject prints `有 1 個 session 在等你`. | Task 3 |
| `tests/guard.test.js` "every active claim blocks" still passes unchanged. | Task 3 (step 5 runs it) |
| Making `readLive`'s self-check fail less often (`lib/live.js:127`, the child-session marker) | struck — the spec's own "Not done here" |
