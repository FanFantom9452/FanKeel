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

// ---- through paneParts: the spend block's pick wiring ----
const spendOf = () => ({ main: cat(6), foreground: null, background: cat(3), workflow: cat(1), total: 10, who: { main: [{ title: '', usd: 6 }], foreground: [], background: [{ title: 'reader b', usd: 1 }, { title: 'reader a', usd: 2 }], workflow: [{ title: 'step', usd: 1 }] } });
const spendTab = async (spend, sel, client = true) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { ...base, tab: 'spend', main: { model: null, effort: null, spend: { usd: 10 } } };
    return paneParts(input, statusRows(input), { client, spend, spendSel: sel });
};
const layerOf = async (spend, sel) => (await spendTab(spend, sel)).find((p) => p.id === 'spend');

test('paneParts: the spend tab hands a Client a spend layer, one spend press a known category; a sel opens its list with the ×', async () => {
    const rest = await layerOf(spendOf(), null);
    assert.ok(rest, 'a spend layer');
    assert.deepEqual(rest.hits.map((h) => h.act), [{ press: 'spend', cat: 'main' }, { press: 'spend', cat: 'background' }, { press: 'spend', cat: 'workflow' }]);
    const open = await layerOf(spendOf(), 'background');
    assert.ok(open.source.indexOf('reader a') > 0 && open.source.indexOf('reader a') < open.source.indexOf('reader b'));
    assert.equal(open.hits.at(-1).key, 'Escape');
    assert.ok(open.cells > rest.cells);
});

test('paneParts: without a Client the spend tab is a drawing with no hits and no layer id (nothing to press)', async () => {
    const parts = await spendTab(spendOf(), null, false);
    assert.equal(parts.find((p) => p.id === 'spend'), undefined);
    assert.ok(parts.some((p) => 'source' in p && p.source.includes('dn-arc')));
    assert.ok(parts.every((p) => !p.hits));
});

test('paneParts: a spendSel naming a category with no spend, or none at all, leaves the list shut', async () => {
    for (const gone of ['foreground', 'nonesuch']) {
        const s = await layerOf(spendOf(), gone);
        assert.deepEqual(s.hits.map((h) => h.act.cat), ['main', 'background', 'workflow'], gone);
        assert.ok(s.source.includes('點一類，列出是誰花的'), gone);
    }
});

// ---- the press: pane.ts pressed() through ui.message ----
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const ID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const CFG = 'F:/cfg';
const MAIN = CFG + '/projects/slug/' + ID + '.jsonl';
const WF = CFG + '/projects/slug/' + ID + '/subagents/workflows/run1/agent-w1.jsonl';
const live = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'], configDir: CFG };
const said = (rid, write) => JSON.stringify({ type: 'assistant', requestId: rid, message: { model: 'claude-opus-5-5', usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: 0, output_tokens: 0 } } });
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const nodes = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(nodes)];

async function rig(t) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(live), [MAIN]: said('m1', 100000), [WF]: said('w1', 200000) };
    const mtimes = { [WF]: Date.parse(live.started) + 3000 };
    const ticks = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: p in mtimes ? mtimes[p] : 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: { id: async () => ID, root: async () => ROOT + '/sub', usage: async () => ({ startedAt: 0, context: { tokens: 1, window: 1000000, percent: 1 }, rateLimits: [] }), surfaces: async () => ['terminal'], surface: async () => 'terminal', model: async () => undefined },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
            list: async (dir) => {
                const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))].map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 1, isLink: false }));
                return [...below.filter((n) => !n.includes('/')).map((n) => ({ name: n, ...stat(dir + '/' + n) })), ...dirs];
            },
        },
        clock: { now: async () => Date.now(), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; } },
        command: { register: async () => ({}) },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    let clock = Date.parse('2026-11-14T00:00:00.000Z');
    t.mock.method(Date, 'now', () => clock);
    const { register } = await load('mod');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const send = (data) => hooks['ui.message']($, { element: 'hit-' + data.id, data }, async () => 'next');
    await hooks['ui.render']($, DESK);
    await send({ id: 'tabs', at: 5 });
    const targets = async () => {
        const tree = await hooks['ui.render']($, DESK);
        const l = nodes(tree).find((n) => n.tag === 'Client' && n.props.props.id === 'spend');
        return l ? l.props.props.targets : [];
    };
    return { send, targets, store, ticks, later: (ms) => { clock += ms; } };
}

test('press: a category opens its list, pressed again it closes, another category switches', async (t) => {
    const { send, targets } = await rig(t);
    assert.equal((await targets()).length, 2, 'at rest: main and workflow');
    await send({ id: 'spend', at: 0 });
    const open = await targets();
    assert.equal(open.length, 3);
    assert.ok(open.some((x) => x.key === 'Escape'));
    await send({ id: 'spend', at: 0 });
    assert.equal((await targets()).length, 2, 'pressed again: closed');
});

test('press: the × target closes the list', async (t) => {
    const { send, targets } = await rig(t);
    await targets();
    await send({ id: 'spend', at: 1 });
    const open = await targets();
    const x = open.findIndex((v) => v.key === 'Escape');
    assert.ok(x >= 0);
    await send({ id: 'spend', at: x });
    assert.equal((await targets()).length, 2);
});

test('press: a spendSel whose category the next poll no longer has draws no list (the sel stays in memory and shows again if the category returns)', async (t) => {
    const { send, targets, store, ticks, later } = await rig(t);
    await targets();
    await send({ id: 'spend', at: 1 });
    assert.ok((await targets()).some((v) => v.key === 'Escape'));
    delete store[WF];
    later(600000);
    await ticks[0]();
    assert.ok(!(await targets()).some((v) => v.key === 'Escape'), 'no list for a category that is gone');
    assert.equal((await targets()).length, 1, 'main alone is left to press');
});

// ---- states ----
const words = (src) => [...src.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
const titles = (src) => [...src.matchAll(/<title>(.*?)<\/title>/g)].map((m) => m[1]);
const shared = (usd, share) => ({ usd, share, reports: 1 });

test('TODO 0: an empty ring with 0 in the centre and one line, no arcs and no hits', async () => {
    const { todoSvg } = await load('pane-svg');
    const e = todoSvg([], 'F:/ws', true, 41, 'zh');
    assert.equal(arcs(e.source).length, 0);
    assert.deepEqual(e.hits, []);
    assert.ok(words(e.source).includes('0'));
    assert.ok(e.source.includes('沒有待處理的項目'));
    assert.equal(e.alt, 'TODO 0 條 · 沒有待處理的項目');
});

test('TODO narrow: the head aside goes where it does not fit, the four rows stay', async () => {
    const { todoSvg } = await load('pane-svg');
    const list = todos(1, 0, 0, 1);
    assert.ok(words(todoSvg(list, 'F:/ws', true, 41, 'zh').source).includes('整個專案，不只本輪'));
    const narrow = words(todoSvg(list, 'F:/ws', true, 24, 'zh').source);
    assert.ok(!narrow.includes('整個專案，不只本輪'));
    for (const w of ['可做', '待決定', '卡住', '觀察']) assert.ok(narrow.includes(w), w);
});

test('spend empty: every category null is — in the centre and 尚無資料 a row, no arc, no hit', async () => {
    const { spendSvg } = await load('pane-svg');
    const s = spendSvg({ main: null, foreground: null, background: null, workflow: null, total: 0 }, 41, 'zh', { pick: true });
    const w = words(s.source);
    assert.ok(w.includes('—'));
    assert.equal(w.filter((x) => x === '尚無資料').length, 4);
    assert.equal(arcs(s.source).length, 0);
    assert.deepEqual(s.hits, []);
    assert.ok(!s.source.includes('點一類，列出是誰花的'));
});

test('spend narrow: the share column goes and the share moves into the row tooltip', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: shared(6, 60), foreground: null, background: shared(3, 30), workflow: shared(1, 10), total: 10 };
    assert.ok(words(spendSvg(cats, 41, 'zh').source).includes('60%'));
    const narrow = spendSvg(cats, 30, 'zh');
    assert.ok(!words(narrow.source).includes('60%'));
    assert.ok(titles(narrow.source).includes('主對話 60% $6.00'), titles(narrow.source).join());
});

test('spend $1,234+: the centre rounds to whole dollars with a thousands comma, the rows and head keep their cents', async () => {
    const { spendSvg } = await load('pane-svg');
    const s = spendSvg({ main: cat(1234.4), foreground: null, background: cat(1), workflow: null, total: 1235 }, 41, 'zh');
    const w = words(s.source);
    assert.ok(w.includes('$1,235'), w.join());
    assert.ok(w.includes('$1234.40'));
    assert.equal(s.head, '已知 $1235.40');
    const under = spendSvg({ main: cat(999.99), foreground: null, background: null, workflow: null, total: 1 }, 41, 'zh');
    assert.ok(words(under.source).includes('$999.99'));
});

test('spend: a picked category without who rows opens a list that says so, with its ×, and no payer bars', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: cat(6), foreground: null, background: cat(3), workflow: cat(1), total: 10 };
    for (const who of [undefined, { main: [], foreground: [], background: [], workflow: [] }]) {
        const s = spendSvg({ ...cats, who }, 41, 'zh', { pick: true, sel: 'main' });
        assert.ok(s.source.includes('這一類還沒有花費'));
        assert.equal(s.hits.at(-1).key, 'Escape');
        assert.ok(!s.source.includes('height="4" rx="1"'), 'no payer bars');
    }
});
