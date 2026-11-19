'use strict';
// spend-7: the main session's own row on the Pane — its model, its effort and
// what its transcript spent, in the label an agent row ends with.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (f) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', f)).href);
const line = (rid, write, extra) => JSON.stringify(Object.assign({ type: 'assistant', requestId: rid,
    message: { model: 'claude-opus-5-5', usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: 0, output_tokens: 0 } } }, extra || {}));
const NOW = Date.parse('2026-11-14T00:00:00.000Z');
const base = { id: 'f0a58f35-ae39-4954-89d6-e0b9129a4082', entry: { task: 't', stage: 'build', active: true, route: ['build'] }, others: [], plan: null, cols: 80, room: 80, now: NOW };
const text = (r) => r.segs.map((s) => s.text).join('');

test('agentSpend with main set leaves an agent\'s sidechain lines out; without it, as before', async () => {
    const { agentSpend } = await load('pane-agents.ts');
    const t = [line('a', 100000), line('b', 400000, { isSidechain: true })].join('\n');
    assert.deepEqual(agentSpend(t, true), { peak: 100000, usd: 0.5, written: 100000 });
    assert.equal(agentSpend(t).peak, 400000);
});

test('the task block ends with the main row: model, effort and the agent row\'s spend label', async () => {
    const { statusRows } = await load('pane-status.ts');
    const spend = { peak: 214000, usd: 2.5, written: 1000000 };
    const rows = statusRows({ ...base, main: { model: 'opus 5.5', effort: 'medium', spend } }).filter((r) => r.block === 'task' && r.segs.length).map(text);
    assert.ok(rows[rows.length - 1].endsWith('主對話 · opus 5.5 · medium · ctx 214k · $2.50 ♻×4.7'), rows.join('\n'));
});

test('no main, or one with neither a model nor a spend, draws no main row; a model alone draws it bare', async () => {
    const { statusRows } = await load('pane-status.ts');
    for (const main of [undefined, { model: null, effort: 'medium', spend: null }]) {
        const rows = statusRows({ ...base, main }).map(text);
        assert.ok(!rows.some((r) => r.includes('主對話 ·')), rows.join('\n'));
    }
    const bare = statusRows({ ...base, main: { model: 'fable 5.2', effort: null, spend: null } }).map(text);
    assert.ok(bare.some((r) => r.endsWith('主對話 · fable 5.2')), bare.join('\n'));
});

test('pane-29: on Claude Desktop the task block has no main row; the terminal keeps it, and the overview spend row still counts the main session', async () => {
    const { statusRows } = await load('pane-status.ts');
    const spend = { peak: 214000, usd: 2.5, written: 1000000 };
    const main = { model: 'opus 5.5', effort: 'medium', spend };
    for (const tab of [undefined, 'overview', 'agents']) {
        const rows = statusRows({ ...base, main, tab, desktop: true }).filter((r) => r.block === 'task').map(text);
        assert.ok(!rows.some((r) => r.includes('主對話 ·')), String(tab) + '\n' + rows.join('\n'));
    }
    const cli = statusRows({ ...base, main }).filter((r) => r.block === 'task').map(text);
    assert.ok(cli.some((r) => r.includes('主對話 · opus 5.5 · medium')), cli.join('\n'));
    const cliFalse = statusRows({ ...base, main, desktop: false }).filter((r) => r.block === 'task').map(text);
    assert.ok(cliFalse.some((r) => r.includes('主對話 · opus 5.5 · medium')), cliFalse.join('\n'));
    const spendRows = statusRows({ ...base, main, tab: 'overview', desktop: true }).filter((r) => r.block === 'spend').map(text);
    assert.ok(spendRows.some((r) => r.includes('主對話 $2.50')), spendRows.join('\n'));
});

test('hooks/pane.ts reads the main transcript with the sidechain left out and hands the Pane its main row, and says when the surface is Desktop', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'pane.ts'), 'utf8');
    assert.match(src, /const text = String\(await \$\.fs\.read\(file\)\)\r?\n\s*const value: Main = \{ spend: agentSpend\(text, true\), calls: mainCalls\(text\) \}/);
    assert.match(src, /main: \{ model: seen\.model, effort: seen\.effort, spend: seen\.main \?\? null \}/);
    assert.match(src, /const MAIN_POLL_MS = 3000/);
    assert.match(src, /desktop: e\.surface === 'desktop',/);
});
