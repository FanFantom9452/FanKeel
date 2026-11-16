'use strict';
// station-102 (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D;
// mockup .fankeel/build/2026-11-16-neighbour-notify/mockup.html, blocks
// wait-mark and waited-mark): under a running row, 等 <task>（why，HH:MM 起）
// on the waiter and 有 N 個 session 在等你 on the one waited on, each a link
// to the other row; nothing once waiting is cleared.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const NOW = Date.parse('2026-11-16T10:40:00.000Z');
const SINCE = '2026-11-16T10:31:00.000Z';
const iso = (minAgo) => new Date(NOW - minAgo * 60000).toISOString();
const HOLDER = '27982090-7aba-40a1-ac31-890e051253f3';
const WAITER = '930c6db1-aaba-4641-ba88-02d4b5eaa784';
const HOLDER_TASK = '參照 Lauren Tan〈All Code Is Slop〉演講';
const base = (o) => Object.assign({ root: 'F:\\w', project: 'fankeel', pkey: 'F:\\w/fankeel', route: ['design', 'build', 'land'], stage: 'build', state: 'live',
    started: iso(60), updated: iso(1), usd: 0, agentUsd: 0, model: null, gateAt: null, stages: [], days: null, subagents: [], waitFor: null, waitedBy: 0 }, o);
const waiter = (id, task, why, over) => base(Object.assign({ id, task, updated: iso(2),
    waitFor: { session: HOLDER, task: HOLDER_TASK, why: why === undefined ? '修 suite 紅燈 tests/x.test.js' : why, since: SINCE } }, over));
const pair = (why) => [base({ id: HOLDER, task: HOLDER_TASK, waitedBy: 1 }), waiter(WAITER, '鄰座等待', why)];
const draw = (sessions, lang) => {
    const { win } = page(['tip.js', 'live-page.js'], {});
    if (lang) win.FK_I18N = { lang };
    return win.FK_LIVE.page({ sessions }, { names: {}, now: NOW });
};
const block = (html, name) => {
    const i = html.indexOf('data-block="' + name + '"');
    return i < 0 ? null : html.slice(i, html.indexOf('</div></div>', i));
};
const hhmm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

test('the waiter row says whom it waits on, why and since when, as a link to that row', () => {
    const html = draw(pair());
    const b = block(html, 'wait-mark');
    assert.ok(b, 'the wait-mark block is drawn');
    assert.match(b, /<b>等<\/b><a class="sx-wl-to" href="#row-27982090" data-action="jump-waited"/);
    assert.ok(b.includes('>' + HOLDER_TASK + '</a>'), b);
    assert.ok(b.includes('（修 suite 紅燈 tests/x.test.js，' + hhmm(Date.parse(SINCE)) + ' 起）'), b);
    assert.match(html, /<div class="sx-wsubs" id="row-930c6db1"><a class="hm-lv sxr"/);
});

test('the row waited on says how many wait and links back to each', () => {
    const html = draw(pair());
    const b = block(html, 'waited-mark');
    assert.ok(b, 'the waited-mark block is drawn');
    assert.match(b, /<b>有 1 個 session 在等你<\/b>/);
    assert.match(b, /<a class="sx-wl-to" href="#row-930c6db1" data-action="jump-waited" title="鄰座等待" aria-label="跳到 鄰座等待">鄰座等待<\/a>/);
    assert.match(html, /<div class="sx-wsubs" id="row-27982090"><a class="hm-lv sxr"/);
});

test('no why: only the time sits in the brackets', () => {
    const b = block(draw(pair('')), 'wait-mark');
    assert.ok(b.includes('（' + hhmm(Date.parse(SINCE)) + ' 起）'), b);
    assert.ok(!b.includes('，'), b);
});

test('waiting cleared: neither row has a mark, and the row keeps its old frame', () => {
    const html = draw([base({ id: HOLDER, task: HOLDER_TASK }), base({ id: WAITER, task: '鄰座等待' })]);
    assert.equal(block(html, 'wait-mark'), null);
    assert.equal(block(html, 'waited-mark'), null);
    assert.ok(!html.includes('id="row-'), 'no row id without a mark');
    assert.ok(!html.includes('sx-wsubs'), 'no subagents and no marks: the row is one link');
});

test('four waiting: two links, then +2', () => {
    const ids = ['11111111', '22222222', '33333333', '44444444'].map((p) => p + '-0000-4000-8000-000000000000');
    const html = draw([base({ id: HOLDER, task: HOLDER_TASK, waitedBy: 4 })].concat(ids.map((id, i) => waiter(id, 'task ' + i))));
    const b = block(html, 'waited-mark');
    assert.match(b, /有 4 個 session 在等你/);
    assert.equal((b.match(/class="sx-wl-to"/g) || []).length, 2);
    assert.match(b, /<span class="more" title="[^"]*">\+2<\/span>/);
});

test('the task and why are escaped', () => {
    const b = block(draw([base({ id: HOLDER, task: HOLDER_TASK, waitedBy: 1 }), waiter(WAITER, 'w', '<b>x</b>')]), 'wait-mark');
    assert.match(b, /&lt;b&gt;x&lt;\/b&gt;/);
    assert.doesNotMatch(b, /<b>x<\/b>/);
});

test('a mark\'s link scrolls to the other row and focuses it, and the hash stays', () => {
    // station.js draws once while loading and live-page.js binds its click listener then,
    // so the stub document must be there from the start.
    const on = {};
    const el = () => ({ innerHTML: '', textContent: '', className: '', title: '', addEventListener() {} });
    const doc = { getElementById: () => el(), addEventListener: (type, fn) => { on[type] = fn; },
        createElement: el, head: { appendChild() {} }, querySelectorAll: () => [] };
    const { win } = page(['tip.js', 'live-page.js'], {}, { document: doc });
    win.FK_LIVE.page({ sessions: pair() }, { names: {}, now: NOW });
    const seen = { scrolled: 0, focused: 0, cls: [] };
    const link = { focus() { seen.focused += 1; } };
    const box = { offsetWidth: 0, scrollIntoView() { seen.scrolled += 1; }, querySelector: (q) => (q === 'a.sxr' ? link : null),
        classList: { add: (c) => seen.cls.push(c), remove() {} } };
    doc.getElementById = (id) => (id === 'row-27982090' ? box : null);
    let prevented = false;
    const a = { getAttribute: (k) => (k === 'href' ? '#row-27982090' : null), closest: (q) => (q === '[data-action="jump-waited"]' ? a : null) };
    on.click({ target: a, preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.deepEqual([seen.scrolled, seen.focused, seen.cls], [1, 1, ['sx-land']]);
    assert.equal(win.location.hash, '#/');
    const lost = { getAttribute: () => '#row-ffffffff', closest: (q) => (q === '[data-action="jump-waited"]' ? lost : null) };
    on.click({ target: lost, preventDefault() {} });
    assert.equal(seen.scrolled, 1, 'no such row: nothing moves');
});

test('EN: the marks carry no CJK, and every string has an EN key', () => {
    const html = draw([base({ id: HOLDER, task: 'All Code Is Slop', waitedBy: 1 }),
        waiter(WAITER, 'neighbour wait', 'suite red', { waitFor: { session: HOLDER, task: 'All Code Is Slop', why: 'suite red', since: SINCE } })], 'en');
    for (const name of ['wait-mark', 'waited-mark']) assert.ok(!/[\u3400-\u9fff\uff00-\uffef]/.test(block(html, name)), block(html, name));
    const { win } = page(['tip.js', 'live-page.js'], {});
    assert.deepEqual(stringsLeft('live-page.js', win.FK_LIVE.EN), []);
});

test('the stylesheet carries the mark line and the landing tint', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'live-page.css'), 'utf8');
    for (const sel of ['.sx-wl .sa-h{', '.sx-wl-to{', '.sx-wl-why{', '.sx-wl-list{', '.sx-wsubs.sx-land>.hm-lv{']) assert.ok(css.includes(sel), sel);
    assert.match(css, /prefers-reduced-motion:reduce\)\{\.sx-wsubs\.sx-land>\.hm-lv\{animation:none/);
});
