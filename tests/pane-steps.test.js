'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-steps.ts')).href);
const call = (tool, input) => ({ role: 'assistant', text: '', toolUses: [{ tool_use_id: 't', tool, input }] });
const items = (...s) => s.map((x, i) => ({ content: 'step ' + (i + 1), status: x }));
const statuses = (r) => r.map((s) => s.status);

test('items replace the whole list', async () => {
    const { stepsOf } = await load();
    const r = stepsOf([call('update_plan', { items: items('pending', 'pending') }), call('update_plan', { items: items('completed') })]);
    assert.deepEqual(r, [{ content: 'step 1', status: 'completed' }]);
});

test('advance completes the in_progress item and starts the next pending', async () => {
    const { stepsOf } = await load();
    const r = stepsOf([call('update_plan', { items: items('in_progress', 'pending', 'pending') }), call('update_plan', { advance: true })]);
    assert.deepEqual(statuses(r), ['completed', 'in_progress', 'pending']);
});

test('done marks 1-based items completed', async () => {
    const { stepsOf } = await load();
    const r = stepsOf([call('update_plan', { items: items('pending', 'pending', 'pending') }), call('update_plan', { done: [1, 3] })]);
    assert.deepEqual(statuses(r), ['completed', 'pending', 'completed']);
});

test('start marks a 1-based item in_progress', async () => {
    const { stepsOf } = await load();
    const r = stepsOf([call('update_plan', { items: items('pending', 'pending') }), call('update_plan', { start: 2 })]);
    assert.deepEqual(statuses(r), ['pending', 'in_progress']);
});

test('an out-of-range done or start index changes nothing', async () => {
    const { stepsOf } = await load();
    const r = stepsOf([call('update_plan', { items: items('pending', 'pending') }), call('update_plan', { done: [0, 3, -1], start: 9 })]);
    assert.deepEqual(statuses(r), ['pending', 'pending']);
});

test('an mcp-prefixed update_plan matches', async () => {
    const { stepsOf } = await load();
    assert.equal(stepsOf([call('mcp__fankeel__update_plan', { items: items('pending') })]).length, 1);
});

test('a name merely containing update_plan does not match', async () => {
    const { stepsOf } = await load();
    assert.equal(stepsOf([call('my_update_plan_x', { items: items('pending') })]), null);
});

test('TodoWrite todos replace the list', async () => {
    const { stepsOf } = await load();
    const r = stepsOf([call('TodoWrite', { todos: [{ content: 'a', status: 'in_progress' }, { content: 5, status: 'x' }, { content: 'b', status: 'weird' }] })]);
    assert.deepEqual(r, [{ content: 'a', status: 'in_progress' }, { content: 'b', status: 'pending' }]);
});

test('empty or garbage messages give null', async () => {
    const { stepsOf } = await load();
    assert.equal(stepsOf(null), null);
    assert.equal(stepsOf('x'), null);
    assert.equal(stepsOf([]), null);
    assert.equal(stepsOf([null, { toolUses: 3 }, call('update_plan', { items: [] })]), null);
});

test('stepsDone counts completed over total', async () => {
    const { stepsDone } = await load();
    assert.deepEqual(stepsDone(items('completed', 'pending', 'completed')), { done: 2, total: 3 });
});
