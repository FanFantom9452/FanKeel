'use strict';
// station-102 (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D;
// mockup .fankeel/build/2026-11-16-neighbour-notify/mockup.html, blocks
// wait-mark and waited-mark): on /m a waiting card wears 等鄰座 and, expanded,
// says whom it waits on; the card waited on wears N 在等 and names the waiter.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const NOW = new Date(2026, 10, 16, 10, 40).getTime();
const SINCE = new Date(2026, 10, 16, 10, 31).toISOString();
const HOLDER = '27982090-7aba-40a1-ac31-890e051253f3';
const WAITER = '930c6db1-aaba-4641-ba88-02d4b5eaa784';
const HOLDER_TASK = '參照 Lauren Tan〈All Code Is Slop〉演講';
const APP = { mode: 'app' };
const task = (over) => Object.assign({
    id: HOLDER, root: '/w', task: HOLDER_TASK, project: 'fankeel', stage: 'land', route: ['build', 'verify', 'land'],
    state: 'running', attached: false, background: [], last: null, holdUntil: null, updated: NOW - 60e3, gate: false, machine: 'h',
    away: null, waitFor: null, waitedBy: 0,
}, over);
const waiter = (id, name, why) => task({ id, task: name, stage: 'design', waitFor: { session: HOLDER, task: HOLDER_TASK, why: why === undefined ? '修 suite 紅燈 tests/x.test.js' : why, since: SINCE } });
const home = (tasks) => ({ host: 'h', at: NOW, gates: [], tasks, done: [] });
const open = (...ids) => Object.assign({}, APP, { open: Object.fromEntries(ids.map((id) => ['sc:' + id, true])) });
const draw = (tasks, ui) => P.screen(home(tasks), P.parseRoute('#/'), NOW, ui || APP);
const pair = (why) => [task({ waitedBy: 1 }), waiter(WAITER, '鄰座等待', why)];

test('the waiting card wears 等鄰座, the card waited on wears 1 在等', () => {
    const html = draw(pair());
    assert.match(html, /<span class="st away" data-block="wait-mark"><svg class="ic" aria-hidden="true"><use href="#i-hourglass"\/><\/svg>等鄰座<\/span>/);
    assert.match(html, /<span class="st away" data-block="waited-mark"><svg class="ic" aria-hidden="true"><use href="#i-user"\/><\/svg>1 在等<\/span>/);
    assert.match(html, /<div class="cr" id="m-930c6db1"/);
    assert.match(html, /<div class="cr" id="m-27982090"/);
});

test('expanded, the waiter says whom it waits on, why and since when, as a link to that card', () => {
    const html = draw(pair(), open(WAITER));
    assert.match(html, /<p class="sm-away sm-wait" data-block="wait-mark">/);
    assert.ok(html.includes('等 <a class="sm-to" href="#m-27982090" data-action="jump-waited">' + HOLDER_TASK + '</a>'), html);
    assert.ok(html.includes('<span class="sm-w2">（修 suite 紅燈 tests/x.test.js，10:31 起）</span>'), html);
});

test('expanded, the card waited on says how many and links to the waiter', () => {
    const html = draw(pair(), open(HOLDER));
    assert.match(html, /<p class="sm-away sm-wait" data-block="waited-mark">/);
    assert.match(html, /<span class="sm-w1">有 1 個 session 在等你<\/span>/);
    assert.match(html, /<a class="sm-to" href="#m-930c6db1" data-action="jump-waited">鄰座等待<\/a>/);
});

test('four waiting: the chip says 4, the line names one and +3', () => {
    const ids = ['11111111', '22222222', '33333333', '44444444'].map((p) => p + '-0000-4000-8000-000000000000');
    const html = draw([task({ waitedBy: 4 })].concat(ids.map((id, i) => waiter(id, 'task ' + i))), open(HOLDER));
    assert.match(html, /4 在等<\/span>/);
    const at = html.indexOf('<p class="sm-away sm-wait" data-block="waited-mark">');
    const line = html.slice(at, html.indexOf('</p>', at));
    assert.equal((line.match(/class="sm-to"/g) || []).length, 1);
    assert.match(line, /<span class="more">\+3<\/span>/);
});

test('no why: only the time sits in the brackets', () => {
    const html = draw(pair(''), open(WAITER));
    assert.ok(html.includes('<span class="sm-w2">（10:31 起）</span>'), html);
});

test('waiting cleared: no chip, no line, no card id', () => {
    const html = draw([task(), task({ id: WAITER, task: '鄰座等待' })], open(HOLDER, WAITER));
    assert.doesNotMatch(html, /wait-mark|waited-mark|sm-wait/);
    assert.doesNotMatch(html, /<div class="cr[^"]*" id="m-/);
});

test('the task and why are escaped', () => {
    const html = draw([task({ waitedBy: 1 }), waiter(WAITER, 'w', '<b>x</b>')], open(WAITER));
    assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
    assert.doesNotMatch(html, /<b>x<\/b>/);
});

test('jumpTo scrolls to the card and focuses its link; a card not on the page moves nothing', () => {
    const seen = { scrolled: 0, focused: 0, cls: [] };
    const link = { focus() { seen.focused += 1; } };
    const box = { offsetWidth: 0, scrollIntoView() { seen.scrolled += 1; }, querySelector: (q) => (q === '.cr-a' ? link : null),
        classList: { add: (c) => seen.cls.push(c), remove() {} } };
    const d = { getElementById: (id) => (id === 'm-27982090' ? box : null) };
    assert.equal(P.jumpTo(d, '#m-27982090'), true);
    assert.deepEqual([seen.scrolled, seen.focused, seen.cls], [1, 1, ['cr-land']]);
    assert.equal(P.jumpTo(d, '#m-ffffffff'), false);
    assert.equal(seen.scrolled, 1);
});

// The click listener itself: a 等 <task> link must jump, before open-gate and the rest can claim it.
function bootClick(box) {
    const on = {};
    const app = { innerHTML: '' };
    const doc = {
        getElementById: (id) => (id === 'app' ? app : id === 'm-27982090' ? box : null), documentElement: {}, body: { insertAdjacentHTML() {} },
        addEventListener: (type, fn) => { (on[type] = on[type] || []).push(fn); },
        querySelector: () => null, createElement: () => ({ setAttribute() {}, play() {} }), visibilityState: 'visible',
    };
    const win = {
        document: doc, location: { hash: '' }, navigator: { language: 'zh-TW', userAgent: 'Android Chrome' },
        localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, setInterval() {}, URLSearchParams,
        setTimeout() { return 1; }, clearTimeout() {},
        fetch: () => Promise.resolve({ status: 401, ok: false, json: () => Promise.resolve({}), text: () => Promise.resolve('') }),
    };
    require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8'), { window: win });
    return (e) => (on.click || []).forEach((fn) => fn(e));
}

test('clicking a jump-waited link through the page listener prevents the default and jumps to the card', () => {
    const seen = { scrolled: 0, focused: 0, prevented: 0, cls: [] };
    const link = { focus() { seen.focused += 1; } };
    const box = { offsetWidth: 0, scrollIntoView() { seen.scrolled += 1; }, querySelector: (q) => (q === '.cr-a' ? link : null),
        classList: { add: (c) => seen.cls.push(c), remove() {} } };
    const attrs = { 'data-action': 'jump-waited', href: '#m-27982090', 'data-id': 'g1' };
    const el = { getAttribute: (a) => (a in attrs ? attrs[a] : null) };
    el.closest = () => el;
    bootClick(box)({ target: el, preventDefault() { seen.prevented += 1; } });
    assert.equal(seen.prevented, 1);
    assert.deepEqual([seen.scrolled, seen.focused, seen.cls], [1, 1, ['cr-land']]);
});

test('both languages carry the keys, and the stylesheet the classes', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
    for (const key of ['st.waiting', 'st.waited', 'sc.waitOn', 'sc.waitWhyAt', 'sc.waitWhy', 'sc.waitAt', 'sc.waitedBy']) {
        assert.equal((src.match(new RegExp("'" + key.replace('.', '\\.') + "':", 'g')) || []).length, 2, key);
    }
    P.setLang('en');
    try {
        const html = draw([task({ task: 'All Code Is Slop', waitedBy: 1 }),
            task({ id: WAITER, task: 'neighbour wait', waitFor: { session: HOLDER, task: 'All Code Is Slop', why: 'suite red', since: SINCE } })], open(HOLDER, WAITER));
        const marks = (html.match(/<p class="sm-away sm-wait"[\s\S]*?<\/p>/g) || []).join('');
        assert.ok(marks.length > 0);
        assert.ok(!/[㐀-鿿＀-￯]/.test(marks), marks);
    } finally {
        P.setLang('zh');
    }
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    for (const sel of ['.sm-wait>.sm-w{', '.sm-w1{', '.sm-w2{', '.sm-to{', '.cr-2 .st+.st{', '.cr.cr-land{']) assert.ok(css.includes(sel), sel);
});
