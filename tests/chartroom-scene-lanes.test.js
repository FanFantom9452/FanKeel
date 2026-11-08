'use strict';
// design 2026-11-08 §4, §5, §6: lanes draw as bands under everything with their
// heads over everything, a fork is a bar with no text, the "›" badge is a
// control, and an edge with no "arrow" still ends in one.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const mod = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
const board = (dir, rows) => ['{"chartroom":1,"root":"v"}', `{"view":"v","dir":"${dir}"}`, ...rows].join('\n') + '\n';
const LANED = board('TB', [
    '{"node":"a1","in":"v","label":"A one","lane":"A","to":["b1"]}',
    '{"node":"b1","in":"v","label":"B one","lane":"B","to":["a2"]}',
    '{"node":"a2","in":"v","label":"A two","lane":"A"}',
]);

async function draw(text, view = 'v') {
    const { parse } = await mod('core/format.js');
    const { scene } = await mod('geometry/scene.js');
    const { toSVG } = await mod('geometry/svg.js');
    const sc = scene(parse(text), view);
    return { sc, svg: toSVG(sc) };
}

test('lanes are items before everything, inside the bounds, and carry no data-id', async () => {
    const { sc, svg } = await draw(LANED);
    const lanes = sc.items.filter((it) => it.type === 'lane');
    assert.deepEqual(lanes.map((l) => [l.id, l.name, l.index, l.axis]), [['lane:A', 'A', 0, 'y'], ['lane:B', 'B', 1, 'y']]);
    assert.equal(sc.items[0].type, 'lane');
    const b = sc.bounds;
    for (const l of lanes) assert.ok(l.x >= b.x && l.y >= b.y && l.x + l.w <= b.x + b.w + 0.01 && l.y + l.h <= b.y + b.h + 0.01, l.id);
    assert.match(svg, /<g class="cr-lanes"><g data-lane="A" data-type="lane"><rect class="cr-lane" /);
    assert.equal((svg.match(/data-id="/g) || []).length, 3 + 2, 'three nodes and two edges');
});

test('lane heads come last, at the band edge, with what the station needs to stick them', async () => {
    const { sc, svg } = await draw(LANED);
    const A = sc.items.find((it) => it.id === 'lane:A');
    const head = new RegExp('<g class="cr-lane-head" data-lane-head="A" data-stick="y" data-at="' + (Math.round(A.y * 100) / 100) + '" data-max="' + (Math.round((A.h - A.head) * 100) / 100) + '"><rect x="' + (Math.round(A.x * 100) / 100) + '" y="' + (Math.round(A.y * 100) / 100) + '"');
    assert.match(svg, head);
    assert.ok(svg.indexOf('<g class="cr-lane-heads">') > svg.lastIndexOf('data-type="node"'), 'the heads are drawn over the nodes');
    const lr = await draw(LANED.replace('"dir":"TB"', '"dir":"LR"'));
    assert.match(lr.svg, /data-lane-head="A" data-stick="x" /);
    assert.match(lr.svg, /class="cr-lane-label"[^>]*transform="rotate\(-90 /);
});

test('a fork is a bar with no text', async () => {
    const { svg } = await draw(board('TB', ['{"node":"s","in":"v","to":["f"]}', '{"node":"f","in":"v","shape":"fork","to":["a","b"]}', '{"node":"a","in":"v"}', '{"node":"b","in":"v"}']));
    const g = /<g data-id="f" data-type="node" data-shape="fork">(.*?)<\/g>/.exec(svg);
    assert.ok(g, 'the fork group is marked');
    assert.match(g[1], /class="cr-shape cr-fork"/);
    assert.doesNotMatch(g[1], /<text/);
});

test('the "›" badge names the view it opens and takes the focus', async () => {
    const { svg } = await draw('{"chartroom":1,"root":"v"}\n{"view":"v"}\n{"view":"sub","title":"Sub view"}\n{"node":"a","in":"v","label":"A","detail":"sub"}\n{"node":"b","in":"sub","label":"B"}\n');
    assert.match(svg, /<g class="cr-badge" data-badge="a" data-view="sub" tabindex="0" role="button" aria-label="Sub view ›" transform="translate\([^)]*\)"><ellipse class="cr-badge-hit" cx="0" cy="0" rx="16" ry="16" fill="transparent"\/>/);
});

test('an edge with no "arrow" ends in an arrow', async () => {
    const { sc, svg } = await draw(board('LR', ['{"node":"a","in":"v","to":["b"]}', '{"node":"b","in":"v"}']));
    assert.equal(sc.items.find((it) => it.type === 'edge').arrow, 'end');
    assert.match(svg, /class="cr-arrow"/);
});
