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
// Thirty turns a minute apart: $0.50 each to turn 20, a compaction before turn
// 21, which rebuilds the cache at $2, then $0.20 each.
const POINTS = Array.from({ length: 30 }, (_, i) => ({ n: i + 1, t: T0 + i * MIN, y: i < 20 ? 100000 + i * 10000 : 30000 + (i - 20) * 2000,
    model: 'claude-opus-5-5', usd: i < 20 ? 0.5 : i === 20 ? 2 : 0.2 }));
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

test('a compaction splits the turns: 10 before against turns 2-11 after, the rebuild turn left out', () => {
    const M = boot().turnCost(detail());
    assert.equal(M.T.length, 30);
    assert.equal(M.C.length, 1);
    const c = M.C[0];
    assert.deepEqual([c.idx, c.pre, c.post, c.last, c.b, c.a], [20, 290000, 28000, false, 0.5, 0.2]);
    assert.ok(Math.abs(c.drop - 0.6) < 1e-12);
    assert.equal(M.top.n, 21);
    assert.equal(M.rebuild, true);
});

test('經過 draws 每輪成本 under the run card, with its tally and the method in the table summary', () => {
    const html = boot().page(session(), detail(), { tab: 'timeline', names: {} });
    assert.ok(html.indexOf('data-block="session-run"') < html.indexOf('data-block="turn-cost"'));
    const tc = block(html, 'turn-cost');
    assert.match(tc, /<p class="tally" data-block="turn-cost-tally">壓縮 <b>1<\/b> 次/);
    assert.match(tc, /壓縮後單輪成本平均降 <b>60%<\/b>/);
    assert.match(tc, /最貴一輪 <b>\$2\.00<\/b>（回合 21，壓縮後重建 cache）/);
    assert.match(tc, /30 輪/);
    assert.match(tc, /降幅＝壓縮前 10 輪與壓縮後第 2–11 輪的單輪成本中位數相比/);
    assert.match(tc, /<td class="r">290k→28k<\/td>/);
    assert.match(tc, /<svg role="img"/);
});

test('a compaction on the last line is marked at the last turn and has nothing to compare', () => {
    const M = boot().turnCost(detail({ compacts: [{ n: null, t: T0 + 45 * MIN, pre: 300000, post: null, trigger: 'manual' }] }));
    assert.equal(M.C[0].last, true);
    assert.equal(M.C[0].t, POINTS[29].t);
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
    assert.match(block(boot().page(session(), detail({ rows: [] }), { tab: 'timeline' }), 'session-head'), /<span class="sv-bar sv-disp none"><\/span>/);
});

test('every string has English, and the new classes have rules in session-page.css', () => {
    assert.deepEqual(stringsLeft('session-page.js', boot().EN), []);
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-page.css'), 'utf8');
    for (const name of ['.sv-disp', '.sv-n', '.tc-chart', '.tc-lead', '.tc .tally', '@media (max-width:720px){.sh-viz']) assert.ok(css.includes(name), name);
    assert.doesNotMatch(css, /\.sv-pips/);
});
