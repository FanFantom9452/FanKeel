---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 G land Implementation Plan

**Goal:** `land.js clean` closes every process under the session's claude process, a `chore: release x.y.z` commit counts as a release, and land checks every retro evidence quote against the transcript before the user sees the diff.
**Architecture:** lib/reap.js gains an all-image listing (`processes('*')`) and a ppid walk (`descendants`); scripts/land.js finds the session's claude pid (Claude Code's `sessions/` row, else the registry's `pid`), checks it is alive and is the same process, and closes its tree with `taskkill /T /F` on win32, leaving land's own ancestors, claude's boot-time children and shared serves. scripts/version.js and lib/release.js widen one regex each. scripts/cite-check.js gets a `--retro` mode that numbers turns exactly as `conversation.js --tools --format jsonl` does.
**Tech Stack:** Node >= 22.13 (package.json:8), `node:test`, `node:assert/strict`, no dependencies; PowerShell `Get-CimInstance Win32_Process` on win32, `ps -eo` elsewhere (lib/reap.js:20-40).
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

Upstream binds (design `## Upstream binds`): each task's brief names its TODO file — Task 1 `docs/90-agent/todo/land-21.md`, Task 2 `docs/90-agent/todo/land-22.md`, Task 3 `docs/90-agent/todo/retro-3.md` plus `docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md:107` — and the implementer reads them first; where an entry's 完成條件 or the judgement says more than this plan, they win. Task 3 also carries land-22's skill sentence and land-21's skill paragraph, so that only one task writes `skills/fankeel-land/SKILL.md`.

## Global Constraints

- Node `>=22.13` (package.json:8); no dependencies may be added — package.json has none.
- `'use strict';` heads every file in `lib/`, `scripts/` and `tests/`; four-space indent in every file this plan touches.
- Every exported name is imported by something (tests/source.test.js:144): `descendants` is imported by scripts/land.js; cite-check's new `checkRetro` and `turnsFrom` by tests/cite-check.test.js.
- A test that spawns processes or runs git-heavy setup carries `@slow` in its name: `test:fast` skips that pattern (package.json:12, `--test-skip-pattern=@slow`).
- Tests work in directories from `tests/tmp.js`, never in this repository (tests/version.test.js:8-9).
- Every `spawn`/`spawnSync` passes `windowsHide: true` (lib/reap.js:27, scripts/station.js:227).
- An implementer runs only its own test file: `node --test tests/<file>.test.js`; the parent runs `suite.js --fast` before committing a group.
- A release commit's subject is `chore: <x.y.z>` (scripts/version.js:97-103); after Task 2 `chore: release <x.y.z>` reads the same.
- The station serve is shared and never closed (scripts/land.js:52-57, docs/03-decisions/2026-11-11-land-close-residue.md).
- Nothing here edits a TODO entry file; entries close through `record.js write` at land (index line 43).

## Risks

- `data.pid` exists only once a hook has touched the session (lib/registry.js:548-549, `touch` with `sight.pid` from `CLAUDE_PID`, lib/live.js:270-277); `task.js start` writes none (no `.pid` in scripts/task.js). — Task 1 — with no live pid, `procLines` closes only what it closed before and prints `process tree not closed: <why>`; the existing tests pin that nothing else changes.
- Claude Code 2.1.319 writes `sessions/<pid>.<hash>.key` and no `<pid>.json` (lib/live.js:239-240), so `runningSessions` is usually empty and the registry `pid` is the real path; the 60 s `startedAt` window for the `<pid>.json` path is unmeasured. — Task 1 — the identity check on the registry path is `keyAlive(configDir, pid, data.key)` when `data.key` is set, and the process started no later than `data.updated`; the implementer opens one real `sessions/` file on this machine before trusting the `startedAt` branch, and narrows the window if `startedAt` turns out to be the process's own creation time.
- Claude Code starts MCP servers as its own children; closing them would break the live session. — Task 1 — children of claude that started within `BOOT_MS` (30 000 ms, `FANKEEL_BOOT_MS` for tests) of claude itself are spared with their subtrees; an MCP server reconnected later in the session is closed. The skill paragraph says so.
- `$(if …)` inside the PowerShell hashtable, and the default 1 MB `spawnSync` buffer for an all-process listing. — Task 1 — the `processes('*')` test runs first; `maxBuffer` is raised to 64 MB.
- The retro reads the markdown output, which numbers no turns (lib/conversation.js:243-275), so its `turn <n>` was a count it made by eye. — Task 3 — the agent file moves its read to `--format jsonl`, one turn a line, and cite-check numbers turns from the same `turnsOf(entries, { tools: true })`.

## Task 1: land.js clean closes the session's process tree

**Files:**
- Modify: `lib/reap.js` — `processes('*')` lists every image; new `descendants`
- Modify: `scripts/land.js` — `procLines` adds the claude-process tree; `clean` passes the session id
- Read: `lib/live.js` — `running`, `runningSessions`, `keyAlive`, `liveConfigDir`
- Read: `lib/registry.js` — `touch` writes `pid`, `key`, `updated` (:539-579); `update(root, id, fn)` for the test
- Read: `scripts/station.js` — `killTree` (:225-236) and the stop route's pid check (:1446-1449), the pattern copied
- Read: `docs/90-agent/todo/land-21.md` — 完成條件
- Test: `tests/land-clean-procs.test.js`

**Interfaces:**
- Consumes: none
- Produces: `processes(list, fail)` in lib/reap.js — with `list === '*'` returns every process as `{ pid, ppid, name, cmd, started }[]` (plus `ws`), `cmd` a string, `''` where the OS hides it; `descendants(procs, rootPid, exceptPids = []) → number[]` in lib/reap.js — every pid below `rootPid` by `ppid`, `rootPid` left out, cycle-safe, `exceptPids` and their subtrees left out, a child listed as started before its parent not followed (a reused pid). Group I uses both (index `## 共用介面`).

**Dispatch:** implementer, opus — architectural floor

**Flows:** none

1. Write the failing tests. In `tests/land-clean-procs.test.js`, after the `ended` helper (line 48), add:

In `tests/land-clean-procs.test.js`, below `const ended = …`, add:

```js
const reap = require('../lib/reap.js');
const until = async (ok, what) => {
    for (let i = 0; i < 100; i++) {
        if (ok()) return;
        await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error('timed out waiting for ' + what);
};

// land-21: the ppid walk land.js clean closes a session's tree with.
test('descendants walks the ppid tree, leaves out an excepted subtree, a reused pid and a loop', () => {
    const P = (pid, ppid, started) => ({ pid, ppid, started, name: 'x', cmd: '' });
    const procs = [P(10, 1, 100), P(11, 10, 200), P(12, 11, 300), P(13, 10, 200), P(14, 13, 250), P(15, 10, 50), P(16, 17, 400), P(17, 16, 400)];
    const sorted = (a) => a.slice().sort((x, y) => x - y);
    assert.deepEqual(sorted(reap.descendants(procs, 10)), [11, 12, 13, 14]);
    assert.deepEqual(sorted(reap.descendants(procs, 10, [13])), [11, 12]);
    assert.deepEqual(reap.descendants(procs, 16), [17]);
    assert.deepEqual(reap.descendants(procs, 99), []);
});

test("processes('*') lists every image, each with a pid, a ppid and a string cmd @slow", () => {
    const all = reap.processes('*');
    const me = all.find((p) => p.pid === process.pid);
    assert.ok(me, 'this test process is listed');
    assert.equal(me.ppid, process.ppid);
    assert.ok(all.every((p) => Number.isInteger(p.pid) && typeof p.cmd === 'string'));
    assert.ok(new Set(all.map((p) => p.name)).size > 1, 'more than one image name');
});

// land-21 完成條件: a fake claude starts, after its boot window, a `--test`
// run in the main checkout with a browser stand-in under it, a long-running
// process of another image (the background shell's place) and a station serve;
// the child it starts at boot stands for an MCP server. A process outside it
// stands for another session.
const FAKE_TEST = [
    "'use strict';",
    "const fs = require('node:fs');",
    "const { spawn } = require('node:child_process');",
    'const [out, profile] = process.argv.slice(2);',
    "const chrome = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--headless=new', '--user-data-dir=' + profile], { stdio: 'ignore', windowsHide: true });",
    'fs.writeFileSync(out, JSON.stringify({ chrome: chrome.pid }));',
    'setInterval(() => {}, 1000);',
].join('\n');
const FAKE_CLAUDE = [
    "'use strict';",
    "const fs = require('node:fs');",
    "const path = require('node:path');",
    "const { spawn } = require('node:child_process');",
    'const [dir, plugin, repo] = process.argv.slice(2);',
    "const opt = { stdio: 'ignore', windowsHide: true };",
    "const idle = (...marks) => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', ...marks], opt);",
    "const pids = { mcp: idle('mcp-stand-in').pid };",
    'const wait = setInterval(() => {',
    "    if (!fs.existsSync(path.join(dir, 'go'))) return;",
    '    clearInterval(wait);',
    "    pids.test = spawn(process.execPath, [path.join(dir, 'fake-test.js'), path.join(dir, 'test.json'), path.join(dir, 'fankeel-budget-chrome-x'), '--test'], { ...opt, cwd: repo }).pid;",
    "    pids.sleep = (process.platform === 'win32' ? spawn('ping', ['-n', '3600', '127.0.0.1'], opt) : spawn('sleep', ['3600'], opt)).pid;",
    "    pids.station = idle(path.join(plugin, 'scripts', 'station.js'), 'serve').pid;",
    "    fs.writeFileSync(path.join(dir, 'pids.json'), JSON.stringify(pids));",
    '}, 100);',
    'setInterval(() => {}, 1000);',
].join('\n');

test('clean closes the tree under the session claude process, and leaves its boot children, the station and another session @slow', async () => {
    const { dir } = started('false');
    const helpers = tmp('fankeel-landproc-fake-');
    fs.writeFileSync(path.join(helpers, 'fake-test.js'), FAKE_TEST);
    fs.writeFileSync(path.join(helpers, 'fake-claude.js'), FAKE_CLAUDE);
    const claude = spawn(process.execPath, [path.join(helpers, 'fake-claude.js'), helpers, PLUGIN, dir], { windowsHide: true, stdio: 'ignore' });
    const other = idler(path.join(dir, 'elsewhere.js'));
    const read = (f) => JSON.parse(fs.readFileSync(path.join(helpers, f), 'utf8'));
    let pids = {};
    let kid = {};
    process.env.FANKEEL_BOOT_MS = '1500';
    try {
        await settle();
        assert.ok(registry.update(dir, A, (d) => { d.pid = claude.pid; d.updated = new Date().toISOString(); delete d.key; }));
        await new Promise((r) => setTimeout(r, 2000));
        fs.writeFileSync(path.join(helpers, 'go'), '');
        await until(() => fs.existsSync(path.join(helpers, 'pids.json')) && fs.existsSync(path.join(helpers, 'test.json')), 'the fake claude to start its work');
        pids = read('pids.json');
        kid = read('test.json');
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        for (const pid of [pids.test, kid.chrome, pids.sleep]) assert.match(res.text, new RegExp('^closed ' + pid + ' ', 'm'));
        assert.match(res.text, new RegExp('^left ' + pids.station + ' \\d+[mh] .*\\(shared station\\)$', 'm'));
        assert.doesNotMatch(res.text, new RegExp('^closed (' + [pids.mcp, claude.pid, other.pid, pids.station].join('|') + ') ', 'm'));
        await until(() => ![pids.test, kid.chrome, pids.sleep].some(alive), 'the tree to end');
        for (const pid of [pids.mcp, pids.station, other.pid, claude.pid]) assert.equal(alive(pid), true, 'pid ' + pid + ' was closed');
    } finally {
        delete process.env.FANKEEL_BOOT_MS;
        for (const pid of [pids.mcp, pids.test, pids.sleep, pids.station, kid.chrome, other.pid, claude.pid]) {
            try { process.kill(pid, 'SIGKILL'); } catch (e) { /* already gone */ }
        }
    }
});

test('a registry pid that is not alive closes no tree and says why @slow', () => {
    const { dir } = started('false');
    assert.ok(registry.update(dir, A, (d) => { d.pid = 2147483646; d.updated = new Date().toISOString(); }));
    const res = land.main(['clean', '--session', A, '--root', dir]);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, /^process tree not closed: no live claude process for this session$/m);
});
```

2. Run it and watch it fail.

```
node --test tests/land-clean-procs.test.js
```

Expected: `descendants is not a function`; `processes('*')` returns `[]` (no image is named `*`); the tree test finds no `closed` line for the `--test` stand-in.

3. Write the listing and the walk. In `lib/reap.js`, replace the header lines 6-8 and the whole `processes` function (lines 18-40) with:

In `lib/reap.js`, lines 6-8 and 18-40, replace with:

```js
// They are found by the profile on their command line, never by parentage.
// processes(list) lists any image name, or every process with '*'; carrying()
// matches a command line by path and descendants() walks ppid down from one
// pid: scripts/land.js clean closes this task's processes with them (land-21).

// list: image names (default browsers), or '*' for every process, each then
// with a string `cmd` ('' where the OS hides it) so a parent chain has no
// holes; fail(why) hears a listing that failed.
// FANKEEL_REAP_BIN lets a test point the listing at a program that is not there.
function processes(list, fail) {
    const bad = (why) => { if (fail) fail(why); return []; };
    const every = list === '*';
    const want = every ? null : list || names();
    if (process.platform === 'win32') {
        const filter = every ? '' : ' -Filter "' + want.map((n) => "Name='" + n.replace(/'/g, '') + "'").join(' OR ') + '"';
        const ps = 'Get-CimInstance Win32_Process' + filter + ' | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; ppid = $_.ParentProcessId; ws = [int64]$_.WorkingSetSize; name = $_.Name;'
            + " started = $(if ($_.CreationDate) { [int64]($_.CreationDate.ToUniversalTime() - [datetime]'1970-01-01').TotalMilliseconds } else { 0 }); cmd = $_.CommandLine } } | ConvertTo-Json -Compress";
        const r = spawnSync(process.env.FANKEEL_REAP_BIN || 'powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps],
            { encoding: 'utf8', windowsHide: true, timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
        if (r.error || r.status !== 0) return bad('powershell ' + (r.error ? r.error.message : 'exited ' + r.status));
        if (!r.stdout || !r.stdout.trim()) return [];
        let got;
        try { got = JSON.parse(r.stdout); } catch (e) { return bad('powershell printed no JSON'); }
        const rows = (Array.isArray(got) ? got : [got]).filter(Boolean);
        return every
            ? rows.filter((p) => Number.isInteger(p.pid)).map((p) => ({ ...p, cmd: typeof p.cmd === 'string' ? p.cmd : '' }))
            : rows.filter((p) => typeof p.cmd === 'string');
    }
    const r = spawnSync(process.env.FANKEEL_REAP_BIN || 'ps', ['-eo', 'pid=,ppid=,rss=,etimes=,args='], { encoding: 'utf8', windowsHide: true, timeout: 30000, maxBuffer: 64 * 1024 * 1024 });
    if (r.error || r.status !== 0) return bad('ps ' + (r.error ? r.error.message : 'exited ' + r.status));
    const now = Date.now();
    return r.stdout.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
        .map((m) => ({ pid: Number(m[1]), ppid: Number(m[2]), ws: Number(m[3]) * 1024, name: path.basename(m[5].split(/\s/)[0]), started: now - Number(m[4]) * 1000, cmd: m[5] }))
        .filter((p) => every || want.includes(p.name));
}

// Every pid below rootPid by ppid, rootPid itself left out. A child listed as
// started before its parent is a reused pid, not a child — Windows keeps a dead
// parent's pid in ParentProcessId — so it is not followed. exceptPids and all
// under them are left out; a ppid loop ends at the first pid seen twice.
function descendants(procs, rootPid, exceptPids = []) {
    const byPid = new Map();
    for (const p of procs || []) if (p && Number.isInteger(p.pid)) byPid.set(p.pid, p);
    const kids = new Map();
    for (const p of byPid.values()) {
        if (p.pid === p.ppid) continue;
        if (!kids.has(p.ppid)) kids.set(p.ppid, []);
        kids.get(p.ppid).push(p);
    }
    const skip = new Set(exceptPids);
    const seen = new Set([rootPid]);
    const out = [];
    const queue = [rootPid];
    while (queue.length) {
        const at = queue.shift();
        const parent = byPid.get(at);
        for (const c of kids.get(at) || []) {
            if (seen.has(c.pid) || skip.has(c.pid)) continue;
            if (parent && Number.isFinite(parent.started) && Number.isFinite(c.started) && c.started < parent.started) continue;
            seen.add(c.pid);
            out.push(c.pid);
            queue.push(c.pid);
        }
    }
    return out;
}
```

In `lib/reap.js`, the last line, export it:

```js
module.exports = { processes, select, carrying, descendants, kill, sweep, staleDirs };
```

4. Write the tree close. In `scripts/land.js`, first replace lines 44-77 — from `const NODE` through the end of `procLines` — with the block below, then add `const live = require('../lib/live.js');` after line 42 (`const { removeWorktree } = require('../lib/worktree.js');`):

In `scripts/land.js`, lines 44-77, replace with:

```js
const NODE = [process.platform === 'win32' ? 'node.exe' : 'node'];
const cut = (cmd) => cmd.replace(/\s+/g, ' ').trim().slice(0, 80);
const ago = (ms) => (ms < 3600e3 ? Math.round(ms / 60e3) + 'm' : Math.round(ms / 3600e3) + 'h');

// Judgement 2026-11-10-land-close-agent-residue: a node process whose command
// line names this task's worktree or scratch is this task's and is closed; one
// that names only the repository may be another session's and is listed.
// docs/99-archive/2026-11-15-stall-watch-design.md §3: a `tune.js serve`
// naming this task's build dir is this task's too and is closed. One naming
// the plugin root is listed, never closed — the shared station runs from there
// (docs/03-decisions/2026-11-11-land-close-residue.md).
const PLUGIN = path.join(__dirname, '..');
const TUNE_SERVE = /tune\.js"?\s+serve\b/;
const STATION_SERVE = /station\.js"?\s+serve\b/;

// land-21 (docs/90-agent/plans/2026-11-25-todo-patrol-design.md §4): every
// process under the session's claude process is this task's too — a `node
// --test` in the main checkout, the browser under it, a background shell — and
// goes with its tree. Not: land's own ancestors, what claude started in its
// first BOOT_MS (its MCP servers), a station serve, a tune serve not naming
// this task's build dir; those last two are listed. No PID ledger.
const BOOT_MS = () => Number(process.env.FANKEEL_BOOT_MS) || 30000;
const SAME_START_MS = 60000;

// pid, its parent, its parent's parent… as far as the listing goes.
function ancestors(all, pid) {
    const byPid = new Map(all.map((p) => [p.pid, p]));
    const out = [pid];
    const seen = new Set(out);
    for (let p = byPid.get(pid); p && !seen.has(p.ppid) && byPid.has(p.ppid); p = byPid.get(p.ppid)) {
        seen.add(p.ppid);
        out.push(p.ppid);
    }
    return out;
}

// The session's claude process in the listing: Claude Code's own sessions/
// row, else the registry's `pid` (lib/registry.js touch). Alive, and the same
// process — scripts/station.js:1446-1449 checks only alive; a reused pid
// started later than the session was last seen.
function claudeOf(all, data, sessionId) {
    const configDir = data.configDir || live.liveConfigDir();
    const row = (live.runningSessions(configDir) || []).find((r) => r.sessionId === sessionId);
    const pid = row ? row.pid : Number(data.pid);
    if (!live.running(pid)) return { why: 'no live claude process for this session' };
    if (pid === process.pid) return { why: 'the claude pid is land.js itself' };
    const p = all.find((q) => q.pid === pid);
    if (!p) return { why: 'claude pid ' + pid + ' is not in the listing' };
    if (row && Number.isFinite(row.startedAt)) {
        if (Math.abs(p.started - row.startedAt) > SAME_START_MS) return { why: 'pid ' + pid + ' did not start with the session — reused' };
        return { proc: p };
    }
    if (data.key && !live.keyAlive(configDir, pid, data.key)) return { why: 'pid ' + pid + ' has no ' + data.key + ' — reused' };
    if (!(p.started <= Date.parse(data.updated))) return { why: 'pid ' + pid + ' started after the session was last seen — reused' };
    return { proc: p };
}

// { close: pids, left: procs, note } for the tree under the claude process.
function treeOf(all, data, sessionId, build, self) {
    const c = claudeOf(all, data, sessionId);
    if (!c.proc) return { close: [], left: [], note: 'process tree not closed: ' + c.why };
    const claude = c.proc;
    const boot = all.filter((p) => p.ppid === claude.pid && p.started - claude.started < BOOT_MS()).map((p) => p.pid);
    const except = [...self, ...boot];
    const byPid = new Map(all.map((p) => [p.pid, p]));
    const spared = (p) => STATION_SERVE.test(p.cmd) || (TUNE_SERVE.test(p.cmd) && !reap.carrying([p], [build]).length);
    const left = reap.descendants(all, claude.pid, except).map((pid) => byPid.get(pid)).filter(spared);
    return { close: reap.descendants(all, claude.pid, except.concat(left.map((p) => p.pid))), left, note: null };
}

// scripts/station.js:225: taskkill /T /F takes the subtree with its top on
// win32; elsewhere one pid. True when it is gone or was already.
function close(pid) {
    if (process.platform === 'win32') {
        const r = spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
        return r.status === 0 || r.status === 128 || !live.running(pid);
    }
    try {
        process.kill(pid, 'SIGKILL');
        return true;
    } catch (e) {
        return e.code === 'ESRCH';
    }
}

function procLines(root, data, where, sessionId) {
    let why = null;
    const all = reap.processes('*', (w) => { why = w; });
    if (why) return ['could not list processes: ' + why];
    const self = new Set(ancestors(all, process.pid));
    const nodes = all.filter((p) => NODE.includes(p.name) && !self.has(p.pid));
    const build = dirFor(root, data);
    const ours = new Set(reap.carrying(nodes, [where, taskScratch(root, data)]).map((p) => p.pid));
    for (const p of reap.carrying(nodes, [build])) if (TUNE_SERVE.test(p.cmd)) ours.add(p.pid);
    const tree = treeOf(all, data, sessionId, build, self);
    for (const pid of tree.close) ours.add(pid);
    const byPid = new Map(all.map((p) => [p.pid, p]));
    const mine = [...ours].map((pid) => byPid.get(pid)).filter(Boolean);
    const win = process.platform === 'win32';
    const topOf = (p) => {
        let t = p;
        const seen = new Set([t.pid]);
        while (win && ours.has(t.ppid) && byPid.has(t.ppid) && !seen.has(t.ppid)) {
            t = byPid.get(t.ppid);
            seen.add(t.pid);
        }
        return t;
    };
    const done = new Map();
    for (const p of mine) {
        const top = topOf(p);
        if (!done.has(top.pid)) done.set(top.pid, close(top.pid));
    }
    const stuck = new Set(mine.filter((p) => !done.get(topOf(p).pid)).map((p) => p.pid));
    const left = reap.carrying(nodes, [root, PLUGIN]).filter((p) => !ours.has(p.pid));
    for (const p of tree.left) if (!left.some((q) => q.pid === p.pid)) left.push(p);
    const leftLine = (p, note) => 'left ' + p.pid + ' ' + ago(Date.now() - p.started) + ' ' + cut(p.cmd) + note;
    const note = (p) => (STATION_SERVE.test(p.cmd) ? ' (shared station)' : TUNE_SERVE.test(p.cmd) ? ' (tune serve)' : '');
    return mine.filter((p) => !stuck.has(p.pid)).map((p) => 'closed ' + p.pid + ' ' + cut(p.cmd))
        .concat(mine.filter((p) => stuck.has(p.pid)).map((p) => leftLine(p, ' (could not close)')))
        .concat(left.map((p) => leftLine(p, note(p))))
        .concat(tree.note ? [tree.note] : []);
}
```

In `scripts/land.js`, in `clean()`, the `const lines = closingLines(…)` line (line 346 before these edits) passes the session id:

```js
    const lines = closingLines(root, sessionId, at.data).concat(procLines(root, at.data, at.where, sessionId));
```

5. Run it and watch it pass, the five tests that were there included.

```
node --test tests/land-clean-procs.test.js
```

6. Commit: `feat: land clean closes the session's process tree (land-21)`.

## Task 2: a chore: release x.y.z commit is a release

**Files:**
- Modify: `scripts/version.js` — `RELEASE` (:103) and the `since` regex in `changes` (:123) take an optional `release `
- Modify: `lib/release.js` — the version capture at :28 takes it too
- Read: `docs/90-agent/todo/land-22.md` — 完成條件
- Test: `tests/land-release.test.js`

**Interfaces:**
- Consumes: none
- Produces: `changes(root, since)` in scripts/version.js — unchanged shape `{ since: { sha, subject } | null, commits, unknown? }`; a subject `chore: release <x.y.z>` now counts as the release commit

**Dispatch:** implementer, opus — architectural floor

**Flows:** none

1. Write the failing test. In `tests/land-release.test.js`, below `const version = require('../scripts/version.js');` (line 20), add:

In `tests/land-release.test.js`, after line 20, add:

```js
const { unbumped } = require('../lib/release.js');

// land-22: f7d0c191f's `chore: release 0.253.0` went unseen, so the suite
// counted from 0.252.1 and refused the 0.254.0 land.
test('a commit titled chore: release 0.9.0 is the release to changes() and to unbumped() @slow', () => {
    const dir = tmp('fankeel-release-title-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '0.9.0' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'feat: base');
    fs.writeFileSync(path.join(dir, 'a.js'), "'use strict';\n");
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'chore: release 0.9.0');
    const found = version.changes(dir);
    assert.equal(found.since.subject, 'chore: release 0.9.0');
    assert.deepEqual(found.commits, []);
    assert.equal(version.changes(dir, '0.9.0').since.subject, 'chore: release 0.9.0');
    assert.equal(unbumped(dir), null);
    fs.writeFileSync(path.join(dir, 'b.js'), "'use strict';\n");
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'feat: more');
    assert.match(unbumped(dir), /^b\.js changed since the release commit "chore: release 0\.9\.0" and package\.json still says 0\.9\.0/);
    assert.equal(version.changes(dir).since.subject, 'chore: release 0.9.0');
});
```

2. Run it and watch it fail.

```
node --test tests/land-release.test.js
```

Expected: `found.since` is `null` (no subject matches `^chore: \d`).

3. Write the regexes. In `scripts/version.js`, replace lines 97-103 (the comment's `A release commit is` sentence through `RELEASE`) so they read:

In `scripts/version.js`, lines 97-103, replace with:

```js
// Derived rather than written down. A release commit is `chore: <x.y.z> ...`
// or `chore: release <x.y.z> ...` (land-22: 0.253.0 and 0.254.0 were titled
// the second way and went unseen), so the commits after the newest one are
// this release — a hand-kept changelog is a second copy of that, and the copy
// is the one that goes stale.
//
// Subjects only. A body belongs to the commit that carries it, and a list nobody
// can read to the end says less than a shorter one somebody does.
const RELEASE = /^chore: (?:release )?\d+\.\d+\.\d+\b/;
```

In `scripts/version.js`, in `changes`, line 123, replace the `want` line with:

```js
        const want = new RegExp('^chore: (?:release )?' + since.replace(/\./g, '\\.') + '\\b');
```

In `lib/release.js`, line 28, replace with:

```js
    const last = /^chore: (?:release )?(\d+\.\d+\.\d+)\b/.exec(found.since.subject)[1];
```

and in `lib/release.js` line 4, `A release commit is `chore: <x.y.z> ...`` becomes `A release commit is `chore: <x.y.z> ...` or `chore: release <x.y.z> ...``.

4. Run it and watch it pass: `node --test tests/land-release.test.js`, then `node --test tests/version.test.js` (it reads `changes`; it is not this task's file and must stay green).

5. Commit: `fix: a chore: release x.y.z commit counts as a release (land-22)`.

## Task 3: land checks the retro's evidence quotes before showing its diff

**Files:**
- Modify: `scripts/cite-check.js` — `--retro <file|->` with `--bundle <path> [--part <rel>]` or `--transcript <jsonl>`; new `turnsFrom`, `checkRetro`, `formatRetro`
- Modify: `agents/fankeel-retro.md` — the read moves to `--format jsonl`; what `turn <n>` counts
- Modify: `skills/fankeel-land/SKILL.md` — the retro step runs cite-check; §2a names the release title (land-22); the Processes paragraph (land-21)
- Read: `lib/conversation.js` — `turnsOf(entries, { tools, sidechain })` (:34-157), the numbering conversation.js prints
- Read: `lib/bundle.js` — `pack`, `unpack` (:29-54)
- Read: `lib/usage.js` — `entriesOf(file)` (:449)
- Read: `scripts/conversation.js` — how a bundle part is read (:86-117), copied
- Read: `docs/90-agent/todo/retro-3.md`, `docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md` — :107 and the bounds in retro-3's last section
- Test: `tests/cite-check.test.js`

**Interfaces:**
- Consumes: none (the skill text describes Task 1's and Task 2's behaviour; it reads none of their files)
- Produces: `node scripts/cite-check.js --retro <file|-> (--bundle <path> [--part <rel>] | --transcript <jsonl>)` — prints `cite-check: <k> evidence lines, <a> match, <b> do not`, then one `  line <i> turn <n> — <why>: "<quote>"` per miss, `<why>` one of `in turn <m>, not <n>`, `in no turn`, `empty quote`; exit 0 all match, 1 a miss, 2 usage. `turnsFrom(opts) → turn[]` and `checkRetro(text, turns) → { line, turn, quote, why }[]` exported from scripts/cite-check.js.

**Dispatch:** implementer, opus — architectural floor

**Flows:** none

1. Write the failing tests. In `tests/cite-check.test.js`, at the end of the file, add:

In `tests/cite-check.test.js`, append:

```js
const { checkRetro, turnsFrom } = require('../scripts/cite-check.js');
const bundle = require('../lib/bundle.js');

// retro-3: a retro's `evidence: turn <n> — "…"` lines checked against turn n
// of the same transcript, numbered as conversation.js --tools --format jsonl
// prints them (judgement 2026-11-25-claude-cookbook-borrow.md:107).
function transcript() {
    const dir = tmp('fankeel-cite-retro-');
    const at = '2026-11-25T10:00:00.000Z';
    const rows = [
        { type: 'user', timestamp: at, message: { content: '把收工的程序關掉' } },
        { type: 'assistant', timestamp: at, message: { id: 'm1', model: 'claude-opus', content: [{ type: 'text', text: '我先看 land.js 的 procLines' }] } },
        { type: 'assistant', timestamp: at, message: { id: 'm2', model: 'claude-opus', content: [{ type: 'tool_use', id: 't1', name: 'Read', input: { file_path: 'scripts/land.js' } }] } },
        { type: 'user', timestamp: at, message: { content: '不對，chrome 也要關' } },
    ];
    const file = path.join(dir, 'sid.jsonl');
    fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    return { dir, file };
}

const RETURN = [
    'retro: sid — 4 turns read, 3 hunks',
    'evidence: turn 4 — "chrome 也要關" · facet: 其他流程',
    '--- a/skills/fankeel-land/SKILL.md',
    'evidence: turn 1 — "chrome 也要關" · facet: 其他流程',
    'evidence: turn 2 — "這句沒有人說過" · facet: 鬼打牆',
    'evidence: turn 1 — "收工…關掉" · facet: 其他流程',
].join('\n');

test('checkRetro names the quote in another turn and the quote in none, and passes an elided one', () => {
    const turns = turnsFrom({ transcript: transcript().file });
    assert.equal(turns.length, 4);
    const r = checkRetro(RETURN, turns);
    assert.deepEqual(r.map((x) => [x.line, x.turn, x.why]), [
        [2, 4, null],
        [4, 1, 'in turn 4, not 1'],
        [5, 2, 'in no turn'],
        [6, 1, null],
    ]);
});

test('--retro over a bundle exits 1 and prints one line per wrong quote @slow', () => {
    const { dir, file } = transcript();
    const gz = path.join(dir, 'b.jsonl.gz');
    fs.writeFileSync(gz, bundle.pack(['sid'], [{ rel: 'sid.jsonl', file }], [], {}));
    const ret = path.join(dir, 'retro.md');
    fs.writeFileSync(ret, RETURN + '\n');
    const r = spawnSync(process.execPath, [SCRIPT, '--retro', ret, '--bundle', gz], { encoding: 'utf8' });
    assert.equal(r.status, 1, r.stderr);
    assert.deepEqual(r.stdout.trim().split('\n'), [
        'cite-check: 4 evidence lines, 2 match, 2 do not',
        '  line 4 turn 1 — in turn 4, not 1: "chrome 也要關"',
        '  line 5 turn 2 — in no turn: "這句沒有人說過"',
    ]);
});

test('--retro needs exactly one of --bundle and --transcript, and --part only with --bundle', () => {
    assert.ok(parseArgs(['--retro', 'r.md']).error);
    assert.ok(parseArgs(['--retro', 'r.md', '--bundle', 'b', '--transcript', 't']).error);
    assert.ok(parseArgs(['--retro', 'r.md', '--transcript', 't', '--part', 'p']).error);
    assert.equal(parseArgs(['--retro', '-', '--bundle', 'b']).retro, '-');
    assert.ok(parseArgs(['r.md', '--bundle', 'b']).error, 'a reader check takes no transcript');
});

// The land skill: the retro step runs it (retro-3), §2a names the release
// title (land-22), the Processes paragraph names the claude tree (land-21).
test('the land skill runs cite-check --retro before the 改進建議 question and names the release title', () => {
    const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-land', 'SKILL.md'), 'utf8');
    assert.match(skill, /cite-check\.js --retro <scratch>\/retro\.md --bundle <path>/);
    assert.ok(skill.indexOf('cite-check.js --retro') < skill.indexOf('改進建議'), 'checked before the question');
    assert.match(skill, /subject is `chore: <x\.y\.z>`/);
    assert.match(skill, /every process under this session's claude process/);
});
```

2. Run it and watch it fail.

```
node --test tests/cite-check.test.js
```

Expected: `checkRetro is not a function`; the CLI exits 2 with usage.

3. Write the mode. In `scripts/cite-check.js`, replace lines 12-24 (the usage comment block's command line through `FLAGS`) with:

In `scripts/cite-check.js`, lines 12-24, replace with:

```js
//   node scripts/cite-check.js [--root <repo>] [--sha <rev>] [--at <rev>] <file | ->
//   node scripts/cite-check.js --retro <file | -> (--bundle <path> [--part <rel>] | --transcript <jsonl>)
//
// --sha is the commit for a citation that carries no `@sha` of its own; --at
// is the tree "now" means, the working tree by default. Exit 0 when every
// citation matches, 1 when one does not, 2 on a usage error.
//
// --retro (retro-3, judgement 2026-11-25-claude-cookbook-borrow.md:107): a
// retro's `evidence: turn <n> — "…"` lines, each quote looked for in turn n of
// the bundle part (the first, the main transcript, by default) or raw
// transcript, numbered as `conversation.js --tools --format jsonl` prints them.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { resolveRef, quoteBeside } = require('../lib/refs.js');

const USAGE = 'usage: cite-check.js [--root <repo>] [--sha <rev>] [--at <rev>] <file | ->\n'
    + '       cite-check.js --retro <file | -> (--bundle <path> [--part <rel>] | --transcript <jsonl>)';
const FLAGS = { '--root': 'root', '--sha': 'sha', '--at': 'at', '--retro': 'retro', '--bundle': 'bundle', '--part': 'part', '--transcript': 'transcript' };
```

In `scripts/cite-check.js`, after `format` (line 184), add:

```js
// The turns conversation.js prints with --tools for the same part
// (scripts/conversation.js:86-117), in the same order: turn n is index n - 1.
function turnsFrom(o) {
    const { turnsOf } = require('../lib/conversation.js');
    if (o.bundle) {
        const { head, parts } = require('../lib/bundle.js').unpack(fs.readFileSync(o.bundle));
        const rel = o.part || head.files[0];
        if (!parts.has(rel)) throw new Error('no part ' + rel + ' in ' + o.bundle);
        return turnsOf(parts.get(rel), { tools: true, sidechain: /(^|\/)subagents\//.test(rel) }).turns;
    }
    const entries = require('../lib/usage.js').entriesOf(o.transcript);
    if (!entries) throw new Error('cannot read ' + o.transcript);
    return turnsOf(entries, { tools: true }).turns;
}

// agents/fankeel-retro.md: `evidence: turn <n> — "<quote>" · facet: <facet>`.
// A line citing a turn by number alone (one that held a secret) has no quote
// to check and is not counted.
const EVIDENCE = /^\s*evidence:\s*turn\s+(\d+)\s*[—–-]\s*"(.*)"\s*(?:·.*)?$/;
const tidy = (s) => String(s).replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

function checkRetro(text, turns) {
    const said = turns.map((t) => tidy(t.text || ''));
    const has = (k, quote) => k >= 0 && k < said.length && quoted([said[k]], quote);
    const out = [];
    text.split(/\r?\n/).forEach((l, i) => {
        const m = EVIDENCE.exec(l);
        if (!m) return;
        const turn = Number(m[1]);
        const quote = tidy(m[2]);
        const r = { line: i + 1, turn, quote: m[2], why: null };
        if (!flat(quote.replace(/…/g, ''))) r.why = 'empty quote';
        else if (!has(turn - 1, quote)) {
            const k = said.findIndex((s, j) => has(j, quote));
            r.why = k === -1 ? 'in no turn' : 'in turn ' + (k + 1) + ', not ' + turn;
        }
        out.push(r);
    });
    return out;
}

function formatRetro(results) {
    const bad = results.filter((r) => r.why);
    const out = ['cite-check: ' + results.length + ' evidence lines, ' + (results.length - bad.length) + ' match, ' + bad.length + ' do not'];
    for (const r of bad) out.push('  line ' + r.line + ' turn ' + r.turn + ' — ' + r.why + ': "' + r.quote + '"');
    return out.join('\n') + '\n';
}
```

In `scripts/cite-check.js`, replace `parseArgs` and `main` (lines 186-233, through the exports) with:

```js
function parseArgs(argv) {
    const out = { root: process.cwd(), sha: null, at: null, file: null, retro: null, bundle: null, part: null, transcript: null };
    for (let i = 0; i < argv.length; i++) {
        const key = FLAGS[argv[i]];
        if (key) {
            if (i + 1 >= argv.length) return { error: USAGE };
            out[key] = argv[++i];
        } else if (out.file === null && (argv[i] === '-' || !argv[i].startsWith('-'))) {
            out.file = argv[i];
        } else {
            return { error: USAGE };
        }
    }
    if (out.retro !== null) {
        if (out.file !== null || (out.bundle === null) === (out.transcript === null)) return { error: USAGE };
        if (out.part !== null && out.bundle === null) return { error: USAGE };
        return out;
    }
    if (out.file === null || out.bundle !== null || out.transcript !== null || out.part !== null) return { error: USAGE };
    // Handed to git as the front of an argument: one starting with `-` would be read as an option.
    for (const k of ['sha', 'at']) {
        if (out[k] !== null && out[k].startsWith('-')) return { error: '--' + k + ' is a commit, not an option: ' + out[k] };
    }
    return out;
}

function main(argv) {
    const args = parseArgs(argv);
    if (args.error) {
        process.stderr.write(args.error + '\n');
        return 2;
    }
    const source = args.retro !== null ? args.retro : args.file;
    let text;
    try {
        text = fs.readFileSync(source === '-' ? 0 : source, 'utf8');
    } catch (e) {
        process.stderr.write('cannot read ' + source + ': ' + e.message + '\n');
        return 2;
    }
    let results;
    try {
        results = args.retro !== null ? checkRetro(text, turnsFrom(args)) : checkReport(text, args);
    } catch (e) {
        process.stderr.write(e.message + '\n');
        return 2;
    }
    process.stdout.write(args.retro !== null ? formatRetro(results) : format(results));
    return results.some((r) => r.why) ? 1 : 0;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { findCites, checkReport, format, parseArgs, turnsFrom, checkRetro };
```

4. Write the agent's numbering, the lower edit first so the line numbers hold. In `agents/fankeel-retro.md`, lines 20-29, the two `conversation.js` read commands each gain `--format jsonl`, and the paragraph ends with the numbering sentence:

In `agents/fankeel-retro.md`, lines 20-29, replace with:

```md
`record.js session` wrote, every string already masked. Run
`node <plugin>/scripts/conversation.js --bundle <path> --list` for its parts,
then `node <plugin>/scripts/conversation.js --bundle <path> --part <id>.jsonl --tools --format jsonl`
from the project root and read what it prints: one turn a line — what the user
typed, what Claude wrote and every tool call and result, in order, with every
compaction marked. Open a `subagents/` part only where a hand-back you cite is
the evidence. A brief with no bundle reads
`node <plugin>/scripts/conversation.js --session <id> --tools --format jsonl` instead. A long
read comes back as `Output too large` with `Full output saved to: <file>`;
Read that file in parts rather than running the script again.
Turn `<n>` in an evidence line is line `<n>` of the main part's read, the
first line 1; a hand-back is cited by the tool-result turn that carries it
there. Land runs `cite-check.js --retro` on your return before the user sees
it, and a quote not in its turn is shown as not found.
```

In `agents/fankeel-retro.md`, line 97-98, replace with:

```md
`evidence: turn <n> — "<at most fifteen words, quoted from that turn>" · facet: <facet>`.
The quote is copied character for character from turn `<n>`'s text; `…` may
stand for words left out between two pieces. A hunk with no evidence line is not returned. Then one line each:
```

5. Write the skill, bottom-up — lines 492-500 first, then 299-302, then the insertion after line 220 — so each line number below is the one read at aceb1ea65. In `skills/fankeel-land/SKILL.md`, after line 220 (`version.js` bumps the tree it lives in…), add:

In `skills/fankeel-land/SKILL.md`, after line 220, add:

```md
The release commit's subject is `chore: <x.y.z>` — `chore: 0.256.0`, the
number right after the prefix, or `chore: release 0.256.0`, which reads the
same to `version.js --changes` and to the suite's release check
(`lib/release.js`). Any other title is not a release, and the next full run
refuses the land.
```

In `skills/fankeel-land/SKILL.md`, lines 299-302 — from `nothing. Pipe its return through` to `question headed `改進建議`; an approved hunk` — replace with:

```md
nothing. Pipe its return through
`node <plugin>/scripts/rejected.js filter --agent retro`, which drops every
hunk the user turned down before, and save what it prints as
`<scratch>/retro.md`. Then
`node <plugin>/scripts/cite-check.js --retro <scratch>/retro.md --bundle <path>`
checks every `evidence: turn <n> — "…"` against turn `<n>` of the same bundle
and prints `line <i> turn <n> — <why>: "<quote>"` for each quote not there.
Ask on `<scratch>/retro.md` as its own question headed `改進建議`, the
cite-check summary line above the diff, and each hunk below a named line
headed `引句不符：<why>`; an exit 2 is said in one line and the question still
goes. An approved hunk
```

In `skills/fankeel-land/SKILL.md`, lines 492-500 (the `**Processes.**` paragraph), replace with:

```md
**Processes.** After `task.js land`, `land.js clean` first refiles changed closing records, then closes
every process under this session's claude process — a `node --test` in the
main checkout, the headless browser under it, a background shell or await
loop — with its tree (`taskkill /T /F` on Windows), once that pid is alive and
is the session's own process (Claude Code's `sessions/` row, else the
registry's `pid` and `key`). It also closes every node process whose command
line names this task's worktree or scratch directory, and every `tune.js serve`
naming its build directory, `closed <pid> <command>` each. Left alone: land's
own ancestors, what claude started in its first 30 seconds (its MCP servers),
and a station serve or a tune serve not naming the build directory, listed with
the others naming the repository or only the plugin as `left <pid> <age> <command>`
(`(shared station)` on a station, `(tune serve)` on a tune serve): they may be
another session's. `left … (could not close)` is a kill that failed; a line
`could not list processes: <why>` means nothing was closed;
`process tree not closed: <why>` means no live claude process was found for
this session, so only the worktree, scratch and tune processes went. A worktree
already gone still gets this.
```

6. Run it and watch it pass.

```
node --test tests/cite-check.test.js
```

7. Commit: `feat: cite-check --retro checks retro evidence before land shows it (retro-3)`.

## Coverage

| promise | task |
|---|---|
| land-21 「land 自己開的程序沒收」: `land.js clean` closes every process descending from the session's claude pid | Task 1 (code, test); Task 3 (skill paragraph) |
| land-21 完成條件: a `--test` run in the main checkout with its chrome and a background shell gone, another session's processes and the shared station still there, tests pinning the three kinds | Task 1 — the tree test (node stand-in, browser stand-in, ping/sleep for the shell) |
| land-22: scripts/version.js:103 and lib/release.js:28 accept `chore: release x.y.z`. | Task 2 |
| land-22 完成條件: land skill step 2a names the release commit's title | Task 3 step 5 |
| stall-3: lib/stall.js ranks parentless and root-scanning `find /` processes first, on the same all-image listing. | struck — group I; it takes `processes('*')` and `descendants` from Task 1 |
| retro-3: scripts/cite-check.js checks retro `evidence: turn <n> — "…"` quotes against the transcript, and land runs it before showing the retro diff (claude-cookbook-borrow.md:107). | Task 3 |
| retro-3 完成條件: a retro return with one wrong quote is listed; red then green; land's retro question shows the result | Task 3 — the `checkRetro` and `--retro` tests, the skill test |
| Upstream binds: each brief names its TODO file and judgement line | header paragraph; each task's `Read:` lists them |
