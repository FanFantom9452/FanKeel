'use strict';
// board 的 table 形狀（docs/90-agent/plans/2026-11-12-todo-batch-design.md §5 第四個 bullet）：
// 標題列加欄位列。列的高與位置只在 lib/chartroom/geometry/measure.js 定一次（tableRowY），
// 畫列的 shapes.js 與把邊接到列上的 scene.js 都讀它。
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const cr = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', f)).href);
const COLS = [{ name: 'id', type: 'bigint' }, { name: 'user_id', type: 'bigint' }, { name: 'total', type: 'numeric(12,2)' }];

test('fields: table is a shape before fork; columns is a node field; fromCol and toCol are edge fields', async () => {
    const { SHAPES, FIELDS, checkValue } = await cr('core/fields.js');
    assert.ok(SHAPES.includes('table'));
    assert.equal(SHAPES[SHAPES.length - 1], 'fork', 'tests/chartroom-format-order.test.js:58 still holds');
    assert.equal(FIELDS.node.columns, 'columns');
    assert.deepEqual([FIELDS.edge.fromCol, FIELDS.edge.toCol], ['string', 'string']);
    assert.equal(checkValue('columns', COLS), true);
    assert.equal(checkValue('columns', []), true);
    for (const bad of [[{ name: '', type: 'x' }], [{ name: 'a' }], [{ name: 'a', type: 1 }], ['id'], [null], 'id']) {
        assert.equal(checkValue('columns', bad), false, JSON.stringify(bad));
    }
});

test('validateDoc reports a malformed columns list as bad-field', async () => {
    const { parse } = await cr('core/format.js');
    const { validateDoc } = await cr('core/validate.js');
    const doc = parse('{"chartroom":1,"root":"v"}\n{"view":"v"}\n{"node":"t","in":"v","shape":"table","columns":[{"name":"id"}]}\n');
    assert.deepEqual(validateDoc(doc).map((p) => [p.id, p.code]), [['t', 'bad-field']]);
});

test('nodeSize: a table is a title row of 32, 22 per column and a foot of 6, at least 160 wide', async () => {
    const { nodeSize, tableRowY, TABLE_HEAD } = await cr('geometry/measure.js');
    assert.equal(TABLE_HEAD, 32);
    const s = nodeSize({ kind: 'node', id: 'orders', label: 'orders', shape: 'table', columns: COLS });
    assert.equal(s.h, 32 + 3 * 22 + 6);
    assert.ok(s.w >= 160);
    assert.equal(nodeSize({ kind: 'node', id: 'x', shape: 'table' }).h, 38, 'no columns: the title row and the foot');
    assert.deepEqual(nodeSize({ kind: 'node', id: 'x', shape: 'table', columns: COLS, w: 300, h: 50 }), { w: 300, h: 50 });
    assert.equal(tableRowY({ x: 0, y: 100, w: 200, h: 104 }, 1), 100 + 32 + 22 + 11);
});

test('nodeElements draws a table: one frame, a rule under the title, one group per column', async () => {
    const { nodeElements, DEFAULT_THEME } = await cr('geometry/shapes.js');
    const item = { type: 'node', id: 'orders', shape: 'table', x: 0, y: 0, w: 220, h: 104, label: 'orders', columns: COLS };
    const els = nodeElements(item);
    assert.equal(els[0].attrs.class, 'cr-shape cr-table');
    assert.equal(els[0].attrs.stroke, DEFAULT_THEME.nodeStroke);
    assert.equal(els[1].attrs.class, 'cr-table-rule');
    assert.equal(els[2].text, 'orders');
    const cols = els.filter((e) => e.attrs.class === 'cr-col');
    assert.deepEqual(cols.map((g) => g.attrs['data-col']), ['id', 'user_id', 'total']);
    assert.deepEqual(cols[2].children.map((c) => c.text), ['total', 'numeric(12,2)']);
    assert.equal(cols[2].children[1].attrs['text-anchor'], 'end');
    assert.equal(cols[1].children[0].attrs.y, 69.2, 'row 1 centre 65 plus 0.35 of the 12px text');
    const hot = nodeElements({ ...item, stroke: '#015f98', strokeWidth: 2 });
    assert.deepEqual([hot[0].attrs.stroke, hot[0].attrs['stroke-width']], ['#015f98', 2]);
});
