'use strict';

// lib/diagram/loops.js: an edge that closes a cycle is a loop, drawn dashed in
// the accent colour unless the author already chose dash or stroke.

const test = require('node:test');
const assert = require('node:assert/strict');
const { backEdges, styleLoops, LOOP_STROKE } = require('../lib/diagram/loops.js');

const mk = (...recs) => ({ recs: Object.fromEntries(recs.map((r) => [r.id, r])) });
const view = (id) => ({ kind: 'view', id });
const node = (id, v = 'v') => ({ kind: 'node', id, in: v });
const edge = (id, from, to, v = 'v', extra = {}) => Object.assign({ kind: 'edge', id, in: v, from, to }, extra);

test('the edge that returns to a step still on the path is the loop; a forward skip is not', () => {
    const doc = mk(view('v'), node('a'), node('b'), node('c'), edge('e1', 'a', 'b'), edge('e2', 'b', 'c'), edge('e3', 'c', 'a'), edge('e4', 'a', 'c'));
    assert.deepEqual([...backEdges(doc)], ['e3']);
});

test('a self edge is a loop, and cycles are found per view', () => {
    const doc = mk(view('v'), view('w'), node('a'), node('x', 'w'), node('y', 'w'), edge('s', 'a', 'a'), edge('f', 'x', 'y', 'w'), edge('g', 'y', 'x', 'w'));
    assert.deepEqual([...backEdges(doc)].sort(), ['g', 's']);
});

test('a board with no cycle comes back as the same doc', () => {
    const doc = mk(view('v'), node('a'), node('b'), edge('e1', 'a', 'b'));
    assert.equal(styleLoops(doc), doc);
});

test('a loop gets dash and the accent stroke; one the author styled keeps its own', () => {
    const doc = mk(view('v'), node('a'), node('b'), node('c'), edge('e1', 'a', 'b'), edge('e2', 'b', 'a'), edge('e3', 'b', 'c'), edge('e4', 'c', 'b', 'v', { dash: false, stroke: '#c00000' }));
    const out = styleLoops(doc);
    assert.equal(out.recs.e2.dash, true);
    assert.equal(out.recs.e2.stroke, LOOP_STROKE);
    assert.equal(out.recs.e4.dash, false);
    assert.equal(out.recs.e4.stroke, '#c00000');
    assert.equal(out.recs.e1, doc.recs.e1);
    assert.equal(doc.recs.e2.dash, undefined);
});
