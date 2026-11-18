'use strict';
// spend-8: the before-after table grouped by how many files a session edited
// (docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md §5-§8).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { quantile, editCountOf, cutOf, ratioOf, sessionOf, compare, parseRange } = require('../lib/compare.js');
const tmp = require('./tmp.js');

// Local wall-clock, the clock parseRange cuts whole days with.
const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi || 0).toISOString();
const line = (o) => JSON.stringify(o) + '\n';
// One assistant request costing `usd` on claude-sonnet-5 ($10 per million
// output tokens) and making the tool calls in `uses`, each [name, input].
const request = (requestId, timestamp, usd, uses, extra) => line(Object.assign({
    type: 'assistant', requestId, timestamp,
    message: {
        model: 'claude-sonnet-5',
        usage: { output_tokens: Math.round(usd * 1e5) },
        content: (uses || []).map(([name, input], i) => ({ type: 'tool_use', id: requestId + '_' + i, name, input })),
    },
}, extra || {}));
const A = '2026-09-01..2026-09-07';
const B = '2026-09-15..2026-09-21';

// 25 sessions before and 23 after: 20 and 20 that edit nothing ($2 before,
// $1 after), three before that edit 2 files and one after that edits 4 ($5),
// two before that edit 10 and two after that edit 10 and 40 ($30). The pooled
// cut is the median of 2,2,2,4,10,10,10,40: 7. Either range alone cuts
// elsewhere — before at 2 (its 2,2,2,10,10), after at 10 (its 4,10,40) — so a
// cut from one range moves a session between small and large.
function fixture() {
    const cfg = tmp('fankeel-groups-');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(dir, { recursive: true });
    const edits = (k) => Array.from({ length: k }, (_, i) => ['Edit', { file_path: 'src/f' + i + '.js' }]);
    const put = (name, day, minute, usd, k) => fs.writeFileSync(path.join(dir, name + '.jsonl'), request(name, at(2026, 9, day, 9, minute), usd, edits(k)));
    for (let i = 0; i < 20; i++) put('a-none-' + i, 2, i, 2, 0);
    for (let i = 0; i < 3; i++) put('a-small-' + i, 3, i, 5, 2);
    for (let i = 0; i < 2; i++) put('a-large-' + i, 4, i, 30, 10);
    for (let i = 0; i < 20; i++) put('b-none-' + i, 16, i, 1, 0);
    put('b-small-0', 17, 0, 5, 4);
    put('b-large-0', 18, 0, 30, 10);
    put('b-large-1', 18, 1, 30, 40);
    return cfg;
}

test('quantile: the middle value, the mean of the middle two, the quartiles between ranks', () => {
    assert.equal(quantile([3, 1, 2], 0.5), 2);
    assert.equal(quantile([4, 1, 3, 2], 0.5), 2.5, 'an even count: the mean of the middle two, as median did');
    assert.equal(quantile([], 0.5), 0);
    // Skewed: one large session moves the mean, not the median or the quartiles.
    const xs = [1, 1, 2, 3, 5, 900];
    assert.equal(quantile(xs, 0.5), 2.5);
    assert.equal(quantile(xs, 0.25), 1.25);
    assert.equal(quantile(xs, 0.75), 4.5);
});

test('editCountOf counts distinct files the session and its agents edited, none under .fankeel/', () => {
    const cfg = tmp('fankeel-groups-');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(path.join(dir, 's1', 'subagents'), { recursive: true });
    const file = path.join(dir, 's1.jsonl');
    fs.writeFileSync(file, request('r1', at(2026, 9, 2, 9), 1, [
        ['Edit', { file_path: 'F:\\repo\\lib\\a.js' }],
        ['MultiEdit', { file_path: 'F:/repo/lib/a.js' }],
        ['Write', { file_path: 'F:/repo/.fankeel/build/x.md' }],
        ['Read', { file_path: 'F:/repo/lib/c.js' }],
        ['NotebookEdit', { notebook_path: 'F:/repo/n.ipynb' }],
    ]));
    fs.writeFileSync(path.join(dir, 's1', 'subagents', 'agent-ab12.jsonl'),
        request('r2', at(2026, 9, 2, 9, 5), 1, [['Write', { file_path: 'F:/repo/lib/b.js' }]], { isSidechain: true }));
    assert.equal(editCountOf(file), 3, 'a.js once across both slashes, n.ipynb, and b.js from the agent');
    assert.equal(sessionOf(file).edited, 3);
});

test('cutOf is the median edit count over sessions that edited, floored, at least 1', () => {
    const s = (edited) => ({ edited });
    assert.equal(cutOf([0, 0, 3, 5, 12, 40].map(s)), 8);
    assert.equal(cutOf([0, 0].map(s)), 1);
    assert.equal(cutOf([1].map(s)), 1);
});

test('ratioOf: null under 20 in either range, else after over before with a seeded 95% interval', () => {
    const n = (k, v) => Array.from({ length: k }, () => v);
    assert.equal(ratioOf(n(19, 2), n(20, 1)), null);
    assert.equal(ratioOf(n(20, 2), n(19, 1)), null);
    assert.equal(ratioOf(n(20, 0), n(20, 1)), null, 'a zero before median has no ratio');
    assert.deepEqual(ratioOf(n(20, 2), n(20, 1)), { x: 0.5, lo: 0.5, hi: 0.5 });
    const same = Array.from({ length: 30 }, (_, i) => i + 1);
    const r = ratioOf(same, same);
    assert.equal(r.x, 1);
    assert.ok(r.lo < 1 && r.hi > 1, 'the same sessions in both ranges: the interval spans 1');
    assert.deepEqual(ratioOf(same, same), r, 'a fixed seed: the same input gives the same interval');
});

test('compare: one cut from both ranges, three groups with n, quartiles, and one shared ratio', () => {
    const [a, b] = compare(fixture(), parseRange(A), parseRange(B));
    assert.equal(a.cut, 7, 'median of 2,2,2,4,10,10,10,40 over both ranges, not 2 (before alone) or 10 (after alone)');
    assert.equal(b.cut, 7);
    // At before's own cut of 2 the 4-file session would be large; at after's
    // own 10 the two 10-file sessions before would be small.
    assert.deepEqual(a.groups.map((g) => [g.key, g.n]), [['none', 20], ['small', 3], ['large', 2]]);
    assert.deepEqual(b.groups.map((g) => [g.key, g.n]), [['none', 20], ['small', 1], ['large', 2]]);
    assert.equal(a.groups[0].median, 2);
    assert.equal(b.groups[0].median, 1);
    assert.equal(a.groups[2].p75, 30);
    assert.deepEqual(a.groups[0].ratio, { x: 0.5, lo: 0.5, hi: 0.5 });
    assert.equal(b.groups[0].ratio, a.groups[0].ratio, 'one object on both rows');
    assert.equal(a.groups[1].ratio, null, '3 and 1: under 20');
    assert.equal(a.medianUsd, 2, 'the pooled median row is unchanged');
});
