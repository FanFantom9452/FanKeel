'use strict';

// A board reads in any of four directions. Chartroom's layout knows LR and TB
// (lib/chartroom/geometry/layout.js:101), which does not change; RL and BT are
// those two laid out and mirrored (lib/diagram/flip.js).

const test = require('node:test');
const assert = require('node:assert/strict');
const flip = require('../lib/diagram/flip.js');
const { renderBoard, checkBoard } = require('../lib/board.js');

const board = (view, extra) => [
    '{"chartroom":1,"title":"t","root":"v"}',
    JSON.stringify(Object.assign({ view: 'v', title: 'v' }, view)),
    '{"node":"a","in":"v","label":"A"}',
    '{"node":"b","in":"v","label":"B"}',
    '{"node":"c","in":"v","label":"C"}',
    '{"edge":"e1","in":"v","from":"a","to":"b","label":"go","arrow":"end"}',
    '{"edge":"e2","in":"v","from":"b","to":"c","arrow":"end"}',
].concat(extra || []).join('\n') + '\n';

// The rect of each node in the drawing: { x, y, w, h }.
function rects(svg) {
    const out = {};
    for (const m of svg.matchAll(/data-id="(\w+)" data-type="node"><rect class="cr-shape"[^>]*? x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)) {
        out[m[1]] = { x: Number(m[2]), y: Number(m[3]), w: Number(m[4]), h: Number(m[5]) };
    }
    return out;
}

test('directionOf reads dir with flip, and the hand-written RL and BT', () => {
    assert.equal(flip.directionOf({}), 'LR');
    assert.equal(flip.directionOf({ dir: 'TB' }), 'TB');
    assert.equal(flip.directionOf({ dir: 'LR', flip: true }), 'RL');
    assert.equal(flip.directionOf({ dir: 'TB', flip: true }), 'BT');
    assert.equal(flip.directionOf({ dir: 'RL' }), 'RL');
    assert.equal(flip.directionOf({ dir: 'BT' }), 'BT');
    assert.deepEqual(flip.fieldsFor('BT'), { dir: 'TB', flip: true });
    assert.deepEqual(flip.fieldsFor('LR'), { dir: 'LR', flip: false });
    assert.equal(flip.fieldsFor('up'), null);
});

test('LR runs left to right and RL right to left, on the same row', async () => {
    const lr = rects(await renderBoard(board({ dir: 'LR' })));
    const rl = rects(await renderBoard(board({ dir: 'LR', flip: true })));
    assert.ok(lr.a.x < lr.b.x && lr.b.x < lr.c.x, JSON.stringify(lr));
    assert.ok(rl.a.x > rl.b.x && rl.b.x > rl.c.x, JSON.stringify(rl));
    assert.equal(rl.a.y, rl.c.y);
});

test('TB runs top to bottom and BT bottom to top', async () => {
    const tb = rects(await renderBoard(board({ dir: 'TB' })));
    const bt = rects(await renderBoard(board({ dir: 'BT' })));
    assert.ok(tb.a.y < tb.b.y && tb.b.y < tb.c.y, JSON.stringify(tb));
    assert.ok(bt.a.y > bt.b.y && bt.b.y > bt.c.y, JSON.stringify(bt));
});

test('a reversed board checks clean: RL is no bad field and flip no unknown key', async () => {
    for (const view of [{ dir: 'RL' }, { dir: 'BT' }, { dir: 'TB', flip: true }]) {
        const r = await checkBoard(board(view));
        assert.deepEqual(r.problems.filter((p) => p.code === 'bad-field' || p.code === 'unknown-key'), [], JSON.stringify(view));
        assert.equal(r.ok, true);
    }
});

test('a node placed by hand in an RL view lands where it was put', async () => {
    // The editor writes the drawing's own x; a node at x 500 must draw at 500.
    const placed = '{"node":"p","in":"v","label":"P","x":500,"y":200,"w":160,"h":64}';
    const r = rects(await renderBoard(board({ dir: 'LR', flip: true }, [placed])));
    assert.deepEqual(r.p, { x: 500, y: 200, w: 160, h: 64 });
});

test('the edge label and arrow move with the mirror', async () => {
    const svg = await renderBoard(board({ dir: 'LR', flip: true }));
    const r = rects(svg);
    const label = /data-id="e1"[\s\S]*?<text[^>]*x="([-\d.]+)"/.exec(svg);
    assert.ok(label, 'e1 has a label');
    const x = Number(label[1]);
    assert.ok(x < r.a.x && x > r.b.x + r.b.w - 1, 'label sits between b and a: ' + x);
});
