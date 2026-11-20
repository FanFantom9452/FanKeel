'use strict';
// station redesign design §8 預算（docs/90-agent/plans/2026-11-19-station-redesign-design.md）：
// 檔案與回顧以外的頁只載 app.js，它不得比 2026-11-19 的 801,766 bytes 大超過 5%；
// CodeMirror 6 只在檔案頁經 editor.js 載入，所以它自己的類名不該出現在 app.js。
// 打開 5000 行的檔到看到內容 < 300 ms、從頂捲到底沒有 ≥ 50 ms 的 long task，各五次取中位數。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { findBrowser } = require('../lib/browser.js');
const { connect, launchArgs, browserEnv } = require('../scripts/render.js');
const reap = require('../lib/reap.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const DIR = path.join(__dirname, '..', 'assets', 'station-v2');
const BASE = 801766;
const CAP = Math.floor(BASE * 1.05);
// CodeMirror 6 的類名；app.js 一個都不該有。
const CM = /\bcm-(editor|scroller|content|line|gutters)\b/;

test('the cap is 801,766 bytes plus 5%, rounded down', () => {
    assert.equal(CAP, 841854);
});

test('app.js, which every page but 檔案 and 回顧 loads, is at most 841,854 bytes', () => {
    const size = fs.statSync(path.join(DIR, 'app.js')).size;
    assert.ok(size <= CAP, 'app.js is ' + size + ' bytes, ' + (size - CAP) + ' over ' + CAP);
});

test('no CodeMirror class name is built into app.js; editor.js carries them', () => {
    const app = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8');
    const hit = app.match(CM);
    assert.equal(hit, null, 'app.js carries CodeMirror (' + (hit && hit[0]) + '); the 檔案 viewer was not split out');
    assert.match(fs.readFileSync(path.join(DIR, 'editor.js'), 'utf8'), /cm-gutters/, 'editor.js holds no CodeMirror');
});

test('the 回顧 bundle ships beside app.js', () => {
    assert.ok(fs.statSync(path.join(DIR, 'review.js')).size > 0);
});

const NO_BROWSER = !findBrowser() && 'no Chromium-family browser (set FANKEEL_BROWSER)';
const ID = 'bbbbbbbb-8888-4888-8888-888888888888';
const LINES = 5000;
const RUNS = 5;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
// index 共用介面「檔案頁 hash」：#/files?project=<pkey>&path=<rel>&mode=content|diff
const FILE_HASH = (project, rel, mode = 'content') => '#/files?' + new URLSearchParams({ project, path: rel, mode }).toString();

// 一個 git repo 專案，追蹤一支 5000 行的 big.ts；roots.json 先寫好，serve 不去掃整台機器。
function project() {
    const base = tmp('fankeel-bundle-budget-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(ws, { recursive: true });
    const git = (...a) => execFileSync('git', a, { cwd: ws, stdio: 'ignore' });
    git('init', '-q');
    const body = Array.from({ length: LINES }, (_, i) => 'export const v' + i + ' = ' + i + '; // line ' + (i + 1) + ' of ' + LINES).join('\n') + '\n';
    fs.writeFileSync(path.join(ws, 'big.ts'), body);
    git('add', 'big.ts');
    git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'big');
    registry.ensureLayout(ws);
    const at = new Date().toISOString();
    registry.writeSession(ws, ID, { task: 'budget', stage: 'build', route: ['survey', 'build'], active: true, claims: [], started: at, updated: at, configDir: cfg });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: at }, null, 2) + '\n');
    return { cfg, ws, key: path.resolve(ws) };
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

// serve() 在這個 process 裡跑，瀏覽器經 DevTools 開；fn(cdp, base, key) 回傳後兩者都收掉。
async function withStation(fn) {
    const f = project();
    const { serve } = require('../scripts/station.js');
    const prev = process.cwd();
    const browser = findBrowser();
    const profileDir = tmp('fankeel-budget-chrome-');
    let s = null;
    let ws = null;
    try {
        process.chdir(f.ws);
        s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
        const probe = await fetch(s.url + 'station/files/read?' + new URLSearchParams({ project: f.key, path: 'big.ts' }).toString());
        assert.equal(probe.status, 200, 'files/read did not answer big.ts');
        assert.equal((await probe.json()).text.split('\n').length, LINES + 1);
        assert.equal((await fetch(s.url + 'station-v2/editor.js')).status, 200, 'the station does not serve editor.js');
        const child = spawn(browser, launchArgs(browser, profileDir, '1600,1000'), { stdio: 'ignore', windowsHide: true, env: browserEnv(process.env) });
        const port = await devtoolsPort(profileDir, child);
        const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
        ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
        const cdp = await connect(ws);
        for (const d of ['Page', 'Runtime']) await cdp.send(d + '.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
        return await fn(cdp, s.url, f.key);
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

// 一個 Promise 運算式：sel 出現且有字時 resolve 經過的毫秒，ms 內沒出現就 reject。
const WAIT = (sel, ms = 10000) => 'new Promise((ok, no) => { const t0 = performance.now(); (function f() {'
    + ' const e = document.querySelector(' + JSON.stringify(sel) + ');'
    + ' if (e && e.textContent.trim()) return ok(performance.now() - t0);'
    + ' if (performance.now() - t0 > ' + ms + ') return no(new Error("never showed " + ' + JSON.stringify(sel) + '));'
    + ' requestAnimationFrame(f); })(); })';

// 每次重新載入檔案頁（沒開檔），等外框畫好，再量從改 hash 到第一行內容畫上去。
// 每次的 query 不同：上一次留在 /v2#/files?project=… 時，導到 /v2#/files 只是同一頁換 hash，不重載也不發 load。
let loads = 0;
async function openOnce(cdp, base, key) {
    const loaded = cdp.once('Page.loadEventFired', 30000);
    await cdp.send('Page.navigate', { url: base + 'v2?load=' + (++loads) + '#/files' });
    await loaded;
    await evaluate(cdp, WAIT('[data-block="shell-header"]'));
    return evaluate(cdp, '(async () => { const t0 = performance.now(); location.hash = ' + JSON.stringify(FILE_HASH(key, 'big.ts')) + ';'
        + ' await ' + WAIT('.cm-content .cm-line') + ';'
        + ' await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));'
        + ' return performance.now() - t0; })()');
}

// 從頂捲到底分 60 個 frame，回傳這段期間最長的 long task（沒有就是 0）與是否捲到底、最後一行是否畫上。
const SCROLL = '(async () => { let worst = 0;'
    + ' const take = (list) => { for (const e of list) worst = Math.max(worst, e.duration); };'
    + ' const obs = new PerformanceObserver((l) => take(l.getEntries())); obs.observe({ type: "longtask" });'
    + ' const el = document.querySelector(".cm-scroller"); const frame = () => new Promise((r) => requestAnimationFrame(r));'
    + ' for (let i = 1; i <= 60; i++) { el.scrollTop = el.scrollHeight * i / 60; await frame(); }'
    + ' await frame(); await frame(); take(obs.takeRecords()); obs.disconnect();'
    + ' const last = [...document.querySelectorAll(".cm-content .cm-line")].some((l) => l.textContent.includes("line ' + LINES + ' of"));'
    + ' return { worst, bottom: el.scrollTop >= el.scrollHeight - el.clientHeight - 2, last }; })()';

test('opening a 5000-line file shows its content in under 300 ms, median of five @slow', { skip: NO_BROWSER, timeout: 240000 }, () => withStation(async (cdp, base, key) => {
    const times = [];
    for (let i = 0; i < RUNS; i++) times.push(await openOnce(cdp, base, key));
    const mid = median(times);
    assert.ok(mid < 300, 'median ' + mid.toFixed(1) + ' ms of ' + times.map((t) => t.toFixed(1)).join(', '));
}));

test('scrolling that file end to end has no long task of 50 ms or more, median of five @slow', { skip: NO_BROWSER, timeout: 240000 }, () => withStation(async (cdp, base, key) => {
    const worst = [];
    for (let i = 0; i < RUNS; i++) {
        await openOnce(cdp, base, key);
        const r = await evaluate(cdp, SCROLL);
        assert.ok(r.bottom, 'run ' + (i + 1) + ' did not reach the bottom');
        assert.ok(r.last, 'run ' + (i + 1) + ': line ' + LINES + ' was never drawn');
        worst.push(r.worst);
    }
    const mid = median(worst);
    assert.ok(mid < 50, 'median worst long task ' + mid.toFixed(1) + ' ms of ' + worst.map((t) => t.toFixed(1)).join(', '));
}));

module.exports = { DIR, CAP, CM, withStation, FILE_HASH };
