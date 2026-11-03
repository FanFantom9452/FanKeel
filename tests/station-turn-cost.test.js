'use strict';
// token-composition design §2 and §6 (tune r-0076): 經過 gets 每輪成本 — context
// and each turn's USD on one time axis, a mark at every compaction — and the
// head's dispatch pips become one bar split by model.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const MIN = 60e3;
const T0 = Date.parse('2026-11-04T10:00:00.000Z');
const SID = 'eeeeeeee-1111-4111-8111-111111111104';
const session = () => ({ id: SID, root: 'F:\\ws', project: 'fankeel', pkey: 'F:\\ws/fankeel', task: 'Turn cost', state: 'down', stage: 'build',
    route: ['build'], started: new Date(T0).toISOString(), usd: 4, agentUsd: 3, hasDetail: true,
    stages: [{ stage: 'build', from: T0, to: T0 + 40 * MIN, burn: null, usd: 7, waited: null }] });
// Forty turns a minute apart, priced so that every window edge moves a median:
// turns 1-10 at $0.10, turns 11-20 from $0.40 up by $0.02, a compaction before
// turn 21, which rebuilds the cache at $2, turn 22 at $1.50, turns 23-31 from
// $0.28 down by $0.01, then $0.50 each.
const usdAt = (i) => i < 10 ? 0.1 : i < 20 ? (40 + 2 * (i - 10)) / 100 : i === 20 ? 2 : i === 21 ? 1.5 : i < 31 ? (28 - (i - 22)) / 100 : 0.5;
const POINTS = Array.from({ length: 40 }, (_, i) => ({ n: i + 1, t: T0 + i * MIN, y: i < 20 ? 100000 + i * 10000 : 30000 + (i - 20) * 2000,
    model: 'claude-opus-5-5', usd: usdAt(i) }));
const COMPACT = { n: 21, t: T0 + 19.5 * MIN, pre: 290000, post: 28000, trigger: 'auto' };
const ROWS = [{ id: 'a1', model: 'claude-sonnet-5-5', usd: 1 }, { id: 'a2', model: 'claude-opus-5-5', usd: 1 }, { id: 'a3', model: 'claude-sonnet-5-5', usd: 1 }];
const detail = (more) => Object.assign({ rows: ROWS, dispatches: [], events: [], tasks: [], points: POINTS, compacts: [COMPACT] }, more);
function boot() {
    const p = page(['session-page.js'], { sessions: [session()] });
    p.win.FK_TIP = { attr(label, vals) { return ' data-t="' + label + '|' + vals.join('|') + '"'; } };
    return p.M['session-page.js'];
}
const block = (html, name) => {
    const i = html.indexOf('data-block="' + name + '"');
    return i < 0 ? null : html.slice(i, html.indexOf('</section>', i));
};

const near = (a, b) => Math.abs(a - b) < 1e-9;
test('a compaction splits the turns: 10 before against turns 2-11 after, the rebuild turn left out', () => {
    const M = boot().turnCost(detail());
    assert.equal(M.T.length, 40);
    assert.equal(M.C.length, 1);
    const c = M.C[0];
    assert.deepEqual([c.idx, c.pre, c.post, c.last], [20, 290000, 28000, false]);
    assert.ok(near(c.b, 0.49), 'before: turns 11-20 only, ' + c.b);
    assert.ok(near(c.a, 0.245), 'after: turns 22-31 only, ' + c.a);
    assert.ok(near(c.drop, 0.5), String(c.drop));
    assert.equal(M.top.n, 21);
    assert.equal(M.rebuild, true);
});

test('the median line is the 15 turns around each turn', () => {
    const T = boot().turnCost(detail()).T;
    assert.ok(near(T[20].med, 0.48), String(T[20].med));
    assert.ok(near(T[0].med, 0.1), String(T[0].med));
    assert.ok(near(T[39].med, 0.5), String(T[39].med));
});

test('under three turns after a compaction there is nothing to compare; three are enough', () => {
    const S = boot();
    for (const k of [1, 2]) {
        const c = S.turnCost(detail({ points: POINTS.slice(0, 21 + k) })).C[0];
        assert.equal(c.last, false);
        assert.ok(Number.isNaN(c.a) && Number.isNaN(c.drop), k + ' after: ' + c.a);
        assert.doesNotMatch(block(S.page(session(), detail({ points: POINTS.slice(0, 21 + k) }), { tab: 'timeline' }), 'turn-cost'), /平均降/);
    }
    assert.ok(near(S.turnCost(detail({ points: POINTS.slice(0, 24) })).C[0].a, 0.28));
});

test('經過 draws 每輪成本 under the run card, with its tally and the method in the table summary', () => {
    const html = boot().page(session(), detail(), { tab: 'timeline', names: {} });
    assert.ok(html.indexOf('data-block="session-run"') < html.indexOf('data-block="turn-cost"'));
    const tc = block(html, 'turn-cost');
    assert.match(tc, /<p class="tally" data-block="turn-cost-tally">壓縮 <b>1<\/b> 次/);
    assert.match(tc, /壓縮後單輪成本平均降 <b>50%<\/b>/);
    assert.match(tc, /最貴一輪 <b>\$2\.00<\/b>（回合 21，壓縮後重建 cache）/);
    assert.match(tc, /40 輪/);
    assert.match(tc, /降幅＝壓縮前 10 輪與壓縮後第 2–11 輪的單輪成本中位數相比/);
    assert.match(tc, /<td class="r">290k→28k<\/td>/);
    assert.match(tc, /<svg role="img"/);
});

test('a compaction on the last line is marked at the last turn and has nothing to compare', () => {
    const M = boot().turnCost(detail({ compacts: [{ n: null, t: T0 + 45 * MIN, pre: 300000, post: null, trigger: 'manual' }] }));
    assert.equal(M.C[0].last, true);
    assert.equal(M.C[0].t, POINTS[39].t);
    const tc = block(boot().page(session(), detail({ compacts: [{ n: null, t: T0 + 45 * MIN, pre: 300000, post: null, trigger: 'manual' }] }), { tab: 'timeline' }), 'turn-cost');
    assert.match(tc, /（最後一次之後沒有回合）/);
    assert.doesNotMatch(tc, /平均降/);
});

test('no compaction says so; one turn is drawn; a cache with no per-turn USD draws nothing', () => {
    const S = boot();
    assert.match(block(S.page(session(), detail({ compacts: [] }), { tab: 'timeline' }), 'turn-cost'), /<b>沒有壓縮<\/b>/);
    assert.match(block(S.page(session(), detail({ compacts: [], points: [POINTS[0]] }), { tab: 'timeline' }), 'turn-cost'), /只有一輪/);
    const old = POINTS.map(({ usd, ...p }) => p);
    assert.equal(block(S.page(session(), detail({ points: old }), { tab: 'timeline' }), 'turn-cost'), null);
    assert.equal(S.turnCost(null), null);
});

test('a stretch over 30 minutes with no turn is a break, and over 240 points the curve keeps its peaks', () => {
    const S = boot();
    const gap = POINTS.slice(0, 2).concat([Object.assign({}, POINTS[2], { t: POINTS[1].t + 31 * MIN })]);
    assert.equal(S.turnCost(detail({ points: gap, compacts: [] })).gaps, 1);
    const many = Array.from({ length: 1000 }, (_, i) => ({ t: i, usd: i === 637 ? 9 : 0.1 }));
    const ds = S.downsample(many, 240, 'usd');
    assert.equal(ds.length, 240);
    assert.ok(ds.some((p) => p.usd === 9));
});

test('the head\'s dispatch is one bar split by model, its count in the label, each segment a tooltip', () => {
    const head = block(boot().page(session(), detail(), { tab: 'timeline', names: {} }), 'session-head');
    assert.match(head, /<span class="sv-bar sv-disp">/);
    assert.match(head, /style="flex:1;background:var\(--dx-opus\)" data-t="opus\|1 個 agent\|佔 33%"/);
    assert.match(head, /style="flex:2;background:var\(--dx-sonnet\)" data-t="sonnet\|2 個 agent\|佔 67%"/);
    assert.match(head, /派工 <b class="sv-n">3<\/b><\/a>/);
    assert.doesNotMatch(head, /sv-pips/);
    assert.doesNotMatch(head, /class="d-/);
    assert.match(block(boot().page(session(), detail({ rows: [] }), { tab: 'timeline' }), 'session-head'), /<span class="sv-bar sv-disp none"><\/span>/);
});

test('every string has English, and the new classes have rules in session-page.css', () => {
    assert.deepEqual(stringsLeft('session-page.js', boot().EN), []);
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-page.css'), 'utf8');
    for (const name of ['.sv-disp{width:150px}', '.sv-n', '.tc-chart', '.tc-lead', '.tc .tally', '@media (max-width:720px){.sh-viz']) assert.ok(css.includes(name), name);
    assert.doesNotMatch(css, /\.sv-pips/);
});

// tests/station-module.js stubs a document with no elements; the chart needs
// one turn-cost card whose svg is replaced, nodes and all, on every draw.
function drawn() {
    const p = page(['session-page.js'], { sessions: [session()] });
    p.win.FK_TIP = { attr(label, vals) { return ' data-t="' + label + '|' + vals.join('|') + '"'; } };
    const frames = [], boxes = [], doc = p.doc;
    Object.assign(p.win, { requestAnimationFrame: (fn) => frames.push(fn), scrollX: 0, scrollY: 0 });
    const node = () => ({ isConnected: true, setAttribute() {}, focus() { doc.activeElement = this; if (this.onfocus) this.onfocus(); } });
    const svg = { style: {}, html: '', zone: null, g: null,
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 400 }),
        setAttribute(k, v) { if (k === 'viewBox') { const [, , width, height] = v.split(' ').map(Number); this.viewBox = { baseVal: { width, height } }; } },
        set innerHTML(h) {
            if (this.zone) this.zone.isConnected = false;
            this.html = h;
            this.zone = node();
            const dots = [node(), node()], line = node();
            this.g = { hidden: true, querySelectorAll: () => dots, querySelector: () => line };
        },
        get innerHTML() { return this.html; },
        querySelector(q) { return q === '.hitzone' ? this.zone : q === '.hov' ? this.g : null; } };
    const card = { querySelector: (q) => (q === '.tc-chart svg' ? svg : null) };
    doc.querySelectorAll = (q) => (q === '[data-block="turn-cost"]' ? [card] : []);
    doc.body = { appendChild(el) { el.isConnected = true; } };
    doc.createElement = () => { const b = { hidden: false, style: {}, setAttribute() {} }; boxes.push(b); return b; };
    doc.activeElement = doc.body;
    const S = p.M['session-page.js'];
    // station.js puts the page in, then the frame draws the chart
    const paint = (det, s, tab) => { S.page(s || session(), det, { tab: tab || 'timeline' }); frames.splice(0).forEach((fn) => fn()); };
    return { svg, paint, doc, box: () => boxes[boxes.length - 1] };
}

test('the drawn chart breaks its lines at a stretch over 30 minutes', () => {
    const D = drawn();
    const gap = POINTS.slice(0, 2).concat([Object.assign({}, POINTS[2], { t: POINTS[1].t + 31 * MIN })]);
    D.paint(detail({ points: gap, compacts: [] }));
    const seg = '[\\d.]+ [\\d.]+';
    for (const cls of ['ctx', 'raw']) assert.match(D.svg.html, new RegExp('<path class="' + cls + '" d="M' + seg + 'L' + seg + 'M' + seg + '"'), cls);
});

test('the hover is put back after the redraw while the pointer is in', () => {
    const D = drawn();
    D.paint(detail());
    D.svg.zone.onmousemove({ clientX: 400 });
    assert.equal(D.box().hidden, false);
    D.paint(detail());
    assert.equal(D.svg.g.hidden, false);
    assert.equal(D.box().hidden, false);
    assert.match(D.box().innerHTML, /回合 \d+/);
});

test('a redraw gives the keyboard its zone back, and a reader who left it gets no stuck tooltip', () => {
    const D = drawn();
    D.paint(detail());
    D.svg.zone.focus();
    D.svg.zone.onkeydown({ key: 'ArrowRight', preventDefault() {} });
    assert.equal(D.box().hidden, false);
    D.doc.activeElement = D.doc.body; // the page rewrite removed the zone with the focus in it
    D.paint(detail());
    assert.equal(D.doc.activeElement, D.svg.zone);
    assert.equal(D.box().hidden, false);
    D.doc.activeElement = D.doc.body;
    D.svg.zone.onblur(); // tabbed away while the zone was on the page
    D.paint(detail());
    assert.equal(D.doc.activeElement, D.doc.body);
    assert.equal(D.box().hidden, true);
});

test('a rewrite to another session or tab clears what the dropped zone held', () => {
    for (const [s, tab] of [[Object.assign(session(), { id: 'ffffffff-2222-4222-8222-222222222204' }), 'timeline'], [session(), 'talk']]) {
        const D = drawn();
        D.paint(detail());
        D.svg.zone.focus();
        D.svg.zone.onkeydown({ key: 'ArrowRight', preventDefault() {} });
        assert.equal(D.box().hidden, false);
        D.doc.activeElement = D.doc.body; // dropped with the page, no blur
        D.paint(detail(), s, tab);
        assert.equal(D.box().hidden, true, tab);
        D.paint(detail(), s);
        assert.equal(D.doc.activeElement, D.doc.body, tab);
        assert.equal(D.box().hidden, true, tab);
    }
});

test('an off-scale turn\'s triangle sits over the hit zone, where the pointer reaches its tooltip', () => {
    const D = drawn();
    const many = Array.from({ length: 200 }, (_, i) => ({ n: i + 1, t: T0 + i * MIN, y: 50000, model: 'claude-opus-5-5', usd: i === 150 ? 9 : 0.1 }));
    D.paint(detail({ points: many, compacts: [] }));
    const over = D.svg.html.indexOf('<path class="over"');
    assert.ok(over > 0);
    assert.ok(over > D.svg.html.indexOf('<rect class="hitzone"'));
    assert.match(D.svg.html.slice(over), /^<path class="over" d="[^"]+" data-t="回合 151 超出刻度\|\$9\.00\|context 50k"/);
});
