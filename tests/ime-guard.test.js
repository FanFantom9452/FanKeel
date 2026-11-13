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
