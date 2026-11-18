---
status: design-intent
last_verified: 2026-11-18
---

# Stall snapshot parent column Implementation Plan

**Goal:** every `top` row of a stall snapshot names its parent process's `name` and `cmd`, so the next 2.3 GiB `grep.exe` reading stdin shows the pipeline that fed it.
**Architecture:** `busiest()` in `lib/stall.js` already holds the whole second listing (pid, ppid, name, cmd on both the CIM and the `ps` path, `lib/stall.js:92`, `lib/stall.js:74-82`); it indexes that listing by pid and adds `parent: { name, cmd } | null` to each ranked row. A new helper `parentOf()` refuses pid 0, an exited parent, and a reused ppid (parent started 10 s or more after its child, the same slack `busiest()` already uses for reused pids at `lib/stall.js:138`). The parent's `cmd` keeps 1000 characters, the row's own `cmd` stays at 200 (`lib/stall.js:144`).
**Tech Stack:** Node >= 22.13 (`package.json:8`), CommonJS, `node:test` + `node:assert/strict`.
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md) — this group argues from `docs/90-agent/judgements/2026-11-18-search-scope.md` `pick:` item (3), which the design adopts ("搜尋範圍照 judgements/2026-11-18-search-scope.md 的 pick").
**Planned at:** d33c7abd4

## Global Constraints

- Node `>=22.13` (`package.json:8`); no new dependency (`CONTRIBUTING.md:41`).
- No new exported name: `lib/stall.js` keeps `module.exports = { snap }` (`lib/stall.js:469`; `CONTRIBUTING.md:37`).
- `lib/stall.js` style: `'use strict'`, CommonJS `require('node:…')`, 4-space indent, single quotes; the test file follows `tests/stall-snap.test.js` (4-space indent).
- Every OS call in a stall test is a faked probe member — nothing lists processes, runs git or opens a socket (`tests/stall-snap.test.js:3-4`); scratch directories come from `tests/tmp.js` and `CLAUDE_CONFIG_DIR` is pointed at one before `lib/stall.js` is required (`tests/stall-snap.test.js:13-14`).
- The record's top-level keys stay exactly `['at', 'platform', 'repo', 'uptimeS', 'cpu', 'mem', 'top', 'fankeel', 'gitMs', 'gitTimeout', 'netMs', 'remote', 'alert', 'errors']` (`tests/stall-snap.test.js:18`); the new field lives inside each `top` row only.
- A row's own `cmd` stays cut at 200 characters (`lib/stall.js:144`, asserted at `tests/stall-snap.test.js:93`); `top` keeps 10 rows, 25 on alert (`lib/stall.js:23-24`).
- Readers of `top` rows pick fields by name and ignore the rest: `scripts/suite.js:208-209` (`name, pid, cpu, mem`), `lib/stall-report.js:157-159` (by name). They need no change.
- The implementer runs only `node --test tests/stall-parent.test.js` and `node --test tests/stall-snap.test.js` (Task 1 step 5); the parent session runs the fast suite (`npm run test:fast`) before committing the group.
- Commit messages: conventional prefix (`feat: …`), ending in the Co-Authored-By line the session gives.

## Risks

- `tests/stall-snap.test.js:73` deep-equals `rec.top[0]` to `{ pid, ppid, name, cpu, mem, started, cmd }`; with `parent` added the row also carries `parent: { name: 'proc1', cmd: 'proc1' }` (pid 1 is in that fixture's listing), so the assertion would go red — Task 1 — step 5 updates that one line to include `parent`. No other test asserts a whole `top` row (`tests/stall-snap.test.js:250`, `tests/suite-stall.test.js:58` pick fields).
- Windows reuses the pid of an exited parent, so `ppid` can name an unrelated later process — Task 1 — the started-time check in `parentOf()`, test `a parent that started after its child is a reused pid`.
- Snapshot size: 25 alert rows × 1000 characters of parent `cmd` adds up to ~25 KB per record against the 20 MB cap the prune enforces (`lib/stall.js:21`, `lib/stall.js:212-232`) — Task 1 — none needed; the cap already bounds the directory.

## Task 1: `top` rows carry their parent's name and command line

**Files:**
- Modify: `lib/stall.js` — `PARENT_CMD` constant and `parentOf()` helper above `busiest()`; `busiest()` indexes the second listing by pid and adds `parent` to each row
- Read: `tests/tmp.js` — scratch directories
- Read: `docs/90-agent/judgements/2026-11-18-search-scope.md` — pick (3) and its `### 這次的 2.3 GiB grep` section
- Test: `tests/stall-parent.test.js`
- Test: `tests/stall-snap.test.js` — the `:73` whole-row assertion gains `parent`; its probe-faking pattern is the one `stall-parent` copies

**Interfaces:**
- Consumes: none
- Produces: each element of a snapshot record's `top` array gains `parent: { name: string, cmd: string } | null` after `cmd`; `cmd` there is cut at `PARENT_CMD` (1000) characters. Not in `## 共用介面`: no other group reads it.

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/stall-parent.test.js`:

In `tests/stall-parent.test.js`, the whole file:

```js
'use strict';
// lib/stall.js busiest() through snap(): each top row names its parent's
// name and command line, so a grep reading stdin shows the pipeline that fed
// it (docs/90-agent/judgements/2026-11-18-search-scope.md, pick 3). Every
// probe member is faked, as in tests/stall-snap.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-parent-cfg-');
const stall = require('../lib/stall.js');

const AT = Date.parse('2026-11-18T01:39:18Z');
const tick = (busy, idle) => ({ model: 'fake', speed: 1, times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } });
const proc = (pid, ppid, name, started, cmd) => ({ pid, ppid, name, cpuS: 10, mem: 1048576, started, cmd });

// Both listings hold the same rows; each pid in `busy` spends one more
// cpu-second in the second, so it ranks above the idle ones.
function listing(rows, busy) {
    const first = rows.map((r) => ({ ...r }));
    const second = rows.map((r) => (busy.includes(r.pid) ? { ...r, cpuS: r.cpuS + 1 } : { ...r }));
    return { first, second, ms: 2000 };
}

function probe(sample) {
    let calls = 0;
    return {
        platform: 'linux',
        now: () => AT,
        wait: async () => {},
        cpus: () => (calls++ === 0 ? [tick(1000, 9000), tick(1000, 9000)] : [tick(1300, 9700), tick(1300, 9700)]),
        mem: () => ({ free: 1, total: 2 }),
        uptime: () => 1,
        exec: async () => ({ code: 1, stdout: '', stderr: '', timedOut: false, error: null }),
        sample: async () => sample,
        git: async () => ({ ms: 1 }),
        net: async () => 1,
        nodeProcs: () => [],
        roots: () => [],
        worktrees: async () => [],
        tmpdirs: () => [],
        agentDirs: () => 0,
        remote: async () => null,
    };
}

async function snap(sample) {
    const dir = tmp('fankeel-stall-parent-');
    return (await stall.snap({ dir, repo: dir, now: AT, probe: probe(sample) })).rec;
}
const rowOf = (rec, pid) => rec.top.find((x) => x.pid === pid);

test('a top row carries its parent\'s name and command line', async () => {
    const pipe = 'bash -c "cat dump.html | grep -o \'class=.\\{0,2600\\}\'"';
    const rec = await snap(listing([
        proc(33116, 900, 'bash.exe', AT - 120000, pipe),
        proc(40112, 33116, 'grep.exe', AT - 54000, 'grep.exe -o "class=.\\{0,2600\\}"'),
    ], [40112]));
    assert.deepEqual(rowOf(rec, 40112).parent, { name: 'bash.exe', cmd: pipe });
    assert.equal(rowOf(rec, 33116).parent, null, 'ppid 900 is in neither listing: it has exited');
    assert.deepEqual(Object.keys(rowOf(rec, 40112)), ['pid', 'ppid', 'name', 'cpu', 'mem', 'started', 'cmd', 'parent']);
});

test('the parent keeps 1000 characters of its command line, the row its own 200', async () => {
    const wrapper = 'bash -c "source /c/Users/u/.claude/shell-snapshots/snapshot-bash.sh && eval \'' + 'x'.repeat(1500) + '\'"';
    const rec = await snap(listing([
        proc(50, 1, 'bash.exe', AT - 120000, wrapper),
        proc(51, 50, 'grep.exe', AT - 60000, 'grep.exe ' + 'y'.repeat(400)),
    ], [51]));
    const row = rowOf(rec, 51);
    assert.equal(row.cmd.length, 200);
    assert.equal(row.parent.cmd, wrapper.slice(0, 1000));
});

test('a parent that started after its child is a reused pid', async () => {
    const rec = await snap(listing([
        proc(60, 1, 'late.exe', AT - 1000, 'late.exe'),
        proc(61, 60, 'child.exe', AT - 60000, 'child.exe'),
        proc(70, 1, 'jitter.exe', AT - 55000, 'jitter.exe'),
        proc(71, 70, 'kid.exe', AT - 60000, 'kid.exe'),
    ], [61, 71]));
    assert.equal(rowOf(rec, 61).parent, null, 'started 59 s after its child: not its parent');
    assert.deepEqual(rowOf(rec, 71).parent, { name: 'jitter.exe', cmd: 'jitter.exe' }, '5 s is listing jitter, not reuse');
});

test('ppid 0 is no parent, and a parent with no start time or command line still counts', async () => {
    const rec = await snap(listing([
        proc(0, 0, 'System Idle Process', null, null),
        proc(4, 0, 'System', null, null),
        proc(700, 4, 'smss.exe', null, null),
    ], [4, 700]));
    assert.equal(rowOf(rec, 0), undefined, 'pid 0 never ranks');
    assert.equal(rowOf(rec, 4).parent, null);
    assert.deepEqual(rowOf(rec, 700).parent, { name: 'System', cmd: '' });
});
```

2. Run it and watch it fail:

```
node --test tests/stall-parent.test.js
```

Expected: all four tests fail — `rowOf(...).parent` is `undefined`, and the key list lacks `'parent'`.

3. Write the minimal implementation. In `lib/stall.js`, directly above the comment block that opens `// Every process in the second listing with the share of all cpus it spent` (line 126), add:

In `lib/stall.js`, above `busiest()`:

```js
// How much of a parent's command line a top row keeps. A Bash tool call is
// `bash -c` around a ~150-character `source` of a shell snapshot before the
// command itself, so the row's own 200 would cut the pipeline that fed the
// child: docs/90-agent/judgements/2026-11-18-search-scope.md, pick 3.
const PARENT_CMD = 1000;

// The listing row of x's parent as { name, cmd }, or null. pid 0 is no
// parent; a ppid missing from the listing has exited; one that started 10 s
// or more after its child is a reused pid (the slack busiest() gives a pid's
// own start time). A missing start time on either side cannot refute it.
function parentOf(byPid, x) {
    if (!(x.ppid > 0) || x.ppid === x.pid) return null;
    const p = byPid.get(x.ppid);
    if (!p) return null;
    if (Number.isFinite(p.started) && Number.isFinite(x.started) && p.started - x.started >= 10000) return null;
    return { name: String(p.name || ''), cmd: String(p.cmd || '').slice(0, PARENT_CMD) };
}
```

4. In `lib/stall.js`, inside `busiest()`, replace the opening lines and the row literal (lines 131-145) with:

In `lib/stall.js`, `busiest()` from `const secs` through the `out.push` call:

```js
    const secs = sample.ms > 0 ? sample.ms / 1000 : WINDOW_MS / 1000;
    const before = new Map(sample.first.map((x) => [x.pid, x]));
    const byPid = new Map(sample.second.map((x) => [x.pid, x]));
    const out = [];
    for (const x of sample.second) {
        if (!(x.pid > 0)) continue; // pid 0 is Windows' System Idle Process: idle time, not load
        const o = before.get(x.pid);
        const same = o && (o.started == null || x.started == null || Math.abs(o.started - x.started) < 10000);
        const d = Number(x.cpuS) - (same ? Number(o.cpuS) : 0);
        const spent = Number.isFinite(d) && d > 0 ? d : 0;
        out.push({
            pid: x.pid, ppid: x.ppid, name: x.name, cpu: round1((spent / (secs * ncpu)) * 100),
            mem: Number(x.mem) || 0, started: Number.isFinite(x.started) ? x.started : null,
            cmd: String(x.cmd || '').slice(0, 200),
            parent: parentOf(byPid, x),
        });
    }
```

The `return out.sort(...)` line after it is unchanged. Also extend the comment above `busiest()` with one sentence at its end: `Each row names its parent (parentOf) so a process reading stdin shows what fed it.`

5. Update the whole-row assertion in `tests/stall-snap.test.js` (test `one snap appends one JSON line holding every field`): pid 1 (`proc1`) is in that fixture's listing, so row 30 now names it. Replace line 73 with:

In `tests/stall-snap.test.js`, line 73:

```js
    assert.deepEqual(rec.top[0], { pid: 30, ppid: 1, name: 'proc30', cpu: 30, mem: 30 * MIB, started: AT - 60000, cmd: 'proc30', parent: { name: 'proc1', cmd: 'proc1' } });
```

6. Run both files and watch them pass:

```
node --test tests/stall-parent.test.js
node --test tests/stall-snap.test.js
```

Expected: `stall-parent` 4/4 pass; every test in `stall-snap` passes.

7. Commit:

```
git add lib/stall.js tests/stall-parent.test.js tests/stall-snap.test.js
git commit -m "feat: stall snapshot top rows name their parent process"
```

## Coverage

| promise | task |
|---|---|
| (3) `lib/stall.js` 的 `top` 每列補記父程序的 `name` 與 `cmd`。 | Task 1 |
| 補一個 `parent: { name, cmd }` 就能在下次看到整條 pipeline。父程序的 `cmd` 多半是 `bash -c` 加一長串包裝，200 字可能切在重點之前，長度由 plan 決定。 | Task 1 — `PARENT_CMD` = 1000 |
