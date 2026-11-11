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
