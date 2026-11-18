'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const entry = { task: 'TODO 全表盤點', stage: 'plan', active: true, route: ['survey', 'design', 'plan'], updated: new Date(NOW).toISOString() };
const todos = (r, d, b, w) => [['ready', r], ['decision', d], ['blocked', b], ['watch', w]]
    .flatMap(([state, n]) => Array.from({ length: n }, (_, i) => ({ id: state + i, title: state + ' ' + i, state })));
// No tab: the rows as the terminal makes them, drawn by a Client (Task 3 puts the block on the overview).
const base = { id: 'f0a58f35-0000-4000-8000-000000000000', entry, others: [], plan: null, cols: 41, room: 400, now: NOW, pkey: 'F:/ws' };
const arcs = (src) => [...src.matchAll(/class="dn-arc" stroke-dasharray="([\d.]+) /g)].map((m) => Number(m[1]));
const cat = (usd) => ({ usd, share: null, reports: 0 });

const drawnParts = async (over) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { ...base, ...over };
    return paneParts(input, statusRows(input), { client: true });
};

test('station off: the TODO block is a drawing, four arcs and 56 條, no hits', async () => {
    const parts = await drawnParts({ station: null, todos: todos(8, 10, 7, 31) });
    const todo = parts.find((p) => 'source' in p && p.source.includes('TODO 56 條'));
    assert.ok(todo, 'a todo drawing');
    assert.equal(arcs(todo.source).length, 4);
    assert.ok(todo.source.includes('開監控站後'));
    assert.equal(todo.hits, undefined);
});

test('station up: each state with entries is a station press on its group, and its first cell hits it', async () => {
    const { hitAt } = await load('pane-svg');
    const parts = await drawnParts({ station: 'http://127.0.0.1:28888/', todos: todos(8, 10, 0, 31) });
    const todo = parts.find((p) => p.id === 'todo');
    assert.deepEqual(todo.hits.map((h) => h.act.to), ['#/p/F%3A%2Fws/todo/state%3Aready', '#/p/F%3A%2Fws/todo/state%3Adecision', '#/p/F%3A%2Fws/todo/state%3Awatch']);
    assert.equal(arcs(todo.source).length, 3);
    for (const h of todo.hits) assert.equal(hitAt(todo.hits, 13, Math.ceil(h.y / 16)), h);
});

test('spendSvg: three categories, three arcs whose lengths go as their dollars', async () => {
    const { spendSvg } = await load('pane-svg');
    const s = spendSvg({ main: cat(6), foreground: null, background: cat(3), workflow: cat(1), total: 10 }, 41, 'zh');
    const ls = arcs(s.source);
    assert.equal(ls.length, 3);
    assert.ok(Math.abs(ls[0] / ls[1] - 2) < 0.02, ls.join());
    assert.ok(Math.abs(ls[0] / ls[2] - 6) < 0.1, ls.join());
    assert.equal(s.head, '已知 $10.00');
    assert.ok(s.source.includes('尚無資料'));
    assert.ok(s.source.includes('@keyframes dn-sweep') && s.source.includes('prefers-reduced-motion'));
});

test('spend tab: a known category is a spend press; picked, the others dim and its list opens largest first with a × on Escape', async () => {
    const { spendSvg } = await load('pane-svg');
    const who = { main: [{ title: '', usd: 6 }], foreground: [], background: [{ title: 'reader b', usd: 1 }, { title: 'reader a', usd: 2 }], workflow: [{ title: 'step', usd: 1 }] };
    const cats = { main: cat(6), foreground: null, background: cat(3), workflow: cat(1), total: 10, who };
    const rest = spendSvg(cats, 41, 'zh', { pick: true });
    assert.deepEqual(rest.hits.map((h) => h.act), [{ press: 'spend', cat: 'main' }, { press: 'spend', cat: 'background' }, { press: 'spend', cat: 'workflow' }]);
    assert.ok(rest.source.includes('點一類，列出是誰花的'));
    const open = spendSvg(cats, 41, 'zh', { pick: true, sel: 'background' });
    assert.equal(open.source.split('opacity="0.35"').length - 1, 3);
    assert.ok(open.source.indexOf('reader a') < open.source.indexOf('reader b'));
    const close = open.hits[open.hits.length - 1];
    assert.deepEqual([close.act, close.key], [{ press: 'spend', cat: null }, 'Escape']);
    assert.ok(!open.source.includes('點一類，列出是誰花的'));
});
