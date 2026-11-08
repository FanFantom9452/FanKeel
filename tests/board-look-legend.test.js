'use strict';
// design 2026-11-08 §7: two flow categories beside the five, a sentence for
// each, and a legend whose counts add up to the view's nodes.
const test = require('node:test');
const assert = require('node:assert/strict');
const look = require('../lib/board-look.js');

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50" width="100" height="50">\n<rect x="0" y="0" width="100" height="50" fill="#ffffff"/>\n</svg>\n';
const SC = { items: [{ type: 'node', id: 'a', x: 10, y: 10, w: 80, h: 30 }], bounds: { x: 24, y: 24, w: 52, h: 2 } };

test('step and gate stand first, beside the five, each with a sentence', () => {
    assert.deepEqual(Object.keys(look.CATEGORIES), ['step', 'gate', 'ui', 'service', 'store', 'queue', 'external']);
    assert.equal(look.CATEGORIES.step.name, '步驟');
    assert.equal(look.CATEGORIES.gate.name, '關卡');
    for (const [id, c] of Object.entries(look.CATEGORIES)) assert.ok(typeof c.def === 'string' && c.def.length > 4, id);
    assert.equal(look.categoryOf({ kind: 'node', icon: 'fk:gate' }), 'gate');
});

test('a legend counts each category, the uncategorised and the fork bars, adding up to the nodes', () => {
    const cats = new Map([['a', 'step'], ['b', 'gate'], ['c', 'step']]);
    const nodes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'f', shape: 'fork' }];
    const lg = look.legendOf(cats, nodes);
    assert.deepEqual(lg.rows.map((r) => [r.id, r.n]), [['step', 2], ['gate', 1], ['ui', 0], ['service', 0], ['store', 0], ['queue', 0], ['external', 0]]);
    assert.equal(lg.uncategorized, 1);
    assert.equal(lg.forks, 1);
    assert.equal(lg.nodes, 5);
    assert.equal(lg.rows.reduce((s, r) => s + r.n, 0) + lg.uncategorized + lg.forks, lg.nodes);
    assert.deepEqual(Object.keys(lg.rows[0]), ['id', 'name', 'def', 'color', 'tint', 'glyph', 'n']);
});

test('decorate with legend:false draws the glyphs and leaves the viewBox and the SVG legend out', () => {
    const cats = new Map([['a', 'store']]);
    const bare = look.decorate(SVG, SC, cats, { legend: false });
    assert.match(bare, /data-glyph-for="a"/);
    assert.doesNotMatch(bare, /data-legend/);
    assert.match(bare, /viewBox="0 0 100 50"/);
    assert.match(look.decorate(SVG, SC, cats), /data-legend/, 'the default still draws it, for the cards');
});

test('the theme carries the lane colours', () => {
    for (const k of ['laneFill', 'laneFill2', 'laneHead', 'laneHead2', 'laneRule']) assert.match(look.THEME[k], /^#[0-9a-f]{6}$/, k);
});
