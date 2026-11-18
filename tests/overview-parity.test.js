'use strict';
// proves it done, the Pane half (docs/90-agent/plans/2026-11-17-station-react-design.md): one entry fixture
// with every field, and the Pane overview's blocks equal lib/overview-fields.json. The mod cannot read lib/,
// so hooks/pane-status.ts writes the list as OVERVIEW and this test holds the two equal.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const load = () => import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
const FIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'lib', 'overview-fields.json'), 'utf8'));
const NOW = Date.parse('2026-11-17T00:00:00.000Z');
const MIN = 60000;
const entry = {
    task: 'Pane 收掉 Band：資訊搬進總覽',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
    stage: 'build',
    next: '第 10 步 Pane 概覽區塊重排',
    notes: ['Band 的 ⚑N 與撞檔區塊重複，只留撞檔'],
    claims: ['hooks/pane-svg.ts'],
    moves: [['build', NOW - 41 * MIN, 4]],
    leavingAt: NOW - 187 * MIN,
    preanswered: { survey: 1, design: 1, plan: 1 },
    stopped: [{ kind: 'merge', command: 'git merge main' }],
};
const other = { id: 'aaaaaaaa-0000-4000-8000-000000000001', entry: { task: 'TODO 全表盤點', stage: 'design', active: true, claims: ['hooks/pane-svg.ts'], updated: new Date(NOW - 12 * MIN).toISOString() } };
const full = {
    id: '3f2a9c1e-0000-4000-8000-000000000001',
    entry,
    others: [other],
    plan: { name: 'p1', done: [1, 2], tasks: [1, 2, 3].map((n) => ({ n, name: 'task ' + n, user: false })) },
    cols: 41,
    room: 200,
    now: NOW,
    gateAt: NOW - 82000,
    agents: [{ id: 'a1', title: 'task 3', type: 'fankeel:fankeel-implementer', model: 'opus 5.5', effort: 'high', at: NOW - 4 * MIN, end: null, tokens: null, spend: { peak: 90000, usd: 1.62, written: 1000 }, kids: [] }],
    shells: [],
    station: 'http://127.0.0.1:28888/',
    todos: [{ id: 't1', title: 'x', state: 'ready' }],
    pkey: 'F:/ws',
    lang: 'zh',
    version: '0.234.0',
    main: { model: 'opus 5.5', effort: 'medium', spend: { peak: 214000, usd: 2.5, written: 1000 } },
    tab: 'overview',
    limits: { ctx: 21, five: 34, seven: 41 },
    remote: true,
};
const line = (r) => r.segs.map((s) => s.text).join('');
const text = (rows, block) => rows.filter((r) => r.block === block && r.segs.length).map(line);

test('lib/overview-fields.json is the eight overview fields of mockup-F12, in its order', () => {
    assert.deepEqual(FIELDS, { fields: ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot'] });
});

test('the Pane overview blocks equal lib/overview-fields.json, and OVERVIEW is the same list', async () => {
    const m = await load();
    const rows = m.statusRows(full);
    // The TODO block is no overview field (OVERVIEW stays the mirror): the rest equal the fields, it right after the summary.
    const blocks = [...new Set(rows.map((r) => r.block))];
    assert.deepEqual(blocks.filter((b) => b !== 'todo'), FIELDS.fields);
    assert.equal(blocks.indexOf('todo'), blocks.indexOf('summary') + 1);
    assert.deepEqual([...m.OVERVIEW], FIELDS.fields);
});

test('a field with nothing to show is left out, and the ones left keep the order', async () => {
    const m = await load();
    const bare = m.statusRows({ ...full, others: [], gateAt: null, limits: undefined, main: undefined, agents: [] });
    const seen = [...new Set(bare.map((r) => r.block))];
    const fields = seen.filter((b) => b !== 'todo');
    assert.deepEqual(fields, FIELDS.fields.filter((f) => fields.includes(f)));
    assert.deepEqual(seen, ['away', 'task', 'summary', 'todo', 'foot']);
});

test('the overview carries what the band carried but Remote Control: stage, gate seconds, away, ctx/5h/7d, model · effort and the version', async () => {
    const m = await load();
    const rows = m.statusRows(full);
    assert.ok(text(rows, 'gate')[0].includes('82 秒'));
    assert.ok(text(rows, 'away')[0].includes('離開中 187 分'));
    const task = text(rows, 'task').join('\n');
    // design §4: Remote Control is the Desktop ask row's chip (hooks/pane-svg.ts askSvg), not on the main row.
    assert.ok(task.includes('build') && task.includes('opus 5.5 · medium') && !task.includes('遠端'), task);
    assert.deepEqual(text(rows, 'limits').map((t) => t.slice(1, 4)), ['ctx', '5h ', '7d ']);
    assert.ok(text(rows, 'foot').some((t) => t.includes('fankeel v0.234.0')));
});
