'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { perMillion } = require('../lib/prices.js');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-agents.ts')).href);
const line = (rid, model, write, read, out) => JSON.stringify({ type: 'assistant', requestId: rid,
    message: { model, usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: read, output_tokens: out } } });

test('the pane\'s rate table is lib/prices.js\'s', async () => {
    const { RATES } = await load();
    assert.deepEqual(RATES, perMillion);
});

test('peak, dollars and a rewrite mark: five 186–214k writes on sonnet 5.5', async () => {
    const { agentSpend, spendLabel } = await load();
    const text = [214000, 200000, 200000, 200000, 186000].map((w, i) => line('q' + i, 'claude-sonnet-5-5', w, 0, 0)).join('\n');
    const s = agentSpend(text);
    assert.deepEqual(s, { peak: 214000, usd: 2.5, written: 1000000 });
    assert.equal(spendLabel(s), ' · ctx 214k · $2.50 ♻×4.7');
});

test('a context written once carries no mark; an unpriced model no dollars', async () => {
    const { agentSpend, spendLabel } = await load();
    assert.equal(spendLabel(agentSpend(line('a', 'claude-sonnet-5-5', 50000, 0, 0) + '\n' + line('b', 'claude-sonnet-5-5', 1000, 50000, 0))), ' · ctx 51k · $0.13');
    assert.equal(spendLabel(agentSpend(line('a', 'mystery-1', 50000, 0, 0))), ' · ctx 50k');
    assert.equal(agentSpend('{"type":"user"}'), null);
});

test('a request written on several lines counts once, its last line winning', async () => {
    const { agentSpend } = await load();
    const s = agentSpend([line('q', 'claude-sonnet-5-5', 10000, 0, 0), line('q', 'claude-sonnet-5-5', 10000, 0, 0)].join('\n'));
    assert.equal(s.written, 10000);
});

const loadStatus = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-status.ts')).href);
const NOW = Date.parse('2026-10-11T00:00:00.000Z');
const spend = { peak: 214000, usd: 2.5, written: 1000000 };
const statusBase = { id: 'f0a58f35-ae39-4954-89d6-e0b9129a4082', entry: { task: 't', stage: 'build', active: true, route: ['build'] }, others: [], plan: null, cols: 80, room: 80, now: NOW };
const rowText = (r) => r.segs.map((s) => s.text).join('');

test('a task row whose agent has a spend ends with ctx, dollars and the rewrite mark, not the token count', async () => {
    const { statusRows } = await loadStatus();
    const plan = { name: 'p', done: [], tasks: [{ n: 1, name: 'one', user: false, dispatch: 'implementer, sonnet' }] };
    const agents = [{ id: 'a1', title: 'Task 1: one', type: 'fankeel:fankeel-implementer', model: 'sonnet 5.5', effort: 'medium', at: NOW - 7 * 60000, end: null, tokens: 800, spend, kids: [] }];
    const rows = statusRows({ ...statusBase, plan, agents }).filter((r) => r.block === 'tasks' && r.segs.length).map(rowText);
    assert.ok(rows[1].endsWith(' · ctx 214k · $2.50 ♻×4.7'), rows[1]);
    assert.ok(!rows[1].includes('800'), rows[1]);
});

test('an agents-tree node with a spend shows the same label after the minutes, not the token count', async () => {
    const { statusRows } = await loadStatus();
    const root = { id: 'b1', title: 'build agent', type: '', model: 'sonnet 5.5', effort: 'medium', at: NOW - 10 * 60000, end: null, tokens: 800, spend, kids: [] };
    const rows = statusRows({ ...statusBase, agents: [root] }).filter((r) => r.block === 'agents' && r.segs.length).map(rowText);
    assert.ok(rows[1].endsWith(' · 10 分 · ctx 214k · $2.50 ♻×4.7'), rows[1]);
    assert.ok(!rows[1].includes('800'), rows[1]);
});

test('a zero-token <synthetic> line leaves the dollars on; a priced-out model with tokens still hides them', async () => {
    const { agentSpend, spendLabel } = await load();
    const synthetic = JSON.stringify({ type: 'assistant', message: { model: '<synthetic>',
        usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, cache_creation: { ephemeral_1h_input_tokens: 0, ephemeral_5m_input_tokens: 0 } } } });
    const s = agentSpend([line('a', 'claude-sonnet-5-5', 50000, 0, 0), synthetic].join('\n'), true);
    assert.equal(spendLabel(s), ' · ctx 50k · $0.13');
    assert.equal(agentSpend(synthetic), null);
    assert.equal(spendLabel(agentSpend([line('a', 'claude-sonnet-5-5', 50000, 0, 0), line('b', 'mystery-1', 1000, 0, 0)].join('\n'))), ' · ctx 50k');
});
