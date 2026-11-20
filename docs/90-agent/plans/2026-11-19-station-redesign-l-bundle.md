---
status: design-intent
task: task-20261119T031644
---

# station 版面重新設計 — L bundle Implementation Plan

**Goal:** 其他各組都落地後，重建 `assets/station-v2/`（五到七個檔）、用測試守住 §8 的三個預算與新 bundle 的形狀，把 `.fankeel/render.json` 換成新四頁的真 hash 與 ready 選擇器並在新 bundle 上重拍，最後由使用者在 Pane 點過六個 tab 與 hover。
**Architecture:** 一支新測試 `tests/station-bundle-size.test.js`：位元組上限與「CodeMirror 只在 editor.js」直接量檔；兩個時間預算用 `scripts/render.js` 匯出的 `connect` / `launchArgs` / `browserEnv` 開 headless Chromium，對 in-process 的 `serve()` 載入 `/v2#/files?…`，在頁內用 `performance.now()` 與 `PerformanceObserver('longtask')` 量，各五次取中位數。`tests/station-v2-bundle.test.js` 改成守五到七個檔、三支 classic IIFE、四分頁外框與舊 hash 的去處。`.fankeel/render.json` 拿掉改版後不存在的舊頁、加上 現在／工作／檔案／回顧（含五個子分頁）的格，`tests/station-v2-render-json.test.js` 鎖住新頁的 url 形狀，並檢查每個 ready／act 裡的 `data-block`／`data-action` 名字真的在出貨的 bundle 裡；另外三支讀 render.json 的測試（`render-json-cells`、`render-drill-cells`、`render-json-repo`）跟著改到新格。
**Tech Stack:** Node ≥ 22.13（`package.json` engines；`node:test`、全域 `fetch` 與 `WebSocket`），vite 8.3.8（`station-ui/package.json`），CodeMirror 6 由 G 組加入、打進 `editor.js`（類名 `cm-editor`、`cm-scroller`、`cm-content`、`cm-line`、`cm-gutters` 是 CodeMirror 自己的）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- 根目錄 `package.json` 沒有 `dependencies`，不得新增；測試只用 node 內建模組與 repo 內 `lib/`、`scripts/`（`scripts/render.js:3-5`「Zero dependencies」）。
- 測試檔：`'use strict';`、四格縮排、`require('node:test')` 與 `node:assert/strict`；暫存目錄一律 `require('./tests/tmp.js')`（結束時自動刪），不直接用 `os.tmpdir()`。
- 需要瀏覽器的測試照 `tests/station-v2-bundle.test.js:20` 用 `findBrowser()` 決定 `skip`；慢的測試名結尾加 ` @slow`（`package.json` 的 `test:fast` 用 `--test-skip-pattern=@slow`）。
- 本機 suite 要 `FANKEEL_BROWSER=<chrome.exe 完整路徑>`，`findBrowser()` 才找得到（使用者記憶：Suite needs Chrome's full path）。
- `assets/station-v2/` 是 build 產物，只能由 `npm --prefix station-ui run build` 寫，不手改；`station-ui/vite.config.ts` 設 `emptyOutDir: true`，build 會清掉整個資料夾再寫。
- 延後 bundle 的形狀照 index `## 共用介面`「延後載入的 bundle」：資料夾是 `app.js`、`app.css`、`index.html`、`editor.js`、`review.js` 五個，延後 bundle 有 CSS 時另出 `editor.css`／`review.css`，所以是五到七個；三支 js 全是 classic IIFE（不含 `import(`、`import.meta`）。資料夾內容與 classic script 的守門在 `tests/station-v2-bundle.test.js`，本組 Task 1 改寫它。
- `/station-v2/editor.js`、`/station-v2/review.js`（與兩支 css）由 C 加進 `scripts/station.js` 的 `STATIC_V2`（index「`/station-v2/editor.js`、`/station-v2/review.js`」）；`NOTICE.md` 列 CodeMirror 套件是 G 的事。
- 檔案頁 hash 照 index「檔案頁 hash」：`#/files?project=<pkey>&path=<rel>&mode=content|diff|doc`；工作頁照 D 的 `hrefOf`：`#/work/<id>/<tab>`，`tab` 是 `diff|gate|dispatch|trail|chat`（index「`WorkTab` 註冊」）；回顧子分頁是 `hrefOf('review', undefined, tab)` = `#/review/<tab>`（d-shell.md 的 `route.test.ts` NEW 表）。
- 預算數字照抄：app.js ≤ 801,766 × 1.05 = 841,854 bytes（取整數下限）；開 5000 行檔到看到內容 < 300 ms；捲動長任務 < 50 ms；兩個時間各五次取中位數（spec §8 第三點）。
- `.fankeel/render.json` 必須過 `lib/shots.js` 的 `parseTargets`（`viewport` 是 `W,H`、`ready` 是非空字串，`lib/shots.js:101-103`），`act` 必須過 `lib/act.js` 的 `parseSteps`；origin 第一次出現的順序要維持 28888、28889、28891、28890（`tests/shots-origins.test.js:84-90`，不在本組 owns）。
- commit 訊息符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 發版：功能／UI 變更升 minor，用來源 repo 的 `node scripts/version.js`；由 land 做，不在本組 task 內。
- implementer 只跑自己的測試檔；整套 `node scripts/suite.js --fast` 由 parent 在 commit 前跑。

## Risks

- D2 的 vite 設定若沒把 CodeMirror 切進 `editor.js`，Rollup 的 iife 會把它內聯回 app.js，大小上限與 `cm-` 類名測試都會破 — Task 1 — build 後先 `ls assets/station-v2/` 確認五到七個檔（五個必有，`editor.css`／`review.css` 只在有 CSS 時出現），`grep -c "cm-gutters" assets/station-v2/app.js assets/station-v2/editor.js`；app.js 有、editor.js 沒有就停下回報 D2，不改 vite 設定（不在本組 owns）。
- 專案鍵 `project` 的值：`pkeyFor(root, root)` 回 root 本身（`lib/station.js:946-947`），測試用 `path.resolve(ws)`；Windows 上若 `/station/files/read` 要別的形式 — Task 1 — `withStation` 先用 `fetch` 打 `files/read?project=…&path=big.ts`，確認 200 且 `text` 有 5000 行才進瀏覽器量。
- 外框的 `data-block="shell-header"`、`data-block="top-tabs"` 與頂列分頁的 `data-action={'nav-' + key}`（d-shell.md 的 `Shell.tsx`）若被 D 改名，`openOnce` 等不到、`markedHrefs` 找不到分頁 — Task 1 — 量之前 `grep -n "shell-header\|top-tabs\|'nav-'" station-ui/src/components/Shell.tsx`。
- file:// 下 `lazy.ts` 從 app.js 旁邊載 `review.js`（d2-lazy.md:149），回顧頁的 `rv-tab` 連結也帶 `aria-current="page"` — Task 1 — `markedHrefs` 只數帶 `data-action="nav-` 的頂列連結，子分頁不算。
- 新頁的 ready 名字取自各組 plan：`now-page`（E）、`gate-page`、`work-dispatch`、`work-trail`（F2；後兩個在 `Session.tsx`）、`review` 與 `rv-overview`／`rv-dashboard`／`rv-explore`／`rv-spend`／`rv-weekly`／`rv-health`（H，index「`station-ui/src/components/Review.tsx`」列）；`#/review/dashboard` 的 tab 鍵不在 index（H 的 `TABS` 在 h-review.md:236-241 還只有五個鍵） — Task 2 — 名字檢查（`station-v2-render-json.test.js` 最後一條）會列出不在 bundle 的名字；url 不對時重拍那格會逾時。implementer 打開那頁的元件找它真正的根 `data-block` 與 tab 鍵，只改 render.json 那一格與測試的 `PAGES` 表。
- 主題切換鈕改版後只在偏好頁（d-shell.md:679 `PrefsNav` 的 `data-action="theme"`），現在頁的 E 版 `Now.tsx` 沒有 `now-card-blocked`，讀不到 station 的訊息改在外框 `[role="alert"]`（d-shell.md:730） — Task 2 — `now-light` 從 `#/prefs` 按切換、再經頂列回現在；`now-error` 等外框的 alert；兩者都在 `PAGES` 表裡鎖住。
- `m-*`、`f-*` 格的選擇器屬於 J1／F2 改過的元件（`Mobile.tsx`、`GatePage.tsx`），改版後可能換名（J1 plan 沒畫 `now-overdue`、`attach`、`m-gate-sheet`、`answer`、`undo`） — Task 2 — 同一條名字檢查會列出；照上一點的做法對著元件原始碼改 render.json，不改元件。
- 檔案格用真站（28888）的 `F:\ymlab\fankeel` 專案拍 `package.json`；28890 的 fixture 專案是 temp 目錄、不是 git repo，`files/read` 只許 git 追蹤的檔 — Task 2 — 重拍前 `curl -s "http://127.0.0.1:28888/station/files/read?project=F%3A%5Cymlab%5Cfankeel&path=package.json"` 要回 `"text"` 非 null。
- 拿掉的舊頁（`home`、`projects`、`project`、`sessions`、`docs`、`live`、`days`、`weekly*`（不含 `weekly-report*`）、`docs-flow*`、`spend`、`s-card`、`v2-*`）的 hash 改版後只會被 `parseRoute` 轉走，原本的 ready（`proj-list`、`ss-list`、`#dq`、`spend-quota`、`home-waiting`…）不再存在；`spend` 與 `weekly` 由 `review-spend`、`review-weekly` 接手，`docs-flow*` 三格的流程圖鑽取與 `v2-answer` 的送出流程沒有新家 — Task 2 — 照計畫拿掉，`render-drill-cells.test.js` 改成守「沒有格還在等舊文件閱讀器」，回報裡點名失去的覆蓋（見 notes）。

## Task 1: 重建 assets/station-v2，守住 bundle 形狀、app.js 大小與開檔、捲動時間

**Files:**
- Modify: `assets/station-v2/app.js` — `npm --prefix station-ui run build` 重新產生；同一次 build 也重寫同資料夾的 `assets/station-v2/app.css`、`assets/station-v2/index.html`（emptyOutDir），延後 bundle 有 CSS 時另寫 `assets/station-v2/editor.css`、`assets/station-v2/review.css`；整個資料夾一併 commit（`Modify:` 上限三個，所以 css／html 寫在這裡，見 notes）
- Modify: `assets/station-v2/editor.js` — 同上（G 的入口，D2 的設定）
- Modify: `assets/station-v2/review.js` — 同上（H 的入口，D2 的設定）
- Test: `tests/station-bundle-size.test.js`
- Test: `tests/station-v2-bundle.test.js` — 整檔改寫：五到七個檔、三支 classic script、四分頁外框、舊 hash 的去處
- Read: `station-ui/vite.config.ts` — 輸出目錄、五個 IIFE、`emptyOutDir`
- Read: `station-ui/package.json` — `build` script
- Read: `scripts/render.js` — `connect`、`launchArgs`、`browserEnv`（`:722` 匯出）
- Read: `scripts/station.js` — `serve({ configDir, port, idleMs, open })`、`STATIC_V2`
- Read: `lib/registry.js` — `ensureLayout`、`writeSession`
- Read: `lib/browser.js` — `findBrowser`
- Read: `lib/reap.js` — `processes`、`select`、`kill`，結束時收掉瀏覽器
- Read: `station-ui/src/components/Shell.tsx` — `shell-header`、`top-tabs`、`nav-*`、`[role="alert"]`
- Read: `station-ui/src/lib/route.ts` — 舊 hash 轉到哪一頁（`parseRoute`）

**Interfaces:**
- Consumes: 每一組（D, D2, E, F0, F1, F2, G, H, I, J1, J2, K）落地後的 `station-ui/src/**`；D2 的延後載入的 bundle（五到七個檔）；D 的 `Shell` 外框（`shell-header`、`top-tabs`、`data-action="nav-<key>"`、`nav-prefs`）與 `parseRoute`；C 的 `GET /station/files/read`（`?project&path` → `{ path, size, binary, tooBig, text, claimedBy }`）與 `STATIC_V2` 放行 `editor.js`；G 的 `FileViewer`（CodeMirror 6 的 `.cm-scroller`、`.cm-content .cm-line`）；index「檔案頁 hash」`#/files?project=<pkey>&path=<rel>&mode=content|diff`
- Produces: `rebuiltBundle` — 重建後的五到七個檔（app.js ≤ 841,854 bytes），Task 2 的名字檢查讀其中三個 js；`tests/station-bundle-size.test.js` 匯出 `{ DIR, CAP, CM, withStation, FILE_HASH }`；`tests/station-v2-bundle.test.js` 照舊匯出 `{ domFromFile }`

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the test. 在 `tests/station-bundle-size.test.js` 寫：

```js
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
async function openOnce(cdp, base, key) {
    const loaded = cdp.once('Page.loadEventFired', 30000);
    await cdp.send('Page.navigate', { url: base + 'v2#/files' });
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
```

2. Rewrite the bundle shape test. 把 `tests/station-v2-bundle.test.js` 整檔換成（`domFromFile` 與 NOTICE 那條照 cd81a774d 原樣；舊版的三個檔、側欄外框、舊 sessions／projects／docs 三頁的去處改成新形狀）：

```js
'use strict';
// station-v2 design §2: `npm --prefix station-ui run build` writes the bundle into assets/station-v2/;
// index.html loads app.js as a classic script by a relative path, so the same file opens from file://
// and from `serve`. 2026-11-19 station redesign (docs/90-agent/plans/2026-11-19-station-redesign-design.md
// §1, §8): the folder also holds editor.js and review.js, loaded only by 檔案 and 回顧, plus
// editor.css / review.css when those carry CSS — five to seven files; all three scripts are IIFEs with
// no import/export, no import.meta and no import(). The shell is a top bar of four tabs (現在、工作、
// 檔案、回顧) and a gear for 偏好, and every old hash lands on one of them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const DIR = path.join(__dirname, '..', 'assets', 'station-v2');
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');
const NO_BROWSER = !findBrowser() && 'no Chromium-family browser (set FANKEEL_BROWSER)';
const CORE = ['app.css', 'app.js', 'editor.js', 'index.html', 'review.js'];
const LAZY_CSS = ['editor.css', 'review.css'];
const SCRIPTS = ['app.js', 'editor.js', 'review.js'];

// The DOM a headless Chromium holds after running the page from file:// (plus `hash`) for three virtual seconds.
function domFromFile(hash = '') {
    const browser = findBrowser();
    const profile = tmp('fankeel-v2-chrome-');
    const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + profile,
        '--virtual-time-budget=3000', '--dump-dom', pathToFileURL(path.join(DIR, 'index.html')).href + hash],
    { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.error, undefined, String(r.error));
    return r.stdout;
}

// The distinct hrefs of the top-bar links (data-action="nav-<key>": the four tabs and the 偏好 gear)
// marked aria-current="page". 回顧's own sub-tab links carry aria-current too and are not counted.
const markedHrefs = (dom) => [...new Set([...dom.matchAll(/<a\b[^>]*>/g)].map((m) => m[0])
    .filter((a) => a.includes('aria-current="page"') && a.includes('data-action="nav-'))
    .map((a) => (a.match(/href="([^"]*)"/) || [])[1]))];

test('assets/station-v2 holds the five bundle files, plus editor.css and review.css only', () => {
    const got = fs.readdirSync(DIR).sort();
    for (const n of CORE) assert.ok(got.includes(n), n + ' is not built');
    assert.deepEqual(got.filter((n) => !CORE.includes(n) && !LAZY_CSS.includes(n)), [], 'the build wrote files the station does not serve');
    assert.ok(got.length >= 5 && got.length <= 7, got.join(', '));
});

test('index.html loads app.css and app.js by relative path, app.js as a classic script, and nothing else', () => {
    const html = read('index.html');
    assert.match(html, /<link rel="stylesheet" href="app\.css">/);
    assert.match(html, /<script src="app\.js"><\/script>/);
    assert.doesNotMatch(html, /type="module"/);
    assert.deepEqual([...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]).sort(), ['app.css', 'app.js'], 'editor and review load on demand, not from index.html');
});

for (const name of SCRIPTS) {
    test(name + ' is a classic script: no import/export, no import.meta, no import(), no process.env', () => {
        const js = read(name);
        assert.doesNotThrow(() => new vm.Script(js, { filename: name }), name + ' does not parse as a classic script');
        assert.doesNotMatch(js, /import\.meta/);
        assert.doesNotMatch(js, /\bimport\s*\(/);
        assert.doesNotMatch(js, /process\.env/);
    });
}

test('editor.js and review.js take React from app.js and register themselves on window.__fkLazy', () => {
    for (const name of ['editor.js', 'review.js']) {
        const js = read(name);
        assert.match(js, /__fkShared/, name + ' does not read React from window.__fkShared');
        assert.match(js, /__fkLazy/, name + ' does not register on window.__fkLazy');
    }
    assert.match(read('app.js'), /__fkShared/, 'app.js does not hand React to the lazy bundles');
});

test('a lazy stylesheet, when built, is plain CSS with no Tailwind directive left in it', () => {
    for (const name of LAZY_CSS) {
        if (!fs.existsSync(path.join(DIR, name))) continue;
        assert.doesNotMatch(read(name), /@apply|@tailwind/, name);
    }
});

test('index.html opened from file:// runs app.js and React draws the page', { skip: NO_BROWSER }, () => {
    assert.match(domFromFile(), /data-v2-ready="1"/);
});

test('app.js carries every data-block and data-action the top bar, 現在 and the shared flows draw', () => {
    const js = read('app.js');
    const SHELL = ['shell-header', 'project-switch', 'switch-project', 'top-tabs', 'nav-prefs', 'open-gate', 'open-palette', 'gate-drawer', 'cmdk-palette', 'send', 'undo', 'page-pending', 'lazy-loading', 'prefs-nav', 'theme', 'about', 'hex6'];
    const NOW = ['now-page', 'now-gates', 'list-gates', 'now-runs', 'now-quota', 'now-landed', 'open-review'];
    const FLOWS = ['answer', 'clear-stale', 'pair'];
    for (const b of [...SHELL, ...NOW, ...FLOWS]) {
        assert.match(js, new RegExp('["\'`]' + b + '["\'`]'), b);
    }
    // The side rail, the footer and the old home went with the redesign: their blocks must not ship any more.
    for (const b of ['home', 'home-waiting', 'side-nav', 'shell-footer']) {
        assert.doesNotMatch(js, new RegExp('data-block["\'`]?\\s*[:=]\\s*["\'`]' + b + '["\'`]'), b + ' still ships');
    }
});

test('NOTICE.md names the v2 bundle and every package built into it', () => {
    const notice = fs.readFileSync(path.join(__dirname, '..', 'NOTICE.md'), 'utf8');
    assert.match(notice, /## Station v2 bundle/);
    assert.ok(notice.includes('`assets/station-v2/app.js`'));
    const dev = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'station-ui', 'package.json'), 'utf8')).devDependencies;
    const BUILD_ONLY = new Set(['vite', '@vitejs/plugin-react', '@tailwindcss/vite', 'typescript', 'vitest', 'jsdom', 'shadcn']);
    const shipped = Object.keys(dev).filter((n) => !BUILD_ONLY.has(n) && !n.startsWith('@types/') && !n.startsWith('@testing-library/'));
    for (const n of shipped) assert.ok(notice.includes('`' + n + '`'), n + ' is bundled but not in NOTICE.md');
});

test('index.html opened from file:// draws the four-tab top bar and says the station cannot be read', { skip: NO_BROWSER }, () => {
    const dom = domFromFile();
    assert.match(dom, /data-block="shell-header"/);
    const tabs = [...dom.matchAll(/<a\b[^>]*data-action="nav-(now|work|files|review)"[^>]*>/g)].map((m) => m[1]);
    assert.deepEqual(tabs, ['now', 'work', 'files', 'review']);
    assert.match(dom, /data-block="shell-header"[\s\S]*?role="alert"/);
});

// [hash opened, href of the one top-bar link the shell marks] — spec §1 and D's parseRoute.
const HOPS = [
    ['', '#/'], ['#/live', '#/'],
    ['#/work', '#/work'], ['#/s/1f5af144', '#/work'], ['#/sessions', '#/work'], ['#/projects', '#/work'],
    ['#/files', '#/files'], ['#/docs', '#/files'],
    ['#/review', '#/review'], ['#/spend', '#/review'], ['#/weekly/2026-11-14', '#/review'],
    ['#/settings', '#/prefs'],
];

test('old and new hashes land on the four-page shell: the built top bar marks exactly that page', { skip: NO_BROWSER, timeout: 600000 }, () => {
    for (const [hash, want] of HOPS) {
        const marked = markedHrefs(domFromFile(hash));
        assert.deepEqual(marked, [want], (hash || '(none)') + ' marks ' + JSON.stringify(marked));
    }
});

module.exports = { domFromFile };
```

3. Run both against the bundle still in the tree and watch them fail: 大小那條會過（801,766 ≤ 841,854），`editor.js`、`review.js` 與五個檔、四分頁外框各條因檔不在、外框還是舊的而失敗：

```sh
cd F:/ymlab/fankeel && node --test tests/station-bundle-size.test.js tests/station-v2-bundle.test.js
```

4. Rebuild from the merged source of every group, then check Risks 1 and 3 before the timing runs:

```sh
cd F:/ymlab/fankeel && npm --prefix station-ui run build
ls -la F:/ymlab/fankeel/assets/station-v2/
grep -c "cm-gutters" F:/ymlab/fankeel/assets/station-v2/app.js F:/ymlab/fankeel/assets/station-v2/editor.js
grep -n "shell-header\|top-tabs\|'nav-'" F:/ymlab/fankeel/station-ui/src/components/Shell.tsx
```

5. Run them again on the new bundle and watch them pass:

```sh
cd F:/ymlab/fankeel && node --test tests/station-bundle-size.test.js tests/station-v2-bundle.test.js
```

   大小失敗：把印出的超出位元組與 `ls` 清單一起回報，不刪功能、不改 vite 設定。CodeMirror 那條失敗：照 Risks 第一點回報 D2。某個時間中位數超過預算：把五個數字原樣回報（測試訊息已印），不放寬門檻。名字那條（app.js 帶的 data-block／data-action）列出某個名字：打開 Read 列的元件確認它真的改名了，才把測試裡那個名字換成元件畫出的那個，回報裡列出換了哪些。某個 hop 標錯頁：照 `route.ts` 的 `parseRoute` 核對，是 D 的轉址跟 spec §1 不符就回報 D，不改 HOPS 去配合。

6. Commit:

```sh
git add assets/station-v2 tests/station-bundle-size.test.js tests/station-v2-bundle.test.js
git commit -m "chore(station): rebuild station-v2 and guard its shape, the app.js size and file-open budgets"
```

## Task 2: render.json 換成新四頁並在新 bundle 上重拍

**Files:**
- Modify: `.fankeel/render.json` — 拿掉舊頁、加 現在／工作／檔案／回顧（含五個子分頁）的格，origin 順序維持 28888、28889、28891、28890
- Test: `tests/station-v2-render-json.test.js` — 整檔改寫
- Test: `tests/render-json-cells.test.js` — 整檔改寫：`s-card`／`docs-flow` 兩條換成工作分頁三格，ERD 兩格與 audit-9 照舊
- Test: `tests/render-drill-cells.test.js` — 整檔改寫：鑽取格隨文件閱讀器拿掉，改守沒有格還等舊閱讀器
- Test: `tests/render-json-repo.test.js` — 換掉 cd81a774d 的第 17-24 行（`home`／`v2-home` → 新格）
- Read: `lib/shots.js` — `parseTargets`、`pagesReached`
- Read: `lib/act.js` — `parseSteps`
- Read: `tests/shots-origins.test.js` — origin 順序（`:84-90`）
- Read: `station-ui/src/components/Now.tsx` — `now-page`
- Read: `station-ui/src/components/Shell.tsx` — `top-tabs`、`open-palette`、`[role="alert"]`、`PrefsNav` 的 `data-action="theme"`（定義在 Shell.tsx，d-shell.md:679）
- Read: `station-ui/src/App.tsx` — 偏好頁掛 `PrefsNav` 的地方，與 `pagesReached` 起點的頁元件 import 清單
- Read: `station-ui/src/components/SessionTabs.tsx` — 工作分頁
- Read: `station-ui/src/components/GatePage.tsx` — `gate-page`
- Read: `station-ui/src/components/Session.tsx` — `work-dispatch`、`work-trail`
- Read: `station-ui/src/components/Review.tsx` — `review`、`rv-*` 六個子分頁 ready、`TABS` 的鍵
- Read: `station-ui/src/components/Files.tsx` — 檔案頁 ready
- Read: `station-ui/src/components/Mobile.tsx` — `m-*` 格的選擇器
- Read: `tests/fixtures/focus-station.js` — session id `f0c05000-0000-4000-8000-000000000001`（held gate）

**Interfaces:**
- Consumes: Task 1 的 `rebuiltBundle`（名字檢查讀 app.js、editor.js、review.js，所以在 Task 1 之後）；D 的 `hrefOf`／`parseRoute`（`#/work/<id>/<tab>`、`#/files?project&path&mode`、`#/review/<tab>`、`#/prefs`；舊 `#/settings` 轉偏好頁）；D 的 `Shell` 外框（`top-tabs`、`open-palette`、`[role="alert"]`）與 `PrefsNav` 的 `theme`；F2 的 `data-block="gate-page"`（`GatePage.tsx`）、`"work-dispatch"`、`"work-trail"`（`Session.tsx`）；E 的 `"now-page"`；H 的 `station-ui/src/components/Review.tsx`（根 `data-block="review"`，子分頁 `rv-overview`、`rv-dashboard`、`rv-explore`、`rv-spend`、`rv-weekly`、`rv-health`）
- Produces: none

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing tests. 把 `tests/station-v2-render-json.test.js` 整檔換成：

```js
'use strict';
// station redesign design §9 第四點（docs/90-agent/plans/2026-11-19-station-redesign-design.md）：
// 重建 assets/station-v2/ 後在新 bundle 上重拍 station 各頁。render.json 拍新外框的四頁——
// 現在、工作（#/work/<id>/<tab>）、檔案（#/files?project&path&mode）、回顧（#/review/<tab>）——改版前的頁
// （#/projects、#/sessions、#/docs、#/spend、#/s/<id>…）只剩 parseRoute 轉址，不再單獨拍。
// 每格的 ready／act 裡的 data-block／data-action 名字都必須在出貨的 bundle 裡，名字一漂移這裡就紅。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const DIR = path.join(__dirname, '..', 'assets', 'station-v2');
const FOCUS = 'http://127.0.0.1:28890/';
const LIVE = 'http://127.0.0.1:28888/';
const GATE_ID = 'f0c05000-0000-4000-8000-000000000001';
const FANKEEL = 'F:\\ymlab\\fankeel';
const WORK_TABS = new Set(['diff', 'gate', 'dispatch', 'trail', 'chat']);
const REVIEW_TABS = ['dashboard', 'explore', 'spend', 'weekly', 'health'];

// [name, url, ready]：新外框每一頁至少一格；回顧的六個子分頁各一格。
const PAGES = [
    ['now', FOCUS + '#/', '[data-block="now-page"]'],
    ['now-412', FOCUS + '#/', '[data-block="now-page"]'],
    ['now-light', FOCUS + '#/prefs', 'button[data-action="theme"]'],
    ['now-empty', 'http://127.0.0.1:28891/#/', '[data-block="now-page"]'],
    ['now-error', '../assets/station-v2/index.html', '[data-block="shell-header"] [role="alert"]'],
    ['palette', FOCUS + '#/', '[data-block="now-page"]'],
    ['work-gate', FOCUS + '#/work/' + GATE_ID + '/gate', '[data-block="gate-page"]'],
    ['work-dispatch', FOCUS + '#/work/' + GATE_ID + '/dispatch', '[data-block="work-dispatch"]'],
    ['work-trail', FOCUS + '#/work/' + GATE_ID + '/trail', '[data-block="work-trail"]'],
    ['files', LIVE + '#/files?' + new URLSearchParams({ project: FANKEEL, path: 'package.json', mode: 'content' }).toString(), '.cm-content .cm-line'],
    ['review', LIVE + '#/review', '[data-block="review"] [data-block="rv-overview"]'],
    ...REVIEW_TABS.map((t) => ['review-' + t, LIVE + '#/review/' + t, '[data-block="review"] [data-block="rv-' + t + '"]']),
];
const OLD = ['#/projects', '#/p/', '#/sessions', '#/docs', '#/spend', '#/s/', '#/live', '#/days', '#/weekly'];

const text = () => fs.readFileSync(FILE, 'utf8');
const list = () => JSON.parse(text()).pages;
const pages = () => new Map(list().map((p) => [p.name, p]));
const clicks = (p) => (p.act || []).filter((s) => s.click).map((s) => s.click);
const expects = (p) => (p.act || []).filter((s) => s.expect).map((s) => s.expect);

test('render.json shoots 現在, 工作, 檔案 and 回顧 at their real hashes and waits for each page', () => {
    const byName = pages();
    for (const [name, url, ready] of PAGES) {
        const p = byName.get(name);
        assert.ok(p, name + ' is not declared');
        assert.equal(p.url, url, name);
        assert.equal(p.ready, ready, name);
        assert.ok(p.src.includes('assets/station-v2/**'), name);
        if (p.act) parseSteps(JSON.stringify(p.act));
    }
    assert.equal(byName.get('now-412').viewport, '412,900');
    for (const n of ['work-dispatch', 'work-trail']) assert.ok(byName.get(n).src.includes('station-ui/src/components/Session.tsx'), n + ' does not list Session.tsx');
    assert.ok(parseTargets(text()).pages.has('work-gate'));
});

test('the work, files and review urls are the shapes hrefOf writes', () => {
    for (const p of list()) {
        const m = p.url.match(/#\/work\/([^/?]+)\/([^/?]+)$/);
        if (m) assert.ok(WORK_TABS.has(m[2]), p.name + ': ' + m[2] + ' is not a work tab');
        const f = p.url.match(/#\/files\?(.*)$/);
        if (f) {
            const q = new URLSearchParams(f[1]);
            assert.ok(q.get('project') && q.get('path'), p.name + ' opens no file');
            assert.ok(['content', 'diff', 'doc'].includes(q.get('mode')), p.name + ': mode ' + q.get('mode'));
        }
        const r = p.url.match(/#\/review\/([^/?]+)$/);
        if (r) assert.ok(REVIEW_TABS.includes(r[1]), p.name + ': ' + r[1] + ' is not a 回顧 sub-tab');
    }
});

test('no page is shot at a pre-redesign hash, and the v2-* rows are gone', () => {
    for (const p of list()) {
        const hash = (p.url.split('#')[1] || '');
        for (const o of OLD) assert.ok(!('#' + hash).startsWith(o), p.name + ' still shoots ' + p.url);
        assert.ok(!p.name.startsWith('v2-'), p.name + ' is a pre-redesign v2 row');
    }
});

test('the palette and light pages expect what they shoot', () => {
    const byName = pages();
    assert.deepEqual(clicks(byName.get('palette')), ['button[data-action="open-palette"]']);
    assert.ok(expects(byName.get('palette')).includes('[data-block="cmdk-palette"]'));
    // 主題記在 localStorage，不看 prefers-color-scheme；切換鈕改版後在偏好頁（PrefsNav），
    // 所以先在 #/prefs 按它，再從頂列回現在頁拍。
    const light = byName.get('now-light');
    assert.equal(light.theme, 'light');
    assert.deepEqual(clicks(light), ['button[data-action="theme"]', '[data-block="top-tabs"] a[href="#/"]']);
    assert.ok(expects(light).includes('html:not(.dark)'));
    assert.ok(expects(light).includes('[data-block="now-page"]'));
});

test('every data-block and data-action a station-v2 page waits on or clicks ships in the bundle', () => {
    const bundle = ['app.js', 'editor.js', 'review.js'].map((n) => fs.readFileSync(path.join(DIR, n), 'utf8')).join('\n');
    const missing = [];
    for (const p of list()) {
        if (!p.src || !p.src.includes('assets/station-v2/**')) continue;
        const sels = [p.ready, ...(p.act || []).flatMap((s) => [s.click, s.expect, s.type, s.drag])].filter((s) => typeof s === 'string');
        for (const sel of sels) {
            for (const m of sel.matchAll(/data-(block|action)="([^"]+)"/g)) {
                if (!new RegExp('["\'`]' + m[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\'`]').test(bundle)) missing.push(p.name + ': ' + m[0]);
            }
        }
    }
    assert.deepEqual(missing, [], 'render.json waits on names the bundle does not ship');
});
```

   把 `tests/render-json-cells.test.js` 整檔換成：

```js
'use strict';
// audit-6 (patrol 2026-11-13) added the cells verify could not shoot before: the session page's 任務卡
// tab (s-card), the docs reader's route diagram (docs-flow) and the ERD 只看改到的表 view in light and
// at 412 px. The 2026-11-19 station redesign (docs/90-agent/plans/2026-11-19-station-redesign-design.md
// §1) took #/s/<id>/<tab> and the #/docs reader away: a session lives under 工作 (#/work/<id>/<tab>)
// and the docs open in 檔案. The ERD cells stay; the 工作 tabs stand where s-card stood, and each
// lists the file that draws the block it waits for, so a change there reaches the cell.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');

const REPO = path.join(__dirname, '..');
const FILE = path.join(REPO, '.fankeel', 'render.json');
const GATE = 'http://127.0.0.1:28890/#/work/f0c05000-0000-4000-8000-000000000001/';
// [cell, work tab, the component that draws its ready block, ready]
const WORK = [
    ['work-gate', 'gate', 'station-ui/src/components/GatePage.tsx', '[data-block="gate-page"]'],
    ['work-dispatch', 'dispatch', 'station-ui/src/components/Session.tsx', '[data-block="work-dispatch"]'],
    ['work-trail', 'trail', 'station-ui/src/components/Session.tsx', '[data-block="work-trail"]'],
];
const CELLS = [...WORK.map((w) => w[0]), 'f-gate-verify-schema-only-light', 'f-gate-verify-schema-only-412'];

const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));

test('each 工作 tab cell opens the held-gate fixture session on its tab and lists the file that draws what it waits for', () => {
    const byName = pages();
    for (const [name, tab, file, ready] of WORK) {
        const p = byName.get(name);
        assert.ok(p, name);
        assert.equal(p.url, GATE + tab, name);
        assert.equal(p.ready, ready, name);
        for (const f of [file, 'station-ui/src/components/Work.tsx', 'tests/fixtures/focus-station.js']) {
            assert.ok(p.src.includes(f), name + ' does not list ' + f);
        }
    }
});

test('the cells of the pages the redesign took away are gone', () => {
    const names = new Set(JSON.parse(text()).pages.map((p) => p.name));
    for (const n of ['s-card', 'docs-flow', 'spend', 'v2-answer']) assert.ok(!names.has(n), n + ' is still declared');
});

test('the ERD 只看改到的表 view is shot in light and at 412 px by the same walk as the desktop cell', () => {
    const byName = pages();
    const base = byName.get('f-gate-verify-schema-only');
    assert.ok(base, 'f-gate-verify-schema-only');
    const light = byName.get('f-gate-verify-schema-only-light');
    const narrow = byName.get('f-gate-verify-schema-only-412');
    assert.ok(light, 'f-gate-verify-schema-only-light');
    assert.ok(narrow, 'f-gate-verify-schema-only-412');
    for (const p of [light, narrow]) {
        assert.equal(p.url, base.url, p.name);
        assert.deepEqual(p.src, base.src, p.name);
        assert.equal(p.ready, base.ready, p.name);
        assert.deepEqual(p.act, base.act, p.name);
    }
    assert.equal(light.theme, 'light');
    assert.equal(light.viewport, undefined);
    assert.equal(narrow.viewport, '412,900');
    assert.equal(narrow.theme, undefined);
});

test('render.json parses with the five cells, and the ERD pair stays last', () => {
    const t = parseTargets(text());
    for (const n of CELLS) assert.ok(t.pages.has(n), n);
    const names = JSON.parse(text()).pages.map((p) => p.name);
    assert.deepEqual(names.slice(-2), ['f-gate-verify-schema-only-light', 'f-gate-verify-schema-only-412']);
});

test('audit-9: the J plan tallies the drawn and generated diagrams the three pages hold', () => {
    const flows = require('../lib/flows.js');
    const plan = fs.readFileSync(path.join(REPO, 'docs', '99-archive', '2026-11-12-todo-batch-j-flow-docs.md'), 'utf8');
    const m = /手畫區 (\d+) 個：`docs\/02-architecture\/pipeline\.md` (\d+)、`docs\/01-guide\/design\.md` (\d+)、`docs\/02-architecture\/layout\.md` (\d+)；生成區 (\d+) 個/.exec(plan);
    assert.ok(m, 'the J plan has no 手畫區 tally line');
    const rels = ['docs/02-architecture/pipeline.md', 'docs/01-guide/design.md', 'docs/02-architecture/layout.md'];
    const regions = rels.map((rel) => flows.regionsIn(fs.readFileSync(path.join(REPO, ...rel.split('/')), 'utf8')));
    const hand = regions.map((r) => r.filter((x) => x.name === 'hand').length);
    const generated = regions.reduce((n, r) => n + r.filter((x) => x.name !== 'hand').length, 0);
    assert.deepEqual([Number(m[2]), Number(m[3]), Number(m[4])], hand, 'per page: pipeline.md, design.md, layout.md');
    assert.equal(Number(m[1]), hand.reduce((a, b) => a + b, 0), 'the total is the sum of the pages');
    assert.equal(Number(m[5]), generated);
});
```

   把 `tests/render-drill-cells.test.js` 整檔換成：

```js
'use strict';
// station-96 held two cells that drilled into the route diagram inside the #/docs reader
// (docs-flow-drill, docs-flow-drill-412, both following docs-flow). The 2026-11-19 station redesign
// (docs/90-agent/plans/2026-11-19-station-redesign-design.md §1) sends #/docs to 檔案
// (#/files?…&mode=doc), which renders the .md without the reader dialog, its search box or the
// pan-and-drill figure, so the three cells went with it. What stays true is that no cell may still
// wait on, type into, drag or click a piece of that reader: such a cell would only time out at verify.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => JSON.parse(text()).pages;
// The old reader's pieces: the dialog, its title, the search box and hits, and the diagram figure.
const READER = /#dlg-read|#rd-t|#dq\b|\[data-dk-hit|\[data-dg-|\.dg-crumb|\.pele-node/;

test('the drill cells are gone with the docs reader', () => {
    const names = pages().map((p) => p.name);
    for (const n of ['docs-flow', 'docs-flow-drill', 'docs-flow-drill-412']) assert.ok(!names.includes(n), n + ' is still declared');
});

test('no cell waits on, types into, drags or clicks a piece of the old docs reader', () => {
    for (const p of pages()) {
        const sels = [p.ready, ...(p.act || []).flatMap((s) => [s.click, s.expect, s.type, s.drag])].filter((s) => typeof s === 'string');
        for (const s of sels) assert.doesNotMatch(s, READER, p.name + ': ' + s);
    }
});

test('render.json still parses', () => {
    assert.ok(parseTargets(text()).pages.size > 0);
});
```

   在 `tests/render-json-repo.test.js`，把 cd81a774d 的第 17-24 行（`a station v2 change reaches the station pages…` 那條）換成：

```js
test('a station v2 change reaches the station pages, in its source and in its build', () => {
    const src = pagesReached([path.join(root, 'station-ui', 'src', 'App.tsx')], root);
    assert.ok(!src.refusal, src.refusal);
    assert.ok(src.pages.includes('now'), src.pages.join(', '));
    const built = pagesReached([path.join(root, 'assets', 'station-v2', 'app.js')], root);
    assert.ok(!built.refusal, built.refusal);
    for (const name of ['now', 'work-gate', 'files', 'review', 'm-home']) assert.ok(built.pages.includes(name), name + ' is not in ' + built.pages.join(', '));
    // The lazy bundles sit in the same folder, so a rebuilt editor.js reshoots 檔案.
    const lazy = pagesReached([path.join(root, 'assets', 'station-v2', 'editor.js')], root);
    assert.ok(lazy.pages.includes('files'), lazy.pages.join(', '));
    // work-dispatch and work-trail wait on blocks Session.tsx draws (index 共用介面).
    const session = pagesReached([path.join(root, 'station-ui', 'src', 'components', 'Session.tsx')], root);
    for (const name of ['work-dispatch', 'work-trail']) assert.ok(session.pages.includes(name), name + ' is not in ' + session.pages.join(', '));
});
```

2. Run them and watch them fail（新頁未宣告、舊頁還在、`home` 與 `v2-home` 那條）:

```sh
cd F:/ymlab/fankeel && node --test tests/station-v2-render-json.test.js tests/render-json-cells.test.js tests/render-drill-cells.test.js tests/render-json-repo.test.js
```

3. Write the new page list. 把 `.fankeel/render.json` 整檔換成（`settings*`、`weekly-report*`、`m-*`、`f-*` 各格照原樣保留；舊的 settings hash 由 `parseRoute` 轉到偏好頁，正好拍到轉址；格的順序讓 origin 第一次出現依序是 28888、28889、28891、28890，ERD 兩格在最後）：

```json
{
  "pages": [
    { "name": "files", "url": "http://127.0.0.1:28888/#/files?project=F%3A%5Cymlab%5Cfankeel&path=package.json&mode=content", "src": ["station-ui/src/components/Files.tsx", "station-ui/src/components/FileViewer.tsx", "station-ui/src/lazy/editor.tsx", "station-ui/src/lib/files.ts", "lib/files.js", "scripts/station.js", "assets/station-v2/**"], "ready": ".cm-content .cm-line" },
    { "name": "review", "url": "http://127.0.0.1:28888/#/review", "src": ["station-ui/src/components/Review.tsx", "station-ui/src/lazy/review.tsx", "lib/review.js", "scripts/station.js", "assets/station-v2/**"], "ready": "[data-block=\"review\"] [data-block=\"rv-overview\"]" },
    { "name": "review-dashboard", "url": "http://127.0.0.1:28888/#/review/dashboard", "src": ["station-ui/src/components/Review.tsx", "station-ui/src/lazy/review.tsx", "lib/review.js", "scripts/station.js", "assets/station-v2/**"], "ready": "[data-block=\"review\"] [data-block=\"rv-dashboard\"]" },
    { "name": "review-explore", "url": "http://127.0.0.1:28888/#/review/explore", "src": ["station-ui/src/components/Review.tsx", "station-ui/src/components/Explore.tsx", "station-ui/src/lib/review.ts", "station-ui/src/lazy/review.tsx", "lib/review.js", "scripts/station.js", "assets/station-v2/**"], "ready": "[data-block=\"review\"] [data-block=\"rv-explore\"]" },
    { "name": "review-spend", "url": "http://127.0.0.1:28888/#/review/spend", "src": ["station-ui/src/components/Review.tsx", "station-ui/src/components/Spend.tsx", "station-ui/src/lib/review.ts", "station-ui/src/lazy/review.tsx", "lib/review.js", "scripts/station.js", "assets/station-v2/**"], "ready": "[data-block=\"review\"] [data-block=\"rv-spend\"]" },
    { "name": "review-weekly", "url": "http://127.0.0.1:28888/#/review/weekly", "src": ["station-ui/src/components/Review.tsx", "station-ui/src/lazy/review.tsx", "lib/weekly-store.js", "scripts/station.js", "assets/station-v2/**"], "ready": "[data-block=\"review\"] [data-block=\"rv-weekly\"]" },
    { "name": "review-health", "url": "http://127.0.0.1:28888/#/review/health", "src": ["station-ui/src/components/Review.tsx", "station-ui/src/lazy/review.tsx", "scripts/station.js", "assets/station-v2/**"], "ready": "[data-block=\"review\"] [data-block=\"rv-health\"]" },
    { "name": "settings", "url": "http://127.0.0.1:28888/#/settings", "src": ["station-ui/src/**", "lib/station.js", "scripts/station.js", "assets/station-v2/**"] },
    { "name": "settings-archive", "url": "http://127.0.0.1:28888/#/settings/detail/archive", "src": ["station-ui/src/components/Settings.tsx", "assets/station-v2/**"] },
    { "name": "settings-archive-900", "url": "http://127.0.0.1:28888/#/settings/detail/archive", "src": ["station-ui/src/components/Settings.tsx", "assets/station-v2/**"], "viewport": "900,800" },
    { "name": "settings-archive-390", "url": "http://127.0.0.1:28888/#/settings/detail/archive", "src": ["station-ui/src/components/Settings.tsx", "assets/station-v2/**"], "viewport": "390,800" },
    { "name": "weekly-report", "url": "http://127.0.0.1:28888/station/weekly/2026-10-27.html", "src": ["lib/weekly-render.js", "lib/weekly-store.js", "assets/weekly/report.css", "lib/board-look.js", "scripts/station.js"] },
    { "name": "weekly-report-412", "url": "http://127.0.0.1:28888/station/weekly/2026-10-27.html", "src": ["lib/weekly-render.js", "lib/weekly-store.js", "assets/weekly/report.css", "lib/board-look.js", "scripts/station.js"], "viewport": "412,900" },
    { "name": "weekly-report-light", "url": "http://127.0.0.1:28888/station/weekly/2026-10-27.html", "src": ["lib/weekly-render.js", "lib/weekly-store.js", "assets/weekly/report.css", "lib/board-look.js", "scripts/station.js"], "theme": "light" },
    { "name": "weekly-report-412-light", "url": "http://127.0.0.1:28888/station/weekly/2026-10-27.html", "src": ["lib/weekly-render.js", "lib/weekly-store.js", "assets/weekly/report.css", "lib/board-look.js", "scripts/station.js"], "viewport": "412,900", "theme": "light" },
    { "name": "m-home", "url": "http://127.0.0.1:28889/m#/", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900" },
    { "name": "m-attach", "url": "http://127.0.0.1:28889/m#/", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "a[data-block=\"now-overdue\"]", "act": [{ "click": "a[data-block=\"now-overdue\"]" }, { "expect": "[data-action=\"attach\"]", "within": 2000 }, { "wait": 200 }] },
    { "name": "m-offline", "url": "http://127.0.0.1:28889/m#/?m=laptop", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900" },
    { "name": "m-rc", "url": "http://127.0.0.1:28889/m#/rc", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/rcseen.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900" },
    { "name": "m-ask", "url": "http://127.0.0.1:28889/m#/ask", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900" },
    { "name": "m-ask-sheet", "url": "http://127.0.0.1:28889/m#/ask", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "[data-action=\"open-gate\"]", "act": [{ "click": "button[data-action=\"open-gate\"]" }, { "wait": 300 }] },
    { "name": "m-undo", "url": "http://127.0.0.1:28889/m#/ask", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "[data-action=\"open-gate\"]", "act": [{ "click": "button[data-action=\"open-gate\"]" }, { "wait": 300 }, { "click": "[data-block=\"m-gate-sheet\"] input[type=\"radio\"]" }, { "click": "[data-block=\"m-gate-sheet\"] button[data-action=\"answer\"]" }, { "expect": "[data-action=\"undo\"]", "within": 2000 }, { "wait": 200 }] },
    { "name": "m-away", "url": "http://127.0.0.1:28891/m#/progress", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/station.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "button.m-row:has([title=\"交棒後跑完 WER 評估\"])", "act": [{ "click": "button.m-row:has([title=\"交棒後跑完 WER 評估\"])" }, { "expect": "[data-field=\"away\"] .m-away-sum", "within": 2000 }, { "wait": 200 }] },
    { "name": "m-away-long", "url": "http://127.0.0.1:28891/m#/progress", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/station.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "button.m-row:has([title=\"交棒後重訓 Whisper small 的 LoRA\"])", "act": [{ "click": "button.m-row:has([title=\"交棒後重訓 Whisper small 的 LoRA\"])" }, { "expect": "[data-field=\"away\"] .m-away-sum", "within": 2000 }, { "wait": 200 }] },
    { "name": "m-ask-empty", "url": "http://127.0.0.1:28891/m#/ask", "src": ["station-ui/src/components/Mobile.tsx", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900" },
    { "name": "now-empty", "url": "http://127.0.0.1:28891/#/", "src": ["station-ui/src/components/Now.tsx", "scripts/station.js", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "ready": "[data-block=\"now-page\"]" },
    { "name": "now-error", "url": "../assets/station-v2/index.html", "src": ["station-ui/src/components/Shell.tsx", "station-ui/src/components/Now.tsx", "assets/station-v2/**"], "ready": "[data-block=\"shell-header\"] [role=\"alert\"]" },
    { "name": "now", "url": "http://127.0.0.1:28890/#/", "src": ["station-ui/src/components/Now.tsx", "station-ui/src/components/Shell.tsx", "station-ui/src/App.tsx", "lib/station.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"now-page\"]" },
    { "name": "now-412", "url": "http://127.0.0.1:28890/#/", "src": ["station-ui/src/components/Now.tsx", "station-ui/src/components/Shell.tsx", "lib/station.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "now-light", "url": "http://127.0.0.1:28890/#/prefs", "src": ["station-ui/src/components/Now.tsx", "station-ui/src/components/Shell.tsx", "station-ui/src/App.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "theme": "light", "ready": "button[data-action=\"theme\"]", "act": [{ "click": "button[data-action=\"theme\"]" }, { "expect": "html:not(.dark)" }, { "click": "[data-block=\"top-tabs\"] a[href=\"#/\"]" }, { "expect": "[data-block=\"now-page\"]", "within": 2000 }, { "wait": 300 }] },
    { "name": "palette", "url": "http://127.0.0.1:28890/#/", "src": ["station-ui/src/components/Shell.tsx", "station-ui/src/components/Palette.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"now-page\"]", "act": [{ "click": "button[data-action=\"open-palette\"]" }, { "wait": 300 }, { "expect": "[data-block=\"cmdk-palette\"]" }] },
    { "name": "work-gate", "url": "http://127.0.0.1:28890/#/work/f0c05000-0000-4000-8000-000000000001/gate", "src": ["station-ui/src/components/Work.tsx", "station-ui/src/components/SessionTabs.tsx", "station-ui/src/components/GatePage.tsx", "station-ui/src/components/Shell.tsx", "lib/station.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"gate-page\"]" },
    { "name": "work-dispatch", "url": "http://127.0.0.1:28890/#/work/f0c05000-0000-4000-8000-000000000001/dispatch", "src": ["station-ui/src/components/Work.tsx", "station-ui/src/components/SessionTabs.tsx", "station-ui/src/components/Session.tsx", "lib/station.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"work-dispatch\"]" },
    { "name": "work-trail", "url": "http://127.0.0.1:28890/#/work/f0c05000-0000-4000-8000-000000000001/trail", "src": ["station-ui/src/components/Work.tsx", "station-ui/src/components/SessionTabs.tsx", "station-ui/src/components/Session.tsx", "lib/station.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"work-trail\"]" },
    { "name": "f-gate", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000001/gate", "src": ["lib/station.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "station-ui/src/components/Docs.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"] },
    { "name": "f-gate-shell", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000002/gate", "src": ["lib/station.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "station-ui/src/components/Docs.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"] },
    { "name": "f-plan", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000001/plan", "src": ["lib/station.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "station-ui/src/components/Docs.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"] },
    { "name": "f-plan-shell", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000002/plan", "src": ["lib/station.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "station-ui/src/components/Docs.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"] },
    { "name": "f-gate-plan", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000006/gate", "src": ["lib/station.js", "lib/gatereport.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/gate-plan.md", "tests/plain-fixture.js", "assets/station-v2/**"] },
    { "name": "f-gate-verify", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000007/gate", "src": ["lib/station.js", "lib/gatereport.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/plain-fixture.js", "assets/station-v2/**"] },
    { "name": "f-gate-verify-schema", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000009/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js", "assets/station-v2/**"], "ready": "[data-block=\"schema-erd-pane\"] svg", "act": [{ "click": "[data-block=\"schema-redline\"] h3" }, { "wait": 200 }] },
    { "name": "f-gate-verify-schema-only", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000009/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js", "assets/station-v2/**"], "ready": ".se-only>summary", "act": [{ "click": ".se-only>summary" }, { "wait": 200 }] },
    { "name": "f-gate-verify-schema-pending", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000010/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js", "assets/station-v2/**"], "ready": "[data-block=\"schema-erd\"][data-state=\"loading\"]", "act": [{ "click": "[data-block=\"schema-erd\"] h3" }, { "wait": 200 }] },
    { "name": "f-gate-verify-schema-error", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000011/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js", "assets/station-v2/**"], "ready": "[data-block=\"schema-erd\"][data-state=\"error\"]", "act": [{ "click": "[data-block=\"schema-erd\"] h3" }, { "wait": 200 }] },
    { "name": "f-gate-verify-schema-empty", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000012/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js", "assets/station-v2/**"], "ready": "[data-block=\"schema-erd\"][data-state=\"empty\"]", "act": [{ "click": "[data-block=\"schema-erd\"] h3" }, { "wait": 200 }] },
    { "name": "f-gate-audit", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000008/gate", "src": ["lib/station.js", "lib/gatereport.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/plain-fixture.js", "assets/station-v2/**"] },
    { "name": "f-board", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000004/gate", "src": ["lib/station.js", "scripts/station.js", "lib/board.js", "lib/board-look.js", "station-ui/src/components/Board.tsx", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"board-pane\"] svg", "act": [{ "wait": 400 }, { "wait": 300 }] },
    { "name": "f-board-412", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000004/gate", "src": ["lib/station.js", "scripts/station.js", "lib/board.js", "lib/board-look.js", "station-ui/src/components/Board.tsx", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "[data-block=\"board-pane\"] svg", "act": [{ "wait": 400 }, { "wait": 300 }] },
    { "name": "f-board-drill", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000004/gate", "src": ["lib/station.js", "scripts/station.js", "lib/board.js", "lib/board-look.js", "station-ui/src/components/Board.tsx", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-badge][data-view]", "act": [{ "click": "button[data-bd-tool=\"add-edge\"]" }, { "click": "[data-badge][data-view]" }, { "click": "button[data-bd-tool=\"select\"]" }, { "wait": 400 }] },
    { "name": "f-board-lanes", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000005/gate", "src": ["lib/station.js", "scripts/station.js", "lib/board.js", "lib/board-look.js", "station-ui/src/components/Board.tsx", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"board-pane\"] svg", "act": [{ "wait": 400 }, { "wait": 300 }] },
    { "name": "f-gate-verify-schema-only-light", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000009/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js", "assets/station-v2/**"], "theme": "light", "ready": ".se-only>summary", "act": [{ "click": ".se-only>summary" }, { "wait": 200 }] },
    { "name": "f-gate-verify-schema-only-412", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000009/gate", "src": ["lib/station.js", "lib/gatereport.js", "lib/schema-redline.js", "lib/erd.js", "scripts/station.js", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "tests/fixtures/schema/gate-before.jsonl", "tests/fixtures/schema/gate-after.jsonl", "tests/plain-fixture.js", "assets/station-v2/**"], "viewport": "412,900", "ready": ".se-only>summary", "act": [{ "click": ".se-only>summary" }, { "wait": 200 }] }
  ],
  "untraced": ["scripts/**", "lib/**", "hooks/**"],
  "roles": [{ "name": "guest" }],
  "origins": [
    { "origin": "http://127.0.0.1:28888", "start": "node scripts/station.js serve --detach" },
    { "origin": "http://127.0.0.1:28889", "start": "node tests/fixtures/mobile-station.js" },
    { "origin": "http://127.0.0.1:28890", "start": "node tests/fixtures/focus-station.js" },
    { "origin": "http://127.0.0.1:28891", "start": "node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local" }
  ]
}
```

4. Run them and watch them pass, with the origin-order test beside them:

```sh
cd F:/ymlab/fankeel && node --test tests/station-v2-render-json.test.js tests/render-json-cells.test.js tests/render-drill-cells.test.js tests/render-json-repo.test.js tests/shots-origins.test.js
```

   名字檢查那條（`station-v2-render-json` 最後一條）若列出某格：打開 Read 列的那個元件，找它真正畫出的 `data-block`／`data-action`，只改 render.json 那一格的 ready／act（是 `PAGES` 裡的格就同時改測試的 `PAGES` 表；是 `WORK` 裡的格就同時改 `render-json-cells` 的 `WORK` 表），不改元件、不刪格。`review-dashboard` 的 tab 鍵若不是 `dashboard`（看 `Review.tsx` 的 `TABS`），同時改那格的 url 與 `REVIEW_TABS`。改了哪些名字列進回報。`render-json-repo` 的「every file a render target names by path is in the tree」若列出某個 src 檔不在：照元件實際的檔名改那格的 `src`。

5. Reshoot every station page on the new bundle. Start the four origins, check them, then shoot:

```sh
cd F:/ymlab/fankeel
node scripts/station.js serve --detach
curl -s "http://127.0.0.1:28888/station/files/read?project=F%3A%5Cymlab%5Cfankeel&path=package.json" | head -c 200
node tests/fixtures/mobile-station.js &
node tests/fixtures/focus-station.js &
node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local &
node scripts/render.js preflight --wait 30
node scripts/render.js --config --layout --out .fankeel/build/task-20261119T031644/render-l
node -e "const r=require('./.fankeel/build/task-20261119T031644/render-l/index.json');const bad=r.cells.filter(c=>!c.ok);console.log(r.cells.length+' cells, '+bad.length+' failed');for(const c of bad)console.log(c.role+'/'+c.page+': '+(c.error||'').slice(0,160))"
```

   四個 origin 都要 `up:` 才拍；`files/read` 那行要看到 `"text":"{`。失敗格逐一列在回報裡（附 `.png` 路徑與 `error`），不改門檻、不刪格。拍完停掉三個 fixture。

6. Commit:

```sh
git add .fankeel/render.json tests/station-v2-render-json.test.js tests/render-json-cells.test.js tests/render-drill-cells.test.js tests/render-json-repo.test.js
git commit -m "test(station): shoot the four redesigned pages at their real hashes"
```

## Task 3: 使用者在 Pane 點過六個 tab 與 hover

**Files:**
- Read: `hooks/pane-status.ts` — `TABS` 的六個名字（`:112`）
- Read: `hooks/pane.ts` — tab 按下與 hover 的處理（`:637-646`、`:1105`）

**Interfaces:**
- Consumes: Task 1 重建後已發版、`plugin update` 過的外掛
- Produces: none

**Flows:** none

**Dispatch:** user — Pane 是 Claude Code Desktop 裡的面板，只有使用者的滑鼠能點與 hover；沒有 subagent 能代勞。

1. 在 Claude Code Desktop 開一個有 fankeel 任務的 session，打開 Pane。
2. 依序點六個 tab：概覽（overview）、agents、shell、tasks、notes、spend；每點一個，確認底線移到它、內容換成那一頁、計數 pill 寬度跟數字對得上。
3. 滑鼠移過每個 tab 與每個可按的目標（摺疊、agent 摺疊、語言、遠端 chip、station 連結），確認 hover 標記跟著指標、移開就消失。
4. 有任何一項不對，說出是哪個 tab、哪個目標、看到什麼；都對就說「Pane 六個 tab 與 hover 都正常」。

## Coverage

| promise | task |
|---|---|
| 不加 Electron；CodeMirror 6 與回顧圖表各自動態 import，只在用到的分頁載入。 | Task 1（守門：app.js 沒有 CodeMirror 類名、editor.js 有、review.js 在；index.html 只載 app.css 與 app.js；切分本身是 D2、G、H） |
| 預算：其他頁 app.js 不比 801,766 bytes 大超過 5%；打開 5000 行的檔到看到內容 < 300 ms；捲動長任務 < 50 ms（各五次取中位數）。 | Task 1 |
| 重建 `assets/station-v2/`，新 bundle 上重拍 station 各頁；Pane 六個 tab 與 hover 由使用者在 verify 點一次。 | Task 1（重建與形狀守門）、Task 2（render.json 新頁、回顧六個子分頁與重拍）、Task 3（Pane） |
| 延後：偏好設定頁（十項 `ui.*` 總表）、習慣統計、手機推播、`POST /profile` 依裝置限制可寫的鍵（判決 profile-prefs §4 的風險，記 TODO）。 | struck — spec 自己列為延後，這輪不做 |
