'use strict';
// pane-32: a build of two or more groups claims no plan, so the 任務 pill read
// input.plan and showed nothing while the tab drew a row a group and a total.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-svg.ts')).href);
const base = { id: 'x', entry: {}, others: [], cols: 41, room: 32, now: 0 };
const group = (name, done, total) => ({ name, label: name, done, total, at: null, end: null, tokens: null, usd: null });
const totalOf = (done, total) => ({ done, total, ms: null, tokens: null, usd: null });
const planOf = (total, done) => ({
    name: 'demo',
    done: Array.from({ length: done }, (_, i) => i + 1),
    tasks: Array.from({ length: total }, (_, i) => ({ n: i + 1, name: 'task ' + (i + 1), user: false })),
});
const GROUPS = [group('a', 2, 3), group('b', 0, 2)];

test('tabCounts: two groups and no plan count the total, done of all', async () => {
    const { tabCounts } = await load();
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null, groups: GROUPS, total: totalOf(2, 5) })), { tasks: '2/5' });
});

test('tabCounts: two groups take the total over a plan the task still claims', async () => {
    const { tabCounts } = await load();
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: planOf(3, 1), groups: GROUPS, total: totalOf(2, 5) })), { tasks: '2/5' });
});

test('tabCounts: one group, or groups with no total or a total of 0, keep to the plan', async () => {
    const { tabCounts } = await load();
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: planOf(4, 2), groups: [group('a', 1, 3)], total: totalOf(1, 3) })), { tasks: '2/4' });
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null, groups: GROUPS, total: null })), {});
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null, groups: GROUPS, total: totalOf(0, 0) })), {});
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: planOf(4, 2), groups: GROUPS, total: null })), { tasks: '2/4' });
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: planOf(4, 2), groups: null, total: null })), { tasks: '2/4' });
});
