'use strict';
// design 2026-11-27-gate-diagram-fix §3: in a TB view a layer wider than four
// wraps into sub-rows of four, loose nodes go four to a row, LR is unchanged;
// a TB line to a node below leaves the bottom, spread evenly, and enters the top.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { renderBoard, checkBoard } = require('../lib/board.js');

const mod = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
const FIXTURE = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-11-groups.board'), 'utf8');
const board = (dir, rows) => ['{"chartroom":1,"root":"v"}', `{"view":"v","dir":"${dir}"}`, ...rows].join('\n') + '\n';
const ids = (n, p) => Array.from({ length: n }, (_, i) => p + (i + 1));
// s → n1..n6, n1 → z: one layer of six, and a layer after it
const fan = (dir) => board(dir, [
    `{"node":"s","in":"v","label":"s","to":${JSON.stringify(ids(6, 'n'))}}`,
    ...ids(6, 'n').map((id) => `{"node":"${id}","in":"v","label":"${id}"${id === 'n1' ? ',"to":["z"]' : ''}}`),
    '{"node":"z","in":"v","label":"z"}',
]);
const loose = (dir, n) => board(dir, ids(n, 'm').map((id) => `{"node":"${id}","in":"v","label":"${id}"}`));
// the ids grouped by one coordinate, in order: rows by y, columns by x
const groupsBy = (boxes, list, key) => [...new Set(list.map((id) => boxes.get(id)[key]))]
    .sort((a, b) => a - b).map((v) => list.filter((id) => boxes.get(id)[key] === v));

test('TB: a layer of six wraps into four and two, the next layer below the last sub-row', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const boxes = layout(parse(fan('TB')), 'v');
    const rows = groupsBy(boxes, ids(6, 'n'), 'y');
    assert.deepEqual(rows.map((r) => r.length), [4, 2]);
    const s = boxes.get('s');
    assert.ok(s.y + s.h <= boxes.get(rows[0][0]).y, 's sits above the first sub-row');
    const last = boxes.get(rows[1][0]);
    assert.ok(boxes.get('z').y >= last.y + last.h, 'z sits below the last sub-row');
});

test('TB: nodes with no line go four to a row', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const boxes = layout(parse(loose('TB', 9)), 'v');
    assert.deepEqual(groupsBy(boxes, ids(9, 'm'), 'y').map((r) => r.length), [4, 4, 1]);
});

test('LR: a layer of six stays one column, and loose nodes still go six to a column', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const fanned = layout(parse(fan('LR')), 'v');
    assert.deepEqual(groupsBy(fanned, ids(6, 'n'), 'x').map((c) => c.length), [6]);
    const spread = layout(parse(loose('LR', 7)), 'v');
    assert.deepEqual(groupsBy(spread, ids(7, 'm'), 'x').map((c) => c.length), [6, 1]);
});

test('layout tells the router which way the view runs, without changing what the map holds', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const tb = layout(parse(fan('TB')), 'v');
    assert.equal(tb.dir, 'TB');
    assert.equal(layout(parse(fan('LR')), 'v').dir, 'LR');
    assert.ok(!Object.keys(tb).includes('dir'), 'dir is not enumerable');
});

test('the 11-group overview draws at most 760 wide, with no problems', async () => {
    const svg = await renderBoard(FIXTURE);
    const m = /viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/.exec(svg);
    assert.ok(m, 'the svg has a viewBox');
    assert.ok(Number(m[1]) <= 760, 'width ' + m[1]);
    const c = await checkBoard(FIXTURE);
    assert.deepEqual(c.problems, []);
});
