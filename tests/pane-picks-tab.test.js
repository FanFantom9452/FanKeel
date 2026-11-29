'use strict';
// pane-36 (docs/90-agent/plans/2026-11-26-todo-patrol-f-pane.md Task 1): survey's picks are the TODO tab's while survey
// holds its gate and the tasks tab's after it, with done marks, until the plan has tasks; the TODO tab keeps every
// other group and is the press of the overview's TODO block.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-26T09:00:00.000Z');
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
const SURVEY = {
    picks: [T('todo-12', '盤點｜已做完未關', '12 條 done 未關', 'now'), T('docs-23', '合併 docs-23 與 ask-5', '跟 ask-5 講同一件事', 'now'), T('ask-5', '關掉 ask-5', '跟 docs-23 重複', 'now')],
    groups: [
        { name: 'Ready', rows: [T('todo-9', '舊的 do now', '已在別輪挑過', 'now'), T('flow-3', '等 B 組落地再接', 'B 還沒合', 'wait')] },
        { name: 'Needs a decision', rows: [T('pane-30', 'chip 修好還是拿掉', '要你選', 'ask'), T('stall-2', '三個原因先處理哪一個', '要你排', 'ask')] },
        { name: 'Watch', rows: [T('keep-1', '留著看', '還沒到時候', 'keep')] },
    ],
    conclusion: '47 條 TODO 裡 12 條已做完未關',
    cls: 'bounded',
    next: 'plan',
    reads: [{ path: 'lib/todo.js', why: 'STATES 與 done 的寫法' }],
    counts: { notFound: 0, unknown: 0, skipped: 0 },
};
const IDS = ['todo-12', 'docs-23', 'ask-5'];
const PICKS = [
    { id: 'todo-12', title: '盤點｜已做完未關', done: true, missing: false },
    { id: 'docs-23', title: '合併 docs-23 與 ask-5', done: false, missing: false },
    { id: 'ask-5', title: '關掉 ask-5', done: false, missing: false },
];
const at = (stage, over) => Object.assign({ task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'plan', 'build'], stage, active: true, todo: IDS }, over);
const PLAN = { name: 'p.md', done: [], tasks: [{ n: 1, name: '一', user: false }, { n: 2, name: '二', user: false }] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry: at('survey'), others: [], plan: null, cols: 41, room: 200, now: NOW, picks: PICKS, pkey: 'fankeel', survey: SURVEY, todos: [] }, over));
const words = (rows, name) => rows.filter((r) => r.block === name && r.segs.length).map((r) => line(r).trim());

test('handed: past survey, the bucket read and todo ids named', async () => {
    const m = await hook('pane-status.ts');
    assert.equal(m.handed(at('survey'), PICKS), false, 'survey still holds its gate');
    assert.equal(m.handed(at('plan'), PICKS), true);
    assert.equal(m.handed(at('plan'), null), true, 'picks not read yet are still the tasks tab\'s, drawn as grey bars');
    assert.equal(m.handed(at('plan'), undefined), false, 'the caller did not read the bucket');
    assert.equal(m.handed(at('plan', { todo: [] }), PICKS), false, 'no ids: the TODO tab keeps the list');
    assert.equal(m.handed(null, PICKS), false);
});

test('while survey holds its gate the picks are listed on the TODO tab alone', async () => {
    const m = await hook('pane-status.ts');
    const tasks = status(m, { tab: 'tasks' });
    assert.deepEqual(words(tasks, 'tasks'), [], 'no 本輪 TODO block on the tasks tab');
    assert.match(words(tasks, 'view').join(''), /這一站還沒列步驟/);
    const todo = words(status(m, { tab: 'todo' }), 'survey');
    assert.equal(todo[0], '▌本輪 TODO 3 條');
    assert.equal(todo[1], '○ todo-12 盤點｜已做完未關');
});

test('after the gate the tasks tab lists the picks with done marks and the TODO tab keeps every other group', async () => {
    const m = await hook('pane-status.ts');
    const tasks = words(status(m, { tab: 'tasks', entry: at('plan') }), 'tasks');
    assert.equal(tasks[0], '▌▾ 本輪 TODO 1/3');
    assert.equal(tasks[1], '● 盤點｜已做完未關 (todo-12)');
    assert.equal(tasks[2], '○ 合併 docs-23 與 ask-5 (docs-23)');
    const todo = words(status(m, { tab: 'todo', entry: at('plan') }), 'survey');
    assert.equal(todo[0], '▌其餘 TODO 4 條：為什麼沒挑');
    assert.equal(todo[1], '本輪 3 條在 Tasks 分頁，帶完成記號');
    assert.ok(!todo.some((t) => t.startsWith('○ ')), todo.join(' | '));
    const heads = todo.filter((t) => t.startsWith('▸ ') && !t.startsWith('▸ 讀了'));
    assert.deepEqual(heads, ['▸ 要你決定 2', '▸ 在等別的 1', '▸ 先不做 1']);
    assert.ok(todo.includes('47 條 TODO 裡 12 條已做完未關'), todo.join(' | '));
    const en = words(status(m, { tab: 'todo', entry: at('plan'), lang: 'en' }), 'survey');
    assert.equal(en.slice(1, 3).join(' '), "this round's 3 are on the Tasks tab, with done marks");
});

test('once the plan has tasks the tasks tab is the plan and the TODO tab still lists no picks', async () => {
    const m = await hook('pane-status.ts');
    const tasks = words(status(m, { tab: 'tasks', entry: at('build'), plan: PLAN }), 'tasks');
    assert.match(tasks[0], / 0\/2$/);
    assert.ok(!tasks.some((t) => t.includes('本輪 TODO')), tasks.join(' | '));
    const todo = words(status(m, { tab: 'todo', entry: at('build'), plan: PLAN }), 'survey');
    assert.equal(todo[0], '▌其餘 TODO 4 條：為什麼沒挑');
});

test('with no ids to hand over, or the bucket unread, the TODO tab keeps the picks', async () => {
    const m = await hook('pane-status.ts');
    for (const over of [{ entry: at('plan', { todo: [] }) }, { entry: at('plan'), picks: undefined }]) {
        const todo = words(status(m, Object.assign({ tab: 'todo' }, over)), 'survey');
        assert.equal(todo[0], '▌本輪 TODO 3 條', JSON.stringify(over));
    }
});

test('the terminal, with no tab, still draws the picks at survey', async () => {
    const m = await hook('pane-status.ts');
    const rows = words(status(m, { tab: undefined }), 'tasks');
    assert.equal(rows[0], '▌▾ 本輪 TODO 1/3');
});

test('the overview TODO block opens the TODO tab where a survey is there, and keeps its station presses where none is', async () => {
    const m = await hook('pane-status.ts');
    const todo = status(m, { tab: 'overview', entry: at('plan') }).filter((r) => r.block === 'todo' && r.segs.length);
    assert.ok(todo.length > 0);
    assert.ok(todo.every((r) => r.jump === 'todo'), todo.map((r) => r.jump).join(' | '));
    const none = status(m, { tab: 'overview', entry: at('plan'), survey: null }).filter((r) => r.block === 'todo' && r.segs.length);
    assert.ok(none.every((r) => r.jump === undefined), none.map((r) => r.jump).join(' | '));
});

test('steps.none is the empty tasks tab line, in zh and en', async () => {
    const m = await hook('pane-status.ts');
    const none = (lang) => words(status(m, { tab: 'tasks', lang, cols: 200 }), 'view').join('');
    assert.equal(none('zh'), '▌這一站還沒列步驟。session 列出後顯示在這裡；有計畫時改列計畫步驟。');
    assert.equal(none('en'), '▌No steps in this stage yet. They show here once the session lists them; with a plan, its steps instead.');
});
