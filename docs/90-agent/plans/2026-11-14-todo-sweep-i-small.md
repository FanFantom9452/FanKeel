---
status: design-intent
last_verified: 2026-11-14
---

# TODO 全表盤點 11-14 — I 組：小修三件 Implementation Plan

**Goal:** 補上三處文字框的輸入法選字防護與掃原始碼的測試、補齊 waiter 的三個缺口測試，並手對 gate 首次通過率被退的 8 筆寫成報告。
**Architecture:** 三件互不相干，一件一個任務。Task 1 在 station 與 tune overlay 的文字框 Enter 處理加 `e.isComposing || e.keyCode === 229` 的防護，行為測試與原始碼掃描放在新檔 `tests/ime-guard.test.js`；Task 2 只寫測試（`tests/skills.test.js`、`tests/wait.test.js` 加案例，新檔 `tests/wait-join.test.js`），不改任何程式；Task 3 只寫一份報告，它的檢查是一條命令與它的輸出。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines`），`node:test` 與 `node:assert/strict`，`node:vm`；沒有任何相依套件，也不加。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；`CONTRIBUTING.md` 代替它們（`CONTRIBUTING.md:8`，`.fankeel/map.md` 的 tree 列 `CONTRIBUTING.md`）。
- 測試是 `node --test`。`package.json` 的 `test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`，`test:fast` 多 `--test-skip-pattern=@slow`。
- 「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」（`CONTRIBUTING.md:24`）——新測試檔寫好就 `git add`。
- 「A new or renamed page gets its index row in the same change.」（`CONTRIBUTING.md:25`）——Task 3 的新報告需要 `docs/README.md` 一列，而 `docs/README.md` 屬 C 組，見 Risks。
- 報告歸檔：`docs/90-agent/reports — report`（`.fankeel/map.md:27`）；報告 frontmatter 照 `docs/90-agent/reports/2026-11-13-todo-patrol-three.md:1-4`：`status: current`、`last_verified: <日期>`。
- 每個暫存目錄都從 `tests/tmp.js` 來（`.fankeel/map.md` tests 列：「tmp.js is where every scratch directory comes from」）。
- station 頁的中文字串一律走 `loc()`（`tests/station-module.js` 的 `stringsLeft`）——Task 1 在 `assets/` 不新增任何中文字面字串。
- 版本號只由 `scripts/version.js` 移動（`CONTRIBUTING.md:29`），不是任何任務的事；TODO 條目關閉與 `TODO.md` 重產在 land 做（索引第 45 行）。
- 只改自己 row 的 owns：`assets/station/station.js`、`assets/station/days-page.js`、`assets/tune/overlay.js`、`tests/ime-guard.test.js`、`tests/wait.test.js`、`tests/skills.test.js`、`tests/wait-join.test.js`、`docs/90-agent/reports/2026-11-14-gate-first-try-check.md`。
- 實作者只跑自己的測試檔，不跑整套；整套由上層跑 `suite.js --fast`。
- 縮排照檔案自己的：`assets/` 與 `tests/station-*.test.js`、`tests/tune-overlay.test.js` 是 4 格，`tests/wait.test.js` 與 `tests/skills.test.js` 是 2 格。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261113T200112/scratch/`；不用 `git stash`、`git checkout`、`git reset`、`git clean`。

## Risks

- 文字框的 Enter 處理不只 spec 點名的三處：`assets/station/station.js:1239`（`#jq` 跳轉框）與 `:1713`（`data-pickq` 篩選搜尋框）也是文字框、也沒有防護；掃原始碼的測試一律要求防護，所以這兩處也要加，否則它自己就紅 — Task 1 — 先跑 `rg -n "key\s*[!=]==?\s*'Enter'" assets/station assets/tune`，確認命中的行和本計畫列的一致（board-edit.js:546、720；days-page.js:718；diagram.js:347；mobile.js:2203；station.js:1227、1239、1273、1687、1713、1716；overlay.js:1109），多出來的行要先分類再改。
- 行為測試的 harness 是從 `tests/station-hdl-d.test.js`、`tests/station-token-usd.test.js`、`tests/tune-overlay.test.js` 抄來的；那三個檔若在這一輪被別組改了 harness，抄本不受影響，但若 `station.js` 的搜尋框或 `days-page.js` 的改名框本身被改，抄本會壞 — Task 1 — 先單跑 `node --test tests/station-hdl-d.test.js tests/station-token-usd.test.js tests/tune-overlay.test.js`，三個都綠才開始。
- spec 寫接合測試餵給「`task.js` 會印 waiter 的那幾處（`show` 不印，改用 `down` 的拒絕與 inject hook）」：印的是 `down` 的拒絕（`scripts/task.js:1422`）、`land`（`scripts/task.js:1825`）與每個 prompt 的 hook（`hooks/inject.js:347`）；`scripts/task.js` 屬 B 組，本組只讀不改 — Task 2 — 測試走 `task.js down` 的拒絕與 `hooks/inject.js`，兩者都經 `registry.waitersOn`；B 組若改了那兩處的輸出，跑本組測試會先看到。
- `is gone` 案例要讓存活可讀：本 session 的 `<CLAUDE_CONFIG_DIR>/sessions/<pid>.json` 要以一個在跑的 pid 寫出 `sessionId: MINE`（`lib/live.js:127-136`），否則 `isLive` 對「不知道」回 live，案例跑到 `--max` 以 exit 3 結束 — Task 2 — 先確認測試裡 `process.pid` 寫進的就是 `wait.js` 讀的那個 config dir。
- gate 數字在 plan 寫成時已從 30/22 走到 31/23，而且 31 個 pass 全落在 2026-11-13（UTC），`--until 2026-11-13` 切不掉第 31 個 — Task 3 — 照條目的量法取連續頭 30 個（第 31 個是一次過），並先重跑命令確認 8 筆退件仍是同樣的 8 筆。
- 新報告沒有 `docs/README.md` 的列，`CONTRIBUTING.md:25` 要求同一次變更補上；`docs/README.md` 屬 C 組 — Task 3 — 報告寫好後在回報點名要加的那一列文字，由持有 plan 的 session 交給 C 組或 land 補。

## Task 1: 文字框 Enter 的輸入法選字防護

**Files:**
- Modify: `assets/station/station.js:1233-1716` — `#jq` 跳轉框（1239）、標頭搜尋框 `qBox`（1687）、篩選搜尋框 `data-pickq`（1713）三處 Enter 加防護
- Modify: `assets/station/days-page.js:713-720` — 帳號改名框 `data-ren-in` 的 Enter 加防護
- Modify: `assets/tune/overlay.js:1107-1117` — 文字工具的 `textBox` Enter 加防護
- Read: `assets/station/board-edit.js` — 719-720 的防護是範本；543-546 的 `drillKey` 不是文字框
- Read: `tests/board-edit-client.test.js` — 158 行的 `{ isComposing: true }` 寫法
- Read: `tests/station-hdl-d.test.js` — 15-75 行的 `boot()`，搜尋框 harness 的來源
- Read: `tests/station-token-usd.test.js` — 13-80、237-263 行，改名框 harness 與流程的來源
- Read: `tests/tune-overlay.test.js` — 153-313、904-923 行，overlay harness 與文字工具流程的來源
- Read: `tests/station-src.js` — `SRC`
- Read: `tests/station-module.js` — `page()`
- Test: `tests/ime-guard.test.js`

**Interfaces:**
- Consumes: `require('./station-src.js').SRC`（string）；`require('./station-module.js').page(names, station, extra) → { V, M, win, doc }`；`M['days-page.js']` 的 `page(route, ctx)`、`arm()`；`V.daysCtx()`。
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫失敗的測試。建立 `tests/ime-guard.test.js`，內容全文如下：

In `tests/ime-guard.test.js`, the whole file:

```js
'use strict';
// station-98 (docs/90-agent/todo/station-98.md): an Enter that ends an IME
// composition picks the characters and must not act. board-edit.js:719-720
// has the guard and tests/board-edit-client.test.js:158 its test; station.js's
// three text boxes, days-page.js's account-name box and the tune overlay's
// text field get the same, and a scan of the source keeps a text-box Enter
// from going without it. The harnesses are copied from
// tests/station-hdl-d.test.js, tests/station-token-usd.test.js and
// tests/tune-overlay.test.js, which export none.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { SRC } = require('./station-src.js');
const { page } = require('./station-module.js');

const ROOT = path.join(__dirname, '..');
// The two ways a browser says the Enter belongs to the IME.
const IME = [{ isComposing: true }, { keyCode: 229 }];

// ---- station.js: the header search box (tests/station-hdl-d.test.js boot) ----
const NOW = Date.parse('2026-10-01T12:00:00.000Z');
function bootStation() {
    const els = {};
    const el = (tag) => ({ tagName: String(tag || 'div').toUpperCase(), innerHTML: '', textContent: '', className: '', title: '',
        placeholder: '', value: '', attrs: {}, style: {}, hidden: false, parentNode: null, ls: {},
        setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
        hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; }, appendChild() {},
        addEventListener(t, fn) { (this.ls[t] = this.ls[t] || []).push(fn); } });
    const box = el('input');
    const holder = el('div');
    holder.appendChild = (c) => { holder.kid = c; };
    box.parentNode = holder;
    els.q = box;
    const timers = [];
    const createElement = (tag) => {
        const o = el(tag);
        let html = '';
        Object.defineProperty(o, 'innerHTML', { get: () => html, set: (v) => { html = v; } });
        o.querySelectorAll = (sel) => {
            if (sel !== '[data-qi]') return [];
            const rows = [];
            const re = /<a class="[^"]*" id="(qr-\d+)" data-qi="(\d+)" role="option" aria-selected="false" href="([^"]*)"/g;
            let m;
            while ((m = re.exec(html))) {
                rows.push({ attrs: { id: m[1], href: m[3], 'aria-selected': 'false' },
                    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; }, scrollIntoView() {} });
            }
            return rows;
        };
        return o;
    };
    const win = { location: { hash: '#/', protocol: 'file:' }, addEventListener() {}, scrollTo() {},
        setInterval: () => 1,
        setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
        clearTimeout() {},
        navigator: { language: 'zh-TW' },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        STATION: { generatedAt: new Date(NOW).toISOString(), configDir: 'C:\\cfg', pricesVerified: '2026-09-24', serve: false,
            projects: [{ root: 'F:\\ws\\alpha', gone: false, unreadable: 0, build: [], mapAt: null, docs: [] }],
            profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: {} }, profileKeys: {}, classes: {},
            sessions: ['one', 'two', 'three'].map((n, i) => ({ id: 'sid' + i, pkey: 'F:\\ws\\alpha', task: 'alpha ' + n, state: 'live',
                updated: NOW - 1000 * (i + 1), started: NOW - 60000, stage: 'build' })) } };
    const doc = { hidden: false, documentElement: el('html'), title: '', getElementById: (id) => els[id] || (els[id] = el()),
        addEventListener() {}, createElement, querySelectorAll: () => [],
        querySelector: () => ({ parentNode: { insertBefore() {} }, nextSibling: null }), head: { appendChild() {} } };
    vm.runInNewContext(SRC, { window: win, document: doc, URLSearchParams, fetch: () => Promise.resolve({ ok: true }), module: { exports: {} } });
    const fire = (target, type, extra) => {
        const e = Object.assign({ target, prevented: 0, preventDefault() { this.prevented++; } }, extra);
        for (const fn of target.ls[type] || []) fn(e);
        return e;
    };
    const open = (v) => { box.value = v; fire(box, 'input'); timers.splice(0).forEach((t) => t.fn()); };
    return { box, win, fire, open, pop: () => holder.kid };
}

test('station.js: an IME Enter on the search popover neither follows the picked row nor closes it', () => {
    for (const ime of IME) {
        const b = bootStation();
        b.open('alpha');
        b.fire(b.box, 'keydown', { key: 'ArrowDown' });
        const e = b.fire(b.box, 'keydown', Object.assign({ key: 'Enter' }, ime));
        assert.equal(e.prevented, 0, JSON.stringify(ime));
        assert.equal(b.win.location.hash, '#/', JSON.stringify(ime));
        assert.equal(b.pop().hidden, false, 'the popover stays open');
        const href = b.pop().querySelectorAll('[data-qi]')[0].attrs.href;
        b.fire(b.box, 'keydown', { key: 'Enter' });
        assert.equal(b.win.location.hash, href, 'a plain Enter still goes to the picked row');
    }
});

// ---- days-page.js: the account-name box (tests/station-token-usd.test.js) ----
const pending = () => new Promise(() => {});
const T = (h, m) => new Date(2026, 9, 30, h, m || 0).getTime();
const DAY = '2026-10-30';
const KK = ['input', 'output', 'cacheRead', 'cacheWrite1h', 'cacheWrite5m'];
const RATE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite1h: 8, cacheWrite5m: 5 };
function day(who, tok, d) {
    const tokens = Object.fromEntries(KK.map((k) => [k, tok[k] || 0]));
    const cost = Object.fromEntries(KK.map((k) => [k, tokens[k] * RATE[k] / 1e6]));
    return { day: d || DAY, stage: 'build', model: 'claude-opus-5-5', who, type: null, tokens, cost, usd: KK.reduce((n, k) => n + cost[k], 0) };
}
const row = (id, account, days) => ({ id, root: 'F:\\ws', project: 'ws', pkey: 'F:\\ws/ws', task: id, state: 'down', account,
    started: new Date(T(9)).toISOString(), updated: new Date(T(10)).toISOString(), days, spans: [], segments: [], bins: [] });
const S1 = row('s1', '4 04:00', [day('main', { input: 1000, output: 5e4, cacheRead: 9e6, cacheWrite1h: 4e5 }), day('agent', { output: 2e4, cacheRead: 2e6, cacheWrite5m: 3e5 })]);
const S2 = row('s2', '4 19:00', [day('main', { output: 1e4, cacheRead: 3e6 }), day('workflow', { output: 5000, cacheWrite5m: 1e5 })]);
const ACCOUNTS = [{ key: '4 04:00', wd: 4, hm: '04:00', span: null, forecast: null, steps7: [], windows: [] },
    { key: '4 19:00', wd: 4, hm: '19:00', span: null, forecast: null, steps7: [], windows: [] }];
function bootDays(more, extra) {
    const { V, M, win, doc } = page([], Object.assign({ generatedAt: new Date(T(12)).toISOString(), sessions: [S1, S2], quota: { accounts: ACCOUNTS } }, more), extra);
    const ctx = V.daysCtx();
    ctx.draw = () => {};
    return { D: M['days-page.js'], ctx, win, doc };
}
let focused = null;
function el(attrs, found) {
    const a = Object.assign({}, attrs), cls = new Set();
    let html = '';
    const e = { writes: 0, width: 400, value: '', style: {}, hidden: false, isConnected: true, offsetWidth: 120, offsetHeight: 60,
        getAttribute: (k) => (Object.hasOwn(a, k) ? a[k] : null),
        setAttribute: (k, v) => { a[k] = String(v); },
        hasAttribute: (k) => Object.hasOwn(a, k),
        querySelectorAll: (s) => { const v = (found || {})[s]; return (typeof v === 'function' ? v() : v) || []; },
        querySelector: (s) => e.querySelectorAll(s)[0] || null,
        classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c) },
        getBoundingClientRect: () => ({ left: 100, top: 50, width: e.width, height: 20 }),
        setSelectionRange: (x, y) => { e.sel = [x, y]; },
        focus: () => { focused = e; },
        remove: () => { e.removed = true; } };
    Object.defineProperty(e, 'innerHTML', { get: () => html, set: (v) => { html = v; e.writes++; } });
    return e;
}
function mount(doc, win, found) {
    focused = null;
    win.scrollX = 0;
    win.scrollY = 0;
    const root = el({}, found);
    doc.querySelectorAll = root.querySelectorAll;
    doc.querySelector = root.querySelector;
    doc.createElement = () => el();
    doc.body = { appendChild() {} };
    doc.documentElement = { clientWidth: 1200 };
}
const overview = (html) => html.slice(html.indexOf('data-panel="overview"'), html.indexOf('data-panel="quota7"'));
const tick = () => new Promise((r) => setImmediate(r));
const key = (k, extra) => Object.assign({ key: k, preventDefault() {} }, extra);

test('days-page.js: an IME Enter in the account-name box saves nothing and keeps it open; a plain Enter saves', async () => {
    for (const ime of IME) {
        const calls = [];
        const fetch = (url, init) => { if (url !== 'profile') return pending(); calls.push(new URLSearchParams(String(init.body))); return Promise.resolve({ ok: true }); };
        const { D, ctx, doc, win } = bootDays({ serve: true, nonce: 'n1' }, { fetch });
        D.page({ view: 'days', day: null }, ctx);
        const pencil = el({ 'data-ren': '4 19:00' });
        const found = { '[data-block="tab-overview"]': [el({}, { '[data-ren]': [pencil] })] };
        mount(doc, win, found);
        D.arm();
        pencil.onclick();
        assert.match(overview(D.page({ view: 'days', day: null }, ctx)), /data-ren-in="4 19:00"/);
        const inp = Object.assign(el(), { value: '19:00 帳號' });
        found['[data-block="tab-overview"]'] = [el({}, { '[data-ren-in]': [inp] })];
        found['[data-ren="4 19:00"]'] = [el({ 'data-ren': '4 19:00' })];
        D.arm();
        inp.value = '新名';
        inp.oninput();
        inp.onkeydown(key('Enter', ime));
        await tick();
        assert.equal(calls.length, 0, 'an IME Enter saved: ' + JSON.stringify(ime));
        assert.match(overview(D.page({ view: 'days', day: null }, ctx)), /data-ren-in="4 19:00"/, 'the box stays open');
        inp.onkeydown(key('Enter'));
        await tick();
        assert.equal(calls.length, 1);
        assert.equal(calls[0].get('value'), '4 19:00=新名');
    }
});

// ---- tune/overlay.js: the text tool's field (tests/tune-overlay.test.js) ----
const OVERLAY = path.join(ROOT, 'assets', 'tune', 'overlay.js');
function makeEl(doc, tag) {
    const e = {
        nodeType: 1, tagName: String(tag).toUpperCase(), id: '', children: [], parentNode: null,
        style: {}, hidden: false, disabled: false, value: '', _text: '', _attrs: {}, _on: {},
        rect: { left: 0, top: 0, width: 0, height: 0 }, offsetHeight: 0,
    };
    const cl = [];
    cl.add = (c) => { if (!cl.includes(c)) cl.push(c); };
    cl.remove = (c) => { const i = cl.indexOf(c); if (i >= 0) cl.splice(i, 1); };
    cl.contains = (c) => cl.includes(c);
    cl.toggle = (c, force) => { const on = force === undefined ? !cl.includes(c) : !!force; if (on) cl.add(c); else cl.remove(c); return on; };
    e.classList = cl;
    Object.defineProperty(e, 'className', {
        get: () => cl.join(' '),
        set: (v) => { cl.length = 0; String(v).split(/\s+/).filter(Boolean).forEach((c) => cl.push(c)); },
    });
    Object.defineProperty(e, 'textContent', {
        get: () => e._text + e.children.map((k) => k.textContent).join(''),
        set: (v) => { e.children.length = 0; e._text = String(v); },
    });
    Object.defineProperty(e, 'innerHTML', {
        get: () => '',
        set: (html) => {
            e.children.length = 0; e._text = '';
            const stack = [e];
            const re = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g;
            let m;
            while ((m = re.exec(String(html)))) {
                const top = stack[stack.length - 1];
                if (m[5] !== undefined) { top._text += m[5]; continue; }
                if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
                const k = makeEl(doc, m[2]);
                const ar = /([\w-]+)(?:="([^"]*)")?/g;
                let a;
                while ((a = ar.exec(m[3]))) {
                    if (a[1] === 'class') k.className = a[2];
                    else if (a[1] === 'hidden') k.hidden = true;
                    else k.setAttribute(a[1], a[2] === undefined ? '' : a[2]);
                }
                k.parentNode = top; top.children.push(k);
                if (!m[4]) stack.push(k);
            }
        },
    });
    e.setAttribute = (k, v) => { e._attrs[k] = String(v); };
    e.getAttribute = (k) => (k in e._attrs ? e._attrs[k] : null);
    e.hasAttribute = (k) => k in e._attrs;
    e.appendChild = (k) => { if (k.parentNode) k.remove(); k.parentNode = e; e.children.push(k); return k; };
    e.remove = () => { if (e.parentNode) { e.parentNode.children.splice(e.parentNode.children.indexOf(e), 1); e.parentNode = null; } };
    e.contains = (n) => { for (; n; n = n.parentNode) if (n === e) return true; return false; };
    e.getBoundingClientRect = () => e.rect;
    e.focus = () => { doc.activeElement = e; };
    e.setPointerCapture = () => {};
    e.addEventListener = (type, fn, opts) => {
        const capture = opts === true || !!(opts && opts.capture);
        (e._on[type] = e._on[type] || []).push({ fn, capture });
    };
    const match = (sel) => {
        if (sel === '[data-block]') return (n) => n.hasAttribute('data-block');
        const m = /^(?:body > )?(\w+)?((?:\.[\w-]+)*)(?::nth-of-type\((\d+)\))?(?:\[data-block="(.*)"\])?$/.exec(sel);
        if (!m) return () => false;
        return (n) => (!m[1] || n.tagName === m[1].toUpperCase())
            && (m[3] === undefined || (n.parentNode && n.parentNode.children.filter((k) => k.tagName === n.tagName).indexOf(n) === m[3] - 1))
            && m[2].split('.').filter(Boolean).every((c) => n.classList.includes(c))
            && (m[4] === undefined || n.getAttribute('data-block') === m[4]);
    };
    e.querySelectorAll = (sel) => {
        const ok = match(sel), out = [];
        (function walk(n) { for (const k of n.children) { if (ok(k)) out.push(k); walk(k); } }(e));
        return out;
    };
    e.querySelector = (sel) => e.querySelectorAll(sel)[0] || null;
    return e;
}
function loadOverlay() {
    const doc = { nodeType: 9, parentNode: null, _on: {}, activeElement: null };
    const win = { _on: {}, scrollX: 0, scrollY: 0, open() {} };
    for (const o of [doc, win]) {
        o.addEventListener = (type, fn, opts) => {
            const capture = opts === true || !!(opts && opts.capture);
            (o._on[type] = o._on[type] || []).push({ fn, capture });
        };
    }
    doc.createElement = (t) => makeEl(doc, t);
    doc.documentElement = makeEl(doc, 'html');
    doc.documentElement.clientWidth = 1280;
    doc.documentElement.clientHeight = 800;
    doc.documentElement.parentNode = doc;
    doc.head = doc.createElement('head');
    doc.body = doc.createElement('body');
    doc.documentElement.appendChild(doc.head);
    doc.documentElement.appendChild(doc.body);
    doc.querySelector = (sel) => doc.documentElement.querySelector(sel);
    doc.all = doc.querySelectorAll = (sel) => doc.documentElement.querySelectorAll(sel);
    doc.contains = (n) => doc.documentElement.contains(n);
    const pageEls = {};
    for (const [name, text] of [['hero', 'Welcome'], ['card', 'Card one'], ['foot', 'Footer']]) {
        const p = doc.createElement('section');
        p.className = name + '-c';
        p.setAttribute('data-block', name);
        p.textContent = text;
        doc.body.appendChild(p);
        pageEls[name] = p;
    }
    const store = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };
    const fetchStub = (url) => {
        const body = url === '/__live/request' ? { id: 'r1' } : { pending: 0, editing: [] };
        return Promise.resolve({ ok: true, json: () => Promise.resolve(body), text: () => Promise.resolve('') });
    };
    function EventSource() {}
    new Function('window', 'document', 'sessionStorage', 'localStorage', 'fetch', 'location', 'EventSource', 'setInterval', 'setTimeout',
        fs.readFileSync(OVERLAY, 'utf8'))(win, doc, store(), store(), fetchStub, { pathname: '/p.html', reload() {} }, EventSource, () => 0, () => 0);
    function fire(target, type, props) {
        const ev = Object.assign({
            type, target, button: 0, detail: 1, defaultPrevented: false, _stop: false, _stopNow: false,
            preventDefault() { this.defaultPrevented = true; },
            stopPropagation() { this._stop = true; },
            stopImmediatePropagation() { this._stop = true; this._stopNow = true; },
        }, props);
        const chain = [];
        for (let n = target; n; n = n.parentNode) chain.push(n);
        chain.push(win);
        const run = (n, capture) => {
            for (const l of (n._on[type] || []).filter((x) => x.capture === capture)) { l.fn(ev); if (ev._stopNow) break; }
        };
        for (let i = chain.length - 1; i > 0 && !ev._stop; i--) run(chain[i], true);
        if (!ev._stop) run(target, true);
        if (!ev._stopNow) run(target, false);
        for (let i = 1; i < chain.length && !ev._stop; i++) run(chain[i], false);
        return ev;
    }
    const q = (sel) => doc.querySelector(sel);
    return { doc, page: pageEls, fire, q, tool: (id) => doc.all('.fk-live-tool').find((b) => b.getAttribute('data-tool') === id) };
}

test('overlay.js: an IME Enter in the text tool\'s field keeps the field open and writes nothing', () => {
    for (const ime of IME) {
        const t = loadOverlay();
        t.fire(t.tool('text'), 'click');
        t.fire(t.page.hero, 'pointerdown', { clientX: 40, clientY: 50 });
        const field = t.q('.fk-live-type');
        assert.ok(field, 'no field for the words');
        field.value = '至少三行';
        const e = t.fire(field, 'keydown', Object.assign({ key: 'Enter' }, ime));
        assert.equal(e.defaultPrevented, false, JSON.stringify(ime));
        assert.ok(t.q('.fk-live-type'), 'the field is still open after an IME Enter');
        t.fire(field, 'keydown', { key: 'Enter' });
        assert.equal(t.q('.fk-live-type'), null);
        assert.deepEqual(t.q('.fk-live-ink').querySelectorAll('text').map((x) => x.textContent), ['至少三行']);
    }
});

// ---- the scan: every text-box Enter in assets/station and assets/tune ----
const ENTER = /\bkey\s*[!=]==?\s*['"]Enter['"]/;
const GUARDED = (line) => /isComposing/.test(line) && /keyCode\s*===\s*229/.test(line);
// Enter that activates a button or a row is paired with Space; nothing is composed there.
const ACTIVATES = /\bkey\s*[!=]==?\s*['"] ['"]/;
// Not a text box: board-edit.js's drillKey opens a view from a badge or the board.
const NOT_TEXT = [{ file: 'board-edit.js', after: 'function drillKey', within: 3 }];

function unguarded(file, src) {
    const lines = src.split('\n');
    const out = [];
    lines.forEach((line, i) => {
        if (!ENTER.test(line) || GUARDED(line) || ACTIVATES.test(line)) return;
        const exempt = NOT_TEXT.some((x) => x.file === file
            && lines.slice(Math.max(0, i - x.within), i).some((l) => l.includes(x.after)));
        if (!exempt) out.push(file + ':' + (i + 1) + ' ' + line.trim());
    });
    return out;
}
const sources = () => ['assets/station', 'assets/tune'].flatMap((d) => fs.readdirSync(path.join(ROOT, d))
    .filter((n) => n.endsWith('.js'))
    .map((n) => [n, fs.readFileSync(path.join(ROOT, d, n), 'utf8')]));

test('the scan names a text-box Enter with no guard, and passes one with it', () => {
    assert.deepEqual(unguarded('x.js', "        if (e.key === 'Enter') { save(); }"), ["x.js:1 if (e.key === 'Enter') { save(); }"]);
    assert.deepEqual(unguarded('x.js', "        if (e.key === 'Enter' && !(e.isComposing || e.keyCode === 229)) save();"), []);
    assert.deepEqual(unguarded('x.js', "        if (e.key === 'Enter' || e.key === ' ') pick();"), []);
});

test('every text-box Enter in assets/station and assets/tune carries the IME guard', () => {
    const all = sources();
    assert.deepEqual(all.flatMap(([n, src]) => unguarded(n, src)), []);
    const guarded = all.flatMap(([n, src]) => src.split('\n').filter((l) => ENTER.test(l) && GUARDED(l)).map(() => n));
    for (const n of ['board-edit.js', 'station.js', 'days-page.js', 'overlay.js']) assert.ok(guarded.includes(n), n + ' has no guarded Enter');
    assert.equal(guarded.filter((n) => n === 'station.js').length, 3, 'station.js: #jq, the search box and the facet search');
});
```

2. 跑它，看它紅：

```sh
cd F:/ymlab/fankeel && node --test tests/ime-guard.test.js
```

預期：三個行為測試與最後一個掃描測試紅（掃描列出 `station.js:1239`、`station.js:1687`、`station.js:1713`、`days-page.js:718`、`overlay.js:1109`），「the scan names …」那個綠。

3. 寫最小實作。四處都只在原本的 Enter 條件上加 `!(e.isComposing || e.keyCode === 229)`，同一行，讓掃描讀得到。

In `assets/station/station.js`, line 1239 in the `#jq` keydown handler, replace `} else if (e.key === 'Enter' && jumpList[jumpOn]) {` with:

```js
        } else if (e.key === 'Enter' && !(e.isComposing || e.keyCode === 229) && jumpList[jumpOn]) {
```

In `assets/station/station.js`, lines 1685-1687 in the `qBox` keydown handler, replace the two comment lines and `if (e.key === 'Enter' && open) {` with:

```js
        // Enter on nothing picked keeps what the box did before: the filter
        // stays on the page underneath, the popover gets out of its way. An
        // Enter that ends an IME composition picks the characters, not a row.
        if (e.key === 'Enter' && open && !(e.isComposing || e.keyCode === 229)) {
```

In `assets/station/station.js`, line 1713 in the facet popover branch, replace `if (e.key === 'Enter' && e.target.hasAttribute('data-pickq') && ropts[0]) { e.preventDefault(); ropts[0].click(); return; }` with:

```js
            if (e.key === 'Enter' && !(e.isComposing || e.keyCode === 229) && e.target.hasAttribute('data-pickq') && ropts[0]) { e.preventDefault(); ropts[0].click(); return; }
```

In `assets/station/days-page.js`, line 718 inside `inp.onkeydown`, replace `if (e.key === 'Enter') { e.preventDefault(); renameEnd(true); }` with:

```js
                if (e.key === 'Enter' && !(e.isComposing || e.keyCode === 229)) { e.preventDefault(); renameEnd(true); }
```

In `assets/tune/overlay.js`, line 1109 in the window keydown listener's `textBox` branch, replace `if (ev.key === 'Enter') {` with the two lines below; the composing Enter then falls through to `ev.stopImmediatePropagation(); return;`, so the key stays the field's:

```js
            // Enter that ends an IME composition picks the characters; it must not put the text.
            if (ev.key === 'Enter' && !(ev.isComposing || ev.keyCode === 229)) {
```

4. 跑它，看它綠，再跑來源 harness 的三個檔確認沒弄壞：

```sh
cd F:/ymlab/fankeel && node --test tests/ime-guard.test.js && node --test tests/station-hdl-d.test.js tests/station-token-usd.test.js tests/tune-overlay.test.js tests/board-edit-client.test.js
```

5. 證明每個測試在對應程式改壞時轉紅：在 scratch 開一個 HEAD 的 worktree（它的 assets 還沒有防護），只放進新測試與這次改好的 assets，再逐處拿掉防護：

```sh
cd F:/ymlab/fankeel && M=F:/ymlab/fankeel/.fankeel/build/task-20261113T200112/scratch/mut-ime
git worktree add --detach "$M" HEAD
cp tests/ime-guard.test.js "$M/tests/"
for f in station/station.js station/days-page.js tune/overlay.js; do
  cp "assets/$f" "$M/assets/$f"
  node -e "const fs=require('fs');const p=process.argv[1];fs.writeFileSync(p,fs.readFileSync(p,'utf8').split(' && !(e.isComposing || e.keyCode === 229)').join('').split(' && !(ev.isComposing || ev.keyCode === 229)').join(''))" "$M/assets/$f"
  (cd "$M" && node --test tests/ime-guard.test.js 2>&1 | grep -E "^not ok|^# (pass|fail)")
  cp "assets/$f" "$M/assets/$f"
done
git worktree remove --force "$M"
```

預期：拿掉 `station.js` 的防護時「station.js: an IME Enter …」與掃描測試紅；`days-page.js` 時「days-page.js: …」與掃描紅；`overlay.js` 時「overlay.js: …」與掃描紅。三次都要看到 `# fail` 不是 0，把三段輸出貼進回報。

6. Commit：

```sh
cd F:/ymlab/fankeel && git add tests/ime-guard.test.js assets/station/station.js assets/station/days-page.js assets/tune/overlay.js && git commit -m "fix: Enter that ends an IME composition no longer submits station and tune text boxes"
```

## Task 2: waiter 的三個缺口測試

**Files:**
- Modify: `tests/skills.test.js:1470-1475` — 檔尾（1475 行之後）加一個測試：land skill 紅燈停那段含 `wait.js --for`
- Modify: `tests/wait.test.js` — 檔尾加 `is gone` 案例
- Read: `scripts/wait.js` — 149-152 的 `gone` 分支、186-188 寫 `waitingFor`
- Read: `lib/live.js` — 72-76 `runningIds`、95-125 `runningSessions` 讀的檔形、127-137 `readLive` 的自我檢查
- Read: `lib/registry.js` — 1144-1167 `waitersOn` 與 `waitersLine`
- Read: `scripts/task.js` — 1422 `down` 的拒絕、1825 `land`；`show` 不印 waiter
- Read: `hooks/inject.js` — 347 每個 prompt 的 waiter 行
- Read: `skills/fankeel-land/SKILL.md` — 105 行的紅燈停段落
- Read: `tests/task-waiters.test.js` — `down` 與 hook 的呼叫方式
- Read: `tests/tmp.js` — `mkTmp(prefix)`
- Test: `tests/wait-join.test.js`

**Interfaces:**
- Consumes: `require('./tmp.js')(prefix) → string`（新建的暫存目錄）；`tests/wait.test.js` 既有的 `seed`、`forArgs`、`entryOf`、`mkTmp`、`MINE`、`THEIRS`。
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫三個測試。

In `tests/skills.test.js`, append at the end of the file:

```js
// wait-1: the red stop is the one place the land skill tells a controller to
// wait on a neighbour; without `wait.js --for` there, nothing wakes it.
test('fankeel-land: the red stop runs wait.js --for in the background', () => {
  const para = read('fankeel-land').split(/\r?\n\r?\n/).find((p) => p.startsWith('Per `owned by <id8>'));
  assert.ok(para, 'the red stop paragraph is gone');
  const flat = para.replace(/\s+/g, ' ');
  assert.match(flat, /scripts\/wait\.js --for <id8>/);
  assert.match(flat, /run_in_background/);
});
```

In `tests/wait.test.js`, append at the end of the file:

```js
// wait-1: liveness that can be read — this session's own liveness file names
// MINE under a running pid (lib/live.js readLive) — with the neighbour absent
// from it is `gone`, not live, even though its entry is still active.
test('--for a neighbour still active whose process is gone ends exit 0, is gone, and clears waitingFor', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const cfg = mkTmp('fankeel-wait-cfg-');
  fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: MINE }));
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '5']),
    { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: first task \(bbbbbbbb\) is gone — rerun the suite/);
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});
```

In `tests/wait-join.test.js`, the whole file:

```js
'use strict';
// wait-1: the neighbour waiter's two ends, joined. scripts/wait.js --for
// writes `waitingFor` on the waiter's own entry; the holder reads it back
// through registry.waitersOn, in task.js down's refusal (scripts/task.js:1422)
// and on every prompt (hooks/inject.js:347). tests/wait.test.js and
// tests/task-waiters.test.js test each end on its own, the second on a
// hand-written waitingFor; this one feeds the holder what wait.js wrote.
// task.js show prints no waiter line, so down and the prompt stand in for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const WAIT = path.join(ROOT, 'scripts', 'wait.js');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const HOOK = path.join(ROOT, 'hooks', 'inject.js');
const WAITER = 'aaaaaaaa-0000-4000-8000-000000000001';
const HOLDER = 'bbbbbbbb-0000-4000-8000-000000000002';

const ago = (ms) => new Date(Date.now() - ms).toISOString();
function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({ task: 'first task', claims: [], stage: 'build', active: true, started: ago(2 * 3600e3), updated: ago(60e3) }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}
// The entry is written by rename; a read that meets the rename mid-way is a miss, not a failure.
function waitingForOf(root, id) {
  try { return JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), 'utf8')).waitingFor || null; } catch { return null; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('what wait.js --for writes is what the holder\'s down refusal and every prompt print', async () => {
  const root = mkTmp('fankeel-wait-join-');
  // An empty config dir: liveness cannot be read, so both entries count as live.
  const cfg = mkTmp('fankeel-wait-join-cfg-');
  const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg, FANKEEL_SERVE: 'off' });
  seed(root, WAITER, { task: 'waits on the red', stage: 'land' });
  seed(root, HOLDER, { task: 'owns the red test' });
  const child = spawn(process.execPath, [WAIT, '--root', root, '--session', WAITER, '--for', HOLDER,
    '--why', 'tests/a.test.js red', '--poll', '200', '--max', '30'], { env });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  const exited = new Promise((resolve) => child.on('exit', resolve));
  try {
    let written = null;
    for (let i = 0; i < 100 && !written; i++) {
      await sleep(100);
      written = waitingForOf(root, WAITER);
    }
    assert.ok(written, 'wait.js never wrote waitingFor: ' + out);
    let refusal = null;
    try {
      execFileSync(process.execPath, [TASK, 'down', '--session', HOLDER, '--root', root, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env });
    } catch (e) { refusal = String(e.stdout); }
    assert.ok(refusal !== null, 'down stood the holder down while a waiter waited');
    assert.match(refusal, /fankeel — not stood down\. 有 1 個 session 在等你：aaaaaaaa tests\/a\.test\.js red/);
    const prompt = execFileSync(process.execPath, [HOOK], { input: JSON.stringify({ session_id: HOLDER, cwd: root }), encoding: 'utf8', env });
    assert.match(prompt, /有 1 個 session 在等你：aaaaaaaa tests\/a\.test\.js red/);
  } finally {
    seed(root, HOLDER, { task: 'owns the red test', active: false });
  }
  const code = await Promise.race([exited, sleep(15000).then(() => { child.kill(); return 'killed'; })]);
  assert.equal(code, 0, out);
  assert.match(out, /wait: owns the red test \(bbbbbbbb\) is down — rerun the suite/);
  assert.equal(waitingForOf(root, WAITER), null, 'wait.js left waitingFor behind');
});
```

2. 跑三個檔：

```sh
cd F:/ymlab/fankeel && node --test tests/skills.test.js tests/wait.test.js tests/wait-join.test.js
```

這三個測試量的是已經寫好的行為，所以第一次就該綠；綠不證明它們有在量，下一步的變異才證明。任一個第一次就紅，先讀它的輸出：`is gone` 紅在 exit 3 表示存活沒被讀到（看 Risks 第四條），接合測試紅在 `never wrote waitingFor` 表示 `wait.js` 沒起來或 config dir 不對。

3. 證明每個測試在對應程式改壞時轉紅。在 scratch 開 HEAD 的 worktree，放進新測試，一次只壞一處：

```sh
cd F:/ymlab/fankeel && M=F:/ymlab/fankeel/.fankeel/build/task-20261113T200112/scratch/mut-wait
git worktree add --detach "$M" HEAD
cp tests/skills.test.js tests/wait.test.js tests/wait-join.test.js "$M/tests/"
sub() { node -e "const fs=require('fs');const [p,a,b]=process.argv.slice(1);const s=fs.readFileSync(p,'utf8');if(!s.includes(a))throw new Error('not found: '+a);fs.writeFileSync(p,s.split(a).join(b))" "$@"; }
# 1. the land skill loses wait.js --for
sub "$M/skills/fankeel-land/SKILL.md" 'scripts/wait.js --for' 'scripts/wait.js --path'
(cd "$M" && node --test --test-name-pattern="red stop runs wait.js" tests/skills.test.js 2>&1 | grep -E "^# (pass|fail)")
cp skills/fankeel-land/SKILL.md "$M/skills/fankeel-land/SKILL.md"
# 2. wait.js loses its gone branch
sub "$M/scripts/wait.js" 'if (!live.isLive(liveState, theirs, data.configDir)) {' 'if (false) {'
(cd "$M" && node --test --test-name-pattern="is gone" tests/wait.test.js 2>&1 | grep -E "^# (pass|fail)")
cp scripts/wait.js "$M/scripts/wait.js"
# 3. wait.js writes the mark under another name
sub "$M/scripts/wait.js" 'd.waitingFor = {' 'd.waitingOn = {'
(cd "$M" && node --test tests/wait-join.test.js 2>&1 | grep -E "^# (pass|fail)")
cp scripts/wait.js "$M/scripts/wait.js"
git worktree remove --force "$M"
```

預期三段各印 `# fail 1`（未改壞時三段都是 `# fail 0`）。把三段輸出貼進回報。

4. `git add` 新檔並 commit：

```sh
cd F:/ymlab/fankeel && git add tests/skills.test.js tests/wait.test.js tests/wait-join.test.js && git commit -m "test: wait.js gone branch, land red stop line, and waiter join"
```

## Task 3: gate 首次通過率手對報告

**Files:**
- Modify: `docs/90-agent/reports/2026-11-14-gate-first-try-check.md` — 新檔：8 筆退件逐筆分類與結論
- Read: `docs/90-agent/todo/gate-first-try-rate.md` — 12-14 行的量法與偏差
- Read: `scripts/sessions.js` — 181-188 `interceptsReport` 印 `stage gates … first try …`
- Read: `lib/intercepts.js` — 64-81 `gatesOf` 怎麼算一次過；163-182 `RULES` 把退件理由對到規則名
- Read: `hooks/gate.js` — 每條規則的退件文字：414-415（`no-report`）、685-689（`unchanged`）；`gate19-format`、`plain-shape`、`away-hold`、`already-answered` 的 `refuse(` 用 `rg -n "refuse\(" hooks/gate.js` 找
- Read: `docs/90-agent/reports/2026-11-13-todo-patrol-three.md` — frontmatter 的形狀
- Read: `.fankeel/build/intercepts/` — the intercept jsonl files step 2 reads

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 跑檢查命令，留下輸出（這是報告的「檢查」，不是單元測試）：

```sh
cd F:/ymlab/fankeel && node scripts/sessions.js --intercepts --since 2026-11-13 | tail -1
cd F:/ymlab/fankeel && node scripts/sessions.js --intercepts --since 2026-11-13 --until 2026-11-13 | tail -1
```

plan 寫成時兩行都是 `stage gates 31, first try 23 (74%)`——31 個 pass 全在 2026-11-13（UTC），`--until` 切不掉。

2. 列出不是一次過的 gate 與它前面的 gate 退件（照 `lib/intercepts.js:64-81` 同一個走法）：

```sh
cd F:/ymlab/fankeel && node - <<'EOF'
const fs = require('fs'), path = require('path');
const dir = '.fankeel/build/intercepts';
const rows = [];
for (const n of fs.readdirSync(dir).filter((n) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(n) && n >= '2026-11-13').sort())
  for (const l of fs.readFileSync(path.join(dir, n), 'utf8').split('\n')) if (l) { try { rows.push(JSON.parse(l)); } catch (e) {} }
rows.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
let k = 0;
rows.forEach((r, i) => {
  if (r.decision !== 'pass') return;
  k++;
  const d = [];
  for (let j = i - 1; j >= 0; j--) {
    const p = rows[j];
    if (p.session !== r.session || p.stage !== r.stage) continue;
    if (p.decision === 'pass') break;
    if (p.hook === 'gate' && p.decision === 'deny') d.unshift(p);
  }
  if (d.length) console.log('#' + k + ' ' + r.at + ' ' + r.session.slice(0, 8) + ' ' + r.stage + ' ' + r.task + ' mode=' + r.mode + '\n'
    + d.map((p) => '  deny ' + p.at + ' ' + p.rule + ' mode=' + p.mode + ' | ' + p.digest.slice(0, 90)).join('\n'));
});
console.log('passes ' + k);
EOF
```

plan 寫成時印出 8 筆：#2、#3、#14 `gate19-format`（present）、#8、#19 `gate19-format`（handover）、#10 `unchanged`、#22 `plain-shape`、#30 `no-report`（handover），`passes 31`。重跑結果若不同，以重跑的為準，下面的報告照實改。

3. 逐筆手對。分類的準則寫進報告：
   - 格式退件：gate 題目或卡片本身寫錯，改題目文字就會過——`gate19-format`、`plain-shape`、`plain-unprinted`。
   - 非格式退件：題目沒錯，是流程規則擋下——spec 寫「重問、沒有報告這類」：重問（`unchanged`：使用者已答過同一題，`hooks/gate.js:685-689`）、沒有報告（`no-report`：報告檔不存在或沒有 `json gate` 區塊，`hooks/gate.js:414-415`），`away-hold`、`already-answered` 同屬這類。
   - 結論用扣掉全部非格式退件（重問與沒有報告）的數字；只扣重問的較嚴讀法在報告裡寫一句即可。
   對每一筆讀 `hooks/gate.js` 裡那條規則的 `refuse(` 文字，確認規則名對得上，在表裡寫一句「為什麼是這一類」。

4. 寫報告。

In `docs/90-agent/reports/2026-11-14-gate-first-try-check.md`, the whole file (the numbers are what the plan's own run printed; replace any the rerun in steps 1-2 changes):

```md
---
status: current
last_verified: 2026-11-14
---

# gate 首次通過率手對（11-14）：8 筆退件逐筆分類

一句話：0.218.0 上線後連續頭 30 個 stage gate 一次過 22 個；8 筆退件裡 5 筆 `gate19-format`、1 筆 `plain-shape` 是格式退件，1 筆 `unchanged`（重問）與 1 筆 `no-report`（沒有報告）是非格式退件；扣掉這 2 筆是 24/30，剛好達標。

來源條目：[gate-first-try-rate](../todo/gate-first-try-rate.md)。

## 量法

`node scripts/sessions.js --intercepts --since 2026-11-13` 印：

    stage gates 31, first try 23 (74%)

加 `--until 2026-11-13` 印同一行：31 個 pass 全落在 2026-11-13（UTC），切不掉第 31 個。條目的量法是取連續頭 30 個；第 31 個（#31）是一次過，所以頭 30 個是 22/30。

## 8 筆退件

| # | 時間（UTC） | session | stage | 模式 | 退件規則 | 分類 | 為什麼 |
|---|---|---|---|---|---|---|---|
| 2 | 2026-11-13T08:06 | 05164184 | design | present | gate19-format | 格式 | <讀 refuse 文字後的一句> |
| 3 | 2026-11-13T12:05 | 05164184 | design | present | gate19-format | 格式 | <一句> |
| 8 | 2026-11-13T13:34 | 9d7e05f6 | land | handover | gate19-format | 格式 | <一句> |
| 10 | 2026-11-13T13:55 | 3e073ad0 | survey | present | unchanged | 非格式（重問） | 使用者已答過同一題，題目沒改又問一次 |
| 14 | 2026-11-13T14:46 | fc3d9b0b | design | present | gate19-format | 格式 | <一句> |
| 19 | 2026-11-13T15:15 | 3e073ad0 | land | handover | gate19-format | 格式 | <一句> |
| 22 | 2026-11-13T16:24 | 42edf8e4 | design | present | plain-shape | 格式 | <一句> |
| 30 | 2026-11-13T18:09 | 42edf8e4 | land | handover | no-report | 非格式（沒有報告） | 題目沒錯，報告檔不存在或沒有 json gate 區塊 |

沒有一筆是 `away-hold` 或 `already-answered`。

## 結論

| 讀法 | 扣掉的退件 | 一次過 | 達 24/30？ |
|---|---|---|---|
| 照數字 | 無 | 22/30 | 否 |
| 扣掉非格式退件（重問、沒有報告） | #10、#30 | 24/30 | 是，剛好 |

若只把重問算成非格式（較嚴的讀法），是 23/30，未達。

格式退件有 6 筆，5 筆是 `gate19-format`，其中 2 筆在 handover 模式。條目的完成條件是未達就開一條修正條目；開不開、修哪一條規則，在 land 時由使用者決定，本報告不開條目。
```

把 `<一句>` 換成第 3 步手對後寫的理由；換完後 `rg -n "<一句>|<讀 refuse" docs/90-agent/reports/2026-11-14-gate-first-try-check.md` 必須沒有輸出。

5. 檢查：報告引用的兩行數字與第 1、2 步的輸出逐字相同，表中筆數等於第 2 步印出的筆數：

```sh
cd F:/ymlab/fankeel && node scripts/sessions.js --intercepts --since 2026-11-13 | tail -1 && grep -c "^| [0-9]" docs/90-agent/reports/2026-11-14-gate-first-try-check.md
```

第二個數字是 8 筆退件表的列數加結論表 0 列（結論表第一欄不是數字），應為 8。

6. Commit，並在回報寫明 `docs/README.md` 要加的一列（本組不擁有它）：`| gate 首次通過率手對（11-14）：頭 30 個 22 個一次過，8 筆退件逐筆分類 | [reports/2026-11-14-gate-first-try-check.md](90-agent/reports/2026-11-14-gate-first-try-check.md) — *繁體中文* |`

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/reports/2026-11-14-gate-first-try-check.md && git commit -m "docs: gate first-try hand check of the 8 rejected gates"
```

## Coverage

| promise | task |
|---|---|
| `assets/station/station.js`、`assets/station/days-page.js`、`assets/tune/overlay.js` 三處文字框的 Enter 處理都加 `e.isComposing \|\| e.keyCode === 229` 就 return，各有測試，比照 `tests/board-edit-client.test.js:158`。 | Task 1 |
| 另有掃原始碼的測試，文字框 Enter 處理少了防護就紅。 | Task 1 |
| `tests/skills.test.js` 斷言 `skills/fankeel-land/SKILL.md` 的紅燈停那行含 `wait.js --for`。 | Task 2 |
| `tests/wait.test.js` 加 `is gone` 案例：鄰座 active 但行程已不在，exit 0。 | Task 2 |
| 接合測試：用真正跑出來的 wait.js 寫下的 waitingFor 餵給 `task.js` 會印 waiter 的那幾處（`show` 不印，改用 `down` 的拒絕與 inject hook），斷言印出「有 1 個 session 在等你」；三個 waiter 測試各自在把對應程式改壞時轉紅。 | Task 2 |
| gate 首次通過率：手對 `sessions.js --intercepts --since 2026-11-13` 裡連續 30 個 stage gate 被退的那 8 筆，逐筆判定是格式退件還是非格式退件（重問、沒有報告這類），寫成報告，並寫明扣掉非格式退件後是否達到 24/30。 | Task 3 |
