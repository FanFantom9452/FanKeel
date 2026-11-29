'use strict';
// pane-31: an index-plus-groups build draws the tasks block as an overall bar, one row a group with its minutes,
// tokens and dollars, and a total row; one group or none still draws the plan's own tasks.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-status.ts')).href);
const loadBar = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-bar.ts')).href);
const ID = 'f0a58f35-ae39-4954-89d6-e0b9129a4082';
const NOW = Date.parse('2026-11-21T12:00:00.000Z');
const MIN = 60000;
const entry = { task: '多組 build', stage: 'build', active: true, route: ['plan', 'build'] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
// The tasks block's rows without the cell each opens with (its rail, or the space under it).
const body = (rows) => rows.filter((r) => r.block === 'tasks' && r.segs.length).map((r) => line({ segs: r.segs.slice(1) }));
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 60, now: NOW }, over));

const GROUPS = [
    { name: '2026-11-21-demo-a-data', label: 'a-data', done: 1, total: 2, at: NOW - 50 * MIN, end: NOW - 9 * MIN, tokens: 1200000, usd: 3.1 },
    { name: '2026-11-21-demo-b-ui', label: 'b-ui', done: 1, total: 1, at: NOW - 20 * MIN, end: NOW - 5 * MIN, tokens: 500, usd: null },
    { name: '2026-11-21-demo-c-docs', label: 'c-docs', done: 0, total: 3, at: null, end: null, tokens: null, usd: null },
];
// What groupTotals(GROUPS, NOW) gives: the first start to the last end is 45 minutes.
const TOTAL = { done: 2, total: 6, ms: 45 * MIN, tokens: 1200500, usd: 3.1 };

test('two groups or more draw the head, the bar, a row a group and the total row', async () => {
    const m = await load();
    const { bar } = await loadBar();
    // 41 columns: 40 inside the rail, less `build ` and ` 2 / 6`, capped at 20 cells.
    const { fill, track } = bar(2, 6, 20);
    assert.deepEqual(body(status(m, { groups: GROUPS, total: TOTAL })), [
        '▾ 計畫步驟 2/6',
        `build ${fill}${track} 2 / 6`,
        '○ a-data 1/2 · 41 分 · 1.2M tok · $3.10',
        '● b-ui 1/1 · 15 分 · 500 tok · $?',
        '○ c-docs 0/3',
        '總計 0h45m · 1.2M tok · $3.10',
    ]);
});

test('a group whose agent still runs is marked running, and English says build and total', async () => {
    const m = await load();
    const running = [Object.assign({}, GROUPS[0], { end: null }), GROUPS[1]];
    const total = { done: 2, total: 3, ms: 50 * MIN, tokens: 1200500, usd: 3.1 };
    const rows = body(status(m, { groups: running, total, lang: 'en' }));
    assert.equal(rows[0], '▾ plan steps 2/3');
    assert.match(rows[1], /^build .* 2 \/ 3$/);
    assert.equal(rows[2], '◉ a-data 1/2 · 50 min · 1.2M tok · $3.10');
    assert.equal(rows[4], 'total 0h50m · 1.2M tok · $3.10');
});

test('folded, the block is its head alone', async () => {
    const m = await load();
    assert.deepEqual(body(status(m, { groups: GROUPS, total: TOTAL, folded: { tasks: true } })), ['▸ 計畫步驟 2/6']);
});

test('one group, or none, draws the plan\'s own tasks as before', async () => {
    const m = await load();
    const plan = { name: 'p', done: [1], tasks: [{ n: 1, name: 'one', user: false }, { n: 2, name: 'two', user: false }] };
    const want = body(status(m, { plan }));
    assert.deepEqual(want, ['▾ 計畫步驟 1/2', '● 1 one', '○ 2 two']);
    assert.deepEqual(body(status(m, { plan, groups: GROUPS.slice(0, 1), total: TOTAL })), want);
    assert.deepEqual(body(status(m, { plan, groups: null, total: null })), want);
});

test('the overview\'s count row reads the groups\' tasks when no plan is claimed', async () => {
    const m = await load();
    const rows = status(m, { groups: GROUPS, total: TOTAL, tab: 'overview' });
    assert.ok(rows.some((r) => r.block === 'summary' && line(r).includes('計畫步驟 2/6')), JSON.stringify(rows.map(line)));
});
