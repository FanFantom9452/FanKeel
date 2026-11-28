'use strict';
// Station v3 (docs/99-archive/2026-11-27-station-v3-design.md §3 and ## What proves it done):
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
const { parseTargets } = require('../lib/shots.js');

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
    assert.match(read('app.js'), /["'`]data-block["'`]\s*:\s*["'`]screen["'`]/);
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

const RENDER = path.join(__dirname, '..', '.fankeel', 'render.json');
const ORIGIN = 'http://127.0.0.1:28888/v3';
// This task's own session (task-20261127T011637): it stays in the live registry after it lands.
const LIVE_ID = '20e8a5f8-8952-46ed-9fc3-d05ac8782b31';
const SCREEN = '[data-block="screen"] ';
const NOT_LOADING = ':not([data-state="loading"]):not([data-state="error"])';
// [name, hash, the page group's directory its src must list, the `ready` selector: matches only once the page's data is in]
// A task tab row waits for its panel to leave 讀取中…, not only for the card: the panel mounts with its own loading line.
const TAB = SCREEN + '[data-block="task-page"]:has(.tp-panel):not(:has(.tp-panel [data-state="loading"])):not(:has(.tp-panel [data-state="error"]))';
const TABS = ['files', 'diff', 'chat', 'dispatch', 'spend'];
// pm-station design §3 R18: #/, #/task/<id> (no ?tab=) and #/gate/<id> open the PM shell's 任務 tab. The rows keep
// their names (their covers: lines stay), wait on the table or the task's thread, and list station-ui/src/v3/pm/**.
const PM_TABLE = SCREEN + '[data-block="task-table"]:not([aria-busy="true"])' + NOT_LOADING;
const PM_DETAIL = SCREEN + '[data-block="detail-thread"]' + NOT_LOADING;
const ROWS = [
    ['v3-home', '#/', 'station-ui/src/v3/pm/**', PM_TABLE],
    ['v3-list', '#/list', 'station-ui/src/v3/home/**', SCREEN + '[data-block="task-list"]:not([aria-busy="true"]):not([data-state="error"])'],
    ['v3-task', '#/task/' + LIVE_ID, 'station-ui/src/v3/pm/**', PM_DETAIL],
    ...TABS.map((t) => ['v3-task-' + t, '#/task/' + LIVE_ID + '?tab=' + t, 'station-ui/src/v3/task/**', TAB]),
    ['v3-gate', '#/gate/' + LIVE_ID, 'station-ui/src/v3/pm/**', PM_DETAIL],
    ['v3-review', '#/review', 'station-ui/src/v3/review/**', SCREEN + '[data-block="review-overview"]:has([data-block="rv-big"]):not(:has([data-state="loading"]))'],
    ['v3-spend', '#/review/spend', 'station-ui/src/v3/review/**', SCREEN + '[data-block="spend-table"]' + NOT_LOADING],
];

test('render.json shoots every v3 page at /v3 on the live station, 1440×900, waiting for the page data to be in', () => {
    const text = fs.readFileSync(RENDER, 'utf8');
    const t = parseTargets(text);
    const byName = new Map(JSON.parse(text).pages.map((p) => [p.name, p]));
    for (const [name, hash, dir, ready] of ROWS) {
        const p = byName.get(name);
        assert.ok(p, name + ' is not declared');
        assert.ok(t.pages.has(name), name + ' does not parse');
        assert.equal(p.url, ORIGIN + hash, name);
        assert.equal(p.viewport, '1440,900', name);
        assert.equal(p.ready, ready, name);
        assert.ok(p.src.includes(dir), name + ' does not list ' + dir);
        assert.ok(p.src.includes('assets/station-v3/**'), name + ' does not list the v3 bundle');
        assert.ok(!p.src.includes('assets/station-v2/**'), name + ' lists the v2 bundle, whose names it would be held to');
        assert.ok(p.src.includes('scripts/station.js'), name + ' does not list the server that answers it');
    }
});

// The PM shell's six tabs, shot against the fixture station (tests/fixtures/focus-station.js), whose registries hold
// threads, commits and evidence the live station may not. [name, hash, viewport, src it must list, ready]
const PM_ORIGIN = 'http://127.0.0.1:28890/v3';
const PM_SRC = ['station-ui/src/v3/pm-tabs/**', 'station-ui/src/v3/pm/**', 'assets/station-v3/**'];
const PM_TASKS = '[data-block="task-table"]:not([data-state]) a[data-action="open-row"]';
const PM_TAB = (b) => '[data-block="' + b + '"]' + NOT_LOADING;
const PM_ROWS = [
    ['pm-tasks', '#/pm/tasks', '1280,900', ['station-ui/src/v3/pm/**', 'assets/station-v3/**'], PM_TASKS],
    ['pm-tasks-305', '#/pm/tasks', '305,900', ['station-ui/src/v3/pm/**', 'assets/station-v3/**'], PM_TASKS],
    ['pm-projects', '#/pm/projects', '1280,900', PM_SRC, PM_TAB('tab-projects')],
    ['pm-reqs', '#/pm/reqs', '1280,900', PM_SRC, PM_TAB('tab-reqs')],
    ['pm-commits', '#/pm/commits', '1280,900', PM_SRC, PM_TAB('tab-commits')],
    ['pm-evidence', '#/pm/evidence', '1280,900', PM_SRC, PM_TAB('tab-evidence')],
    // 花費 wraps the review spend page: its table carries the loading and error states, the wrapper none.
    ['pm-spend', '#/pm/spend', '1280,900', [...PM_SRC, 'station-ui/src/v3/review/**'], '[data-block="tab-spend"] [data-block="spend-table"]' + NOT_LOADING],
];

test('render.json shoots every PM shell tab on the fixture station, waiting for the tab data to be in', () => {
    const text = fs.readFileSync(RENDER, 'utf8');
    const t = parseTargets(text);
    const pages = JSON.parse(text).pages;
    for (const [name, hash, viewport, src, ready] of PM_ROWS) {
        const rows = pages.filter((p) => p.name === name);
        assert.equal(rows.length, 1, name + ' is declared ' + rows.length + ' times');
        const p = rows[0];
        assert.ok(t.pages.has(name), name + ' does not parse');
        assert.equal(p.url, PM_ORIGIN + hash, name);
        assert.equal(p.viewport, viewport, name);
        assert.equal(p.ready, ready, name);
        for (const s of src) assert.ok(p.src.includes(s), name + ' does not list ' + s);
        assert.ok(!p.src.includes('assets/station-v2/**'), name + ' lists the v2 bundle, whose names it would be held to');
    }
});

test('every v3 and PM row waits only on names the v3 bundle ships', () => {
    const js = read('app.js');
    const rows = JSON.parse(fs.readFileSync(RENDER, 'utf8')).pages.filter((p) => /^(v3|pm)-/.test(p.name));
    const missing = [];
    for (const p of rows) {
        for (const m of String(p.ready).matchAll(/data-block="([^"]+)"/g)) if (!new RegExp('["\'`]' + m[1] + '["\'`]').test(js)) missing.push(p.name + ': ' + m[1]);
    }
    assert.deepEqual(missing, []);
});

// What each page draws inside <main data-block="screen"> (station-ui/src/v3/**): while its data loads,
// when the read fails, and once it is in. [rows it serves, loading, error, loaded...]
const SCREENS = [
    [['v3-home'],
        '<div data-block="task-pane"><div data-block="task-table" data-state="loading" aria-busy="true"></div></div>',
        '<div data-block="task-pane"><div data-block="task-table" data-state="error" role="alert"></div></div>',
        ['<div data-block="task-pane"><div data-block="task-table"><table></table></div></div>', '<div data-block="task-pane"><div data-block="task-table" data-state="empty"></div></div>', '<div data-block="task-pane"><div data-block="task-table" data-state="filtered-empty"></div></div>']],
    [['v3-list'],
        '<div data-block="screen-list"><section data-block="task-list" data-job="spot" aria-busy="true"><table></table></section></div>',
        '<div data-block="screen-list"><section data-block="task-list" data-state="error"></section></div>',
        ['<div data-block="screen-list"><section data-block="task-list" data-job="spot"><table></table></section></div>', '<div data-block="screen-list"><section data-block="task-list" data-state="empty"></section></div>']],
    [['v3-task', 'v3-gate'],
        '<aside data-block="detail"><section data-block="detail-thread" data-state="loading" aria-busy="true"></section></aside>',
        '<aside data-block="detail"><section data-block="detail-thread" data-state="error"></section></aside>',
        ['<aside data-block="detail"><section data-block="detail-thread"></section></aside>', '<aside data-block="detail"><section data-block="detail-thread" data-state="empty"></section></aside>']],
    [TABS.map((t) => 'v3-task-' + t),
        '<div data-block="task-page"><section class="tp-panel"><p data-state="loading" aria-busy="true">讀取中…</p></section></div>',
        '<div data-block="task-page"><section class="tp-panel"><p data-state="error">讀不到這個分頁</p></section></div>',
        ['<div data-block="task-page"><section class="tp-panel"><table></table></section></div>', '<div data-block="task-page"><section class="tp-panel"><p>這個任務還沒有改到檔案。</p></section></div>']],
    [['v3-review'],
        '<div data-block="review-overview"><div data-block="rv-kpi"><section data-block="rv-big" data-state="loading" aria-busy="true"></section></div><section data-block="rv-insights" data-state="loading"></section></div>',
        '<div data-block="review-overview"><p role="alert">讀不到回顧紀錄</p></div>',
        ['<div data-block="review-overview"><div data-block="rv-kpi"><section data-block="rv-big"></section></div><section data-block="rv-insights"></section></div>']],
    [['v3-spend'],
        '<div data-block="review-spend"><section data-block="spend-table" data-state="loading" aria-busy="true"></section></div>',
        '<div data-block="review-spend"><section data-block="spend-table" data-state="error"></section></div>',
        ['<div data-block="review-spend"><section data-block="spend-table"></section></div>', '<div data-block="review-spend"><section data-block="spend-table" data-state="empty"></section></div>']],
    // pm-tasks clicks a row once ready, so it waits for one: an empty table is not its loaded page.
    [['pm-tasks', 'pm-tasks-305', 'pm-gate-approve', 'pm-detail-rep'],
        '<div data-block="task-pane"><div data-block="task-table" data-state="loading" aria-busy="true"></div></div>',
        '<div data-block="task-pane"><div data-block="task-table" data-state="error" role="alert"></div></div>',
        ['<div data-block="task-pane"><div data-block="task-table"><table><tr><th><a data-action="open-row" href="#/pm/tasks/x">x</a></th></tr></table></div></div>']],
    ...[['pm-projects', 'tab-projects'], ['pm-reqs', 'tab-reqs'], ['pm-commits', 'tab-commits'], ['pm-evidence', 'tab-evidence']].map(([name, b]) => [[name],
        '<section data-block="' + b + '" data-state="loading" aria-busy="true"><span class="pj-sk"></span></section>',
        '<section data-block="' + b + '" data-state="error"><p role="alert">讀不到</p></section>',
        ['<section data-block="' + b + '"><table></table></section>', '<section data-block="' + b + '" data-state="empty"></section>', '<section data-block="' + b + '" data-state="filtered-empty"></section>']]),
    [['pm-spend'],
        '<div data-block="tab-spend"><div data-block="review-spend"><section data-block="spend-table" data-state="loading" aria-busy="true"></section></div></div>',
        '<div data-block="tab-spend"><div data-block="review-spend"><section data-block="spend-table" data-state="error"></section></div></div>',
        ['<div data-block="tab-spend"><div data-block="review-spend"><section data-block="spend-table"></section></div></div>', '<div data-block="tab-spend"><div data-block="review-spend"><section data-block="spend-table" data-state="empty"></section></div></div>']],
];
// Review draws its big numbers before the two reads that feed the insights come back; the chart too can still be reading.
const PARTIAL = [['v3-review',
    '<div data-block="review-overview"><div data-block="rv-kpi"><section data-block="rv-big"></section></div><section data-block="rv-insights" data-state="loading" aria-busy="true"></section></div>',
    '<div data-block="review-overview"><div data-block="rv-kpi"><section data-block="rv-big"></section></div><section data-block="rv-chart"><div data-state="loading" aria-busy="true"></div></section></div>']];

// Each row's `ready`, asked of Chrome (:has and :not need a real selector engine) over the markup its page draws.
test('every v3 and PM row is ready on its loaded page and not on its loading placeholder or its error page', { skip: NO_BROWSER, timeout: 60000 }, async () => {
    const rows = new Map(JSON.parse(fs.readFileSync(RENDER, 'utf8')).pages.filter((p) => /^(v3|pm)-/.test(p.name)).map((p) => [p.name, p.ready]));
    const profileDir = tmp('fankeel-v3-ready-');
    const browser = findBrowser();
    const child = spawn(browser, launchArgs(browser, profileDir, W + ',' + H), { stdio: 'ignore', windowsHide: true, env: browserEnv(process.env) });
    let ws = null;
    try {
        const port = await devtoolsPort(profileDir, child);
        const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
        ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
        const cdp = await connect(ws);
        const matches = (sel, html) => evaluate(cdp, '(() => { document.body.innerHTML = ' + JSON.stringify('<main data-block="screen">' + html + '</main>') + '; return document.querySelector(' + JSON.stringify(sel) + ') !== null; })()');
        const seen = new Set();
        for (const [names, loading, error, loaded] of SCREENS) {
            for (const name of names) {
                seen.add(name);
                const sel = rows.get(name);
                assert.ok(sel, name + ' has no ready selector');
                assert.equal(await matches(sel, loading), false, name + ' is ready on its loading placeholder: ' + sel);
                assert.equal(await matches(sel, error), false, name + ' is ready on its error page: ' + sel);
                for (const html of loaded) assert.equal(await matches(sel, html), true, name + ' is not ready on a loaded page ' + html);
            }
        }
        for (const [name, ...partial] of PARTIAL) for (const html of partial) assert.equal(await matches(rows.get(name), html), false, name + ' is ready while a read is still out: ' + html);
        assert.deepEqual([...seen].sort(), [...rows.keys()].sort(), 'a v3 or PM row has no markup to test its ready on');
    } finally {
        if (ws) ws.close();
        reap.kill(reap.select(reap.processes(), { marker: profileDir }));
    }
});

module.exports = { DIR, READY, HOME_CAP, PAGE_CAP, withV3, visit, recorder };
