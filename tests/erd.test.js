'use strict';
// lib/erd.js（docs/90-agent/plans/2026-11-12-todo-batch-design.md §5 第四個 bullet 與測試 bullet 的 80 表一項）：
// parseSnapshot 的 tables 一次畫一個 schema，被改的表高亮，外鍵從欄位連到它參照的欄位；
// 80 表在 A* maxExpand 內排得出來，排不出時整張退成無連線的格線並標示。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { schemasOf, renderErd } = require('../lib/erd.js');

const SHOP = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'erd', 'shop.json'), 'utf8'));
const LIMIT_MS = 4000;
const count = (svg, type) => (svg.match(new RegExp('data-type="' + type + '"', 'g')) || []).length;
const boxOf = (svg, id) => {
    const m = new RegExp('data-id="' + id + '" data-type="node"><rect class="cr-shape cr-table" x="(-?[\\d.]+)" y="(-?[\\d.]+)" width="([\\d.]+)"').exec(svg);
    return { x: Number(m[1]), y: Number(m[2]), w: Number(m[3]) };
};
const firstPoint = (svg, id) => {
    const m = new RegExp('data-id="' + id.replace(/[.]/g, '\\.') + '" data-type="edge"><path class="cr-edge" d="M (-?[\\d.]+) (-?[\\d.]+)').exec(svg);
    return [Number(m[1]), Number(m[2])];
};
const lastPoint = (svg, id) => {
    const m = new RegExp('data-id="' + id.replace(/[.]/g, '\\.') + '" data-type="edge"><path class="cr-edge" d="([^"]+)"').exec(svg);
    return m[1].trim().split(/\s+/).slice(-2).map(Number);
};

// 8 群、每群一張 hub 與 9 張各以 c<k>_hub_id 參照它的表：80 表、72 條外鍵
function eighty() {
    const tables = {};
    const add = (table, cols) => {
        tables['app.' + table] = { schema: 'app', table, columns: Object.fromEntries(cols.map((c) => [c, { type: c === 'id' || c.endsWith('_id') ? 'bigint' : 'text', nullable: c !== 'id', default: null }])) };
    };
    for (let k = 0; k < 8; k++) {
        add('c' + k + '_hub', ['id', 'name', 'created_at']);
        for (let j = 1; j <= 9; j++) add('c' + k + '_t' + j, ['id', 'c' + k + '_hub_id', 'note', 'updated_at']);
    }
    return tables;
}

test('schemasOf lists each schema once, sorted', () => {
    assert.deepEqual(schemasOf(SHOP), ['billing', 'public']);
    assert.deepEqual(schemasOf({}), []);
});

test('renderErd draws one schema: its tables, the foreign keys read off *_id columns, the changed table highlighted', async () => {
    const r = await renderErd(SHOP, { schema: 'public', highlight: ['public.orders'] });
    assert.deepEqual([r.schema, r.schemas, r.tables, r.fallback], ['public', ['billing', 'public'], 4, false]);
    assert.match(r.svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.equal(count(r.svg, 'node'), 4);
    assert.equal(count(r.svg, 'edge'), 3);
    for (const id of ['fk:orders.user_id', 'fk:order_items.order_id', 'fk:order_items.product_id']) assert.ok(r.svg.includes('data-id="' + id + '"'), id);
    assert.doesNotMatch(r.svg, /invoices/, 'another schema is not drawn');
    assert.match(r.svg, /data-id="orders" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke="#015f98" stroke-width="2"/);
    assert.doesNotMatch(r.svg, /data-id="users" data-type="node"><rect class="cr-shape cr-table"[^>]*stroke="#015f98"/);
    const orders = boxOf(r.svg, 'orders');
    assert.deepEqual([orders.x, orders.y], [0, 0], 'the changed table comes first in the grid');
    assert.equal(firstPoint(r.svg, 'fk:orders.user_id')[1], orders.y + 32 + 22 + 11, 'the edge leaves the user_id row');
    for (const [id, to] of [['fk:orders.user_id', 'users'], ['fk:order_items.order_id', 'orders'], ['fk:order_items.product_id', 'products']]) {
        const box = boxOf(r.svg, to);
        const [x, y] = lastPoint(r.svg, id);
        assert.ok(x === box.x || x === Math.round((box.x + box.w) * 100) / 100, id + ' ends on the ' + to + ' box edge, x ' + x);
        assert.equal(y, box.y + 32 + 22 * 0 + 11, id + ' ends on the ' + to + '.id row');
    }
});

test('renderErd falls back to the first schema, and to nothing on an empty snapshot', async () => {
    const r = await renderErd(SHOP, { schema: 'nope', highlight: [] });
    assert.deepEqual([r.schema, r.tables, count(r.svg, 'edge')], ['billing', 1, 0]);
    assert.deepEqual(await renderErd({}, { schema: 'public', highlight: [] }), { svg: '', schema: '', schemas: [], fallback: false, tables: 0 });
});

// H 組把 svg 原樣插進 gate 頁，所以表名與欄名裡的 < & " 必須在這裡就跳脫
test('a table and a column named with < & " come out escaped in the svg', async () => {
    const odd = { 'odd.a<b&"c': { schema: 'odd', table: 'a<b&"c', columns: {
        id: { type: 'bigint', nullable: false, default: null },
        'x<y&"z': { type: 'text', nullable: true, default: null } } } };
    const r = await renderErd(odd, { schema: 'odd', highlight: ['odd.a<b&"c'] });
    assert.equal(r.tables, 1);
    assert.ok(r.svg.includes('data-id="a&lt;b&amp;&quot;c" data-type="node"'), 'table id escaped');
    assert.ok(r.svg.includes('>a&lt;b&amp;&quot;c</text>'), 'table title escaped');
    assert.ok(r.svg.includes('data-col="x&lt;y&amp;&quot;z"'), 'column attribute escaped');
    assert.ok(r.svg.includes('>x&lt;y&amp;&quot;z</text>'), 'column text escaped');
    for (const raw of ['a<b', 'x<y', 'b&"', 'y&"']) assert.ok(!r.svg.includes(raw), 'raw ' + raw + ' left in the svg');
});

test('when an edge cannot be routed the whole schema is drawn as a grid with no edges, and says so', async () => {
    const r = await renderErd(SHOP, { schema: 'public', highlight: [], maxExpand: 1 });
    assert.equal(r.fallback, true);
    assert.equal(count(r.svg, 'node'), 4);
    assert.equal(count(r.svg, 'edge'), 0);
    assert.equal((r.svg.match(/data-block="erd-fallback"/g) || []).length, 1);
    assert.match(r.svg, /<\/text>\n<\/svg>\n$/);
    // 說明整行要在 viewBox 裡：以每字 12px（font-size 12 的全形字寬）估
    const [vx, , vw] = /viewBox="([^"]+)"/.exec(r.svg)[1].split(' ').map(Number);
    const note = /<text data-block="erd-fallback" x="(-?[\d.]+)"[^>]*>([^<]*)<\/text>/.exec(r.svg);
    const end = Number(note[1]) + note[2].length * 12;
    assert.ok(end <= vx + vw, 'the note ends at ' + end + ', past the viewBox right edge ' + (vx + vw));
});

test('an 80-table schema routes every foreign key within maxExpand, inside ' + LIMIT_MS + ' ms', async () => {
    const t0 = performance.now();
    const r = await renderErd(eighty(), { schema: 'app', highlight: ['app.c3_t4'] });
    const ms = performance.now() - t0;
    assert.ok(ms < LIMIT_MS, 'took ' + Math.round(ms) + ' ms');
    assert.equal(r.tables, 80);
    assert.equal(r.fallback, false);
    assert.equal(count(r.svg, 'node'), 80);
    assert.equal(count(r.svg, 'edge'), 72);
});
