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
