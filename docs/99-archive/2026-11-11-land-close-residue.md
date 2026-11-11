---
status: current
---

# Land closes this task's leftover processes Implementation Plan

**Goal:** a fixture station an agent forgot can no longer turn land's suite red, and `land.js clean` closes the node processes this task left behind while only listing everyone else's.
**Architecture:** the sources first — one shared fixture starter that uses port 0 and reports a startup failure at once, fixture stations that exit when idle, the implementer told to stop what it started — then `lib/reap.js` learns to list any process by name and match command lines by path, and `scripts/land.js clean` uses it before it removes the worktree.
**Tech Stack:** Node >=22.13, zero dependencies, `node --test`; browser tests carry `@slow` and skip without a Chromium-family browser.
**Spec:** F:/ymlab/fankeel/docs/90-agent/records/task-20261110T230858/design.md

Every path below is relative to the task worktree `F:/ymlab/fankeel/.fankeel/worktrees/2624ae72` (branch `fk/2624ae72`); edit and test there, never in the main checkout.

## Global Constraints

Generated 2026-11-11 from `node F:/ymlab/fankeel/scripts/map.js` (HEAD b6c96b950), `CONTRIBUTING.md`, `package.json` and the files named beside each line.

- There is no `CLAUDE.md` and no `AGENTS.md` in this repository; `CONTRIBUTING.md` holds the conventions.
- `package.json`: `"engines": {"node": ">=22.13"}`, version `0.206.0`, no `dependencies` and no `devDependencies`. Add none.
- `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only its own test file with `node --test <file>`; the whole suite runs at verify.
- Browser tests carry `@slow` in the name and `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }`; on this machine they only run with `FANKEEL_BROWSER` set to chrome.exe's full path.
- `CONTRIBUTING.md`: every exported name needs an importer (`tests/source.test.js:144`), and a new file has to be staged (`git add`) before `tests/source.test.js` sees it. `scripts/version.js` moves the version at land, never in a task.
- `lib/plantasks.js`: `READ_CAP = 1500`, `FILE_CAP = 3`.
- Indentation: `lib/`, `scripts/`, `tests/` use four spaces.
- `lib/` is pure and never reaches into `scripts/` or `hooks/` (`CONTRIBUTING.md` Scope table).
- `tests/land.test.js:146` asserts `clean`'s exact text with no processes: the new lines appear only when a process matches, so that text stays as it is.

## Risks

- A fixture that exits after 10 idle minutes ends a hand-run render session that waits longer — Task 2 — `--idle 0` keeps the old behaviour, and the usage comment says so.
- `carrying` matched on a bare prefix would take `F:/ymlab/fankeel-dist` for `F:/ymlab/fankeel` — Task 4 — the match needs a path boundary after it (`/`, a space, a quote or the end), and the test pins that case.
- A process just killed on Windows may still hold a handle when `git worktree remove` runs — Task 5 — not measured; the processes in the test do not sit in the worktree, and a refusal is printed as git said it, as before.
- Agent text changes may move a byte budget test — Task 2, Task 5 — the full suite at verify catches it; `node scripts/skills-check.js` runs in Task 5.

## Task 1: A fixture starter that says why it failed

**Files:**
- Modify: `tests/fixtures/start-fixture.js` (new)
- Test: `tests/fixture-start.test.js`
- Read: `tests/fixtures/focus-station.js` — prints `http://127.0.0.1:<port>/m` once it serves (`:195-196`); with an explicit `--port` a held port rejects `serve()` and `main().catch` writes the stack to stderr and exits 1
- Read: `scripts/station.js` — `server.listen(opts.port || 0, …)` at `:1466`, so `--port 0` binds a free port

**Interfaces:**
- produces: `startFixture(file, opts) → Promise<{ child, port }>` in `tests/fixtures/start-fixture.js`; `opts.port` (default 0), `opts.args` (extra argv)

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] Write the failing test. Write `tests/fixture-start.test.js`:

```js tests/fixture-start.test.js
'use strict';
// Judgement 2026-11-10-land-close-agent-residue: a fixture started on a port
// somebody holds says so at once, and port 0 serves on whatever port is free.
const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const { startFixture } = require('./fixtures/start-fixture.js');

test('a held port rejects well inside 60s and names EADDRINUSE', async () => {
    const holder = net.createServer();
    await new Promise((r) => holder.listen(0, '127.0.0.1', r));
    const t0 = Date.now();
    try {
        await assert.rejects(startFixture('focus-station.js', { port: holder.address().port }), /EADDRINUSE/);
        assert.ok(Date.now() - t0 < 20000, 'rejected after ' + (Date.now() - t0) + 'ms');
    } finally {
        holder.close();
    }
});

test('port 0 serves on a port the system picked', async () => {
    const { child, port } = await startFixture('focus-station.js');
    try {
        assert.ok(port > 0);
        const r = await fetch('http://127.0.0.1:' + port + '/station/station-data.js');
        assert.equal(r.status, 200);
    } finally {
        child.kill();
    }
});
```

- [ ] Run `node --test tests/fixture-start.test.js`: it fails, `Cannot find module './fixtures/start-fixture.js'`.
- [ ] Write `tests/fixtures/start-fixture.js`:

```js tests/fixtures/start-fixture.js
'use strict';
// Starts one of the fixture stations in this directory and resolves
// { child, port } once it prints its /m url. Port 0 unless told otherwise, so
// no test holds a fixed port another run may still be on. A child that exits
// before it serves rejects at once with its stderr — EADDRINUSE says so —
// instead of a blank message after a 60-second wait. 'close', not 'exit':
// exit can fire before stderr has drained, and the reason would be lost.
const path = require('node:path');
const { spawn } = require('node:child_process');

function startFixture(file, opts) {
    const o = opts || {};
    const args = [path.join(__dirname, file), '--port', String(o.port || 0)].concat(o.args || []);
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, args, { cwd: path.join(__dirname, '..', '..'), windowsHide: true });
        let seen = '';
        let err = '';
        const timer = setTimeout(() => { child.kill(); reject(new Error(file + ' did not serve within 60s: ' + err.trim())); }, 60000);
        child.stdout.on('data', (d) => {
            seen += d;
            const m = /http:\/\/127\.0\.0\.1:(\d+)\/m/.exec(seen);
            if (m) { clearTimeout(timer); resolve({ child, port: Number(m[1]) }); }
        });
        child.stderr.on('data', (d) => { err += d; });
        child.on('close', (code) => { clearTimeout(timer); reject(new Error(file + ' exited ' + code + ' before it served: ' + err.trim())); });
        child.on('error', (e) => { clearTimeout(timer); reject(e); });
    });
}

module.exports = { startFixture };
```

- [ ] `git add tests/fixtures/start-fixture.js tests/fixture-start.test.js`, then run `node --test tests/fixture-start.test.js`: 2 pass, 0 fail.

## Task 2: Fixture stations exit when idle; the implementer stops what it started

**Files:**
- Modify: `tests/fixtures/focus-station.js`
- Modify: `tests/fixtures/mobile-station.js`
- Modify: `agents/fankeel-implementer.md`
- Test: `tests/fixture-station-idle.test.js`
- Read: `tests/fixtures/start-fixture.js` — `startFixture(file, opts)` from Task 1
- Read: `scripts/station.js` — the idle timer at `:495-509` starts at listen (`:1476`), resets on every request, and calls `process.exit(0)` only when `exitOnIdle === true`

**Interfaces:**
- consumes: `startFixture(file, opts)` from Task 1
- produces: `--idle <minutes>` on both fixture stations, default 10, `0` never exits

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] Write the failing test. Write `tests/fixture-station-idle.test.js`:

```js tests/fixture-station-idle.test.js
'use strict';
// Judgement 2026-11-10-land-close-agent-residue: a fixture station nobody
// stops ends itself once idle, so it cannot hold its port into land's suite.
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { startFixture } = require('./fixtures/start-fixture.js');

for (const file of ['focus-station.js', 'mobile-station.js']) {
    test(file + ' --idle exits on its own once nobody asks', async () => {
        const { child } = await startFixture(file, { args: ['--idle', '0.02'] });
        const timer = setTimeout(() => child.kill(), 15000);
        const [code] = await once(child, 'exit');
        clearTimeout(timer);
        assert.equal(code, 0, file + ' was killed after 15s rather than exiting idle');
    });
}
```

- [ ] Run `node --test tests/fixture-station-idle.test.js`: both fail, `null !== 0` (killed at 15s).
- [ ] In `tests/fixtures/focus-station.js`, below `const PORT = …` (`:40`), add:

```js tests/fixtures/focus-station.js
// Minutes with no request before the fixture exits on its own; --idle 0 never
// does. One an agent started by hand and forgot held port 28893 into land's
// suite on 2026-11-11 (judgement 2026-11-10-land-close-agent-residue).
const argIdle = process.argv.indexOf('--idle');
const IDLE_MIN = argIdle > 0 ? Number(process.argv[argIdle + 1]) || 0 : 10;
```

- [ ] In `tests/fixtures/focus-station.js` `main()`, replace the `serve(...)` and `stop` lines (`:191-192`) with:

```js tests/fixtures/focus-station.js
    const s = await serve({ configDir: cfg, roots: [path.join(base, 'ws')], port: PORT, portWasExplicit: true, idleMs: IDLE_MIN * 60e3, exitOnIdle: true, open: false, tailscaleRun: tailscaleRun(), probeGet: async () => ({ status: 401 }) });
    // exit, not stop: the idle timer calls process.exit itself.
    process.on('exit', () => { for (const d of [base, tasksRoot]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (e) { /* tmp-clean gets it */ } } });
    const stop = () => { s.close(); process.exit(0); };
```

- [ ] In `tests/fixtures/mobile-station.js`, below `const PORT = …` (`:29`), add the same block:

```js tests/fixtures/mobile-station.js
// Minutes with no request before the fixture exits on its own; --idle 0 never
// does. One an agent started by hand and forgot held port 28893 into land's
// suite on 2026-11-11 (judgement 2026-11-10-land-close-agent-residue).
const argIdle = process.argv.indexOf('--idle');
const IDLE_MIN = argIdle > 0 ? Number(process.argv[argIdle + 1]) || 0 : 10;
```

- [ ] In `tests/fixtures/mobile-station.js` `main()`, replace the `serve(...)` and `stop` lines (`:125-126`) with:

```js tests/fixtures/mobile-station.js
    const s = await serve({ configDir: cfg, port: PORT, portWasExplicit: true, idleMs: IDLE_MIN * 60e3, exitOnIdle: true, open: false, tailscaleRun: tailscaleRun(), probeGet: async () => ({ status: 401 }), peerSend });
    // exit, not stop: the idle timer calls process.exit itself.
    process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (e) { /* a held file; tmp-clean gets it */ } });
    const stop = () => { s.close(); process.exit(0); };
```

- [ ] In the usage comment at the top of `tests/fixtures/mobile-station.js` (`:5`), change `[--port 28889] [--empty-ask]` to `[--port 28889] [--empty-ask] [--idle 10]`, and add one comment line under `:11`: `// It exits after --idle minutes with no request (10 by default; 0 never).`
- [ ] In `agents/fankeel-implementer.md`, insert above `## Return`:

```md agents/fankeel-implementer.md
## Before you return

Stop every server and background shell you started — a fixture station, a
`serve`, a watcher. One you must leave running goes in your return with its
pid and why. On 2026-11-11 a build left `focus-station.js --port 28893`
running and land's full suite went red on that port.

```

- [ ] Run `node --test tests/fixture-station-idle.test.js tests/fixture-start.test.js tests/station-mobile-gate-detail.test.js`: all pass, 0 fail.

## Task 3: The two browser tests take a free port

**Files:**
- Modify: `tests/station-real-305.test.js`
- Modify: `tests/render-gate-plain.test.js`
- Read: `tests/fixtures/start-fixture.js` — `startFixture(file, opts)` from Task 1

**Interfaces:**
- consumes: `startFixture(file, opts)` from Task 1

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] Show the failure first: start a holder on 28893 (`node -e "require('net').createServer().listen(28893,'127.0.0.1')"` in the background), run `FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node --test tests/station-real-305.test.js`: it fails after 60s with `the fixture station did not start: ` and nothing after it. Keep the holder running.
- [ ] In `tests/station-real-305.test.js`, change the import line `const { spawn, spawnSync } = require('node:child_process');` to `const { spawnSync } = require('node:child_process');`, delete `const PORT = 28893;` and the whole `function station() { … }`, and add below `const tmp = require('./tmp.js');`:

```js tests/station-real-305.test.js
const { startFixture } = require('./fixtures/start-fixture.js');
```

- [ ] In the test body of `tests/station-real-305.test.js`, replace `const child = await station();` with `const { child, port } = await startFixture('focus-station.js');`, and both `'http://127.0.0.1:' + PORT + …` with `'http://127.0.0.1:' + port + …`.
- [ ] In `tests/render-gate-plain.test.js`, change `const { spawn, spawnSync } = require('node:child_process');` to `const { spawnSync } = require('node:child_process');`, delete `const PORT = 28894;` and the whole `function station() { … }`, and add below `const PLAIN = require('./plain-fixture.js');`:

```js tests/render-gate-plain.test.js
const { startFixture } = require('./fixtures/start-fixture.js');
```

- [ ] Replace the test body of `tests/render-gate-plain.test.js` from `const cfg = …` through the `try {` line with the station started first, since the cells' urls need its port:

```js tests/render-gate-plain.test.js
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '.fankeel', 'render.json'), 'utf8'));
    const pages = cfg.pages.filter((p) => Object.hasOwn(CELLS, p.name));
    assert.deepEqual(pages.map((p) => p.name).sort(), Object.keys(CELLS).sort(), 'render.json declares every cell');
    const { child, port } = await startFixture('focus-station.js');
    for (const p of pages) p.url = p.url.replace(':28890/', ':' + port + '/');
    const out = tmp('fankeel-gate-plain-');
    const file = path.join(out, 'render.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign({}, cfg, { pages })));
    try {
```

- [ ] With the holder still on 28893, run `FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node --test tests/station-real-305.test.js tests/render-gate-plain.test.js`: 2 pass, 0 fail. Then stop the holder.

## Task 4: reap lists any process by name and matches command lines by path

**Files:**
- Modify: `lib/reap.js`
- Modify: `tests/reap.test.js`

**Interfaces:**
- produces: `processes(list)` — `list` optional, the image names to list (default unchanged: the browsers, or `FANKEEL_REAP_NAMES`)
- produces: `carrying(procs, paths) → procs` — command line names any of `paths` (falsy entries skipped), case and slash direction ignored, followed by `/`, whitespace, a quote or the end

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] Write the failing tests. Append to `tests/reap.test.js`:

```js tests/reap.test.js
test('carrying matches a path in the command line, either slash, any case, whole segment', () => {
    const procs = [
        { pid: 1, cmd: 'node C:\\Repo\\.fankeel\\worktrees\\aaaaaaaa\\tests\\fixtures\\focus-station.js --port 0' },
        { pid: 2, cmd: 'node "c:/repo/.fankeel/worktrees/aaaaaaaa"' },
        { pid: 3, cmd: 'node C:/Repo/.fankeel/worktrees/aaaaaaaab/x.js' },
        { pid: 4, cmd: 'node C:/Repo-dist/scripts/station.js serve' },
        { pid: 5, cmd: null },
    ];
    assert.deepEqual(reap.carrying(procs, ['C:/Repo/.fankeel/worktrees/aaaaaaaa']).map((p) => p.pid), [1, 2]);
    assert.deepEqual(reap.carrying(procs, ['C:\\Repo', null]).map((p) => p.pid), [1, 2, 3]);
});

test('processes lists the image names it is given', () => {
    const mine = reap.processes([process.platform === 'win32' ? 'node.exe' : 'node']);
    assert.ok(mine.some((p) => p.pid === process.pid), 'this node process is listed');
});
```

- [ ] Run `node --test tests/reap.test.js`: the two new tests fail, `reap.carrying is not a function` and `this node process is listed`.
- [ ] In `lib/reap.js`, change `function processes() {` to `function processes(list) {`, add `const want = list || names();` as its first line, change `names().map(` in the Windows filter to `want.map(`, and delete the later `const want = names();` line in the ps branch.
- [ ] In `lib/reap.js`, add above `function kill(procs) {`:

```js lib/reap.js
// Processes whose command line names any of `paths`, case and slash direction
// ignored, the path ending at a separator, a space, a quote or the end — so
// C:/Repo never takes C:/Repo-dist. How land.js clean tells this task's
// leftovers from everyone else's (judgement 2026-11-10-land-close-agent-residue).
function carrying(procs, paths) {
    const norm = (s) => String(s).replace(/\\/g, '/').toLowerCase();
    const want = paths.filter(Boolean).map((p) => norm(p).replace(/\/+$/, ''));
    const names = (c, w) => {
        for (let i = c.indexOf(w); i !== -1; i = c.indexOf(w, i + 1)) {
            const next = c[i + w.length];
            if (next === undefined || next === '/' || next === '"' || next === "'" || /\s/.test(next)) return true;
        }
        return false;
    };
    return procs.filter((p) => typeof p.cmd === 'string' && want.some((w) => names(norm(p.cmd), w)));
}
```

- [ ] Change the export line to `module.exports = { processes, select, carrying, kill, sweep, staleDirs };`.
- [ ] Run `node --test tests/reap.test.js tests/leave-reap.test.js tests/render-reap.test.js`: all pass, 0 fail.

## Task 5: land.js clean closes this task's processes and lists the rest

**Files:**
- Modify: `scripts/land.js`
- Modify: `skills/fankeel-land/SKILL.md`
- Test: `tests/land-clean-procs.test.js`
- Read: `lib/handoff.js` — `taskScratch(root, data)` at `:58`, the task's `.fankeel/build/task-<started>/scratch`
- Read: `tests/land.test.js` — `started()` at `:23-38`, the repository-and-task setup this test adapts: `started(worktree)` takes the `worktree` value instead of an `extra` object

**Interfaces:**
- consumes: `processes`, `carrying`, `kill` from Task 4
- produces: `land.js clean` output lines `closed <pid> <command, 80 chars>` and `left <pid> <age> <command, 80 chars>[ (shared station)]`, after the first line and before `removed scratch`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] Write the failing test. Write `tests/land-clean-procs.test.js`:

```js tests/land-clean-procs.test.js
'use strict';
// Judgement 2026-11-10-land-close-agent-residue: land.js clean closes the node
// processes whose command line names this task's worktree or scratch, and only
// lists one that names the repository alone — it may be another session's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { execFileSync, spawn } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-landproc-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const registry = require('../lib/registry.js');
const { taskScratch } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

function started(worktree) {
    const dir = tmp('fankeel-landproc-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

// A node process that only waits, with `mark` on its command line.
const idler = (mark) => spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', mark], { windowsHide: true, stdio: 'ignore' });
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return false; } };
const settle = () => new Promise((r) => setTimeout(r, 500));
const ended = (child) => Promise.race([once(child, 'exit'), new Promise((_, no) => setTimeout(() => no(new Error('pid ' + child.pid + ' is still running')), 5000))]);

test('clean closes a process naming the task worktree and lists one naming only the repository @slow', async () => {
    const { dir, wt } = started('true');
    const mine = idler(wt);
    const other = idler(path.join(dir, 'elsewhere.js'));
    try {
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        assert.match(res.text, new RegExp('^closed ' + mine.pid + ' ', 'm'));
        assert.match(res.text, new RegExp('^left ' + other.pid + ' \\d+[mh] ', 'm'));
        assert.equal((res.text.match(/^closed /gm) || []).length, 1, res.text);
        await ended(mine);
        assert.equal(alive(other.pid), true);
    } finally {
        mine.kill();
        other.kill();
    }
});

test('a task with no worktree still closes a process naming its scratch @slow', async () => {
    const { dir } = started('false');
    const scratch = taskScratch(dir, registry.readSession(dir, A));
    const mine = idler(path.join(scratch, 'probe.js'));
    try {
        await settle();
        const res = land.main(['clean', '--session', A, '--root', dir]);
        assert.equal(res.code, 0, res.text);
        assert.match(res.text, new RegExp('^no worktree — nothing to clean\\nclosed ' + mine.pid + ' '));
        await ended(mine);
    } finally {
        mine.kill();
    }
});
```

- [ ] Run `node --test tests/land-clean-procs.test.js`: both fail on the `closed` match (the text has no process lines).
- [ ] In `scripts/land.js`, add below `const { removeScratch } = require('../lib/scratch.js');`:

```js scripts/land.js
const reap = require('../lib/reap.js');
const { taskScratch } = require('../lib/handoff.js');

const NODE = [process.platform === 'win32' ? 'node.exe' : 'node'];
const cut = (cmd) => cmd.replace(/\s+/g, ' ').trim().slice(0, 80);
const ago = (ms) => (ms < 3600e3 ? Math.round(ms / 60e3) + 'm' : Math.round(ms / 3600e3) + 'h');

// Judgement 2026-11-10-land-close-agent-residue: a node process whose command
// line names this task's worktree or scratch is this task's and is closed; one
// that names only the repository may be another session's and is listed.
function procLines(root, data, where) {
    const procs = reap.processes(NODE).filter((p) => p.pid !== process.pid);
    const mine = reap.carrying(procs, [where, taskScratch(root, data)]);
    reap.kill(mine);
    const shut = new Set(mine.map((p) => p.pid));
    const left = reap.carrying(procs, [root]).filter((p) => !shut.has(p.pid));
    return mine.map((p) => 'closed ' + p.pid + ' ' + cut(p.cmd))
        .concat(left.map((p) => 'left ' + p.pid + ' ' + ago(Date.now() - p.started) + ' ' + cut(p.cmd) + (/station\.js"?\s+serve\b/.test(p.cmd) ? ' (shared station)' : '')));
}
```

- [ ] Replace `function clean(root, sessionId) { … }` in `scripts/land.js` with:

```js scripts/land.js
function clean(root, sessionId) {
    const at = locate(root, sessionId);
    if (at.done) return at.done;
    const lines = procLines(root, at.data, at.where);
    const told = (r) => (lines.length ? { ...r, text: r.text + '\n' + lines.join('\n') } : r);
    const withScratch = (r) => { const l = scratchLine(root, at.data); const t = told(r); return l ? { ...t, text: t.text + '\n' + l } : t; };
    if (!at.wt) return withScratch({ text: 'no worktree — nothing to clean', code: 0 });
    const removed = run(at.main, ['worktree', 'remove', at.where]);
    if (removed.status !== 0) return told({ text: 'land.js: ' + oneLine(removed.stderr || removed.stdout), code: 1 });
    const deleted = run(at.main, ['branch', '-d', at.branch]);
    if (deleted.status !== 0) return told({ text: 'land.js: ' + oneLine(deleted.stderr || deleted.stdout), code: 1 });
    return withScratch({ text: 'removed ' + at.wt.path + ', deleted ' + at.branch, code: 0 });
}
```

- [ ] In `skills/fankeel-land/SKILL.md`, insert after the **Agent branches.** paragraph (the line ending `gets \`git branch -D <name>\` by hand.`):

```md skills/fankeel-land/SKILL.md

**Processes.** Before it removes anything, `node <plugin>/scripts/land.js clean`
closes every node process whose command line names this task's worktree or
scratch directory, one `closed <pid> <command>` line each, and lists the others
that name the repository as `left <pid> <age> <command>` without closing them:
they may be another session's. Stop this task's background shells and
still-running subagents before it runs; no script sees those.
```

- [ ] Run `node --test tests/land-clean-procs.test.js tests/land.test.js tests/land-sweep.test.js tests/reap.test.js` and `node scripts/skills-check.js`: all tests pass, 0 fail; skills-check prints no new line for `skills/fankeel-land/SKILL.md`.

## Coverage

| promise | task |
|---|---|
| `tests/fixtures/focus-station.js`、`tests/fixtures/mobile-station.js` 收 `--idle <分鐘>`（可帶小數），預設 10；傳 `idleMs` 與 `exitOnIdle: true` 給 `serve()`，沿用 `scripts/station.js:495-509` 現成的閒置計時器，不另寫一個。 | Task 2 |
| 兩支測試站接受 `--port 0`（`scripts/station.js:1466` 已是 `listen(opts.port || 0)`），印出實際拿到的 port。 | Task 1 (focus, tested), Task 2 (mobile, through `startFixture`) |
| 新增 `tests/fixtures/start-focus.js`，匯出 `startFocus()`：用 `--port 0` 起 `focus-station.js`，從印出的 `http://127.0.0.1:<port>/m` 讀 port，回傳 `{ child, port }`。 | Task 1 — named `startFixture(file, opts)` in `tests/fixtures/start-fixture.js` so the mobile fixture can use it too |
| 子程序在印出網址前結束時，立刻 reject，訊息帶它的 stderr（例如 `EADDRINUSE`），不再空等 60 秒。 | Task 1 |
| `tests/station-real-305.test.js`、`tests/render-gate-plain.test.js` 改用 `startFocus()`，刪掉寫死的 `28893`、`28894` 與各自那份 `station()`。 | Task 3 |
| `agents/fankeel-implementer.md` 加一句：回報前關掉自己起的伺服器與背景 shell；還在跑的，寫進回報。 | Task 2 |
| `lib/reap.js` 的 `processes()` 收一個名稱清單參數（預設照舊是瀏覽器），另加 `carrying(procs, paths)`：命令列含任一路徑（不分大小寫、斜線正反都認）的程序。不新增腳本。 | Task 4 |
| `scripts/land.js` 的 `clean` 在 `git worktree remove` 之前，列舉 `node.exe`（測試用 `FANKEEL_REAP_NAMES` 代換）：命令列帶本任務 worktree 路徑或 `.fankeel/build/task-<started>/scratch` 路徑的，關掉，每個印一行 `closed <pid> <命令列前 80 字>`。 | Task 5 |
| 其餘命令列帶本 repo 路徑的 node 程序，每個印一行 `left <pid> <開了多久> <命令列前 80 字>`，不關；`station.js serve` 標 `(shared station)`。 | Task 5 |
| 沒有 worktree 的任務也跑這一步（只比對 scratch 路徑），不再在 `no worktree` 那行直接返回之前跳過。 | Task 5 |
| 背景 shell 與還在跑的 subagent 腳本看不到：`skills/fankeel-land/SKILL.md` 收工那段加一句，由 controller 在 `land.js clean` 前停掉。 | Task 5 |
| `skills/fankeel-land/SKILL.md` 的 Agent branches 段落與 `docs/01-guide/what-runs.md` 的 `land.js clean` 一列，補上「關本任務程序、其餘只列」。 | Task 5 — the land skill half; `docs/01-guide/what-runs.md` has no `land.js` row (`grep -n land.js` finds none), so that half is struck |
| 新測試 `tests/fixture-station-idle.test.js`：port 已被占時 `startFocus` 在 5 秒內 reject 且訊息含 `EADDRINUSE`（現在空等 60 秒、訊息空白）；`focus-station.js --port 0 --idle 0.02` 印出非 0 的 port，並在 10 秒內自己結束（現在永遠不結束）。 | Task 1 (held port, in `tests/fixture-start.test.js`, bound 20s: the fixture seeds before it listens) and Task 2 (idle exit) |
| 新測試 `tests/land-clean-procs.test.js`：起兩個 node 子程序，一個命令列帶本任務 worktree 路徑、一個帶 repo 路徑；`land.js clean` 之後前者已結束且輸出有 `closed <pid>`，後者還活著且輸出有 `left <pid>`（現在兩個都還活著、輸出沒有這兩行）。 | Task 5 |
| 產物自查：`land.js clean` 印出的 `closed` 數，等於測試起的帶任務路徑子程序數。 | Task 5 — the test counts exactly one `closed` line for its one task process |
