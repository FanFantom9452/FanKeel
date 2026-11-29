'use strict';
// design-2.md §2 (.fankeel/build/2026-11-25-pane-survey/mockup.html): the Pane's notes tab is a TODO tab — the survey's
// picks first, a press shows one TODO whole, back or Esc returns; the notes sit at the bottom of the tasks tab.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: ['先關做完的', '合併規則在 design 決定'] };
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
// groups[].name is the report's raw `## ` heading (A1); the tab groups the rows by verdict instead (mockup T_GROUP).
const SURVEY = {
    picks: [T('todo-12', '盤點｜已做完未關', '12 條 done 未關', 'now'), T('docs-23', '合併 docs-23 與 ask-5', '跟 ask-5 講同一件事', 'now'), T('ask-5', '關掉 ask-5', '跟 docs-23 重複', 'now')],
    // The headings do not group the tab; the verdicts do. A `now` row A1 left in a group is the picks' business.
    groups: [
        { name: 'Ready', rows: [T('todo-9', '舊的 do now', '已在別輪挑過', 'now'), T('flow-3', '等 B 組落地再接', 'B 還沒合', 'wait')] },
        { name: 'Needs a decision', rows: [T('pane-30', 'chip 修好還是拿掉', '要你選', 'ask'), T('stall-2', '三個原因先處理哪一個', '要你排', 'ask')] },
        { name: 'Watch', rows: [T('keep-1', '留著看', '還沒到時候', 'keep')] },
    ],
    conclusion: '47 條 TODO 裡 12 條已做完未關、3 條互相重複，先在 design 決定合併規則',
    cls: 'bounded',
    next: 'design',
    reads: [{ path: 'lib/todo.js', why: 'STATES 與 done 的寫法' }, { path: 'scripts/todo-check.js', why: '哪條檢查擋重複標題' }],
    counts: { notFound: 1, unknown: 2, skipped: 0 },
};
const FILE = { id: 'todo-12', title: '盤點｜已做完未關', description: '12 條 TODO 做完了卻沒關', state: 'ready', label: 'todo', group: '', done: '12 條都關掉', body: ['逐條找做完它的 commit。', '完成條件：12 條都關掉'] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', survey: SURVEY }, over));
const block = (rows, name) => rows.filter((r) => r.block === name && r.segs.length);
const words = (rows, name) => block(rows, name).map((r) => line(r).trim());

test('the notes tab is the TODO tab', async () => {
    const m = await hook('pane-status.ts');
    assert.deepEqual(m.TABS, ['overview', 'agents', 'shell', 'tasks', 'todo', 'spend']);
});

test('the TODO tab lists the picks first with id, title and reason, then the groups, the verdict and class → next, the reads folded', async () => {
    const m = await hook('pane-status.ts');
    const rows = status(m);
    assert.deepEqual(words(rows, 'ask'), ['▌這輪要做哪幾條 TODO？']);
    const got = words(rows, 'survey');
    assert.equal(got[0], '▌本輪 TODO 3 條');
    assert.equal(got[1], '○ todo-12 盤點｜已做完未關');
    assert.equal(got[2], '12 條 done 未關');
    assert.equal(got[3], '○ docs-23 合併 docs-23 與 ask-5');
    assert.equal(got[5], '○ ask-5 關掉 ask-5');
    const heads = got.filter((t) => t.startsWith('▸ ') && !t.startsWith('▸ 讀了'));
    assert.deepEqual(heads, ['▸ 要你決定 2', '▸ 在等別的 1', '▸ 先不做 1'], 'grouped by verdict, ask → wait → keep; the now row is not a group');
    assert.ok(!got.some((t) => t.includes('Needs a decision') || t.includes('Watch') || t.includes('todo-9')), 'no raw heading, no now row');
    assert.ok(got.includes('分類 bounded → design'), got.join(' | '));
    assert.deepEqual(got.slice(-2), ['▸ 讀了 2 個檔', '讀不到 1 · 不確定 2 · 略過 0']);
    assert.ok(!got.some((t) => t.includes('lib/todo.js')), 'the reads start folded');
    const open = block(rows, 'survey').find((r) => line(r).includes('todo-12'));
    assert.deepEqual(open.segs.filter((g) => g.press).map((g) => [g.press, g.arg]), [['open-todo', 'todo-12']]);
    const head = block(rows, 'survey').find((r) => line(r).includes('要你決定'));
    assert.deepEqual(head.segs.filter((g) => g.press).map((g) => [g.press, g.arg]), [['open-group', 'ask']]);
    const odd = Object.assign({}, SURVEY, { groups: [{ name: '別的段', rows: [T('x-1', 'x', '', 'other'), T('k-1', 'k', '', 'keep')] }] });
    const oddHeads = words(status(m, { survey: odd }), 'survey').filter((t) => t.startsWith('▸ ') && !t.startsWith('▸ 讀了'));
    assert.deepEqual(oddHeads, ['▸ 先不做 1', '▸ 沒歸類 1'], 'a verdict A1 could not name draws last, as 沒歸類');
});

test('survey still reading draws one row and nothing of a last round', async () => {
    const m = await hook('pane-status.ts');
    assert.deepEqual(words(status(m, { survey: null }), 'survey'), ['▌survey 讀取中…']);
});

test('twelve picks show eight and 還有 4 條; none says so; all read says 都讀到了; the reads unfold with their rows', async () => {
    const m = await hook('pane-status.ts');
    const many = Object.assign({}, SURVEY, { picks: Array.from({ length: 12 }, (_, i) => T('pick-' + (i + 1), '第 ' + (i + 1) + ' 條', '理由', 'now')) });
    const got = words(status(m, { survey: many }), 'survey');
    assert.equal(got.filter((t) => t.startsWith('○ pick-')).length, 8);
    assert.ok(got.includes('還有 4 條'), got.join(' | '));
    const none = words(status(m, { survey: Object.assign({}, SURVEY, { picks: [] }) }), 'survey');
    assert.ok(none.some((t) => t.startsWith('本輪 TODO 0 條')), none.join(' | '));
    const clean = Object.assign({}, SURVEY, { counts: { notFound: 0, unknown: 0, skipped: 0 } });
    assert.deepEqual(words(status(m, { survey: clean }), 'survey').slice(-2), ['▸ 讀了 2 個檔', '都讀到了']);
    const unfolded = words(status(m, { folded: { survey: true } }), 'survey');
    assert.ok(unfolded.includes('▾ 讀了 2 個檔'), unfolded.join(' | '));
    assert.ok(unfolded.includes('lib/todo.js — STATES 與 done 的寫法'), unfolded.join(' | '));
});

test('a listed group opens under its row, each of its rows a press', async () => {
    const m = await hook('pane-status.ts');
    const got = words(status(m, { todoGroup: 'ask' }), 'survey');
    const at = got.indexOf('▾ 要你決定 2');
    assert.ok(at > 0, got.join(' | '));
    assert.equal(got[at + 1], '得你拍板才能做，survey 不替你選');
    assert.equal(got[at + 2], '· pane-30 chip 修好還是拿掉');
});

test('an opened TODO replaces the list: the back row, its title, why survey picked it, its body and 完成條件', async () => {
    const m = await hook('pane-status.ts');
    const rows = status(m, { todoOpen: { id: 'todo-12', entry: FILE } });
    assert.deepEqual(words(rows, 'ask'), []);
    const got = words(rows, 'survey');
    assert.equal(got[0], '▌‹ 回到 TODO 分頁');
    assert.equal(got[1], 'todo-12.md · 狀態 可做 · 標籤 todo');
    assert.equal(got[2], '盤點｜已做完未關');
    assert.ok(got.includes('為什麼本輪做：12 條 done 未關'), got.join(' | '));
    assert.ok(got.includes('逐條找做完它的 commit。'), got.join(' | '));
    assert.equal(got.filter((t) => t.startsWith('完成條件：')).length, 1);
    assert.equal(got[got.length - 1], '完成條件：12 條都關掉');
    assert.deepEqual(words(status(m, { todoOpen: { id: 'gone-1', entry: null } }), 'survey').slice(1), ['? 找不到 gone-1.md：可能已改名或刪除']);
    assert.deepEqual(words(status(m, { todoOpen: { id: 'todo-12', entry: undefined } }), 'survey').slice(1), ['…']);
});

test('the notes sit at the bottom of the tasks tab, and the overview notes count opens the tasks tab', async () => {
    const m = await hook('pane-status.ts');
    const tasks = status(m, { tab: 'tasks' }).filter((r) => r.segs.length).map((r) => r.block);
    const order = tasks.filter((b, i) => b !== tasks[i - 1]);
    assert.deepEqual(order.slice(-2), ['notes', 'foot']);
    const summary = block(status(m, { tab: 'overview' }), 'summary');
    assert.deepEqual(summary.map((r) => [line(r).slice(1), r.jump]), [['筆記 2', 'tasks']]);
});

// pane-34: with gate.station off (the builtin, lib/profile.js:55) hooks/gate.js writes no survey-pending.json, so a
// terminal survey gate is told by the report itself, its ```json gate block. A report with only its `workflow:` line
// (agents/fankeel-brain.md:144) is survey still running; a gated one written before this visit to survey began is the
// last round's.
const DIR = 'F:/repo/.fankeel/build/task-1';
const BEGAN = NOW - 60000;
const GATED = [
    '47 條 TODO 裡 12 條已做完未關，先在 design 決定合併規則。',
    '',
    '- do now：盤點｜已做完未關',
    '',
    '## Ready',
    '',
    '- todo-12 盤點｜已做完未關 — lib/todo.js:35 的 done 行都在 — do now（12 條 done 未關）',
    '',
    'class: bounded — 一個既有流程加一塊。',
    'route: unchanged',
    '',
    '```json gate',
    '{ "questions": [{ "question": "這輪要做哪幾條 TODO？" }] }',
    '```',
].join('\n');
const disk = (text, at) => ({
    fs: {
        exists: async (p) => p === DIR,
        list: async () => [{ name: 'survey-1.md', mtimeMs: at, size: text.length }],
        read: async () => text,
    },
    ui: { log: () => {} },
});
const surveying = Object.assign({}, entry, { moves: [['survey', BEGAN]] });
const read = async (text, at) => {
    const p = await hook('pane.ts');
    return p.surveyOf(disk(text, at), DIR, surveying, null, new Map(), { survey: '' });
};

test('pane-34: gate.station off, stage survey, no pending file — a report with its json gate block draws the list', async () => {
    const m = await hook('pane-status.ts');
    const got = await read(GATED, NOW);
    assert.ok(got, 'the gated report is read with no pending file');
    assert.deepEqual(got.picks.map((x) => x.id), ['todo-12']);
    assert.equal(got.next, 'design', 'route: unchanged takes the station after survey');
    const rows = words(status(m, { entry: surveying, survey: got }), 'survey');
    assert.equal(rows[0], '▌本輪 TODO 1 條');
    assert.equal(rows[1], '○ todo-12 盤點｜已做完未關');
});

test('pane-34: a report with only its workflow: line, or a gated one from before this survey began, is still survey running', async () => {
    const m = await hook('pane-status.ts');
    assert.equal(await read('workflow: .fankeel/build/task-1/wf-survey.json\n', NOW), null, 'the workflow: line alone');
    assert.equal(await read(GATED, BEGAN - 1), null, 'the last round\'s gated report');
    assert.deepEqual(words(status(m, { entry: surveying, survey: null }), 'survey'), ['▌survey 讀取中…']);
});

test('pane-33: a pick with a reason is one target over both its rows, 32px tall', async () => {
    const m = await hook('pane-status.ts');
    const svg = await hook('pane-svg.ts');
    const input = { id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', survey: SURVEY, desktop: true };
    const list = svg.paneParts(input, m.statusRows(input), { client: true }).find((p) => p.id === 'survey');
    const picks = list.hits.filter((h) => h.act.press === 'open-todo');
    assert.deepEqual(picks.map((h) => h.act.id), ['todo-12', 'docs-23', 'ask-5']);
    for (const h of picks) assert.equal(h.h, 2 * svg.ROW_PX, h.name);
    assert.equal(picks[1].y, picks[0].y + picks[0].h, 'the next pick starts where the last one ends');
});

test('pane-36: the TODO pill counts the picks while survey holds them; handed on, the tasks pill counts them done of all', async () => {
    const svg = await hook('pane-svg.ts');
    const ids = ['todo-12', 'docs-23', 'ask-5'];
    const picks = ids.map((id, i) => ({ id, title: id, done: i === 0, missing: false }));
    const base = { id: ID, others: [], plan: null, cols: 41, room: 200, now: NOW, survey: SURVEY, picks };
    const at = (stage) => Object.assign({}, entry, { stage, todo: ids });
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('survey') })), { todo: '3' });
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('plan') })), { tasks: '1/3' });
    const plan = { name: 'p.md', done: [1], tasks: [{ n: 1, name: '一', user: false }, { n: 2, name: '二', user: false }] };
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('build'), plan })), { tasks: '1/2' });
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('plan'), picks: undefined })), { todo: '3' }, 'bucket unread: the TODO tab keeps them');
    assert.deepEqual(svg.tabCounts(Object.assign({}, base, { entry: at('plan'), picks: null })), { tasks: '…' }, 'bucket not read yet (null): the tasks tab draws grey bars under a … head, so its pill says …, not nothing');
});

test('survey.restHead heads the groups with the not-picked count, and survey.gw.* explains each group under its row, in both languages', async () => {
    const m = await hook('pane-status.ts');
    const sv = Object.assign({}, SURVEY, { groups: [...SURVEY.groups, { name: 'x', rows: [T('odd-1', '沒說的', '沒寫類別', 'other')] }] });
    const zh = words(status(m, { survey: sv }), 'survey');
    assert.ok(zh.includes('其餘 TODO 5 條：為什麼沒挑'), zh.join(' | '));
    for (const [head, note] of [['▸ 要你決定 2', '得你拍板才能做，survey 不替你選'], ['▸ 在等別的 1', '要先等另一條 TODO 或外部的事'], ['▸ 先不做 1', '不急或只觀察，留在全部 TODO'], ['▸ 沒歸類 1', 'survey 沒寫出它屬哪一類']]) {
        assert.equal(zh[zh.indexOf(head) + 1], note, head);
    }
    const en = words(status(m, { survey: sv, lang: 'en', cols: 100 }), 'survey');
    assert.ok(en.includes('other TODO 5: why not picked'), en.join(' | '));
    assert.equal(en[en.indexOf('▸ needs you 2') + 1], "needs your call; the survey won't pick");
    assert.equal(en[en.indexOf('▸ unsorted 1') + 1], 'the survey gave it no verdict');
});

test('survey.skip labels the reason of a TODO that was not picked; survey.pick stays on a picked one; survey.meta is {id}.md · 狀態 · 標籤', async () => {
    const m = await hook('pane-status.ts');
    const skipped = words(status(m, { todoOpen: { id: 'pane-30', entry: Object.assign({}, FILE, { id: 'pane-30', title: 'chip 修好還是拿掉', state: 'decision', label: '' }) } }), 'survey');
    assert.ok(skipped.includes('為什麼沒挑：要你選'), skipped.join(' | '));
    assert.ok(!skipped.some((t) => t.startsWith('為什麼本輪做：')));
    assert.equal(skipped[1], 'pane-30.md · 狀態 待決定 · 標籤 —');
    const en = words(status(m, { lang: 'en', cols: 100, todoOpen: { id: 'pane-30', entry: Object.assign({}, FILE, { id: 'pane-30', state: 'decision', label: 'x' }) } }), 'survey');
    assert.ok(en.includes('why not picked: 要你選'), en.join(' | '));
    assert.equal(en[1], 'pane-30.md · state Needs a decision · label x');
});
