---
status: current
---

# Agent 殘留程序 Implementation Plan

**Goal:** render.js 開的瀏覽器一定收得回來，已經漏掉的能被安全地列出與清掉，tune serve 不再無限期掛著。
**Architecture:** 新增 `lib/reap.js`：依指令列上的 `--user-data-dir=<profile>` 標記找瀏覽器程序（借 Jenkins ProcessTreeKiller「依標記不依父子」），render.js 收尾改為依自己的 profile 收，SessionEnd 與 `scripts/reap.js` 依 `fankeel-render-XXXXXX` 簽名＋年齡收。tune serve 同目錄沿用既有 server、閒置自結束。
**Tech Stack:** Node ≥22.13（`package.json:7-8`），無外部依賴；Windows 用 `powershell.exe Get-CimInstance Win32_Process`，其他平台用 `ps -eo pid=,etimes=,args=`。
**Spec:** [../../../.fankeel/build/task-20261110T023438/design.md](../../../.fankeel/build/task-20261110T023438/design.md)

## Global Constraints

- Node `>=22.13`（`package.json:7-8`）；不加任何 npm 依賴（`scripts/render.js:270-274`「No dependency, like everything else here」）。
- 測試用 `node --test`，scratch 目錄一律從 `tests/tmp.js` 取（`tests/tmp.js:1-8`）；啟動真瀏覽器的測試名稱帶 `@slow`（`package.json:12` `--test-skip-pattern=@slow`）。
- hook 每條路徑 exit 0、不寫 stdout（`hooks/leave.js:19-20`）。
- commit 第一行符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（profile `commit.format`）。
- 4 空白縮排、`'use strict';` 開頭，同既有 `scripts/*.js`；`tests/*.js` 沿用該檔現有縮排。
- 清理只碰帶 `fankeel-render-` 標記的程序與目錄；`tmp-clean.js` 的 PREFIX 維持常數（`scripts/tmp-clean.js:7-9`）。

## Risks

- 拿掉 `__COMPAT_LAYER`／帶 `--edge-skip-compat-layer-relaunch` 擋不住 Edge 重開 — Task 2 — 依 profile 收尾不依賴它，Task 2 的 @slow 測試在帶 `__COMPAT_LAYER` 的環境量「結束後沒有程序帶該 profile」，兩者任一有效就過。
- `Get-CimInstance` 在 exit handler 裡同步呼叫要 1–3 秒 — Task 2 — 只在還有未收的 profile 時才呼叫。
- 其他 session 同時在跑 render，Task 2 的測試誤算到別人的瀏覽器 — Task 2 — 只看本測試自己 profile 的標記。

## Task 1: lib/reap.js 與 scripts/reap.js，tmp-clean 不刪仍在用的目錄

**Files:**
- Modify: `lib/reap.js` — new file: 列程序、依標記與年齡篩、殺、找沒人用的 profile 目錄
- Modify: `scripts/reap.js` — new file: CLI，預設只列，`--kill` 才殺
- Modify: `scripts/tmp-clean.js` — `clean(dir, inUse)` 跳過仍被程序引用的目錄
- Test: `tests/reap.test.js`
- Test: `tests/tmp-clean.test.js` — two assertions follow the new `clean()` and `main()` shape

**Interfaces:**
- Produces: `reap.processes`, `reap.select`, `reap.kill`, `reap.sweep`, `reap.staleDirs` from `lib/reap.js` — `processes() → [{ pid:number, name:string, started:number(ms epoch), cmd:string }]`；`select(procs, { marker?: string|RegExp, minAgeMs?: number, now?: number }) → procs`（string marker 比對 `--user-data-dir=<marker>` 整段、不分大小寫）；`kill(procs) → number`；`sweep({ minAgeMs }) → { found:number, killed:number }`；`staleDirs(tmpdir, procs, minAgeMs, now) → string[]`。
- Consumes: none

1. Write the failing test. In `tests/reap.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const reap = require('../lib/reap.js');
const { clean } = require('../scripts/tmp-clean.js');

const now = 10 * 60 * 60 * 1000;
const P = (pid, ageMin, cmd) => ({ pid, name: 'msedge.exe', started: now - ageMin * 60000, cmd });

test('select keeps only the marked and the old enough', () => {
    const procs = [
        P(1, 20, 'msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123 about:blank'),
        P(2, 5, 'msedge.exe --user-data-dir=C:\\T\\fankeel-render-ZZZ999'),
        P(3, 60, 'msedge.exe --profile-directory=Default'),
        P(4, 60, null),
    ];
    assert.deepEqual(reap.select(procs, { minAgeMs: 15 * 60000, now }).map((p) => p.pid), [1]);
    assert.deepEqual(reap.select(procs, { now }).map((p) => p.pid), [1, 2]);
});

test('a string marker matches the whole --user-data-dir value, not a prefix of it', () => {
    const procs = [
        P(1, 1, 'chrome --user-data-dir=C:\\out\\profiles\\admin --no-first-run'),
        P(2, 1, 'chrome --user-data-dir=C:\\out\\profiles\\admin2'),
        P(3, 1, 'chrome "--user-data-dir=C:\\out\\profiles\\ADMIN"'),
    ];
    assert.deepEqual(reap.select(procs, { marker: 'C:\\out\\profiles\\admin', now }).map((p) => p.pid), [1, 3]);
});

test('staleDirs names old render profiles no process holds', () => {
    const root = tmp('fankeel-reaproot-');
    for (const n of ['fankeel-render-aaaaaa', 'fankeel-render-bbbbbb', 'fankeel-render-cccccc', 'fankeel-other-xx']) fs.mkdirSync(path.join(root, n));
    const old = new Date(Date.now() - 3600000);
    for (const n of ['fankeel-render-aaaaaa', 'fankeel-render-bbbbbb', 'fankeel-other-xx']) fs.utimesSync(path.join(root, n), old, old);
    const procs = [{ pid: 9, name: 'msedge.exe', started: 0, cmd: 'msedge --user-data-dir=' + path.join(root, 'fankeel-render-bbbbbb') }];
    assert.deepEqual(reap.staleDirs(root, procs, 15 * 60000, Date.now()).map((d) => path.basename(d)), ['fankeel-render-aaaaaa']);
});

test('tmp-clean skips a directory a live process still names', () => {
    const root = tmp('fankeel-cleanroot-');
    fs.mkdirSync(path.join(root, 'fankeel-render-held01'));
    fs.mkdirSync(path.join(root, 'fankeel-free'));
    const out = clean(root, new Set(['fankeel-render-held01']));
    assert.equal(fs.existsSync(path.join(root, 'fankeel-render-held01')), true);
    assert.equal(fs.existsSync(path.join(root, 'fankeel-free')), false);
    assert.equal(out.held, 1);
});

test('reap.js lists without killing by default', () => {
    const { spawnSync } = require('node:child_process');
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'reap.js')], { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^reap — \d+ browsers? carry fankeel-render- and started over 15 min ago; \d+ stale profile dirs?; nothing killed — add --kill/m);
});
```

2. Run `node --test tests/reap.test.js` and watch it fail: `Cannot find module '../lib/reap.js'`.

3. Write `lib/reap.js`:

```js
'use strict';
// Browsers scripts/render.js started and did not get back. Under Claude
// Desktop, Edge relaunches itself (it carries --edge-skip-compat-layer-relaunch,
// which render.js never passes), so the pid render.js holds is not the browser
// that is running: docs/90-agent/judgements/2026-11-10-agent-shell-residue.md.
// They are found by the profile on their command line, never by parentage.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const MARK = /fankeel-render-[A-Za-z0-9]{6}/;
const DEFAULT_NAMES = process.platform === 'win32' ? ['msedge.exe', 'chrome.exe'] : ['msedge', 'chrome', 'chromium', 'Google Chrome', 'Chromium'];
// FANKEEL_REAP_NAMES lets a test stand a node process in for a browser.
const names = () => (process.env.FANKEEL_REAP_NAMES ? process.env.FANKEEL_REAP_NAMES.split(',') : DEFAULT_NAMES);

function processes() {
    if (process.platform === 'win32') {
        const filter = names().map((n) => "Name='" + n.replace(/'/g, '') + "'").join(' OR ');
        const ps = 'Get-CimInstance Win32_Process -Filter "' + filter + '" | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; name = $_.Name;'
            + " started = [int64]($_.CreationDate.ToUniversalTime() - [datetime]'1970-01-01').TotalMilliseconds; cmd = $_.CommandLine } } | ConvertTo-Json -Compress";
        const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
        if (r.status !== 0 || !r.stdout || !r.stdout.trim()) return [];
        let got;
        try { got = JSON.parse(r.stdout); } catch (e) { return []; }
        return (Array.isArray(got) ? got : [got]).filter((p) => p && typeof p.cmd === 'string');
    }
    const r = spawnSync('ps', ['-eo', 'pid=,etimes=,args='], { encoding: 'utf8', timeout: 30000 });
    if (r.status !== 0) return [];
    const now = Date.now();
    const want = names();
    return r.stdout.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
        .map((m) => ({ pid: Number(m[1]), name: path.basename(m[3].split(/\s/)[0]), started: now - Number(m[2]) * 1000, cmd: m[3] }))
        .filter((p) => want.includes(p.name));
}

// `--user-data-dir=<dir>` present and ending there: a space, a quote or the end.
function namesDir(cmd, dir) {
    const c = cmd.toLowerCase();
    const arg = '--user-data-dir=' + dir.toLowerCase();
    for (let i = c.indexOf(arg); i !== -1; i = c.indexOf(arg, i + 1)) {
        const next = c[i + arg.length];
        if (next === undefined || next === ' ' || next === '"' || next === '\t') return true;
    }
    return false;
}

function select(procs, opts) {
    const { marker = MARK, minAgeMs = 0, now = Date.now() } = opts || {};
    const hit = typeof marker === 'string' ? (c) => namesDir(c, marker) : (c) => marker.test(c);
    return procs.filter((p) => typeof p.cmd === 'string' && hit(p.cmd) && now - p.started >= minAgeMs);
}

function kill(procs) {
    let killed = 0;
    for (const p of procs) {
        try {
            process.kill(p.pid, 'SIGKILL');
            killed++;
        } catch (e) { /* already gone */ }
    }
    return killed;
}

function sweep(opts) {
    const found = select(processes(), { minAgeMs: (opts && opts.minAgeMs) || 0 });
    return { found: found.length, killed: kill(found) };
}

function staleDirs(tmpdir, procs, minAgeMs, now) {
    let entries;
    try { entries = fs.readdirSync(tmpdir, { withFileTypes: true }); } catch (e) { return []; }
    const held = procs.map((p) => p.cmd.toLowerCase());
    return entries
        .filter((e) => e.isDirectory() && /^fankeel-render-[A-Za-z0-9]{6}$/.test(e.name))
        .map((e) => path.join(tmpdir, e.name))
        .filter((d) => {
            let mtime;
            try { mtime = fs.statSync(d).mtimeMs; } catch (e) { return false; }
            return now - mtime >= minAgeMs && !held.some((c) => c.includes(d.toLowerCase()));
        });
}

// Only what another file reads is exported: tests/source.test.js:144 fails an
// exported name nothing imports.
module.exports = { processes, select, kill, sweep, staleDirs };
```

4. Write `scripts/reap.js`:

```js
#!/usr/bin/env node
'use strict';
// Lists, and with --kill ends, the browsers scripts/render.js left behind and
// the temp profiles nobody holds. Only the fankeel-render- marker is ever
// touched; the age floor keeps a render still running out of reach.
const fs = require('node:fs');
const os = require('node:os');
const { parseArgs } = require('node:util');
const reap = require('../lib/reap.js');

function main(argv) {
    const { values } = parseArgs({ args: argv, options: { kill: { type: 'boolean' }, min: { type: 'string' } }, strict: true });
    const min = values.min === undefined ? 15 : Number(values.min);
    if (!Number.isFinite(min) || min < 0) {
        process.stderr.write('reap: --min takes minutes, 0 or more\n');
        return 2;
    }
    const now = Date.now();
    const procs = reap.processes();
    const old = reap.select(procs, { minAgeMs: min * 60000, now });
    if (!values.kill) {
        const dirs = reap.staleDirs(os.tmpdir(), procs, min * 60000, now);
        process.stdout.write('reap — ' + old.length + ' browser' + (old.length === 1 ? '' : 's') + ' carry fankeel-render- and started over ' + min + ' min ago; '
            + dirs.length + ' stale profile dir' + (dirs.length === 1 ? '' : 's') + '; nothing killed — add --kill\n');
        return 0;
    }
    const killed = reap.kill(old);
    // The killed browsers release their profiles; list again before removing.
    const dirs = reap.staleDirs(os.tmpdir(), reap.processes(), min * 60000, Date.now());
    let removed = 0;
    for (const d of dirs) {
        try {
            fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
            removed++;
        } catch (e) { /* still held; the next run gets it */ }
    }
    process.stdout.write('reap — killed ' + killed + ' of ' + old.length + ' browsers; removed ' + removed + ' of ' + dirs.length + ' stale profile dirs\n');
    return 0;
}

process.exitCode = main(process.argv.slice(2));
```

5. In `scripts/tmp-clean.js`, replace `clean(dir)` and `main(dir)` with:

```js
// `inUse`: directory names a live browser still names on its command line
// (lib/reap.js). Removing a profile under a running browser fails half-way
// and leaves the browser to recreate it.
function clean(dir, inUse) {
    const held = inUse || new Set();
    let entries;
    try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
        return { scanned: 0, removed: 0, failed: 0, held: 0 };
    }
    let removed = 0;
    let failed = 0;
    let scanned = 0;
    let kept = 0;
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        if (!entry.name.startsWith(PREFIX)) continue;
        scanned++;
        if (held.has(entry.name)) { kept++; continue; }
        try {
            fs.rmSync(path.join(dir, entry.name), { recursive: true, force: true });
            removed++;
        } catch (e) {
            // A directory a running test still holds. Counted, not fatal.
            failed++;
        }
    }
    return { scanned, removed, failed, held: kept };
}

function inUseNames() {
    const names = new Set();
    for (const p of require('../lib/reap.js').processes()) {
        const m = p.cmd.match(/fankeel-render-[A-Za-z0-9]{6}/g);
        if (m) for (const n of m) names.add(n);
    }
    return names;
}

function main(dir) {
    dir = dir || os.tmpdir();
    const started = Date.now();
    const { scanned, removed, failed, held } = clean(dir, inUseNames());
    const secs = ((Date.now() - started) / 1000).toFixed(1);
    return `tmp-clean — ${removed} removed, ${failed} left, ${held} held by a running browser, ${scanned} matched ${PREFIX}* in ${dir} (${secs}s)`;
}
```

6. In `tests/tmp-clean.test.js`, change the unreadable-directory assertion to:

```js
  assert.deepEqual(out, { scanned: 0, removed: 0, failed: 0, held: 0 });
```

and, in `tests/tmp-clean.test.js`, the `main` assertion to:

```js
  assert.match(main(root), /^tmp-clean — 1 removed, 0 left, \d+ held by a running browser, 1 matched fankeel-\* in /);
```

7. Run `node --test tests/reap.test.js tests/tmp-clean.test.js tests/source.test.js` and watch all three pass.

8. Commit: `feat: reap lists and ends browsers render.js left behind`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 2: render.js 依 profile 收尾，Edge 不重開，整體時限

**Files:**
- Modify: `scripts/render.js` — 子環境拿掉 `__COMPAT_LAYER`、msedge 帶旗標、收尾依 profile、`--max` 整體時限、exit 收尾、`runConfig` 的 `.catch`
- Read: `lib/reap.js` — `processes`、`select`、`kill`
- Modify: `agents/fankeel-render-reviewer.md` — 第 1 步說明 render.js 自己會在 `--max` 秒停，不要外包 `timeout`
- Read: `lib/browser.js` — `findBrowser`，不改選擇順序
- Test: `tests/render-reap.test.js`

**Interfaces:**
- Consumes: `reap.processes`, `reap.select`, `reap.kill` — `processes()`、`select(procs, { marker })`、`kill(procs)` from Task 1
- Produces: `browserEnv(env) → env`、`launchArgs(browser, profileDir, size) → string[]`，exported from `scripts/render.js`

1. Write the failing test. In `tests/render-reap.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const reap = require('../lib/reap.js');
const { browserEnv, launchArgs, findBrowser } = require('../scripts/render.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('browserEnv drops __COMPAT_LAYER and keeps the rest', () => {
    const env = browserEnv({ __COMPAT_LAYER: 'DetectorsAppHealth', A: '1' });
    assert.equal('__COMPAT_LAYER' in env, false);
    assert.equal(env.A, '1');
});

test('launchArgs tells Edge not to relaunch, and leaves Chrome alone', () => {
    assert.ok(launchArgs('C:\\E\\msedge.exe', 'C:\\T\\p', '800,600').includes('--edge-skip-compat-layer-relaunch'));
    assert.ok(!launchArgs('C:\\G\\chrome.exe', 'C:\\T\\p', '800,600').includes('--edge-skip-compat-layer-relaunch'));
    assert.ok(launchArgs('chrome', 'C:\\T\\p', '800,600').includes('--user-data-dir=C:\\T\\p'));
});

test('@slow no browser outlives a render, even under the compat layer that makes Edge relaunch', { skip: process.platform !== 'win32' || !findBrowser() }, () => {
    const dir = tmp('fankeel-reaptest-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><title>x</title><p id="a">hi</p>');
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', path.join(dir, 'out')], {
        encoding: 'utf8', windowsHide: true, timeout: 120000,
        env: Object.assign({}, process.env, { __COMPAT_LAYER: 'DetectorsAppHealth' }),
    });
    assert.equal(r.status, 0, r.stderr);
    const mine = reap.select(reap.processes(), { now: Date.now() }).filter((p) => p.started >= t0 - 1000 && p.cmd.toLowerCase().includes(require('node:os').tmpdir().toLowerCase()));
    assert.deepEqual(mine.map((p) => p.cmd), []);
});
```

2. Run `node --test tests/render-reap.test.js` and watch it fail: `browserEnv is not a function`, and on a Windows machine with Edge the `@slow` case lists the relaunched browser.

3. In `scripts/render.js`, near the other requires at the top, add `const reap = require('../lib/reap.js');` and, above `shoot()`, add:

```js
// Claude Desktop hands its children __COMPAT_LAYER; under it Edge relaunches
// itself, and the pid spawn() returned is no longer the browser
// (docs/90-agent/judgements/2026-11-10-agent-shell-residue.md).
function browserEnv(env) {
    const out = Object.assign({}, env);
    delete out.__COMPAT_LAYER;
    return out;
}

function launchArgs(browser, profileDir, size) {
    const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
        '--user-data-dir=' + profileDir, '--window-size=' + size];
    if (/msedge(\.exe)?$/i.test(path.basename(browser))) args.push('--edge-skip-compat-layer-relaunch');
    args.push('about:blank');
    return args;
}

// Profiles whose browser has not been collected yet. On any exit — the --max
// timer, a signal, a throw — every browser naming one of them is ended, found
// by its command line rather than the pid this process holds.
const open = new Set();
function collect(profileDir) {
    const left = reap.select(reap.processes(), { marker: profileDir });
    reap.kill(left);
    open.delete(profileDir);
    return left.length;
}
process.on('exit', () => {
    for (const dir of [...open]) { try { collect(dir); } catch (e) { /* exiting anyway */ } }
});
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(130));
```

4. In `scripts/render.js` `shoot()`, give both `spawnSync` calls `timeout: 120000, env: browserEnv(process.env)` — the screenshot call becomes:

```js
    const shot = spawnSync(browser, [...base, '--screenshot=' + png, '--window-size=' + size, url], { encoding: 'utf8', windowsHide: true, timeout: 120000, env: browserEnv(process.env) });
```

and, in `scripts/render.js`, the dump call:

```js
    const dump = spawnSync(browser, [...base, '--dump-dom', url], { encoding: 'utf8', windowsHide: true, timeout: 120000, env: browserEnv(process.env) });
```

5. In `scripts/render.js` `runAct()`, declare `let cdp = null;` beside `let child = null;`, change `const cdp = await connect(ws);` to `cdp = await connect(ws);`, replace the `spawn(browser, [...])` call with:

```js
        open.add(profileDir);
        child = spawn(browser, launchArgs(browser, profileDir, size), { stdio: 'ignore', windowsHide: true, env: browserEnv(process.env) });
```

and, in `scripts/render.js`, replace the whole `finally { ... }` block with:

```js
    } finally {
        // Ask first: Browser.close ends the browser that is actually running,
        // whichever pid it ended up with.
        if (cdp) { try { await Promise.race([cdp.send('Browser.close'), sleep(3000)]); } catch (e) { /* gone already */ } }
        if (ws) { try { ws.close(); } catch (e) { /* closing anyway */ } }
        if (child) {
            child.kill();
            await new Promise((r) => {
                if (child.exitCode !== null) return r();
                child.once('exit', r);
                setTimeout(r, 5000).unref();
            });
        }
        if (open.has(profileDir)) {
            if (collect(profileDir)) await sleep(500);
        }
        if (!profile) fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
    }
```

6. In `scripts/render.js` `main()`, the one-page default path: put `open.add(profileDir);` right after `fs.mkdtempSync(...)`, and replace its `finally` with:

```js
    } finally {
        collect(profileDir);
        fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
    }
```

7. In `scripts/render.js`, add `--max <seconds>` (default 540, under the Bash tool's 600-second foreground limit). In the `OPTIONS` object add `max: { type: 'string' },`. In `parseArgs()`, after the `--theme` check, add:

```js
    const max = values.max === undefined ? 540 : Number(values.max);
    if (!Number.isFinite(max) || max <= 0) {
        process.stderr.write('render: --max takes seconds, more than 0\n');
        process.exit(2);
    }
```

and add `max,` to the object `parseArgs()` returns. In `scripts/render.js`, at the top of `main()` after `parseArgs`, add:

```js
    // The whole run stops itself, so no caller wraps it in `timeout` and kills
    // node out from under the browsers it is holding.
    setTimeout(() => {
        process.stderr.write('render: stopped after ' + args.max + ' s (--max)\n');
        process.exit(1);
    }, args.max * 1000).unref();
```

and, in `scripts/render.js`, change `runConfig(args);` to:

```js
        runConfig(args).catch((e) => {
            process.stderr.write('render: ' + e.message + '\n');
            process.exit(1);
        });
```

8. In `scripts/render.js`, change the export line to `module.exports = { findBrowser, toUrl, connect, centre, loadProbes, browserEnv, launchArgs };`.

9. In `agents/fankeel-render-reviewer.md` step 1, after the `node scripts/render.js --config [<render.json>]` sentence, add: `It stops itself after \`--max\` seconds (540 unless given) and ends every browser it started; do not wrap it in \`timeout\`, and run it in the foreground.`

10. Run `node --test tests/render-reap.test.js tests/render-act.test.js tests/render-cli.test.js` and watch them pass.

11. Commit: `fix: render ends the browser by its profile, not the pid it spawned`.

**Dispatch:** implementer, opus — Windows process behaviour under a relaunching browser has to be reasoned about against a real run, not transcribed.

## Task 3: SessionEnd 收超齡的 render 瀏覽器

**Files:**
- Modify: `hooks/leave.js` — `main()` 結尾呼叫 `reap.sweep({ minAgeMs })`
- Read: `lib/reap.js` — `sweep`
- Test: `tests/leave-reap.test.js`

**Interfaces:**
- Consumes: `reap.sweep` — `sweep({ minAgeMs }) → { found, killed }` from Task 1
- Produces: none

1. Write the failing test. In `tests/leave-reap.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const LEAVE = path.join(__dirname, '..', 'hooks', 'leave.js');

test('SessionEnd ends a process carrying the render marker', async () => {
    const root = tmp('fankeel-leavereap-');
    // A node process stands in for a leaked browser: FANKEEL_REAP_NAMES widens
    // the name filter to node, FANKEEL_REAP_MIN 0 drops the age floor.
    const fake = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--', '--user-data-dir=' + path.join(root, 'fankeel-render-leave1')], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 500));
    const nodeName = process.platform === 'win32' ? 'node.exe' : 'node';
    const r = spawnSync(process.execPath, [LEAVE], {
        input: JSON.stringify({ session_id: 'leave-reap-test', cwd: root }), encoding: 'utf8', timeout: 60000,
        env: Object.assign({}, process.env, { FANKEEL_REAP_NAMES: nodeName, FANKEEL_REAP_MIN: '0', CLAUDE_CONFIG_DIR: root }),
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, '');
    const gone = await new Promise((res) => {
        if (fake.exitCode !== null || fake.signalCode !== null) return res(true);
        fake.once('exit', () => res(true));
        setTimeout(() => res(false), 5000);
    });
    if (!gone) fake.kill();
    assert.equal(gone, true);
});

test('SessionEnd leaves a marked process younger than the 15-minute floor', async () => {
    const root = tmp('fankeel-leavereap-');
    const fake = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', '--', '--user-data-dir=' + path.join(root, 'fankeel-render-leave2')], { stdio: 'ignore' });
    await new Promise((r) => setTimeout(r, 500));
    const nodeName = process.platform === 'win32' ? 'node.exe' : 'node';
    const env = Object.assign({}, process.env, { FANKEEL_REAP_NAMES: nodeName, CLAUDE_CONFIG_DIR: root });
    delete env.FANKEEL_REAP_MIN;
    const r = spawnSync(process.execPath, [LEAVE], { input: JSON.stringify({ session_id: 'leave-reap-test-2', cwd: root }), encoding: 'utf8', timeout: 60000, env });
    assert.equal(r.status, 0, r.stderr);
    const alive = fake.exitCode === null && fake.signalCode === null;
    fake.kill();
    assert.equal(alive, true);
});
```

2. Run `node --test tests/leave-reap.test.js` and watch it fail: the fake process is still running after 5 s.

3. In `hooks/leave.js`, add `const reap = require('../lib/reap.js');` beside the other requires, and at the end of `main()`, after the `station.write` try block, add:

```js
    // Browsers render.js left behind (docs/90-agent/judgements/2026-11-10-agent-shell-residue.md),
    // found by the fankeel-render- marker. The age floor keeps a render another
    // session is running right now out of reach.
    try {
        const min = process.env.FANKEEL_REAP_MIN === undefined ? 15 : Number(process.env.FANKEEL_REAP_MIN);
        reap.sweep({ minAgeMs: (Number.isFinite(min) ? min : 15) * 60000 });
    } catch (e) { /* housekeeping */ }
```

4. In `lib/reap.js`, nothing changes: `names()` already reads `FANKEEL_REAP_NAMES`.

5. Run `node --test tests/leave-reap.test.js tests/leave.test.js` and watch both pass.

6. Commit: `feat: SessionEnd ends render browsers left over 15 minutes`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Task 4: tune serve 同目錄沿用、閒置自結束

**Files:**
- Modify: `scripts/tune.js` — `serve()` 開頭查 `serve.json`，同目錄且 pid 活著就印它的 url 退出；請求重設閒置計時，`FANKEEL_TUNE_IDLE` 秒（預設 7200）沒有請求也沒有 SSE client 就退出
- Read: `lib/live.js` — `running(pid)`
- Test: `tests/tune-idle.test.js`

**Interfaces:**
- Consumes: `running(pid) → boolean` from `lib/live.js`
- Produces: none

1. Write the failing test. In `tests/tune-idle.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

function site() {
    const cwd = tmp('fankeel-tuneidle-');
    fs.mkdirSync(path.join(cwd, 'site'));
    fs.writeFileSync(path.join(cwd, 'site', 'index.html'), '<p>x</p>');
    return cwd;
}

function start(cwd, env) {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'serve', 'site', '--port', '0'], { cwd, env: Object.assign({}, process.env, env) });
        let out = '';
        child.stdout.on('data', (d) => { out += d; if (out.includes('\n')) resolve({ child, url: out.trim() }); });
        child.on('exit', (code) => reject(new Error('tune serve exited ' + code)));
    });
}

test('a second serve of the same directory reuses the first', async (t) => {
    const cwd = site();
    const { child, url } = await start(cwd, {});
    t.after(() => child.kill());
    const again = spawnSync(process.execPath, [CLI, 'serve', 'site', '--port', '0'], { cwd, encoding: 'utf8', timeout: 20000 });
    assert.equal(again.status, 0, again.stderr);
    assert.equal(again.stdout.trim(), url);
    assert.match(again.stderr, /already serving/);
});

test('serve exits on its own once idle', async () => {
    const cwd = site();
    const { child } = await start(cwd, { FANKEEL_TUNE_IDLE: '1' });
    const code = await new Promise((r) => {
        child.removeAllListeners('exit');
        child.once('exit', (c) => r(c));
        setTimeout(() => { child.kill(); r('still running'); }, 10000);
    });
    assert.equal(code, 0);
});
```

2. Run `node --test tests/tune-idle.test.js` and watch both fail: the second serve opens a new port, and the idle serve is still running after 10 s.

3. In `scripts/tune.js`, beside the other requires, add `const { running } = require('../lib/live.js');`, and at the top of `serve()`, after the `root` check, add:

```js
    // One server per directory: agents start serve in the background and never
    // stop it, so a second start used to leave two, and serve.json named only
    // the later one (docs/90-agent/judgements/2026-11-10-agent-shell-residue.md).
    if (!upstream) {
        const prev = readObject(SERVE);
        if (prev && prev.dir === root && !prev.proxy && prev.pid !== process.pid && running(prev.pid)) {
            process.stderr.write('tune: already serving ' + root + ' (pid ' + prev.pid + ')\n');
            process.stdout.write('http://127.0.0.1:' + prev.port + '/\n');
            return;
        }
    }
    // Idle: no request and no live-reload client for FANKEEL_TUNE_IDLE seconds
    // (two hours unless set) and the server ends itself.
    const idleSec = Number(process.env.FANKEEL_TUNE_IDLE) > 0 ? Number(process.env.FANKEEL_TUNE_IDLE) : 7200;
    let last = Date.now();
    setInterval(() => {
        if (!clients.size && Date.now() - last >= idleSec * 1000) process.exit(0);
    }, Math.min(60000, idleSec * 1000)).unref();
```

Move the `const clients = new Set();` line above this block if it sits below it, and as the first statement inside the `http.createServer((req, res) => {` callback add `last = Date.now();`.

4. Check `readObject` (`lib/json.js`) returns null for a missing file; if it throws, wrap the `readObject(SERVE)` call in `try { ... } catch (e) { prev = null; }` with `let prev`.

5. Run `node --test tests/tune-idle.test.js tests/tune.test.js` and watch both pass.

6. Commit: `feat: tune serve reuses a live server and ends itself when idle`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

## Coverage

| promise | task |
|---|---|
| `scripts/render.js` spawn msedge 時從子環境拿掉 `__COMPAT_LAYER`、自帶 `--edge-skip-compat-layer-relaunch`；收尾先 CDP `Browser.close` 限時等，再殺指令列含該 profileDir 的程序，最後 `rmSync` 加重試；`spawnSync`／`cdp.send`／`fetch` 補時限；`runConfig` 補 `.catch`；`exit`／SIGINT／SIGTERM 同步收尾 | Task 2（`cdp.send`／`fetch` 的個別時限由 `--max` 整體時限涵蓋） |
| `lib/reap.js`、`scripts/reap.js`：列出指令列含 `fankeel-render-XXXXXX` 且開了超過 N 分鐘的 msedge／chrome，`--kill` 才殺；再刪沒人用的 6 碼 profile 目錄；`tmp-clean.js` 改成不刪仍被程序使用的目錄 | Task 1 |
| `hooks/leave.js` SessionEnd 時跑一次 reap（只殺本工具簽名＋超齡） | Task 3 |
| `scripts/tune.js` serve 加閒置自結束；同目錄已有活的 serve 就沿用不重開 | Task 4 |
| `lib/browser.js`、`agents/fankeel-render-reviewer.md`：不改選擇順序；agent 檔拿掉外包 `timeout 500` 的寫法 | Task 2（agent 檔本來沒有 `timeout 500`，改成明文「render 自己有 `--max`，不要包 `timeout`」；`lib/browser.js` 只讀不改） |
| reap 掛在 render 開頭 | struck — 每次 render 多一次 `Get-CimInstance`（1–3 秒），mockup 一輪跑上百次；源頭修好後 SessionEnd（Task 3）加 `scripts/reap.js` 已足夠 |
| land 時在 `.fankeel/map.md` 加 reap 一列 | struck — land 站的工作（map 重寫），不是 build 任務 |
| release：A 是 patch、B＋tune 是 minor，一起出就是一次 minor | struck — land 站依發佈規則升版，不是 build 任務 |
| 新測試：帶 `__COMPAT_LAYER` 環境用 Edge 跑 render，結束後沒有任何程序帶該 profile；reap 只列不殺；`--kill`／SessionEnd 不動未滿 15 分鐘的 | Task 2、Task 1、Task 3（第二個測試） |
