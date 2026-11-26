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

test('TB: lines to a node below leave the bottom at even points and enter the top', async () => {
    const { parse } = await mod('core/format.js');
    const { scene } = await mod('geometry/scene.js');
    const sc = scene(parse(FIXTURE), 'o');
    const src = sc.boxes.get('gE1');
    const edges = sc.items.filter((i) => i.type === 'edge')
        .sort((a, b) => sc.boxes.get(a.to).x - sc.boxes.get(b.to).x);
    assert.deepEqual(edges.map((e) => e.to), ['gE2', 'gG']);
    edges.forEach((e, i) => {
        const first = e.points[0];
        const last = e.points[e.points.length - 1];
        const to = sc.boxes.get(e.to);
        assert.equal(first[1], src.y + src.h, e.id + ' leaves the bottom');
        assert.ok(Math.abs(first[0] - (src.x + (src.w * (i + 1)) / 3)) < 0.01, e.id + ' leaves at ' + (i + 1) + '/3');
        assert.equal(last[1], to.y, e.id + ' enters the top');
        assert.ok(last[0] > to.x && last[0] < to.x + to.w, e.id + ' enters inside the top edge');
    });
});

test('TB: a line back up or along a row keeps the side ports; a line down takes bottom and top', async () => {
    const { routeEdge } = await mod('geometry/route.js');
    const low = { x: 0, y: 200, w: 100, h: 40 };
    const highRight = { x: 400, y: 0, w: 100, h: 40 };
    const up = routeEdge(low, highRight, [], { tb: true });
    assert.deepEqual(up, routeEdge(low, highRight, []));
    assert.deepEqual(up[0], [100, 220]);
    const top = { x: 0, y: 0, w: 100, h: 40 };
    const lowRight = { x: 400, y: 200, w: 100, h: 40 };
    const down = routeEdge(top, lowRight, [], { tb: true });
    assert.deepEqual(down[0], [50, 40]);
    assert.deepEqual(down[down.length - 1], [450, 200]);
    assert.deepEqual(routeEdge(top, lowRight, [])[0], [100, 20], 'without tb it leaves the right side as before');
    const beside = { x: 300, y: 0, w: 100, h: 40 };
    assert.deepEqual(routeEdge(top, beside, [], { tb: true })[0], [100, 20], 'same row: right side');
});

// one source above three targets: left, centre and right of it, all wholly below
const below = (dir) => {
    const boxes = new Map([
        ['s', { x: 400, y: 0, w: 120, h: 40 }],
        ['l', { x: 0, y: 200, w: 100, h: 40 }],
        ['c', { x: 410, y: 200, w: 100, h: 40 }],
        ['r', { x: 800, y: 200, w: 100, h: 40 }],
    ]);
    if (dir) boxes.dir = dir;
    return { boxes, edges: ['l', 'c', 'r'].map((to) => ({ id: 's-' + to, from: 's', to })) };
};

test('TB: lines down to targets left, centre and right all stay on the bottom at 1/4, 2/4, 3/4', async () => {
    const { assignPorts } = await mod('geometry/route.js');
    const { boxes, edges } = below();
    const spread = assignPorts(boxes, edges, 12, true);
    const s = boxes.get('s');
    edges.forEach((e, i) => {
        const p = spread.get(e.id);
        assert.equal(p?.dir0, 1, e.id + ' leaves downward');
        assert.deepEqual(p.p0, [s.x + (s.w * (i + 1)) / 4, s.y + s.h], e.id + ' at ' + (i + 1) + '/4 of the bottom');
    });
});

test('assignPorts and routeAll take TB from boxes.dir when no tb is given', async () => {
    const { assignPorts, routeAll } = await mod('geometry/route.js');
    const tb = below('TB');
    const lr = below('LR');
    const s = tb.boxes.get('s');
    assert.equal(assignPorts(tb.boxes, tb.edges).size, 3, 'TB: all three share the bottom');
    assert.equal(assignPorts(lr.boxes, lr.edges).size, 0, 'LR: each line alone on its side');
    const tbRoutes = routeAll(tb.boxes, tb.edges);
    for (const e of tb.edges) assert.equal(tbRoutes.get(e.id)[0][1], s.y + s.h, e.id + ' leaves the bottom in TB');
    assert.deepEqual(routeAll(lr.boxes, lr.edges).get('s-l')[0], [s.x, s.y + s.h / 2], 'LR: s-l leaves the left side');
});
