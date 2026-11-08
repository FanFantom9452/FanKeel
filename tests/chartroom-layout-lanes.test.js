'use strict';
// design 2026-11-08 §5, §6: ties go by file order; a lane is a band with a
// heading; a fork bar spans its branches, and the branches share one layer.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const mod = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
const board = (dir, rows) => ['{"chartroom":1,"root":"v"}', `{"view":"v","dir":"${dir}"}`, ...rows].join('\n') + '\n';
const LANED = (dir) => board(dir, [
    '{"node":"a1","in":"v","label":"A one","lane":"A","to":["b1"]}',
    '{"node":"b1","in":"v","label":"B one","lane":"B","to":["a2"]}',
    '{"node":"a2","in":"v","label":"A two","lane":"A"}',
]);
const FORKED = board('TB', [
    '{"node":"s","in":"v","label":"start","to":["f"]}',
    '{"node":"f","in":"v","shape":"fork","to":["r1","r2","r3"]}',
    '{"node":"r1","in":"v","label":"one","to":["j"]}',
    '{"node":"r2","in":"v","label":"two","to":["j"]}',
    '{"node":"r3","in":"v","label":"three","to":["j"]}',
    '{"node":"j","in":"v","shape":"fork","to":["e"]}',
    '{"node":"e","in":"v","label":"end"}',
]);
const inside = (b, band) => b.x >= band.x && b.y >= band.y && b.x + b.w <= band.x + band.w && b.y + b.h <= band.y + band.h;

test('TB: each lane is a column band, heading on top, its nodes inside it', async () => {
    const { parse } = await mod('core/format.js');
    const { arrangeView } = await mod('geometry/layout.js');
    const { boxes, lanes } = arrangeView(parse(LANED('TB')), 'v');
    assert.deepEqual(lanes.map((l) => [l.name, l.axis, l.head]), [['A', 'y', 32], ['B', 'y', 32]]);
    const [A, B] = lanes;
    for (const id of ['a1', 'a2']) assert.ok(inside(boxes.get(id), A), id + ' in lane A');
    assert.ok(inside(boxes.get('b1'), B), 'b1 in lane B');
    assert.ok(A.x + A.w <= B.x, 'the bands do not overlap');
    for (const id of ['a1', 'b1', 'a2']) assert.ok(boxes.get(id).y >= A.y + A.head, id + ' sits below the heading');
});

test('LR: each lane is a row band, heading on the left', async () => {
    const { parse } = await mod('core/format.js');
    const { arrangeView } = await mod('geometry/layout.js');
    const { boxes, lanes } = arrangeView(parse(LANED('LR')), 'v');
    assert.deepEqual(lanes.map((l) => [l.name, l.axis]), [['A', 'x'], ['B', 'x']]);
    const [A, B] = lanes;
    for (const id of ['a1', 'a2']) assert.ok(inside(boxes.get(id), A), id + ' in lane A');
    assert.ok(inside(boxes.get('b1'), B), 'b1 in lane B');
    assert.ok(A.y + A.h <= B.y, 'the bands do not overlap');
    for (const id of ['a1', 'b1', 'a2']) assert.ok(boxes.get(id).x >= A.x + A.head, id + ' sits right of the heading');
});

test('a fork bar is thin, spans its branches, and the branches share one layer', async () => {
    const { parse } = await mod('core/format.js');
    const { arrangeView } = await mod('geometry/layout.js');
    const { FORK_T } = await mod('geometry/measure.js');
    const { boxes, lanes } = arrangeView(parse(FORKED), 'v');
    assert.deepEqual(lanes, []);
    const rs = ['r1', 'r2', 'r3'].map((id) => boxes.get(id));
    assert.equal(new Set(rs.map((b) => b.y)).size, 1);
    for (const id of ['f', 'j']) {
        const bar = boxes.get(id);
        assert.equal(bar.h, FORK_T, id + ' is a bar');
        assert.ok(bar.x <= Math.min(...rs.map((b) => b.x)) && bar.x + bar.w >= Math.max(...rs.map((b) => b.x + b.w)), id + ' spans the branches');
    }
    assert.ok(boxes.get('f').y < rs[0].y && boxes.get('j').y > rs[0].y);
});

test('a branch with a longer way in is still in the same layer as its siblings', async () => {
    const { parse } = await mod('core/format.js');
    const { arrangeView } = await mod('geometry/layout.js');
    const { boxes } = arrangeView(parse(board('TB', [
        '{"node":"s","in":"v","label":"start","to":["f","x"]}',
        '{"node":"x","in":"v","label":"extra","to":["y"]}',
        '{"node":"y","in":"v","label":"more","to":["r2"]}',
        '{"node":"f","in":"v","shape":"fork","to":["r1","r2"]}',
        '{"node":"r1","in":"v","label":"one"}',
        '{"node":"r2","in":"v","label":"two"}',
    ])), 'v');
    assert.equal(boxes.get('r1').y, boxes.get('r2').y);
});

test('ties go by file order, not by id', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const boxes = layout(parse(board('LR', ['{"node":"s","in":"v","label":"s","to":["b","a"]}', '{"node":"b","in":"v","label":"b"}', '{"node":"a","in":"v","label":"a"}'])), 'v');
    assert.ok(boxes.get('b').y < boxes.get('a').y, 'b was written first');
});

test('ties go by file order in a cycle too, not by id', async () => {
    const { parse } = await mod('core/format.js');
    const { layout } = await mod('geometry/layout.js');
    const boxes = layout(parse(board('LR', [
        '{"node":"s","in":"v","label":"s","to":["b","a"]}',
        '{"node":"b","in":"v","label":"b","to":["a"]}',
        '{"node":"a","in":"v","label":"a","to":["b"]}',
    ])), 'v');
    assert.ok(boxes.get('b').x < boxes.get('a').x, 'b was written first');
});

test('a view with no lane lays out as layout always did', async () => {
    const { parse } = await mod('core/format.js');
    const { layout, arrangeView } = await mod('geometry/layout.js');
    const doc = parse(board('TB', ['{"node":"a","in":"v","to":["b","c"]}', '{"node":"b","in":"v"}', '{"node":"c","in":"v"}']));
    assert.deepEqual(arrangeView(doc, 'v'), { boxes: layout(doc, 'v'), lanes: [] });
});
