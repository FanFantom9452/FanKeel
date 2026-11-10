---
status: design-intent
last_verified: 2026-11-10
---

# render.js 收 --session、--max 管整次截圖 Implementation Plan

**Goal:** `scripts/render.js` 帶 `--session <id>` 不再被拒絕，單頁截圖的 `--max` 是整次執行的總時限。
**Architecture:** `OPTIONS` 加一個 `session` 字串旗標，收下後不用；單頁路徑的 `shoot()` 把兩次 `spawnSync` 換成一個回傳 Promise 的 `spawn` 包裝，事件迴圈不再被擋住，`main()` 裡 `--max` 的 `setTimeout` 才能準時響，由既有的 `exit` 處理器收掉帶該 profile 的瀏覽器。
**Tech Stack:** Node >=22.13（`package.json` engines）、`node:test`、`node:child_process`，沒有新依賴。
**Spec:** [../records/task-20261110T050424/survey.md](../records/task-20261110T050424/survey.md)

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`）；`node --test`；`package.json` 沒有 `"dependencies"`，不加新依賴。
- Core logic：`lib/*.js` — Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.
- CLI entry points：`scripts/*.js` — Thin wrappers over `lib/`.
- Tests：`tests/*.test.js` — `node --test`. Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.
- Hooks 一律 exit 0（本計畫不動 hook）。
- 未知旗標的拒絕由 `lib/cli.js` 的 `parseArgsOrExit` 負責：`render: unknown argument <flag>`、exit 2；`--max` 非正數是 `render: --max takes seconds, more than 0`、exit 2（`tests/render-reap.test.js` 已釘住）。
- 單頁路徑的輸出不變：stdout 兩行（`render.png`、`render.html` 的路徑），失敗時 stderr `render: <label> failed: <message>` 並以該 status 結束。
- `scripts/render.js` 619 行，低於 `READ_CAP`（1500），`Modify:` 不需行範圍。

## Risks

- `spawn` 的 `timeout` 選項只殺直接子行程，Edge 在相容層下會重啟成別的 pid — Task 2 — 先確認 `--max` 計時器到點時走的是 `process.exit(1)` 加既有的 `exit` 處理器（依命令列抓 profile 收瀏覽器），測試以 `reap.select` 驗證沒有帶該 profile 的瀏覽器殘留。
- 慢頁面測試要一個永遠不回應的 http 伺服器，若用 `spawnSync` 啟動 render，伺服器和測試同一個事件迴圈會被卡死 — Task 2 — 測試用非同步 `spawn` 起 render，伺服器留在測試行程裡。
- 兩個 task 都改 `scripts/render.js` — Task 1、Task 2 — 同檔，所以 Task 2 等 Task 1 完成才出；兩者改的是不同區段（`OPTIONS`／`parseArgs` 與 `shoot()`／`main()` 尾段）。

## Task 1: render.js 接受並忽略 --session

**Files:**
- Modify: `scripts/render.js` — `OPTIONS` 加 `session`，檔頭用法註解補一行
- Read: `lib/cli.js` — `parseArgsOrExit` 對未知旗標的拒絕，不改
- Test: `tests/render-session.test.js`

**Interfaces:**
- Consumes: none
- Produces: `node scripts/render.js ... --session <id>` 被接受，不影響任何輸出或退出碼

**Dispatch:** implementer, sonnet — 計畫帶了完整程式碼；轉寫加測試。

1. Write the failing test. Create `tests/render-session.test.js` with:

```js
'use strict';
// scripts/render.js takes --session <id> like every other script here and
// ignores it: the id is only there so a dispatcher can pass the same argv to
// all of them (docs/90-agent/todo/render-5.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

function run(args) {
    return spawnSync(process.execPath, [RENDER, ...args], { encoding: 'utf8', windowsHide: true });
}

test('--session is accepted: the run goes on to the next check instead of refusing the flag', () => {
    const r = run(['--session', 'abc123']);
    assert.equal(r.status, 2);
    assert.doesNotMatch(r.stderr, /unknown argument/);
    assert.match(r.stderr, /give a URL or a file path/);
});

test('--session does not change what --max still refuses', () => {
    const r = run(['x.html', '--session', 'abc123', '--max', '0']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--max takes seconds/);
});

test('a flag render.js does not know is still refused', () => {
    const r = run(['x.html', '--sesion', 'abc123']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /unknown argument --sesion/);
});
```

2. Run `git add tests/render-session.test.js` then `node --test tests/render-session.test.js` and watch the first two tests fail with `unknown argument --session`.
3. In `scripts/render.js`, in the `OPTIONS` object, after the line `    max: { type: 'string' },`, add:

```js
    // Accepted and ignored: every other script here takes --session <id>, and
    // a dispatcher passes the same argv to all of them.
    session: { type: 'string' },
```

4. In `scripts/render.js`, in the usage comment at the top of the file, after the line `//   node scripts/render.js <url-or-file> [--max <seconds>]   (stops the run after that long; default 540)`, add:

```js
//   node scripts/render.js <url-or-file> [--session <id>]   (accepted and ignored)
```

5. Run `node --test tests/render-session.test.js tests/render-reap.test.js tests/render-cli.test.js` and watch them pass.
6. Commit `fix: render.js accepts --session and ignores it`, then close the entry:

```sh
node F:/ymlab/fankeel/scripts/todo.js done render-5 --sha $(git -C F:/ymlab/fankeel rev-parse HEAD)
```

## Task 2: --max 管整次單頁截圖

**Files:**
- Modify: `scripts/render.js` — `shoot()` 改為回傳 Promise，新增 `run()`，`main()` 單頁尾段等它
- Read: `lib/reap.js` — 測試用 `reap.select`/`reap.processes` 找殘留瀏覽器，不改
- Read: `tests/tmp.js` — 測試的 `tmp(prefix)` 暫存目錄，不改
- Test: `tests/render-max.test.js`

**Interfaces:**
- Consumes: none（`spawn` 已在 `scripts/render.js` 第 62 行引入，`browserEnv(env)` 已存在）
- Produces: `run(browser, argv, timeout) → Promise<{ status: number|null, stdout: string, stderr: string, error: Error|null }>`（只在 `scripts/render.js` 內用，不匯出）；`shoot(browser, url, png, html, size, extra) → Promise<null | { label, status, message }>`

**Dispatch:** implementer, sonnet — 計畫帶了完整程式碼；轉寫加測試。

1. Write the failing test. Create `tests/render-max.test.js` with:

```js
'use strict';
// --max is the budget of the whole single-page run. The page here never
// answers, so the only thing that can end the run is the --max timer — and it
// can only fire if the run is not parked inside a blocking spawnSync
// (docs/90-agent/todo/render-6.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const tmp = require('./tmp.js');
const reap = require('../lib/reap.js');
const { findBrowser } = require('../scripts/render.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('@slow --max 1 stops a single-page screenshot of a page that never answers, with no browser left behind', { skip: !findBrowser() }, async () => {
    const dir = tmp('fankeel-max-');
    const server = http.createServer(() => { /* never answers */ });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    const started = Date.now();
    // An async spawn: the server lives in this process, and a spawnSync here
    // would stop it answering anything, which is not what is under test.
    const r = await new Promise((resolve) => {
        const child = spawn(process.execPath, [RENDER, url, '--max', '1', '--out', path.join(dir, 'out')], {
            windowsHide: true,
            env: Object.assign({}, process.env, { TEMP: dir, TMP: dir, TMPDIR: dir }),
        });
        let stderr = '';
        child.stderr.on('data', (d) => { stderr += d; });
        child.on('close', (code) => resolve({ code, stderr }));
    });
    const took = Date.now() - started;
    server.closeAllConnections();
    server.close();
    assert.equal(r.code, 1, r.stderr);
    assert.match(r.stderr, /stopped after 1 s \(--max\)/);
    // The TODO says 2 s; 3 s leaves room for node's own start-up and the sweep.
    assert.ok(took < 3000, 'took ' + took + ' ms');
    const mine = reap.select(reap.processes(), { now: Date.now() }).filter((p) => p.cmd.toLowerCase().includes(dir.toLowerCase()));
    assert.deepEqual(mine.map((p) => p.cmd), []);
});
```

2. Run `git add tests/render-max.test.js` then `node --test tests/render-max.test.js` and watch it fail on `took` (the run only ends when the first 120 s `spawnSync` returns).
3. In `scripts/render.js`, replace the whole `shoot` function (from its comment block `// One screenshot and one DOM dump of \`url\`.` through the closing brace of `function shoot`) with:

```js
// `spawn` that settles instead of blocking: the event loop stays free, so the
// --max timer in main() can end the run while a browser is still working.
// `timeout` kills the child the way spawnSync's did (status null, `error` set).
function run(browser, argv, timeout) {
    return new Promise((resolve) => {
        const child = spawn(browser, argv, { windowsHide: true, env: browserEnv(process.env) });
        let stdout = '';
        let stderr = '';
        let error = null;
        let settled = false;
        const finish = (status) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve({ status, stdout, stderr, error });
        };
        const timer = setTimeout(() => {
            error = new Error('timed out after ' + timeout + ' ms');
            child.kill();
        }, timeout);
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', (d) => { stdout += d; });
        child.stderr.on('data', (d) => { stderr += d; });
        child.on('error', (e) => { error = e; finish(null); });
        child.on('close', (code) => finish(code));
    });
}

// One screenshot and one DOM dump of `url`. `extra` goes in front of both
// calls — `--user-data-dir=` for a role. A PNG left from an earlier run is
// removed first, so "exited 0 but wrote nothing" cannot pass on a stale file.
// Resolves to null, or `{ label, status, message }` for the first call that
// failed; the one-page mode exits on it.
async function shoot(browser, url, png, html, size, extra) {
    fs.rmSync(png, { force: true });
    const base = ['--headless=new', '--disable-gpu', ...extra];
    const shot = await run(browser, [...base, '--screenshot=' + png, '--window-size=' + size, url], 120000);
    if (shot.status !== 0) return { label: 'screenshot', status: shot.status || 1, message: shot.stderr || (shot.error && shot.error.message) || String(shot.status) };
    if (!fs.existsSync(png)) return { label: 'screenshot', status: 1, message: 'exited 0 but did not write ' + png };
    const dump = await run(browser, [...base, '--dump-dom', url], 120000);
    if (dump.status !== 0) return { label: 'dump-dom', status: dump.status || 1, message: dump.stderr || (dump.error && dump.error.message) || String(dump.status) };
    fs.writeFileSync(html, dump.stdout);
    return null;
}
```

4. In `scripts/render.js`, in `main()`, replace the block that starts at `    let err;` and runs to the end of the function with:

```js
    shoot(browser, toUrl(target), png, html, args.size, ['--user-data-dir=' + profileDir])
        .finally(() => {
            collect(profileDir);
            fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
        })
        .then((err) => {
            if (err) {
                process.stderr.write('render: ' + err.label + ' failed: ' + err.message + '\n');
                process.exit(err.status);
            }
            process.stdout.write(png + '\n');
            process.stdout.write(html + '\n');
        }, (e) => {
            process.stderr.write('render: ' + e.message + '\n');
            process.exit(1);
        });
}
```

5. Run `node --test tests/render-max.test.js tests/render-reap.test.js tests/render-cli.test.js tests/render-session.test.js` and watch them pass.
6. Commit `fix: render.js --max bounds the whole single-page run`, then close the entry:

```sh
node F:/ymlab/fankeel/scripts/todo.js done render-6 --sha $(git -C F:/ymlab/fankeel rev-parse HEAD)
```

## Coverage

| promise | task |
|---|---|
| render-5：`scripts/render.js` 的 OPTIONS 沒有 session，會拒絕；do now | Task 1 |
| render-6：`scripts/render.js` 兩個 spawnSync 各 120 秒，`--max` 計時器不準；do now | Task 2 |
| `node scripts/render.js ... --session <id>` 接受並忽略，不再印 `render: unknown argument --session` | Task 1 |
| `--max <s>` 是整次截圖的總時限 | Task 2 |
