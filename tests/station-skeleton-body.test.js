'use strict';

// design-10: the three waits the desktop station used to print as a line of
// text. station.js is booted as the browser runs it (every script of
// index.html), once per hash, with a fetch that never answers.

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const { SRC } = require('./station-src.js');
const NOW = Date.parse('2026-10-01T12:00:00.000Z');
const PK = 'F:\\ws\\alpha';

function page(hash) {
    const els = {};
    const el = () => ({ innerHTML: '', textContent: '', className: '', attrs: {}, style: {}, hidden: false,
        setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute() { return null; }, hasAttribute() { return false; },
        removeAttribute() {}, appendChild() {}, addEventListener() {}, focus() {}, classList: { add() {}, remove() {}, toggle() {} } });
    els.page = el();
    const win = { location: { hash }, addEventListener() {}, scrollTo() {}, setInterval: () => 1, setTimeout: () => 1, clearTimeout() {},
        navigator: { language: 'zh-TW' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        STATION: { generatedAt: new Date(NOW).toISOString(), configDir: 'C:\\cfg', pricesVerified: '2026-09-24', serve: true, nonce: 'N0NCE',
            projects: [{ root: PK, gone: false, unreadable: 0, build: [], mapAt: null, docs: [] }],
            profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: {} }, profileKeys: {}, classes: {},
            sessions: [{ id: 's1', pkey: PK, root: PK, task: 't-s1', state: 'live', route: ['survey', 'build'], stage: 'build',
                stages: [], notes: [], claims: [], conflicts: [], burn: 0, backtracks: 0, updated: NOW - 1000,
                started: new Date(NOW - 120000).toISOString(), days: [], hasDetail: true }] } };
    const doc = { hidden: false, documentElement: el(), body: el(), title: '', head: { appendChild() {} },
        getElementById: (id) => els[id] || (els[id] = el()), addEventListener() {}, createElement: el,
        querySelectorAll: () => [], querySelector: () => null };
    vm.runInNewContext(SRC, { window: win, document: doc, URLSearchParams, fetch: () => new Promise(() => {}), module: { exports: {} } });
    return els.page.innerHTML;
}

test('a session whose detail has not arrived: the readout\'s sub line and the tab body are skeletons', () => {
    for (const hash of ['#/s/s1/events', '#/s/s1/plan']) {
        const h = page(hash);
        assert.match(h, /<span class="skl skl-in" role="status"/, hash + ' readout');
        assert.match(h, /class="skl" role="status"/, hash + ' body');
        assert.ok(h.includes('讀取細節…'), hash + ' label kept for readers');
        assert.doesNotMatch(h, /<p class="tally">讀取細節…<\/p>/, hash);
    }
});

test('the dispatch tab waiting for its detail is a skeleton too', () => {
    const h = page('#/s/s1/dispatch');
    assert.match(h, /skl-card/);
    assert.doesNotMatch(h, /<p class="tally">讀取細節…<\/p>/);
});

test('a session in no registry: its conversation, before the first page, is a talk skeleton', () => {
    const h = page('#/s/zzz/talk');
    assert.match(h, /skl-turn skl-user/);
    assert.ok(h.includes('讀取中…'));
    assert.doesNotMatch(h, /<p class="tally">讀取中…<\/p>/);
});
