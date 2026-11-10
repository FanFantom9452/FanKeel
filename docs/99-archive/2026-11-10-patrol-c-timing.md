---
status: current
last_verified: 2026-11-10
---

# Hook Timing Implementation Plan

**Goal:** Every hook run appends one `{at, session, hook, ms, activeSessions, registryEntries}` line to `.fankeel/build/timing/<date>.jsonl`, and `stop.js` reports how many runs went over 2 seconds.
**Architecture:** All hooks end with `run(main)` from `lib/hook.js`, so the timing goes in that one function: `run` times `main` and appends the row afterwards. A new `lib/timing.js` owns the file format, the write and the summary, so the "8 sessions, median at least 2 s" question is one function call over the file. No hook file other than `stop.js` changes.
**Tech Stack:** Node >=22.13, CommonJS, `node:test`, no dependencies.
**Spec:** ../records/task-20261109T235742/survey.md

## Global Constraints

Generated from `node F:/ymlab/fankeel-dist/scripts/map.js` (map at `.fankeel/map.md`, HEAD 9752f929d), `package.json`, the hook sources and the tests. There is no `CLAUDE.md` in the repository root.

- `package.json`: `"engines": { "node": ">=22.13" }`, no `dependencies` and no `devDependencies` — add none. Tests run as `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` skips `@slow`.
- Style in the files touched: `'use strict';` first, single quotes, 4-space indent in `lib/` and `hooks/`, 2-space indent in `tests/`, `require('node:fs')` with the `node:` prefix, comments say why.
- Hooks exit 0 on every path: `lib/hook.js:20-37` (`run`) swallows what `main` throws, and nothing there calls `process.exit`. A timing write must never throw out of `run` and never change a hook's stdout.
- A session not in the mode stays cheap: `hooks/inject.js:12-16` — "no directories created". So the timing write creates nothing in a project that has no `.fankeel/` directory.
- `hooks/stop.js` stdout is only the refusal or a phone message (`hooks/stop.js:17-18`). The summary goes to stderr.
- `tests/hook.test.js` asserts `run.length === 1`: `run` keeps its one-parameter signature.
- `.fankeel/.gitignore` already lists `build/`, so `.fankeel/build/timing/` is untracked with no change.
- Tests take scratch directories from `tests/tmp.js` (`mkTmp`), set `CLAUDE_PROJECT_DIR` and `CLAUDE_CONFIG_DIR` on the child, and run the hook as a subprocess with a real payload (`tests/stop-hook.test.js:1-33` is the pattern).
- `READ_CAP` 1500 lines per `Modify:` file and `FILE_CAP` 3 `Modify:` entries per task (`lib/plantasks.js`).
- Commit style: lower-case type prefix and a short subject (`docs: ...`, `fix: ...`, `feat: ...`).

## Risks

- `run` is also used by `hooks/dispatch-gate.js` and `hooks/title.js` behind `require.main === module`; a test that `require`s those without running them must not start timing — Task 2 — it puts the timer inside `run`, which only those guarded calls reach.
- `stop.js` holds up to `phone.hold` (1800 s) for an attached phone, so its `ms` is waiting rather than work — Task 1 and Task 3 — `summarize` leaves `stop` rows out of the slow count and the median; the rows are still written.
- Reading every registry file to fill `activeSessions` and `registryEntries` costs time on each hook — Task 2 — the elapsed time is taken before that read, and the row's `ms` therefore does not include it; the test checks `ms` is a non-negative integer, not a bound.
- `.ts` pane hooks (`hooks/pane-*.ts`, `hooks/mod.ts`) do not go through `run` — all tasks — they are out of scope; the timing covers the sixteen `.js` hooks that end in `run(main)`.
- `rootFor` may resolve to a directory with no `.fankeel/` (a non-fankeel project) — Task 2 — `record` returns without writing when `<root>/.fankeel` is absent, and Task 2's test asserts that.

## Task 1: timing.js, the file format and the summary

**Files:**
- Modify: `lib/timing.js` — new file: `SLOW_MS`, `dirFor`, `record`, `read`, `summarize`
- Test: `tests/timing.test.js`

**Interfaces:**
- Consumes: none
- Produces: `SLOW_MS = 2000`; `dirFor(root) → string` (`<root>/.fankeel/build/timing`); `record(root, row) → boolean` (appends `JSON.stringify(row) + '\n'` to `<dirFor>/<UTC date of row.at>.jsonl`, false and no write when `<root>/.fankeel` does not exist or the write fails, never throws); `read(root, day) → row[]` (`day` is `YYYY-MM-DD`, lines that do not parse or lack a numeric `ms` skipped); `summarize(root, day, opts?) → { runs, over2s, medianMs, maxMs }` over rows whose `hook !== 'stop'` and `activeSessions >= (opts.minActive || 0)`. A row is `{ at: number (ms since epoch), session: string|null, hook: string, ms: number, activeSessions: number, registryEntries: number }`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

Create `tests/timing.test.js` with:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mkTmp = require('./tmp.js');
const timing = require('../lib/timing.js');

const AT = Date.UTC(2026, 10, 10, 12, 0, 0);
const DAY = '2026-11-10';

function row(over) {
  return Object.assign({ at: AT, session: 's', hook: 'inject', ms: 100, activeSessions: 1, registryEntries: 3 }, over);
}

test('record appends one line per row to the file named for the UTC date', () => {
  const root = mkTmp('fankeel-timing-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  assert.equal(timing.record(root, row()), true);
  assert.equal(timing.record(root, row({ hook: 'guard', ms: 7 })), true);
  const file = path.join(timing.dirFor(root), DAY + '.jsonl');
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 2);
  assert.deepEqual(Object.keys(lines[0]).sort(), ['activeSessions', 'at', 'hook', 'ms', 'registryEntries', 'session']);
  assert.equal(lines[1].hook, 'guard');
});

test('record makes nothing in a project with no .fankeel directory', () => {
  const root = mkTmp('fankeel-timing-');
  assert.equal(timing.record(root, row()), false);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

test('read skips a line that is not a row', () => {
  const root = mkTmp('fankeel-timing-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  timing.record(root, row());
  fs.appendFileSync(path.join(timing.dirFor(root), DAY + '.jsonl'), 'not json\n{"hook":"x"}\n');
  assert.equal(timing.read(root, DAY).length, 1);
  assert.deepEqual(timing.read(root, '2020-01-01'), []);
});

test('summarize counts runs over 2 s, leaves stop out, and filters by activeSessions', () => {
  const root = mkTmp('fankeel-timing-');
  fs.mkdirSync(path.join(root, '.fankeel'));
  for (const r of [
    row({ ms: 100, activeSessions: 1 }),
    row({ ms: 2000, activeSessions: 8 }),
    row({ ms: 2500, activeSessions: 8 }),
    row({ ms: 3000, activeSessions: 9 }),
    row({ hook: 'stop', ms: 60000, activeSessions: 9 }),
  ]) timing.record(root, r);
  assert.deepEqual(timing.summarize(root, DAY), { runs: 4, over2s: 2, medianMs: 2250, maxMs: 3000 });
  const eight = timing.summarize(root, DAY, { minActive: 8 });
  assert.equal(eight.runs, 3);
  assert.equal(eight.medianMs, 2500);
  assert.ok(eight.medianMs >= timing.SLOW_MS);
  assert.deepEqual(timing.summarize(root, '2020-01-01'), { runs: 0, over2s: 0, medianMs: 0, maxMs: 0 });
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/timing.test.js
```

Expected: `Cannot find module '../lib/timing.js'`.

- [ ] **Step 3: Write the minimal implementation**

Create `lib/timing.js` with:

```js
'use strict';

// How long each hook run took, one JSON line per run, one file per UTC day under
// `.fankeel/build/timing/` (ignored by `.fankeel/.gitignore`'s `build/`).
// `lib/hook.js` writes it; `hooks/stop.js` and anyone asking whether the hooks
// slow down as sessions pile up read it. Nothing here may throw: a hook that
// cannot record its time still has to do its job.

const fs = require('node:fs');
const path = require('node:path');

// A run slower than this counts as slow. The 2026-11-09 parallel-session
// judgement flips when the median over eight or more live sessions reaches it.
const SLOW_MS = 2000;

function dirFor(root) {
    return path.join(root, '.fankeel', 'build', 'timing');
}

function dayOf(at) {
    return new Date(at).toISOString().slice(0, 10);
}

// False, and nothing created, for a project that never started fankeel: a hook
// runs in every project on the machine.
function record(root, row) {
    try {
        if (!fs.existsSync(path.join(root, '.fankeel'))) return false;
        const dir = dirFor(root);
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(path.join(dir, dayOf(row.at) + '.jsonl'), JSON.stringify(row) + '\n');
        return true;
    } catch (e) {
        return false;
    }
}

function read(root, day) {
    let text;
    try {
        text = fs.readFileSync(path.join(dirFor(root), day + '.jsonl'), 'utf8');
    } catch (e) {
        return [];
    }
    const rows = [];
    for (const line of text.split('\n')) {
        if (!line) continue;
        try {
            const r = JSON.parse(line);
            if (r && typeof r.ms === 'number') rows.push(r);
        } catch (e) { /* a torn line is not a row */ }
    }
    return rows;
}

function median(nums) {
    if (!nums.length) return 0;
    const s = nums.slice().sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// `stop` rows are left out: with a phone attached the hook holds for up to
// `phone.hold` seconds on purpose, and that is waiting, not slowness.
function summarize(root, day, opts) {
    const minActive = (opts && opts.minActive) || 0;
    const ms = read(root, day)
        .filter((r) => r.hook !== 'stop' && r.activeSessions >= minActive)
        .map((r) => r.ms);
    return {
        runs: ms.length,
        over2s: ms.filter((m) => m > SLOW_MS).length,
        medianMs: median(ms),
        maxMs: ms.length ? Math.max(...ms) : 0,
    };
}

module.exports = { SLOW_MS, dirFor, record, read, summarize };
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/timing.test.js
```

- [ ] **Step 5: Commit**

```
git add lib/timing.js tests/timing.test.js
git commit -m "feat: timing.js records and summarizes hook run times"
```

## Task 2: run() times every hook

**Files:**
- Modify: `lib/hook.js:24-36` — `run` wraps `main` in a timer and appends the row afterwards
- Read: `lib/registry.js` — `rootFor(payload)` and `readAll(root)` → `{ entries, unreadable }`, `readActive`'s `data.active === true` test
- Read: `hooks/wrap-up.js` — the hook the test drives; no other task modifies it
- Read: `tests/hook.test.js` — Step 4 reruns it; `run.length === 1` must still hold
- Test: `tests/hook-timing.test.js`

**Interfaces:**
- Consumes: `timing.record(root, row) → boolean` from Task 1; `registry.rootFor(payload) → string`; `registry.readAll(root) → { entries: [{ sessionId, data }], unreadable }`
- Produces: every hook process that ends in `run(main)` appends `{ at, session, hook, ms, activeSessions, registryEntries }` — `hook` is `path.basename(process.argv[1], '.js')`, `session` is `payload.session_id` or `null`, `ms` is `Date.now()` taken at the start of `main` to its return, `activeSessions` counts entries with `data.active === true`, `registryEntries` is `entries.length`. `run`'s signature stays `run(main)`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

Create `tests/hook-timing.test.js` with:

```js
'use strict';

// lib/hook.js's run() end to end: any hook run leaves one timing row, and a
// project that never started fankeel is left without a .fankeel directory.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'wrap-up.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000f2';

function fire(root) {
  execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, tool_name: 'mcp__ccd_turn__wrap_up', tool_input: { recap: 'x' } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

test('one hook run appends one row with every field', () => {
  const root = mkTmp('fankeel-hook-timing-');
  const sessions = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(sessions, { recursive: true });
  fs.writeFileSync(path.join(sessions, SESSION + '.json'), JSON.stringify({
    task: 't', claims: [], stage: 'build', active: true, started: '2026-11-10T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  fs.writeFileSync(path.join(sessions, 'bbbbbbbb-0000-4000-8000-0000000000f3.json'), JSON.stringify({ task: 'u', active: false }));
  const before = Date.now();
  fire(root);
  const dir = path.join(root, '.fankeel', 'build', 'timing');
  const files = fs.readdirSync(dir);
  assert.equal(files.length, 1);
  assert.match(files[0], /^\d{4}-\d{2}-\d{2}\.jsonl$/);
  const lines = fs.readFileSync(path.join(dir, files[0]), 'utf8').trim().split('\n');
  assert.equal(lines.length, 1);
  const r = JSON.parse(lines[0]);
  assert.deepEqual(Object.keys(r).sort(), ['activeSessions', 'at', 'hook', 'ms', 'registryEntries', 'session']);
  assert.equal(r.hook, 'wrap-up');
  assert.equal(r.session, SESSION);
  assert.ok(Number.isInteger(r.ms) && r.ms >= 0);
  assert.ok(r.at >= before && r.at <= Date.now());
  assert.equal(r.activeSessions, 1);
  assert.equal(r.registryEntries, 2);
});

test('a project with no .fankeel directory gets none', () => {
  const root = mkTmp('fankeel-hook-timing-');
  fire(root);
  assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/hook-timing.test.js
```

Expected: the first test fails, `ENOENT` reading the timing directory.

- [ ] **Step 3: Write the minimal implementation**

In `lib/hook.js`, replace the `run` function (the comment above it stays) with:

```js
function run(main) {
    let input = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => { input += chunk; });
    process.stdin.on('end', () => {
        const t0 = Date.now();
        try {
            main(input);
        } catch (e) {
            // The reason is at the call site. What is here is that there is one.
        } finally {
            stamp(input, t0);
        }
    });
    process.stdin.on('error', () => {});
}

// One row per hook run in `.fankeel/build/timing/<date>.jsonl` (lib/timing.js),
// written after `main` has returned so its own cost is not in `ms`. Every
// failure here is swallowed: a hook that cannot say how long it took still ran.
function stamp(input, t0) {
    const ms = Date.now() - t0;
    try {
        const payload = parse(input);
        if (!payload) return;
        const registry = require('./registry.js');
        const root = registry.rootFor(payload);
        const entries = registry.readAll(root).entries;
        require('./timing.js').record(root, {
            at: t0,
            session: typeof payload.session_id === 'string' ? payload.session_id : null,
            hook: require('node:path').basename(process.argv[1] || '', '.js'),
            ms,
            activeSessions: entries.filter((e) => e.data.active === true).length,
            registryEntries: entries.length,
        });
    } catch (e) { /* the hook's own work is already done */ }
}
```

`parse` is declared below `run` in the same file; function declarations hoist, so no reorder is needed.

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/hook-timing.test.js tests/hook.test.js
```

- [ ] **Step 5: Commit**

```
git add lib/hook.js tests/hook-timing.test.js
git commit -m "feat: run() records how long each hook took"
```

## Task 3: stop.js says how many runs were slow

**Files:**
- Modify: `hooks/stop.js:28-49` — require `timing` and, after the registry session is found, write one stderr line when a run today went over 2 s
- Test: `tests/stop-timing.test.js`

**Interfaces:**
- Consumes: `timing.summarize(root, day, opts?)` from Task 1
- Produces: on stderr, only when `over2s > 0`, the line `fankeel timing: <runs> hook runs today, <over2s> over 2 s, median <medianMs> ms, max <maxMs> ms`; stdout unchanged.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

Create `tests/stop-timing.test.js` with:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const mkTmp = require('./tmp.js');
const timing = require('../lib/timing.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000f4';

function project(rows) {
  const root = mkTmp('fankeel-stop-timing-');
  const sessions = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(sessions, { recursive: true });
  fs.writeFileSync(path.join(sessions, SESSION + '.json'), JSON.stringify({
    task: 't', claims: [], stage: 'build', active: false, started: '2026-11-10T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  for (const ms of rows) {
    timing.record(root, { at: Date.now(), session: SESSION, hook: 'inject', ms, activeSessions: 1, registryEntries: 1 });
  }
  return root;
}

function fire(root) {
  return spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'Stop', stop_hook_active: true }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

test('stop reports the runs over 2 s on stderr and nothing on stdout', () => {
  const out = fire(project([100, 2500, 300]));
  assert.equal(out.status, 0);
  assert.equal(out.stdout, '');
  assert.match(out.stderr, /fankeel timing: 3 hook runs today, 1 over 2 s, median 300 ms, max 2500 ms/);
});

test('stop says nothing when no run was slow', () => {
  const out = fire(project([100, 200]));
  assert.equal(out.stderr, '');
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/stop-timing.test.js
```

Expected: the first test fails, stderr empty.

- [ ] **Step 3: Write the minimal implementation**

In `hooks/stop.js`, below `const hookusage = require('../lib/hookusage.js');`, add:

```js
const timing = require('../lib/timing.js');
```

Then in `main` of `hooks/stop.js`, directly after the line `if (!mine) return;`, add:

```js
    // 2026-11-09-parallel-session-contention: whether the hooks slow down as
    // sessions pile up. One line, and only when a run went over SLOW_MS.
    try {
        const sum = timing.summarize(root, new Date().toISOString().slice(0, 10));
        if (sum.over2s > 0) {
            process.stderr.write('fankeel timing: ' + sum.runs + ' hook runs today, ' + sum.over2s +
                ' over 2 s, median ' + sum.medianMs + ' ms, max ' + sum.maxMs + ' ms\n');
        }
    } catch (e) { /* housekeeping */ }
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/stop-timing.test.js tests/stop-hook.test.js tests/stop.test.js
```

- [ ] **Step 5: Commit**

```
git add hooks/stop.js tests/stop-timing.test.js
git commit -m "feat: stop.js reports hook runs over 2 s"
```

## Coverage

| promise | task |
|---|---|
| hook 每次記下花了幾秒 — `.fankeel/build/timing` 不存在，還沒做 | Task 1, Task 2 |
| 每個 hook 結束時 append 一行 {at, session, hook, ms, activeSessions, registryEntries} 到 .fankeel/build/timing/<date>.jsonl | Task 2 (the append is in `run`, which every `.js` hook ends with; the file format and write in Task 1) |
| stop.js 摘要超過 2 秒的次數 | Task 3 |
| 完成標準：一個測試跑一次 hook 後 timing 檔多一行且欄位齊全 | Task 2 |
| 判決的 would-flip 條件（8 個並跑時中位數 ≥2 秒）可以從這個檔算出來 | Task 1 (`summarize(root, day, { minActive: 8 })`, `medianMs` against `SLOW_MS`) |
