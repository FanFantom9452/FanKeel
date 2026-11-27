---
status: design-intent
task: task-20261127T011637
---

# Station v3 — M bundle Implementation Plan

**Goal:** after D, F, G and H land, build and commit `assets/station-v3/`, prove in a browser at 1440×900 that no v3 page fetches `station-data.js`, that the home's data stays ≤ 50,000 B and a task card's and the list's first page's ≤ 100,000 B each, and that no v3 page scrolls; then declare the seven v3 render pages in `.fankeel/render.json`.
**Architecture:** one new test file, `tests/station-v3-budget.test.js`. Its fast half reads the built folder: three files, a classic-script `app.js` that never names `station-data.js`. Its `@slow` half starts `serve()` in process over a fixture of 987 sessions (or, with `FANKEEL_V3_BASE`, uses the live station, which is how verify records the real numbers), opens headless Chromium over DevTools with `connect`/`launchArgs`/`browserEnv` from `scripts/render.js`, walks the six v3 hashes with `Network` on and the cache off, and sums the encoded bytes of every `/station/` response per page, along with the page's scroll size. Task 2 adds the seven render rows and a test that locks their url, viewport, ready and src.
**Tech Stack:** Node ≥ 22.13 (`package.json` engines; `node:test`, global `fetch` and `WebSocket`), vite 8.3.8 and react 19.3.1 (`station-ui/package.json`), Chrome DevTools Protocol `Network.requestWillBeSent` / `Network.loadingFinished.encodedDataLength`.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- The root `package.json` has no `dependencies` and none may be added. Tests use only node built-ins and the repo's own `lib/` and `scripts/` (`scripts/render.js:3-5`: "Zero dependencies, like everywhere else in this repository").
- Test files: `'use strict';`, four-space indent, `require('node:test')` and `node:assert/strict`. Temp dirs come from `require('./tmp.js')`, never `os.tmpdir()` directly (as `tests/station-bundle-size.test.js:15`).
- Browser tests take `skip` from `findBrowser()` (`tests/station-bundle-size.test.js:43`). A slow test's name ends in ` @slow`, which `test:fast` skips with `--test-skip-pattern=@slow` (`package.json`). The local suite needs `FANKEEL_BROWSER=<full path to chrome.exe>`.
- `assets/station-v3/` is build output. Only `npm --prefix station-ui run build` writes it, and nobody edits it by hand. E's second lib build (`station-ui/vite.config.ts`, index row E) has its own outDir, so v2's `emptyOutDir: true` (`station-ui/vite.config.ts:96`) leaves it alone.
- `/station-v3/<file>` serves `index.html|app.js|app.css` only (index 共用介面 "v3 HTTP paths"), so the folder holds exactly those three files.
- The budgets, copied from the spec's `## What proves it done`: no `station-data.js` request; home data ≤ 50 KB with 987 sessions; a task card and the list's first page ≤ 100 KB each; no page scroll at 1440×900. This plan reads KB as 1,000 B, so the caps are 50,000 B and 100,000 B. A byte is a `/station/` response's `encodedDataLength`, headers included. The `/v3` document and the `/station-v3/` bundle are not counted (see notes).
- v3 must never fetch `/station/station-data.js` (the user's hard rule, planner brief). For comparison, `/` fetches 12,864,473 B per poll today (spec).
- `.fankeel/render.json` must pass `lib/shots.js` `parseTargets`: `viewport` is `W,H`, and `ready` is a non-empty string. The first-seen origin order stays as `tests/shots-origins.test.js:84-90` asserts. The v3 rows add no origin, since 28888 is already first. No url or start may name a disk path (`tests/render-json-portable.test.js:34`). Every non-glob `src` must exist in the tree (`tests/render-json-repo.test.js:45`).
- The v3 rows must not list `assets/station-v2/**`. If they did, `tests/station-v2-render-json.test.js:100-131` would hold their selectors to the v2 bundle's names.
- Commit messages match `.fankeel/profile.json` `commit.format`: `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`.
- Release (minor for a UI feature, `node scripts/version.js` from the source repo) is land's, not a task here.
- An implementer runs only its own test file. The parent runs `node scripts/suite.js --fast` before committing the group.

## Risks

- The `/station/` byte sum is the reading of "requests total ≤50 KB" that the spec and design-2 line 105 support (首頁只抓在等的和在跑的 session，50 KB 以內). A React bundle alone is well over 50 KB, so the bundle cannot be what the cap counts — Task 1 — the test prints every counted path and its bytes on failure, so the reading is visible. Do not widen it to pass.
- E's `index.html` may not use the v2 form (`href="app.css"`, `<script src="app.js">`) — Task 1 — after the build, read the two references in the built `assets/station-v3/index.html`. The test accepts the bare name or `/station-v3/<name>`. If E wrote something else, change only the two regexes to E's form, and keep the "two references, no `type="module"`" rule.
- The build may also rewrite `assets/station-v2/`, because E changed `vite.config.ts` — Task 1 — after the build, run `git status --short assets/station-v2`. If anything changed there, leave it unstaged, name it in the report, and do not restore it (a checkout is a delete the hook stops).
- The fixture's sessions have no transcripts, so a card there is small and the 100,000 B card cap is weakly exercised — Task 1 — the same test runs against the live station with `FANKEEL_V3_BASE=http://127.0.0.1:28888/`, which verify does once the live station runs the new code. The test's diagnostic line prints each page's bytes either way.
- Fixture sessions may count as stale or down rather than running (liveness is A's), which leaves `running` empty — Task 1 — `idsOf` falls back to `recent[0]`, then to the first sessions row. The gate page falls back to that row when nothing waits, so it draws its empty state.
- The ready selector `[data-block="screen"] [data-block]` matches any page root in 共用介面 (the first child of Shell's `<main data-block="screen">`). It may resolve on a loading placeholder before data arrives — Task 1 — `visit` then waits until no request has been in flight for 500 ms (at most 10 s) before it sums the bytes and measures the scroll.
- The render rows' task and gate ids are this task's own session, `20e8a5f8-8952-46ed-9fc3-d05ac8782b31`. On the live registry it will have no waiting gate, so `v3-gate` shoots the empty gate state — Task 2 — this is accepted. Verify can shoot a gate by hand with `render.js <url>` on a waiting id.
- `v3-home-extreme` has no extreme-data source in 共用介面 — Task 2 — it is declared at the home url, and verify reads its `--stress` result (`lib/probes/stress.js`: names to 60 chars, numbers to 9,999,999). The gap is written in the notes file.

## Task 1: build assets/station-v3 and guard its shape, network budget and no page scroll

**Files:**
- Modify: `assets/station-v3/` — the whole folder, `app.js`, `app.css` and `index.html`, written by `npm --prefix station-ui run build` (E's second lib build) and committed
- Test: `tests/station-v3-budget.test.js`
- Read: `station-ui/package.json` — the `build` script (`vite build`)
- Read: `scripts/render.js` — `connect` (`:498`, returns `{ send, once, on }`), `launchArgs`, `browserEnv`
- Read: `lib/registry.js` — `ensureLayout`, `writeSession` (`:375`), the `gateAt` / `gateAsked` fields (`:780-790`)
- Read: `lib/browser.js` — `findBrowser`
- Read: `lib/reap.js` — `processes`, `select`, `kill`, to reap the browser at the end
- Read: `tests/station-bundle-size.test.js` — the v2 `withStation` / `devtoolsPort` / `WAIT` this copies (`:73-130`)
- Read: `station-ui/src/v3/Shell.tsx` — `<main data-block="screen">`

**Interfaces:**
- Consumes: D's `GET /v3`, `GET /station-v3/<file>`, `GET /station/v3/now.json → NowPayload` (`counts.all`, `running[].id`, `recent[].id`, `waiting[].id`) and `GET /station/v3/sessions?limit= → SessionsPage` (`rows[].id`); E's `Shell` (`<main data-block="screen">`) and `route.ts` hashes `#/`, `#/task/<id>`, `#/list`, `#/gate/<id>`, `#/review`, `#/review/spend`; the pages F, G and H register
- Produces: `assets/station-v3/{index.html,app.js,app.css}` as committed; `tests/station-v3-budget.test.js` exporting `{ DIR, READY, HOME_CAP, PAGE_CAP, withV3, visit, recorder }`; env `FANKEEL_V3_BASE=<origin>/` points the `@slow` walk at a running station instead of the fixture

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the whole test; build, run and report the numbers.

1. Write the test. Create `tests/station-v3-budget.test.js` with:

```js
'use strict';
// Station v3 (docs/90-agent/plans/2026-11-27-station-v3-design.md §3 and ## What proves it done):
// assets/station-v3/ is the committed build of station-ui/src/v3/ — index.html, app.js and app.css,
// nothing else — and app.js is a classic script that never names station-data.js. In a browser at
// 1440×900, against an in-process serve() over 987 sessions (or the station FANKEEL_V3_BASE names):
// no v3 page requests /station/station-data.js, the home's /station/ responses total ≤ 50,000 B,
// a task card's and the list's first page's ≤ 100,000 B each, and no v3 page scrolls.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawn } = require('node:child_process');
const { findBrowser } = require('../lib/browser.js');
const { connect, launchArgs, browserEnv } = require('../scripts/render.js');
const reap = require('../lib/reap.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const DIR = path.join(__dirname, '..', 'assets', 'station-v3');
const FILES = ['app.css', 'app.js', 'index.html'];
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');
const SESSIONS = 987;
const RUNNING = 12;
const GATED = 3;
const HOME_CAP = 50000;
const PAGE_CAP = 100000;
const W = 1440;
const H = 900;
// Shell.tsx's <main data-block="screen"> (index 共用介面) once it holds the page a group registered.
const READY = '[data-block="screen"] [data-block]';
const LIVE = process.env.FANKEEL_V3_BASE || '';
const NO_BROWSER = !findBrowser() && 'no Chromium-family browser (set FANKEEL_BROWSER)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const uuid = (i) => 'c3000000-0000-4000-8000-' + String(i).padStart(12, '0');
// A src/href in index.html, by bare name or under /station-v3/.
const refs = (html) => [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1].replace(/^\/station-v3\//, '')).sort();

test('assets/station-v3 holds index.html, app.js and app.css, the three files /station-v3/ serves, and nothing else', () => {
    assert.deepEqual(fs.readdirSync(DIR).sort(), FILES);
});

test('index.html loads app.css and app.js and nothing else, app.js as a classic script', () => {
    const html = read('index.html');
    assert.match(html, /<link rel="stylesheet" href="(?:\/station-v3\/)?app\.css">/);
    assert.match(html, /<script src="(?:\/station-v3\/)?app\.js"><\/script>/);
    assert.doesNotMatch(html, /type="module"/);
    assert.deepEqual(refs(html), ['app.css', 'app.js']);
});

test('app.js is a classic script that never names station-data.js', () => {
    const js = read('app.js');
    assert.doesNotThrow(() => new vm.Script(js, { filename: 'app.js' }), 'app.js does not parse as a classic script');
    assert.doesNotMatch(js, /import\.meta/);
    assert.doesNotMatch(js, /\bimport\s*\(/);
    assert.doesNotMatch(js, /process\.env/);
    assert.doesNotMatch(js, /station-data\.js/, 'v3 must never fetch /station/station-data.js (spec §3: no lib/poll.js)');
});

test('app.js carries the screen block every v3 page is drawn inside', () => {
    assert.match(read('app.js'), /["'`]screen["'`]/);
});

// 987 sessions in one project: 12 active, the first 3 of them at an open plan gate, the rest ended
// an hour apart. Task names are as long as this task's own. roots.json is written first, so serve
// does not walk the machine.
function project() {
    const base = tmp('fankeel-v3-budget-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(ws, { recursive: true });
    registry.ensureLayout(ws);
    const now = Date.now();
    const route = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
    for (let i = 1; i <= SESSIONS; i++) {
        const live = i <= RUNNING;
        const at = new Date(now - (live ? i * 60e3 : i * 3600e3)).toISOString();
        const data = { task: 'v3 budget ' + i + ' — Station 前端重新設計：先談使用定義、使用者場景、每個功能做什麼', stage: live ? 'build' : 'land', route, active: live, claims: [], started: at, updated: at, configDir: cfg };
        if (i <= GATED) Object.assign(data, { stage: 'plan', gateAt: now - i * 600e3, gateAsked: { stage: 'plan', hash: 'h' + i, at: now - i * 600e3 } });
        registry.writeSession(ws, uuid(i), data);
    }
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: new Date(now).toISOString() }, null, 2) + '\n');
    return { cfg, ws };
}

async function devtoolsPort(profileDir, child) {
    const file = path.join(profileDir, 'DevToolsActivePort');
    const until = Date.now() + 15000;
    for (;;) {
        if (child.exitCode !== null) throw new Error('the browser exited before opening a DevTools port');
        try {
            const port = Number(fs.readFileSync(file, 'utf8').split('\n')[0]);
            if (port) return port;
        } catch (e) { /* not written yet */ }
        if (Date.now() > until) throw new Error('the browser opened no DevTools port within 15 s');
        await sleep(100);
    }
}

// The ids the walk opens, read from the payloads (index 共用介面 NowPayload, SessionsPage):
// a running row, else a recent one, else the newest session, for the card; the longest-waiting
// gate for the gate page, else that same row.
async function idsOf(base) {
    const now = await (await fetch(base + 'station/v3/now.json')).json();
    const page = await (await fetch(base + 'station/v3/sessions?limit=1')).json();
    const row = now.running[0] || now.recent[0] || page.rows[0];
    assert.ok(row, 'the station has no session to open a card on');
    return { now, card: row.id, gate: now.waiting[0] ? now.waiting[0].id : row.id };
}

// serve() runs in this process over the fixture (or FANKEEL_V3_BASE names a running station);
// the browser opens over DevTools at 1440×900 with Network on and its cache off, so every
// request goes out whole. fn(cdp, base, ids) runs, then the browser and the server are reaped.
async function withV3(fn) {
    const prev = process.cwd();
    const browser = findBrowser();
    const profileDir = tmp('fankeel-v3-chrome-');
    let s = null;
    let ws = null;
    try {
        let base = LIVE ? (LIVE.endsWith('/') ? LIVE : LIVE + '/') : '';
        if (!base) {
            const f = project();
            const { serve } = require('../scripts/station.js');
            process.chdir(f.ws);
            s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
            base = s.url;
        }
        assert.equal((await fetch(base + 'v3')).status, 200, 'the station does not serve /v3');
        assert.equal((await fetch(base + 'station-v3/app.js')).status, 200, 'the station does not serve /station-v3/app.js');
        const ids = await idsOf(base);
        if (s) assert.equal(ids.now.counts.all, SESSIONS, 'the fixture station does not count ' + SESSIONS + ' sessions');
        const child = spawn(browser, launchArgs(browser, profileDir, W + ',' + H), { stdio: 'ignore', windowsHide: true, env: browserEnv(process.env) });
        const port = await devtoolsPort(profileDir, child);
        const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
        ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
        const cdp = await connect(ws);
        for (const d of ['Page', 'Runtime', 'Network']) await cdp.send(d + '.enable');
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
        return await fn(cdp, base, ids);
    } finally {
        if (ws) ws.close();
        reap.kill(reap.select(reap.processes(), { marker: profileDir }));
        if (s) s.close();
        process.chdir(prev);
    }
}

async function evaluate(cdp, expression) {
    const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
}

// A Promise expression: resolves once sel is there and has text, rejects after ms.
const WAIT = (sel, ms = 15000) => 'new Promise((ok, no) => { const t0 = performance.now(); (function f() {'
    + ' const e = document.querySelector(' + JSON.stringify(sel) + ');'
    + ' if (e && e.textContent.trim()) return ok(performance.now() - t0);'
    + ' if (performance.now() - t0 > ' + ms + ') return no(new Error("never showed " + ' + JSON.stringify(sel) + '));'
    + ' requestAnimationFrame(f); })(); })';

// The page's own scroll box against the viewport: anything over by more than a pixel scrolls.
const SCROLL = '(() => { const e = document.scrollingElement || document.documentElement;'
    + ' return { sh: e.scrollHeight, ch: innerHeight, sw: e.scrollWidth, cw: e.clientWidth }; })()';

// Every request since the last reset: its first url, encoded bytes once finished, and whether it ended.
function recorder(cdp) {
    const reqs = new Map();
    cdp.on('Network.requestWillBeSent', (p) => { if (!reqs.has(p.requestId)) reqs.set(p.requestId, { url: p.request.url, bytes: 0, done: false }); });
    cdp.on('Network.loadingFinished', (p) => { const r = reqs.get(p.requestId); if (r) Object.assign(r, { bytes: p.encodedDataLength, done: true }); });
    cdp.on('Network.loadingFailed', (p) => { const r = reqs.get(p.requestId); if (r) r.done = true; });
    return { reqs, reset: () => reqs.clear(), pending: () => [...reqs.values()].filter((r) => !r.done).length };
}

// Load /v3<hash> fresh, wait for the page, then for 500 ms with nothing in flight (at most 10 s,
// well inside the first 3 s poll's repeat). `data` is every /station/ response, `bytes` their sum.
let loads = 0;
async function visit(cdp, rec, base, hash) {
    rec.reset();
    const loaded = cdp.once('Page.loadEventFired', 30000);
    await cdp.send('Page.navigate', { url: base + 'v3?load=' + (++loads) + hash });
    await loaded;
    await evaluate(cdp, WAIT(READY));
    const until = Date.now() + 10000;
    for (let calm = 0; calm < 5 && Date.now() < until;) {
        await sleep(100);
        calm = rec.pending() ? 0 : calm + 1;
    }
    const all = [...rec.reqs.values()];
    const data = all.filter((r) => new URL(r.url).pathname.startsWith('/station/'));
    return { all, data, bytes: data.reduce((n, r) => n + r.bytes, 0), box: await evaluate(cdp, SCROLL) };
}

const pagesOf = (ids) => [
    ['home', '#/'], ['list', '#/list'], ['task', '#/task/' + ids.card],
    ['gate', '#/gate/' + ids.gate], ['review', '#/review'], ['spend', '#/review/spend'],
];
const listing = (v) => v.data.map((r) => r.bytes + ' B ' + new URL(r.url).pathname).join(', ');

test('the v3 pages at 1440×900: no station-data.js, home ≤ 50,000 B, card and list ≤ 100,000 B, no page scroll @slow', { skip: NO_BROWSER, timeout: 300000 }, (t) => withV3(async (cdp, base, ids) => {
    const rec = recorder(cdp);
    const seen = {};
    for (const [name, hash] of pagesOf(ids)) seen[name] = await visit(cdp, rec, base, hash);
    t.diagnostic('v3 budget, ' + (LIVE || 'fixture of ' + SESSIONS + ' sessions') + ': ' + Object.entries(seen).map(([n, v]) => n + ' ' + v.bytes + ' B').join(', '));
    await t.test('no v3 page requests /station/station-data.js', () => {
        for (const [name, v] of Object.entries(seen)) {
            assert.deepEqual(v.all.map((r) => r.url).filter((u) => /station-data\.js/.test(u)), [], name + ' requested station-data.js');
        }
    });
    await t.test('the home loads ≤ 50,000 B of /station/ data', () => {
        assert.ok(seen.home.bytes <= HOME_CAP, 'home ' + seen.home.bytes + ' B: ' + listing(seen.home));
    });
    await t.test('a task card and the list\'s first page each load ≤ 100,000 B', () => {
        assert.ok(seen.task.bytes <= PAGE_CAP, 'task ' + seen.task.bytes + ' B: ' + listing(seen.task));
        assert.ok(seen.list.bytes <= PAGE_CAP, 'list ' + seen.list.bytes + ' B: ' + listing(seen.list));
    });
    await t.test('no v3 page scrolls at 1440×900', () => {
        for (const [name, v] of Object.entries(seen)) {
            assert.ok(v.box.sh <= v.box.ch + 1, name + ' scrolls down: ' + v.box.sh + ' > ' + v.box.ch);
            assert.ok(v.box.sw <= v.box.cw + 1, name + ' scrolls across: ' + v.box.sw + ' > ' + v.box.cw);
        }
    });
}));

module.exports = { DIR, READY, HOME_CAP, PAGE_CAP, withV3, visit, recorder };
```

2. Run it before building and watch it fail: the folder is missing or stale, so the shape tests fail.

```sh
cd F:/ymlab/fankeel && node --test tests/station-v3-budget.test.js
```

3. Build from the merged source of every group, check the built index form (Risks 2), and check that v2 stayed as it was (Risks 3):

```sh
cd F:/ymlab/fankeel && npm --prefix station-ui run build
ls -la F:/ymlab/fankeel/assets/station-v3/
grep -n "src=|href=" F:/ymlab/fankeel/assets/station-v3/index.html
cd F:/ymlab/fankeel && git status --short assets/station-v2 assets/station-v3
```

4. Run it on the new bundle and watch it pass. `FANKEEL_BROWSER` must name Chrome's full path:

```sh
cd F:/ymlab/fankeel && node --test tests/station-v3-budget.test.js
```

   If a byte cap fails, report the printed path list and the diagnostic line as they are. Do not raise the cap and do not change any page: the page belongs to F, G or H, the payload to A, B or C. If a page scrolls, report the page and the two numbers. If the `screen` check or the ready wait fails, open `station-ui/src/v3/Shell.tsx`. If E named the block differently, report it to E rather than renaming it here.

5. Commit:

```sh
cd F:/ymlab/fankeel && git add assets/station-v3 tests/station-v3-budget.test.js && git commit -m "chore(station): build station-v3 and guard its files, its network budget and no page scroll"
```

## Task 2: declare the seven v3 render pages

**Files:**
- Modify: `.fankeel/render.json` — seven rows after `m-ask-flip`: `v3-home`, `v3-home-extreme`, `v3-list`, `v3-task`, `v3-gate`, `v3-review`, `v3-spend`
- Test: `tests/station-v3-budget.test.js` — one more `require` and two tests at the end
- Read: `lib/shots.js` — `parseTargets` (`.pages` is a Map by name; `viewport`, `ready` rules `:101-110`)
- Read: `tests/shots-origins.test.js` — origin order (`:84-90`), unchanged since 28888 is already first
- Read: `tests/render-json-repo.test.js` — every non-glob `src` must exist (`:45`)
- Read: `tests/station-v2-render-json.test.js` — the v2 name checks run only on rows listing `assets/station-v2/**`
- Read: `station-ui/src/v3/route.ts` — the hashes `#/`, `#/task/<id>`, `#/list`, `#/gate/<id>`, `#/review`, `#/review/spend`

**Interfaces:**
- Consumes: Task 1's `READY` and `DIR` (same file); E's `route.ts` hashes; the files A, B, C, D, E, F, G and H landed (the module files behind `nowOf`, `cardOf` and `spendOf`, E's shell files, G's `GateAnswer`), named in each row's `src`
- Produces: v3 render pages — `.fankeel/render.json` names `v3-home`, `v3-home-extreme`, `v3-list`, `v3-task`, `v3-gate`, `v3-review`, `v3-spend` at `http://127.0.0.1:28888/v3#…`, viewport `1440,900`, ready `[data-block="screen"] [data-block]`, each `src` ending in `assets/station-v3/**`

**Flows:** none

**Dispatch:** implementer, sonnet — seven rows and their test, carried whole by the plan.

1. Write the failing tests. In `tests/station-v3-budget.test.js`, add below `const tmp = require('./tmp.js');`:

```js
const { parseTargets } = require('../lib/shots.js');
```

   In `tests/station-v3-budget.test.js`, insert above the closing `module.exports` line:

```js
const RENDER = path.join(__dirname, '..', '.fankeel', 'render.json');
const ORIGIN = 'http://127.0.0.1:28888/v3';
// This task's own session (task-20261127T011637): it stays in the live registry after it lands.
const LIVE_ID = '20e8a5f8-8952-46ed-9fc3-d05ac8782b31';
// [name, hash, the page group's directory its src must list]
const ROWS = [
    ['v3-home', '#/', 'station-ui/src/v3/home/**'],
    ['v3-home-extreme', '#/', 'station-ui/src/v3/home/**'],
    ['v3-list', '#/list', 'station-ui/src/v3/home/**'],
    ['v3-task', '#/task/' + LIVE_ID, 'station-ui/src/v3/task/**'],
    ['v3-gate', '#/gate/' + LIVE_ID, 'station-ui/src/v3/task/**'],
    ['v3-review', '#/review', 'station-ui/src/v3/review/**'],
    ['v3-spend', '#/review/spend', 'station-ui/src/v3/review/**'],
];

test('render.json shoots every v3 page at /v3 on the live station, 1440×900, waiting for the screen to hold a page', () => {
    const text = fs.readFileSync(RENDER, 'utf8');
    const t = parseTargets(text);
    const byName = new Map(JSON.parse(text).pages.map((p) => [p.name, p]));
    for (const [name, hash, dir] of ROWS) {
        const p = byName.get(name);
        assert.ok(p, name + ' is not declared');
        assert.ok(t.pages.has(name), name + ' does not parse');
        assert.equal(p.url, ORIGIN + hash, name);
        assert.equal(p.viewport, '1440,900', name);
        assert.equal(p.ready, READY, name);
        assert.ok(p.src.includes(dir), name + ' does not list ' + dir);
        assert.ok(p.src.includes('assets/station-v3/**'), name + ' does not list the v3 bundle');
        assert.ok(!p.src.includes('assets/station-v2/**'), name + ' lists the v2 bundle, whose names it would be held to');
        assert.ok(p.src.includes('scripts/station.js'), name + ' does not list the server that answers it');
    }
});

test('every v3 row waits only on names the v3 bundle ships', () => {
    const js = read('app.js');
    const rows = JSON.parse(fs.readFileSync(RENDER, 'utf8')).pages.filter((p) => p.name.startsWith('v3-'));
    const missing = [];
    for (const p of rows) {
        for (const m of String(p.ready).matchAll(/data-block="([^"]+)"/g)) if (!new RegExp('["\'`]' + m[1] + '["\'`]').test(js)) missing.push(p.name + ': ' + m[1]);
    }
    assert.deepEqual(missing, []);
});
```

2. Run it and watch the first new test fail with `v3-home is not declared`:

```sh
cd F:/ymlab/fankeel && node --test --test-skip-pattern=@slow tests/station-v3-budget.test.js
```

3. In `.fankeel/render.json`, after the `m-ask-flip` row (put a comma after it), add these seven rows as the last entries of `pages`:

```json
    { "name": "v3-home", "url": "http://127.0.0.1:28888/v3#/", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/GateDrawer.tsx", "station-ui/src/v3/shell.css", "station-ui/src/v3/home/**", "station-ui/src/v3/task/GateAnswer.tsx", "lib/station-v3.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block]" },
    { "name": "v3-home-extreme", "url": "http://127.0.0.1:28888/v3#/", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/shell.css", "station-ui/src/v3/home/**", "station-ui/src/v3/task/GateAnswer.tsx", "lib/station-v3.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block]" },
    { "name": "v3-list", "url": "http://127.0.0.1:28888/v3#/list", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/shell.css", "station-ui/src/v3/home/**", "lib/station-v3.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block]" },
    { "name": "v3-task", "url": "http://127.0.0.1:28888/v3#/task/20e8a5f8-8952-46ed-9fc3-d05ac8782b31", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/shell.css", "station-ui/src/v3/task/**", "lib/station-v3-card.js", "lib/station-v3-spend.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block]" },
    { "name": "v3-gate", "url": "http://127.0.0.1:28888/v3#/gate/20e8a5f8-8952-46ed-9fc3-d05ac8782b31", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/shell.css", "station-ui/src/v3/task/**", "lib/station-v3-card.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block]" },
    { "name": "v3-review", "url": "http://127.0.0.1:28888/v3#/review", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/shell.css", "station-ui/src/v3/review/**", "lib/review.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block]" },
    { "name": "v3-spend", "url": "http://127.0.0.1:28888/v3#/review/spend", "src": ["station-ui/src/v3/main.tsx", "station-ui/src/v3/Shell.tsx", "station-ui/src/v3/shell.css", "station-ui/src/v3/review/**", "lib/station-v3-spend.js", "scripts/station.js", "assets/station-v3/**"],  "viewport": "1440,900", "ready": "[data-block=\"screen\"] [data-block]" }
```

4. Run it, the render.json tests beside it, and the fast tests, and watch them pass:

```sh
cd F:/ymlab/fankeel && node --test --test-skip-pattern=@slow tests/station-v3-budget.test.js tests/shots-origins.test.js tests/render-json-repo.test.js tests/render-json-portable.test.js tests/station-v2-render-json.test.js
```

   If `render-json-repo` names a non-glob src that is not there, a group renamed it. Open the group's directory, point the row at the real file, and say which in the report.

5. Commit:

```sh
cd F:/ymlab/fankeel && git add .fankeel/render.json tests/station-v3-budget.test.js && git commit -m "test(station): declare the seven v3 render pages at 1440x900"
```

## Coverage

| promise | task |
|---|---|
| `station-ui/vite.config.ts` gains a second lib-mode build into `assets/station-v3/`, with its own outDir, so v2's `emptyOutDir` leaves it alone. The bundle is committed. | Task 1 builds and commits it and checks `assets/station-v2` stayed as it was; the vite change is group E's |
| `station-ui/src/v3/` has its own entry and its own fetch layer, `api.ts`, which keeps an ETag per path and polls every 3 s. | group E builds it; Task 1 checks the built `app.js` names no `station-data.js`, and the walk sees no such request |
| The shell has three top tabs, 首頁｜任務｜回顧. | group E draws it; Task 1 walks every page inside it at 1440×900 |
| The `/v3` home makes no `station-data.js` request and its requests total ≤50 KB with 987 sessions; `/` fetches 12,864,473 B per poll today | Task 1 (fixture of 987 sessions; verify reruns it with `FANKEEL_V3_BASE`) |
| A task card and the list's first page each load ≤100 KB | Task 1 |
| Every v3 page at 1440×900 has no page scroll | Task 1 (scroll size per page); Task 2 declares the render rows verify reviews against each mockup |
