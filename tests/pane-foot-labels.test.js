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

test('design §4: the foot is one row, 監控站 and EN, its hits on it, the version at the left; no 模型, 思考 or 遠端', async () => {
    const f = await foot({});
    assert.match(f.source, /^<svg [^>]*height="32"/);
    assert.equal(f.cells, 2);
    for (const w of ['監控站', 'EN', 'v0.240.0']) assert.ok(words(f.source).includes(w), w);
    for (const w of ['模型', 'opus 5.5', '思考', '遠端']) assert.ok(!words(f.source).includes(w), w);
    assert.deepEqual(f.hits.map((h) => [h.key, h.y, h.h]), [['s', 0, 32], ['l', 0, 32]]);
    assert.ok(!f.source.includes('class="lv'));
});

test('no station is an outlined start button with a hit on s, not a dashed slot that says /fankeel', async () => {
    const off = await foot({ station: null });
    assert.deepEqual(off.hits.map((h) => [h.key, h.act.press]), [['s', 'start'], ['l', 'lang']]);
    assert.ok(words(off.source).includes('啟動監控站'));
    assert.ok(!words(off.source).includes('/fankeel'));
    assert.ok(!off.source.includes('stroke-dasharray'));
});

test('at 232px a long model name changes nothing in the foot: EN stays and no width is negative', async () => {
    const f = await foot({ cols: 29, main: { model: 'claude-opus-5-5[1m]', effort: 'xhigh', spend: null } });
    assert.ok(words(f.source).includes('EN'));
    assert.ok(!/width="-/.test(f.source));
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
    assert.deepEqual(rows.filter((r) => r.block === 'todo' && r.segs.length).map((r) => r.segs.map((s) => s.text).join('')), ['▌▾ 全部 TODO 0 條']);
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
