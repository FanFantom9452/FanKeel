'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §14 (F4, mockup-F4.html): before a plan, the Pane's
// tasks tab lists the TODO this task picked, one row a pick, and the overview's task block counts them.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-24T14:10:00.000Z');
const IDS = Array.from({ length: 15 }, (_, i) => 'pick-' + (i + 1));
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'plan', active: true, todo: IDS };
const picks = IDS.map((id, i) => ({ id, title: '對象' + (i + 1) + '｜狀態', done: i === 0, missing: false }));
const line = (row) => row.segs.map((seg) => seg.text).join('');
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 60, now: NOW, picks, pkey: 'fankeel' }, over));
const block = (rows, name) => rows.filter((r) => r.block === name && r.segs.length);

test('picksFrom keeps the registry order, marks a closed entry done and a file that is gone missing', async () => {
    const m = await hook('pane-status.ts');
    const every = [{ id: 'b', title: '乙｜關了', state: 'done' }, { id: 'a', title: 'a', state: 'ready' }];
    assert.deepEqual(m.picksFrom(['a', 'b', 'c'], every), [
        { id: 'a', title: 'a', done: false, missing: false },
        { id: 'b', title: '乙｜關了', done: true, missing: false },
        { id: 'c', title: 'c', done: false, missing: true },
    ]);
    assert.equal(m.picksFrom(['a'], null), null);
    assert.deepEqual(m.picksFrom(undefined, every), []);
    assert.deepEqual(m.picksFrom([], null), []);
});

test('with picks and no plan the tasks tab draws all 15 under 本輪 TODO k/n, ● for done, the id at the end', async () => {
    const m = await hook('pane-status.ts');
    const all = status(m, { tab: 'tasks' });
    const rows = block(all, 'tasks');
    assert.equal(line(rows[0]), '▌▾ 本輪 TODO 1/15');
    assert.equal(rows[0].segs[1].fold, 'picks');
    assert.equal(rows.length, 16);
    assert.equal(line(rows[1]), '  ● 對象1｜狀態 (pick-1)');
    assert.equal(line(rows[15]), '  ○ 對象15｜狀態 (pick-15)');
    assert.equal(rows[1].segs[2].color, m.DONE);
    assert.equal(rows[2].segs[2].color, m.TODO);
    assert.equal(block(all, 'view').length, 0);
});

test('the overview task block has 本輪 TODO n 條（完成 k） under the task name, opening the tasks tab', async () => {
    const m = await hook('pane-status.ts');
    const rows = status(m, { tab: 'overview' });
    const task = block(rows, 'task');
    const at = task.findIndex((r) => line(r) === ' 本輪 TODO 15 條（完成 1）');
    assert.ok(at > 0, task.map(line).join(' | '));
    assert.equal(line(task[at - 1]).trim(), 'TODO 全表盤點');
    assert.equal(task[at].jump, 'tasks');
    assert.equal(block(rows, 'tasks').length, 0);
});

test('with a plan the tasks tab draws the plan, not the picks; the overview line stays', async () => {
    const m = await hook('pane-status.ts');
    const plan = { name: 'p.md', done: [], tasks: [{ n: 1, name: '一', user: false }, { n: 2, name: '二', user: false }] };
    const rows = block(status(m, { tab: 'tasks', plan }), 'tasks');
    assert.match(line(rows[0]), / 0\/2$/);
    assert.ok(!rows.some((r) => line(r).includes('本輪 TODO')), rows.map(line).join(' | '));
    assert.ok(status(m, { tab: 'overview', plan }).some((r) => line(r) === ' 本輪 TODO 15 條（完成 1）'));
});

test('a pick whose file is gone reads ? 讀不到 (id), says why, and the block ends in a press to the station TODO panel', async () => {
    const m = await hook('pane-status.ts');
    const gone = picks.slice(0, 3).map((p, i) => (i ? { ...p, title: p.id, missing: true } : p));
    const three = { ...entry, todo: IDS.slice(0, 3) };
    const rows = block(status(m, { tab: 'tasks', picks: gone, entry: three }), 'tasks');
    assert.deepEqual(rows.map(line), [
        '▌▾ 本輪 TODO 1/3',
        '  ● 對象1｜狀態 (pick-1)',
        '  ? 讀不到 (pick-2)',
        '    檔案不在 todo/，可能已改名或刪除',
        '  ? 讀不到 (pick-3)',
        '    檔案不在 todo/，可能已改名或刪除',
        '  在監控站找這兩條',
    ]);
    assert.equal(rows[2].segs[2].color, m.GUARD);
    assert.deepEqual(rows[6].segs[rows[6].segs.length - 1], { text: '在監控站找這兩條', press: 'todo', to: '#/p/fankeel/todo' });
    const ov = block(status(m, { tab: 'overview', picks: gone, entry: three }), 'task').map(line);
    assert.ok(ov.includes(' 本輪 TODO 3 條（完成 1，2 條讀不到）'), ov.join(' | '));
    assert.ok(ov.includes(' 讀不到：pick-2、pick-3'), ov.join(' | '));
});

test('picks not read yet draw a grey bar a pick; folded, the head alone; none and no plan say what fills the tab', async () => {
    const m = await hook('pane-status.ts');
    const rows = block(status(m, { tab: 'tasks', picks: null }), 'tasks');
    assert.equal(line(rows[0]), '▌▾ 本輪 TODO …');
    assert.equal(rows.length, 16);
    assert.match(line(rows[1]), /^  ○ ▒+ \(pick-1\)$/);
    const ov = block(status(m, { tab: 'overview', picks: null }), 'task').map(line);
    assert.ok(ov.includes(' 本輪 TODO ▒▒ 條（完成 ▒）'), ov.join(' | '));
    assert.deepEqual(block(status(m, { tab: 'tasks', folded: { picks: true } }), 'tasks').map(line), ['▌▸ 本輪 TODO 1/15']);
    const none = block(status(m, { tab: 'tasks', picks: [], entry: { ...entry, todo: [] } }), 'view').map(line).join('');
    assert.match(none, /還沒有本輪 TODO，也還沒有計畫/);
    assert.ok(!status(m, { tab: 'overview', picks: [], entry: { ...entry, todo: [] } }).some((r) => line(r).includes('本輪 TODO')));
});

test('a closed pick title is grey, an open one keeps the default ink', async () => {
    const m = await hook('pane-status.ts');
    const rows = block(status(m, { tab: 'tasks' }), 'tasks');
    assert.equal(rows[1].segs[4].text, '對象1｜狀態');
    assert.equal(rows[1].segs[4].color, m.WHERE);
    assert.equal(rows[2].segs[4].color, undefined);
});

test('an input with no picks read draws no picks rows even where the entry has todo ids', async () => {
    const m = await hook('pane-status.ts');
    assert.equal(block(status(m, { tab: 'tasks', picks: undefined }), 'tasks').length, 0);
    const ov = block(status(m, { tab: 'overview', picks: undefined }), 'task').map(line);
    assert.ok(!ov.some((t) => t.includes('本輪 TODO')), ov.join(' | '));
});

test('lang en draws the picks in English; both draws them in Chinese', async () => {
    const m = await hook('pane-status.ts');
    const en = block(status(m, { tab: 'tasks', lang: 'en' }), 'tasks');
    assert.equal(line(en[0]), "▌▾ this round's TODO 1/15");
    const ov = block(status(m, { tab: 'overview', lang: 'en' }), 'task').map(line);
    assert.ok(ov.includes(" this round's TODO 15 (1 done)"), ov.join(' | '));
    const both = block(status(m, { tab: 'tasks', lang: 'both' }), 'tasks');
    assert.equal(line(both[0]), '▌▾ 本輪 TODO 1/15');
});

test('a long title wraps whole, every row fits 41 cells and the id is never split', async () => {
    const m = await hook('pane-status.ts');
    const long = [{ id: 'station-ui-23', title: '手機 /m｜gate 面板太高，選項卡片要捲很久才看得到送出鈕，答完一題也不會自動捲到下一題', done: false, missing: false }];
    const rows = block(status(m, { tab: 'tasks', picks: long, entry: { ...entry, todo: ['station-ui-23'] } }), 'tasks');
    assert.ok(rows.length >= 3, rows.map(line).join(' | '));
    for (const r of rows) assert.ok(m.width(line(r)) <= 41, line(r));
    assert.equal(rows.filter((r) => line(r).includes('(station-ui-23)')).length, 1);
    assert.match(line(rows[rows.length - 1]), /\(station-ui-23\)$/);
    assert.equal(rows.slice(1).map((r) => line(r).slice(4)).join('').replace(/ ?\(station-ui-23\)$/, '').replace(/ /g, ''), long[0].title.replace(/ /g, ''));
});

test('on a Client the picks head is its own fold drawing, fold-picks, and the picks are rows under it', async () => {
    const m = await hook('pane-status.ts');
    const svg = await hook('pane-svg.ts');
    const input = { id: ID, entry, others: [], plan: null, cols: 41, room: 30, now: NOW, picks, pkey: 'fankeel', todos: [], station: 'http://127.0.0.1:7878', folded: {}, tab: 'tasks', desktop: true, remote: true };
    const parts = svg.paneParts(input, m.statusRows(input), { client: true });
    const head = parts.find((p) => p.id === 'fold-picks');
    assert.ok(head, parts.map((p) => p.id || ('rows' in p ? 'rows' : p.alt.split('\n')[0])).join(' | '));
    assert.equal(head.alt, '▾ 本輪 TODO 1/15');
    assert.deepEqual(head.hits[0].act, { press: 'fold', fold: 'picks' });
    const listed = parts.filter((p) => 'rows' in p).flatMap((p) => p.rows).map(line);
    assert.ok(listed.includes('  ○ 對象15｜狀態 (pick-15)'), listed.join(' | '));
});
