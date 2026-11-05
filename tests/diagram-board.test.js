'use strict';
// lib/board.js through lib/diagram: labels wrapped and measured wide before
// scene(), geometry problems reported as warnings, and the same board drawn the
// same way twice (docs/90-agent/plans/2026-11-06-diagram-guarantees.md Task 3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const board = require('../lib/board.js');
const { lineWidth } = require('../lib/diagram/measure.js');

const fx = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');
const line = (o) => JSON.stringify(o) + '\n';
const geometry = ['node-overlap', 'outside-frame', 'edge-through-node', 'label-overlap', 'text-overflow', 'outside-bounds'];

test('checkBoard: a pinned pair on top of each other and a child out of its frame are warnings, not errors', async () => {
    const r = await board.checkBoard(fx('pinned-overlap.board'));
    assert.equal(r.ok, true);
    const got = r.problems.filter((p) => geometry.includes(p.code)).map((p) => p.code + ':' + p.id + ':' + p.level);
    assert.ok(got.includes('node-overlap:a:warn'), got.join(' '));
    assert.ok(got.includes('outside-frame:c:warn'), got.join(' '));
    for (const p of r.problems.filter((q) => geometry.includes(q.code))) {
        assert.ok(p.fix.length > 0, p.code + ' has a fix');
        assert.equal(typeof p.line, 'number', p.code + ' points at a line');
    }
});

test('checkBoard: a board with no coordinates lays out with no geometry problem', async () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    const text = line({ chartroom: 1, title: 't', root: 'v' }) + line({ view: 'v', title: 'v' })
        + ids.map((id) => line({ node: id, in: 'v', label: id + '\n第二行' })).join('')
        + [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'e']].map(([from, to], i) => line({ edge: 'e' + i, in: 'v', from, to })).join('');
    const r = await board.checkBoard(text);
    assert.deepEqual(r.problems, []);
});

test('renderBoard: a 300-character label is drawn as several lines, none wider than 240', async () => {
    const label = fx('long-label.board').split(/\r?\n/).map((l) => (l.trim() ? JSON.parse(l) : {})).find((o) => o.node === 'long').label;
    assert.ok(label.length >= 300);
    const svg = await board.renderBoard(fx('long-label.board'));
    const group = svg.match(/<g data-id="long" data-type="node">(.*?)<\/g>/)[1];
    const lines = [...group.matchAll(/<text class="cr-label"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
    assert.ok(lines.length > 1, lines.join(' | '));
    for (const l of lines) assert.ok(lineWidth(l) <= 240, l);
    const r = await board.checkBoard(fx('long-label.board'));
    assert.deepEqual(r.problems.filter((p) => p.code === 'text-overflow'), []);
});

test('renderBoard: the same board twice is the same SVG string (I7)', async () => {
    for (const name of ['levelmark.board', 'long-label.board', 'pinned-overlap.board']) {
        assert.equal(await board.renderBoard(fx(name)), await board.renderBoard(fx(name)), name);
    }
});

test('checkBoard: levelmark.board, the copied board, has no error-level problem', async () => {
    const r = await board.checkBoard(fx('levelmark.board'));
    assert.equal(r.ok, true, JSON.stringify(r.problems));
});
