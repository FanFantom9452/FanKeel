'use strict';
// design-2 §2: the TODO tab on Claude Desktop — its pill counts the picks, the notes card opens Tasks, and each
// pressable row of the list is a hit: a pick opens it, a group lists it, the back row takes Esc.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: ['先關做完的', '合併規則在 design 決定'] };
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
const SURVEY = {
    picks: [T('todo-12', '盤點｜已做完未關', '12 條 done 未關', 'now'), T('docs-23', '合併 docs-23 與 ask-5', '跟 ask-5 講同一件事', 'now'), T('ask-5', '關掉 ask-5', '跟 docs-23 重複', 'now')],
    groups: [{ name: 'Needs a decision', rows: [T('pane-30', 'chip 修好還是拿掉', '要你選', 'ask')] }],
    conclusion: '47 條 TODO 裡 12 條已做完未關', cls: 'bounded', next: 'design',
    reads: [{ path: 'lib/todo.js', why: 'STATES 與 done 的寫法' }], counts: { notFound: 1, unknown: 0, skipped: 0 },
};
const FILE = { id: 'todo-12', title: '盤點｜已做完未關', description: '', state: 'ready', label: 'todo', group: '', done: '12 條都關掉', body: [] };
const input = (over) => Object.assign({ id: '12404e2d-af65-4f62-8036-d871bcdae8e1', entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', survey: SURVEY, desktop: true }, over);

test('the TODO pill counts the picks, and the overview notes card opens the tasks tab', async () => {
    const s = await hook('pane-svg.ts');
    const m = await hook('pane-status.ts');
    const over = input({ tab: 'overview' });
    const bar = s.tabsSvg('todo', 60, 'zh', undefined, s.tabCounts(over));
    assert.ok(bar.alt.includes('▸TODO 3'), bar.alt);
    assert.ok(bar.source.includes('M16 4h2'), 'the TODO pill draws the clipboard icon');
    const cards = s.paneParts(over, m.statusRows(over), { client: true }).find((p) => p.id === 'cards');
    assert.ok(cards.hits.some((h) => h.act.press === 'tab' && h.act.tab === 'tasks' && h.name.startsWith('筆記')), cards.hits.map((h) => h.name).join(' | '));
});

test('on Desktop each pick row is a target that opens it, a group row lists it, the reads head is a fold, and the back row takes Esc', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const parts = s.paneParts(input(), m.statusRows(input()), { client: true });
    const list = parts.find((p) => p.id === 'survey');
    assert.ok(list && list.source.startsWith('<svg'), 'the list is one drawing');
    assert.deepEqual(list.hits[0].act, { press: 'open-todo', id: 'todo-12' });
    assert.ok(list.hits.some((h) => h.act.press === 'open-group' && h.act.group === 'ask'), 'the group hit carries the verdict key');
    assert.ok(parts.some((p) => p.id === 'fold-survey'), 'the reads head is its own fold');
    const open = input({ todoOpen: { id: 'todo-12', entry: FILE } });
    const back = s.paneParts(open, m.statusRows(open), { client: true }).find((p) => p.id === 'survey').hits[0];
    assert.deepEqual(back.act, { press: 'back-todo' });
    assert.equal(back.key, 'Escape');
});

test('each pick title row draws a › press cue at its right end, and the opened TODO draws none', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const cues = (src) => (src.match(/<polyline /g) || []).length;
    const list = s.paneParts(input(), m.statusRows(input()), { client: true }).find((p) => p.id === 'survey');
    assert.equal(cues(list.source), 3, 'one › for each of the three picks');
    const open = input({ todoOpen: { id: 'todo-12', entry: FILE } });
    assert.equal(cues(s.paneParts(open, m.statusRows(open), { client: true }).find((p) => p.id === 'survey').source), 0);
});
