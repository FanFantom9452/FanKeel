'use strict';
// lib/diagram/verify.js: the invariants of
// docs/90-agent/judgements/2026-11-05-own-diagram-engine.md checked on a scene's
// items, one problem per break (docs/90-agent/plans/2026-11-06-diagram-guarantees.md Task 2).
const test = require('node:test');
const assert = require('node:assert/strict');
const { verifyScene, fitBounds, crosses, CODES } = require('../lib/diagram/verify.js');

const node = (id, x, y, w, h, o = {}) => Object.assign({ type: 'node', id, shape: 'rect', x, y, w, h, label: id, lines: [id] }, o);
const frame = (id, x, y, w, h) => ({ type: 'frame', id, x, y, w, h, label: id, depth: 0 });
const edge = (id, from, to, points, o = {}) => Object.assign({ type: 'edge', id, from, to, points, label: '', labelAt: points[0], labelSize: null }, o);
const sc = (items, bounds = { x: -1000, y: -1000, w: 3000, h: 3000 }) => ({ bounds, items });
const doc = (frames = {}) => ({ recs: Object.fromEntries(Object.entries(frames).map(([id, f]) => [id, { kind: 'node', id, frame: f }])) });
const codes = (ps) => ps.map((p) => p.code + ':' + p.id);
// 0.6em a character, 1.4 a line: the vendored estimate, enough for these boxes.
const m = (t, s = 14) => { const ls = String(t).split('\n'); return { w: Math.max(...ls.map((l) => l.length * s * 0.6)), h: ls.length * s * 1.4 }; };

test('CODES names the six checks', () => {
    assert.deepEqual(CODES, ['node-overlap', 'outside-frame', 'edge-through-node', 'label-overlap', 'text-overflow', 'outside-bounds']);
});

test('I1: two nodes closer than 8 overlap; 8 apart is clean', () => {
    assert.deepEqual(codes(verifyScene(sc([node('a', 0, 0, 100, 40), node('b', 50, 20, 100, 40)]), doc(), m)), ['node-overlap:a']);
    assert.deepEqual(verifyScene(sc([node('a', 0, 0, 100, 40), node('b', 108, 0, 100, 40)]), doc(), m), []);
});

test('I2: a child outside its frame, or up in its title row, is reported; one inside is not', () => {
    const items = [frame('f', 0, 0, 300, 200), node('in', 16, 40, 100, 40), node('out', 240, 40, 100, 40), node('head', 16, 4, 100, 40)];
    assert.deepEqual(codes(verifyScene(sc(items), doc({ in: 'f', out: 'f', head: 'f' }), m)).filter((c) => c.startsWith('outside-frame')),
        ['outside-frame:out', 'outside-frame:head']);
});

test('I3: an edge through a third node is reported; touching a border or ending in its own nodes is not', () => {
    const items = [node('a', 0, 0, 40, 40), node('b', 200, 0, 40, 40), node('mid', 100, -20, 40, 80),
        edge('e', 'a', 'b', [[40, 20], [200, 20]]), edge('ok', 'a', 'b', [[40, -21], [200, -21]])];
    assert.deepEqual(codes(verifyScene(sc(items), doc(), m)).filter((c) => c.startsWith('edge-')), ['edge-through-node:e']);
    assert.equal(crosses([0, 0], [10, 0], { x1: 0, y1: 0, x2: 10, y2: 10 }), false, 'along the border');
    assert.equal(crosses([-5, 5], [15, 5], { x1: 0, y1: 0, x2: 10, y2: 10 }), true);
});

test('I4: an edge label on top of a node, or of another label, is reported', () => {
    const items = [node('a', 0, 0, 100, 40), node('b', 300, 0, 100, 40),
        edge('e', 'a', 'b', [[100, 20], [300, 20]], { label: 'calls', labelAt: [80, 20], labelSize: { w: 40, h: 16 } }),
        edge('f', 'a', 'b', [[100, 30], [300, 30]], { label: 'more', labelAt: [200, 25], labelSize: { w: 40, h: 16 } }),
        edge('g', 'a', 'b', [[100, 35], [300, 35]], { label: 'again', labelAt: [205, 28], labelSize: { w: 40, h: 16 } })];
    assert.deepEqual(codes(verifyScene(sc(items), doc(), m)).filter((c) => c.startsWith('label-')), ['label-overlap:e', 'label-overlap:g']);
});

test('I5: a label wider than the node less 24, or taller than it less 16, overflows', () => {
    const items = [node('wide', 0, 0, 80, 40, { label: 'a label far too long for eighty', lines: ['a label far too long for eighty'] }),
        node('tall', 200, 0, 200, 40, { label: 'one\ntwo\nthree', lines: ['one', 'two', 'three'] }),
        node('fine', 500, 0, 200, 60, { label: 'one\ntwo', lines: ['one', 'two'] })];
    assert.deepEqual(codes(verifyScene(sc(items), doc(), m)), ['text-overflow:wide', 'text-overflow:tall']);
});

test('I6: anything outside the bounds is reported, and fitBounds takes edge labels in', () => {
    assert.deepEqual(codes(verifyScene(sc([node('a', 0, 0, 100, 40)], { x: 0, y: 0, w: 50, h: 40 }), doc(), m)), ['outside-bounds:a']);
    const items = [node('a', 0, 0, 100, 40), node('b', 0, 200, 100, 40),
        edge('e', 'a', 'b', [[50, 40], [50, 200]], { label: 'a long edge label', labelAt: [50, 120], labelSize: { w: 200, h: 16 } })];
    const tight = sc(items, { x: 0, y: 0, w: 100, h: 240 });
    assert.deepEqual(codes(verifyScene(tight, doc(), m)), ['outside-bounds:e']);
    const fit = fitBounds(tight);
    assert.notEqual(fit, tight);
    assert.deepEqual(fit.bounds, { x: -58, y: 0, w: 216, h: 240 });
    assert.deepEqual(verifyScene(fit, doc(), m), []);
});

const pair = (a, b) => codes(verifyScene(sc([a, b]), doc(), m));

test('I1: 8 apart is clean on every side, 7 apart is not', () => {
    assert.deepEqual(pair(node('a', 108, 0, 100, 40), node('b', 0, 0, 100, 40)), [], 'a right of b');
    assert.deepEqual(pair(node('a', 0, 0, 100, 40), node('b', 0, 48, 100, 40)), [], 'b below a');
    assert.deepEqual(pair(node('a', 0, 48, 100, 40), node('b', 0, 0, 100, 40)), [], 'a below b');
    assert.deepEqual(pair(node('a', 0, 0, 100, 40), node('b', 107, 0, 100, 40)), ['node-overlap:a'], '7 apart in x');
    assert.deepEqual(pair(node('a', 0, 0, 100, 40), node('b', 0, 47, 100, 40)), ['node-overlap:a'], '7 apart in y');
});

test('I2: left and bottom count, a child on the boundary is inside, a nested frame answers to its own frame', () => {
    const items = [frame('f', 0, 0, 300, 200), node('left', -10, 40, 100, 40), node('low', 150, 170, 100, 40),
        node('edge', -0.5, 23.5, 301, 177)];
    assert.deepEqual(codes(verifyScene(sc(items), doc({ left: 'f', low: 'f', edge: 'f' }), m)).filter((c) => c.startsWith('outside-frame')),
        ['outside-frame:left', 'outside-frame:low']);
    const nested = [frame('f', 0, 0, 300, 200), frame('g', 10, 30, 200, 100), frame('h', 250, 30, 100, 50),
        node('deep', 20, 60, 100, 40), node('deepout', 20, 140, 100, 40)];
    assert.deepEqual(codes(verifyScene(sc(nested), doc({ g: 'f', h: 'f', deep: 'g', deepout: 'g' }), m)).filter((c) => c.startsWith('outside-frame')),
        ['outside-frame:h', 'outside-frame:deepout']);
});

test('I3: an edge may cross its own endpoints; any segment, vertical or diagonal, through a third node is reported', () => {
    const a = node('a', 0, 0, 40, 40);
    const b = node('b', 400, 0, 40, 40);
    const mid = node('mid', 200, -20, 40, 80);
    const through = (points) => codes(verifyScene(sc([a, b, mid, edge('e', 'a', 'b', points)]), doc(), m)).filter((c) => c.startsWith('edge-'));
    assert.deepEqual(through([[0, 20], [100, 20]]), [], 'through its own from node');
    assert.deepEqual(through([[300, -40], [420, -40], [420, 30]]), [], 'into its own to node');
    assert.deepEqual(through([[20, -60], [220, -60], [220, 100]]), ['edge-through-node:e'], 'only the second segment crosses');
    assert.deepEqual(through([[220, -100], [220, 100]]), ['edge-through-node:e'], 'vertical through');
    assert.deepEqual(through([[190, -100], [190, 100]]), [], 'vertical beside');
    assert.deepEqual(through([[150, -50], [290, 90]]), ['edge-through-node:e'], 'diagonal through');
    assert.deepEqual(through([[220, -60], [280, 0]]), [], 'diagonal past the corner');
    assert.deepEqual(through([[100, -20], [300, -20]]), [], 'on the top border');
    assert.deepEqual(through([[100, -19], [300, -19]]), ['edge-through-node:e'], '1px inside the top border');
});

test('I3: a segment below a node is clean; each border is clean on it and reported 1px inside', () => {
    const a = node('a', 0, 0, 40, 40);
    const b = node('b', 400, 0, 40, 40);
    const mid = node('mid', 200, -20, 40, 80);
    const through = (points) => codes(verifyScene(sc([a, b, mid, edge('e', 'a', 'b', points)]), doc(), m)).filter((c) => c.startsWith('edge-'));
    assert.deepEqual(through([[210, 70], [230, 130]]), [], 'diagonal wholly below, x-overlapping');
    assert.deepEqual(through([[200, -100], [200, 100]]), [], 'on the left border');
    assert.deepEqual(through([[201, -100], [201, 100]]), ['edge-through-node:e'], '1px inside the left border');
    assert.deepEqual(through([[240, -100], [240, 100]]), [], 'on the right border');
    assert.deepEqual(through([[239, -100], [239, 100]]), ['edge-through-node:e'], '1px inside the right border');
    assert.deepEqual(through([[100, 60], [300, 60]]), [], 'on the bottom border');
    assert.deepEqual(through([[100, 59], [300, 59]]), ['edge-through-node:e'], '1px inside the bottom border');
});

test('I4: a pill touching a node or clear of everything is clean; one over a third node is reported', () => {
    const items = [node('a', 0, 0, 100, 40), node('b', 400, 0, 100, 40), node('c', 150, 100, 100, 40),
        edge('touch', 'a', 'b', [[100, 20], [400, 20]], { label: 'x', labelAt: [127.5, 20], labelSize: { w: 40, h: 16 } }),
        edge('clear', 'a', 'b', [[100, 20], [400, 20]], { label: 'x', labelAt: [300, 250], labelSize: { w: 40, h: 16 } }),
        edge('over', 'a', 'b', [[100, 20], [400, 20]], { label: 'x', labelAt: [200, 120], labelSize: { w: 40, h: 16 } })];
    assert.deepEqual(codes(verifyScene(sc(items), doc(), m)).filter((c) => c.startsWith('label-')), ['label-overlap:over']);
});

test('I5: image never overflows; text size, detail, icon and diamond change the room; an exact fit is clean', () => {
    const fixed = () => ({ w: 40, h: 20 });
    const over = (items, measure = fixed) => codes(verifyScene(sc(items), doc(), measure)).filter((c) => c.startsWith('text-'));
    assert.deepEqual(over([node('img', 0, 0, 10, 10, { shape: 'image' })]), []);
    assert.deepEqual(over([node('exact', 0, 0, 63.5, 35.5), node('short', 200, 0, 63.4, 36)]), ['text-overflow:short']);
    const sized = (t, s) => ({ w: s * 2, h: s });
    assert.deepEqual(over([node('big', 0, 0, 70, 40, { shape: 'text', size: 28 }), node('fits', 200, 0, 80, 44, { shape: 'text', size: 28 }),
        node('rect', 400, 0, 70, 40, { size: 28 })], sized), ['text-overflow:big']);
    assert.deepEqual(over([node('dfit', 0, 0, 108, 36, { detail: 'd' }), node('dshort', 200, 0, 107.4, 36, { detail: 'd' })]), ['text-overflow:dshort']);
    assert.deepEqual(over([node('ifit', 0, 0, 64, 68, { icon: 'i' }), node('ishort', 200, 0, 64, 67.4, { icon: 'i' })]), ['text-overflow:ishort']);
    assert.deepEqual(over([node('dia', 0, 0, 104, 56, { shape: 'diamond' }), node('narrow', 200, 0, 102.8, 56, { shape: 'diamond' }),
        node('flat', 400, 0, 104, 54.8, { shape: 'diamond' })]), ['text-overflow:narrow', 'text-overflow:flat']);
});

test('I6: pills past the top and bottom, edge points and frames past the bounds are reported; fitBounds grows in y', () => {
    const items = [node('a', 0, 0, 100, 40), node('b', 0, 200, 100, 40),
        edge('top', 'a', 'b', [[50, 40], [50, 200]], { label: 'x', labelAt: [50, 5], labelSize: { w: 20, h: 30 } }),
        edge('bot', 'a', 'b', [[50, 40], [50, 200]], { label: 'x', labelAt: [50, 235], labelSize: { w: 20, h: 30 } })];
    const tight = sc(items, { x: 0, y: 0, w: 100, h: 240 });
    assert.deepEqual(codes(verifyScene(tight, doc(), m)).filter((c) => c.startsWith('outside-')), ['outside-bounds:top', 'outside-bounds:bot']);
    const fit = fitBounds(tight);
    assert.deepEqual(fit.bounds, { x: 0, y: -12.5, w: 100, h: 265 });
    assert.deepEqual(codes(verifyScene(fit, doc(), m)).filter((c) => c.startsWith('outside-')), []);
    const past = [node('slack', -0.5, -0.5, 101, 101), frame('f', 0, 0, 300, 50),
        edge('right', 'slack', 'slack', [[50, 50], [150, 50]]), edge('left', 'slack', 'slack', [[-10, 50], [50, 50]])];
    assert.deepEqual(codes(verifyScene(sc(past, { x: 0, y: 0, w: 100, h: 100 }), doc(), m)).filter((c) => c.startsWith('outside-')),
        ['outside-bounds:f', 'outside-bounds:right', 'outside-bounds:left']);
});

test('fitBounds leaves the bounds alone when no label reaches past them', () => {
    const bounds = { x: 0, y: 0, w: 100, h: 240 };
    const bare = sc([node('a', 0, 0, 100, 40), edge('e', 'a', 'a', [[50, 40], [50, 200]])], bounds);
    assert.deepEqual(fitBounds(bare).bounds, bounds);
    const inside = sc([node('a', 0, 0, 100, 40), edge('e', 'a', 'a', [[50, 40], [50, 200]], { label: 'x', labelAt: [50, 120], labelSize: { w: 20, h: 16 } })], bounds);
    assert.deepEqual(fitBounds(inside).bounds, bounds);
});
