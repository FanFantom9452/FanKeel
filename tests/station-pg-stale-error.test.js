'use strict';
// station-85: a "send failed, press again" line is about the answer that was
// sent. Once the picks change it describes nothing, so it goes; a line that is
// still true (sending, or sent) stays.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const { SRC } = require('./station-src.js');
const NOW = Date.parse('2026-10-01T12:00:00.000Z');
const PK = 'F:\\ws\\alpha';
const PENDING = { questions: [{ question: 'Q?', options: [{ label: 'A' }, { label: 'B' }] }] };

function boot() {
    const listeners = {}, els = {}, fetches = [];
    let kit = null;
    const el = () => ({ innerHTML: '', textContent: '', className: '', attrs: {}, style: {},
        setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null },
        hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; }, appendChild() {}, addEventListener() {}, focus() {} });
    const win = { location: { hash: '#/' }, addEventListener() {}, scrollTo() {}, setInterval: () => 1,
        setTimeout: () => 1, clearTimeout() {},
        navigator: { language: 'zh-TW' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        STATION: { generatedAt: new Date(NOW).toISOString(), configDir: 'C:\\cfg', pricesVerified: '2026-09-24', serve: true, nonce: 'N0NCE',
            projects: [{ root: PK, gone: false, unreadable: 0, build: [], mapAt: null, docs: [] }],
            profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: {} }, profileKeys: {}, classes: {},
            sessions: [{ id: 's1', pkey: PK, root: PK, task: 't', state: 'live', route: ['build'], stage: 'build', stages: [], notes: [],
                claims: [], conflicts: [], burn: 0, backtracks: 0, updated: NOW, started: new Date(NOW).toISOString(), days: [], pending: PENDING }] } };
    const doc = { hidden: false, documentElement: el(), body: el(), title: '', head: { appendChild() {} },
        getElementById: (id) => els[id] || (els[id] = el()), addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
        createElement: el, querySelectorAll: () => [], querySelector: () => null };
    class FakeAbort { constructor() { this.signal = {}; } abort() {} }
    const fetchImpl = (url, init) => new Promise((resolve, reject) => { fetches.push({ url, init, resolve, reject }); });
    // float.js gets its view through the K station.js hands to make(); keep it to read view.pg.
    let api;
    Object.defineProperty(win, 'FK_FLOAT', { get: () => api, set(v) { api = { ...v, make: (k) => { kit = k; return v.make(k); } }; } });
    vm.runInNewContext(SRC, { window: win, document: doc, URLSearchParams, fetch: fetchImpl, AbortController: FakeAbort, module: { exports: {} } });
    const click = (listeners.click || []).filter((fn) => String(fn).includes('[data-tune-notify]'))[0];
    const press = (answers) => click({ target: { closest: (sel) => (sel in answers ? answers[sel] : null) } });
    return { press, fetches, pgState: () => kit.view().pg };
}

const btn = (attrs) => ({ disabled: false, attrs, getAttribute: (k) => (k in attrs ? attrs[k] : null) });
function pg() {
    const pgr = { className: 'pgr', textContent: '' };
    const send = btn({ 'data-answer': '' });
    const attrs = { 'data-pg-id': 's1', 'data-pg-root': PK };
    const ticked = { value: 'A', checked: true };
    return { pgr, btns: [send], getAttribute: (k) => (k in attrs ? attrs[k] : null),
        querySelector: (sel) => (sel === '.pgr' ? pgr : sel === '[data-answer]' ? send : null),
        querySelectorAll: (sel) => (sel.indexOf('input[name="pg-') === 0 ? [ticked] : [send]) };
}
const answer = (box) => ({ '[data-answer]': { closest: (sel) => (sel === '.pg' ? box : null) } });
const tick = (box) => ({ '.pg input[name^="pg-"]': { closest: (sel) => (sel === '.pg' ? box : null) } });
const settle = () => new Promise((r) => setImmediate(r));

test('a failed send line goes when the picks change, and the button is back', async () => {
    const b = boot(), box = pg();
    b.press(answer(box));
    b.fetches[0].reject(new Error('down'));
    await settle();
    assert.equal(box.pgr.className, 'pgr bad');
    assert.match(box.pgr.textContent, /可以再按一次$/);
    b.press(tick(box));
    assert.equal(box.pgr.className, 'pgr');
    assert.equal(box.pgr.textContent, '');
    assert.equal(box.btns[0].disabled, false);
    assert.ok(!('s1:send' in b.pgState()), 'the stored failed-send record goes too, or a redraw brings the line back');
});

test('a refusal line goes the same way', async () => {
    const b = boot(), box = pg();
    b.press(answer(box));
    b.fetches[0].resolve({ ok: false, status: 409, text: () => Promise.resolve('no gate') });
    await settle();
    assert.equal(box.pgr.className, 'pgr bad');
    b.press(tick(box));
    assert.equal(box.pgr.textContent, '');
});

test('a line that is still true stays: sending, and sent', async () => {
    const b = boot(), box = pg();
    b.press(answer(box));
    b.press(tick(box));
    assert.equal(box.pgr.textContent, '送出中…');
    b.fetches[0].resolve({ ok: true, status: 200, text: () => Promise.resolve('answered 1 question(s)') });
    await settle();
    b.press(tick(box));
    assert.equal(box.pgr.textContent, '已送出：answered 1 question(s)');
});
