'use strict';

// lib/diagram/labels.js: an edge label that covers a node, or an earlier
// label, moves to the clear spot nearest the middle of its edge; a clear one
// stays; with no clear spot nothing moves (verifyScene still reports it).

const test = require('node:test');
const assert = require('node:assert/strict');
const { placeLabels } = require('../lib/diagram/labels.js');
const { verifyScene } = require('../lib/diagram/verify.js');

const node = (id, x, y, w, h) => ({ type: 'node', id, shape: 'rect', x, y, w, h, label: id, lines: [id] });
const edge = (id, points, at, label) => ({ type: 'edge', id, from: 'a', to: 'b', points, label, labelAt: at, labelSize: label ? { w: 12, h: 17 } : null });
const sc = (items) => ({ bounds: { x: -100, y: -100, w: 600, h: 600 }, items });
const m = (t, s = 14) => ({ w: String(t).length * s * 0.6, h: s * 1.4 });
const overlaps = (items) => verifyScene(sc(items), { recs: {} }, m).filter((p) => p.code === 'label-overlap');

test('a label on a node moves along its edge to the clear spot nearest the middle', () => {
    const items = [node('a', 0, 0, 100, 40), node('c', 40, 100, 100, 40), edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes')];
    assert.equal(overlaps(items).length, 1);
    const out = placeLabels(sc(items));
    assert.deepEqual(out.items[2].labelAt, [50, 160]);
    assert.deepEqual(overlaps(out.items), []);
});

test('a clear label stays, the input scene is not changed, a label-less edge is returned as is', () => {
    const e = edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes');
    const bare = edge('e2', [[300, 40], [300, 200]], [300, 120], '');
    const input = sc([node('a', 0, 0, 100, 40), e, bare]);
    const out = placeLabels(input);
    assert.equal(out.items[1], e);
    assert.equal(out.items[2], bare);
    assert.notEqual(out, input);
});

test('a second label that covers the first moves clear of it', () => {
    const items = [edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes'), edge('e2', [[50, 40], [50, 200]], [50, 120], 'no')];
    const out = placeLabels(sc(items));
    assert.deepEqual(out.items[0].labelAt, [50, 120]);
    assert.deepEqual(out.items[1].labelAt, [50, 152]);
    assert.deepEqual(overlaps(out.items), []);
});

test('with no clear spot on the edge the label stays where scene() put it', () => {
    const items = [node('c', 0, 0, 200, 300), edge('e1', [[50, 40], [50, 200]], [50, 120], 'yes')];
    const out = placeLabels(sc(items));
    assert.deepEqual(out.items[1].labelAt, [50, 120]);
});
