'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const M = 60000;
const entry = { task: 'TODO 全表盤點', stage: 'plan', active: true, route: ['survey', 'design', 'plan'], updated: new Date(NOW).toISOString() };
const base = { id: 'f0a58f35-0000-4000-8000-000000000000', entry, others: [], plan: null, cols: 41, room: 400, now: NOW, station: 'http://127.0.0.1:28888/', version: '0.240.0', main: { model: 'opus 5.5', effort: 'medium', spend: null }, remote: true, pkey: 'F:/ws' };
const words = (source) => [...source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const parts = async (over) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = Object.assign({}, base, over);
    return paneParts(input, statusRows(input), { client: true });
};
const foot = async (over) => (await parts(over)).find((p) => p.id === 'foot');
const node = (i, end, extra) => Object.assign({ id: 'a' + i, title: 'agent ' + i, type: 'fankeel-reader', model: 'sonnet', effort: 'medium', at: NOW - 30 * M, end, tokens: null, kids: [], stalled: false }, extra);

test('the foot is two rows: 模型 思考 遠端 and the version, then 監控站 and EN, its hits on the second row', async () => {
    const f = await foot({});
    assert.match(f.source, /^<svg [^>]*height="64"/);
    assert.equal(f.cells, 4);
    for (const w of ['模型', 'opus 5.5', '思考', '遠端', 'v0.240.0', '監控站', 'EN']) assert.ok(words(f.source).includes(w), w);
    assert.deepEqual(f.hits.map((h) => [h.key, h.y, h.h]), [['s', 32, 32], ['l', 32, 32]]);
    assert.equal(f.source.split('class="lv on"').length - 1, 2);
    assert.ok(f.source.includes('<title>遠端 ✓</title>'));
});

test('not connected is a hollow ring; unknown a dashed one; no station a dashed slot that says /fankeel', async () => {
    assert.match((await foot({ remote: false })).source, /<circle [^>]*r="3" fill="none" stroke="#8a8a8a" stroke-width="1.5"\/>/);
    assert.match((await foot({ remote: null })).source, /stroke-dasharray="1.5 1.5"/);
    const off = await foot({ station: null });
    assert.deepEqual(off.hits.map((h) => h.key), ['l']);
    assert.ok(words(off.source).includes('/fankeel'));
});

test('at 232px a long model name keeps all five effort steps and EN', async () => {
    const f = await foot({ cols: 29, main: { model: 'claude-opus-5-5[1m]', effort: 'xhigh', spend: null } });
    assert.equal(f.source.split('class="lv').length - 1, 5);
    assert.equal(f.source.split('class="lv on"').length - 1, 4);
    assert.ok(words(f.source).includes('EN'));
    assert.ok(!/width="-/.test(f.source));
});

test('at 232px a long model name is cut in its middle before 思考 drops: 模型 and 思考 stay, the name keeps both ends', async () => {
    const long = { model: 'claude-opus-5-5[1m]', effort: 'xhigh', spend: null };
    const w = words((await foot({ cols: 29, main: long })).source);
    assert.ok(w.includes('模型') && w.includes('思考'), w.join(' | '));
    const name = w.find((t) => t.includes('…'));
    assert.ok(name && name.startsWith('cl') && name.endsWith('[1m]'), w.join(' | '));
    // With room the name is whole.
    assert.ok(words((await foot({ cols: 60, main: long })).source).includes('claude-opus-5-5[1m]'));
});

test('the overview draws the Agents and Shell boxes even with no shells, 0 在跑 on the empty one', async () => {
    const cards = (await parts({ tab: 'overview', agents: [node(1, null)], shells: [] })).find((p) => p.id === 'cards');
    assert.deepEqual(cards.hits.map((h) => h.act.tab), ['agents', 'shell']);
    assert.ok(words(cards.source).includes('0 在跑'));
});

test('the overview keeps the TODO block, 0 條 when empty, after the summary; empty it is the grey ring, no arc and no hit', async () => {
    const { statusRows } = await load('pane-status');
    const rows = statusRows(Object.assign({}, base, { tab: 'overview', todos: [], station: null, agents: [node(1, null)] }));
    const at = (b) => rows.findIndex((r) => r.block === b);
    assert.deepEqual(rows.filter((r) => r.block === 'todo' && r.segs.length).map((r) => r.segs.map((s) => s.text).join('')), ['▌▾ 待辦 0 條']);
    assert.ok(at('summary') < at('todo') && at('todo') < at('foot'));
    const todo = (await parts({ tab: 'overview', todos: [], station: null })).find((p) => 'source' in p && p.source.includes('沒有待處理的項目'));
    assert.ok(todo && !todo.source.includes('class="dn-arc"') && todo.hits === undefined);
});

test('the Agents tab draws every agent under three fold heads, each its own press; a folded one hides its agents', async () => {
    const wf = node(99, NOW - M, { title: 'Workflow wf_1', group: true, kids: [node(20, NOW - M), node(21, NOW - M), node(22, NOW - M)] });
    const agents = [node(1, null), node(2, null), ...Array.from({ length: 12 }, (_, i) => node(3 + i, NOW - M)), wf];
    const open = await parts({ tab: 'agents', agents });
    assert.deepEqual(open.filter((p) => /^fold-ag[A-Z]/.test(p.id ?? '')).map((p) => p.id), ['fold-agRun', 'fold-agDone', 'fold-agWf']);
    const drawn = open.filter((p) => /^agents/.test(p.id ?? '') || ('alt' in p && /agent \d/.test(p.alt))).map((p) => p.alt).join('\n');
    for (let i = 1; i <= 14; i++) assert.ok(drawn.includes('agent ' + i), 'agent ' + i);
    for (const i of [20, 21, 22]) assert.ok(drawn.includes('agent ' + i));
    const shut = await parts({ tab: 'agents', agents, folded: { agDone: true } });
    assert.ok(!shut.map((p) => p.alt ?? '').join('\n').includes('agent 7'));
});

test('a Workflow row reads its steps\' total, 共 $1.16 in grey, its steps their own dollars, and the head counts no row twice', async () => {
    const { statusRows } = await load('pane-status');
    const spend = (usd) => ({ spend: { peak: 1000, usd, written: 0 } });
    const steps = [0.30, 0.16, 0.11, 0.29, 0.19, 0.11].map((usd, i) => node(30 + i, NOW - M, spend(usd)));
    const wf = node(98, NOW - M, { title: 'Workflow wf_2', group: true, spend: null, kids: steps });
    const input = Object.assign({}, base, { tab: 'agents', agents: [wf] });
    const rows = statusRows(input).filter((r) => r.block === 'agents' && r.agent);
    assert.ok(rows[0].segs.map((s) => s.text).join('').includes('共 $1.16'));
    assert.equal(rows[0].agent.group, true);
    const svg = (await parts({ tab: 'agents', agents: [wf] })).find((p) => p.id === 'agents').source;
    assert.ok(svg.includes('fill="#8a8a8a" text-anchor="end">共 $1.16</text>'), 'the total is grey');
    for (const v of ['$0.30', '$0.16', '$0.29']) assert.ok(words(svg).includes(v), v);
    assert.ok(statusRows(input).some((r) => r.segs.map((s) => s.text).join('').includes('6 完成')), 'the head counts the six steps, not the Workflow');
});
