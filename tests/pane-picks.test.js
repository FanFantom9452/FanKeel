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

// The mod under node, as tests/pane.test.js drives it (its fake, wired and todoFiles, cut to what this needs).
const SID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const STATION = 'http://127.0.0.1:28888/';
function fake(files) {
    const log = { opened: [], closed: [], toasts: [], invalidated: 0, commands: [], ticks: [], ids: 0, lists: [], reads: [], logs: [], tokens: 312400, now: Date.parse('2026-10-12T00:00:00.000Z') };
    const store = Object.assign({}, files);
    const mtimes = {};
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: p in mtimes ? mtimes[p] : 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            id: async () => { log.ids += 1; return SID; },
            root: async () => ROOT + '/sub',
            usage: async () => ({ startedAt: 0, context: { tokens: log.tokens, window: 1000000, percent: 31 }, rateLimits: [] }),
            surfaces: async () => ['terminal'],
            surface: async () => 'terminal',
            model: async () => log.model,
        },
        env: { get: async (name) => ({ OS: 'Windows_NT' })[name] },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => { log.reads.push(p); return store[p]; },
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => {
                if (!(p in store)) throw new Error('ENOENT ' + p);
                return stat(p);
            },
            list: async (dir) => {
                log.lists.push(dir);
                const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))]
                    .map((name) => ({ name, kind: 'dir', size: 0, mtimeMs: 1, isLink: false }));
                return [...below.filter((n) => !n.includes('/')).map((n) => Object.assign({ name: n }, stat(dir + '/' + n))), ...dirs];
            },
        },
        clock: { now: async () => log.now, every: (ms, fn) => { log.ticks.push({ ms, fn }); return { cancel() {} }; } },
        command: { register: async (c) => { log.commands.push(c); return { command: c.name }; } },
        ui: {
            open: async (p) => { log.opened.push(p); return { isPlaced: true }; },
            close: async (p) => { log.closed.push(p); },
            panes: async () => (log.opened.length > log.closed.length ? [{ id: 'fankeel', isPlaced: true }] : []),
            toast: (t) => { log.toasts.push(t); },
            invalidate: () => { log.invalidated += 1; },
            log: (msg) => { log.logs.push(msg); },
            resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button' }),
        },
    };
    return { $, log, store, mtimes };
}
async function wired() {
    const { register } = await hook('mod.ts');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    return hooks;
}
const texts = (node) => (node.tag === 'Text' ? [String(node.children.join(''))] : node.tag === 'Button' ? [String(node.props.label)] : node.children.flatMap(texts));
const buttons = (node) => (node.tag === 'Button' ? [node] : (node.children || []).filter((c) => c && c.tag).flatMap(buttons));
const todoFile = (state, title) => '---\nlabel: x\ntitle: ' + title + '\nstate: ' + state + '\n---\n\nbody\n';

test('the mod reads the picked entries from the TODO bucket: closed ●, gone ?, and it redraws when one is closed', async () => {
    const hooks = await wired();
    const cfg = 'C:/cfg';
    const mine = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'], configDir: cfg, todo: ['a-1', 'b-2', 'c-3'] };
    const { $, log, store, mtimes } = fake({
        [ROOT + '/.fankeel/sessions/' + SID + '.json']: JSON.stringify(mine),
        [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }),
        [ROOT + '/.fankeel/docs.json']: JSON.stringify({ buckets: [{ path: 'docs/todo', role: 'todo' }] }),
        [ROOT + '/docs/todo/a-1.md']: todoFile('ready', '甲｜開著'),
        [ROOT + '/docs/todo/b-2.md']: todoFile('done', '乙｜關了'),
        [ROOT + '/docs/todo/z-9.md']: todoFile('ready', '丙｜沒選'),
    });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const render = () => hooks['ui.render']($, { viewport: { columns: 44, rows: 120 } });
    const lines = async () => (await render()).children.map((r) => texts(r).join('').trim());
    let got = await lines();
    assert.ok(got.includes('▌▾ 本輪 TODO 1/3'), got.join('\n'));
    assert.ok(got.includes('○ 甲｜開著 (a-1)'), got.join('\n'));
    assert.ok(got.includes('● 乙｜關了 (b-2)'), got.join('\n'));
    assert.ok(got.includes('? 讀不到 (c-3)'), got.join('\n'));
    assert.ok(!got.some((l) => l.includes('丙')), got.join('\n'));
    assert.ok(buttons(await render()).some((b) => b.props.label === '在監控站找這條'));
    const a = ROOT + '/docs/todo/a-1.md';
    store[a] = todoFile('done', '甲｜開著');
    mtimes[a] = 2;
    await log.ticks[0].fn();
    got = await lines();
    assert.ok(got.includes('▌▾ 本輪 TODO 2/3'), got.join('\n'));
    assert.ok(got.includes('● 甲｜開著 (a-1)'), got.join('\n'));
});

test('a pick whose title alone changed redraws the pane, and writePane puts the picks in the Pane file', async () => {
    const hooks = await wired();
    const cfg = 'C:/cfg';
    const mine = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'], configDir: cfg, todo: ['a-1', 'b-2', 'c-3'] };
    const { $, log, store, mtimes } = fake({
        [ROOT + '/.fankeel/sessions/' + SID + '.json']: JSON.stringify(mine),
        [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }),
        [ROOT + '/.fankeel/docs.json']: JSON.stringify({ buckets: [{ path: 'docs/todo', role: 'todo' }] }),
        [ROOT + '/docs/todo/a-1.md']: todoFile('ready', '甲｜開著'),
        [ROOT + '/docs/todo/b-2.md']: todoFile('done', '乙｜關了'),
    });
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const rec = JSON.parse(store[ROOT + '/.fankeel/build/pane/' + SID + '.json']);
    assert.ok(rec.rows.some((r) => r.text.trim() === '▌▾ 本輪 TODO 1/3'), rec.rows.map((r) => r.text).join(' | '));
    // b-2 is done, so the open list is the same: only the picks differ.
    const b = ROOT + '/docs/todo/b-2.md';
    const before = log.invalidated;
    store[b] = todoFile('done', '乙｜改了名');
    mtimes[b] = 2;
    await log.ticks[0].fn();
    assert.ok(log.invalidated > before, 'invalidated ' + before + ' -> ' + log.invalidated);
});

test('a TODO listing that throws gives picks null: the head reads … and the Pane file head reads … too', async () => {
    const hooks = await wired();
    const cfg = 'C:/cfg';
    const mine = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'], configDir: cfg, todo: ['a-1', 'b-2'] };
    const { $, log, store } = fake({
        [ROOT + '/.fankeel/sessions/' + SID + '.json']: JSON.stringify(mine),
        [cfg + '/fankeel/serve.json']: JSON.stringify({ pid: 1, port: 28888, url: STATION, started: 1 }),
        [ROOT + '/.fankeel/docs.json']: JSON.stringify({ buckets: [{ path: 'docs/todo', role: 'todo' }] }),
        [ROOT + '/docs/todo/a-1.md']: todoFile('ready', '甲｜開著'),
    });
    const list = $.fs.list;
    $.fs.list = async (dir) => { if (dir.endsWith('/docs/todo')) throw new Error('EIO'); return list(dir); };
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const got = (await hooks['ui.render']($, { viewport: { columns: 44, rows: 120 } })).children.map((r) => texts(r).join('').trim());
    assert.ok(got.includes('▌▾ 本輪 TODO …'), got.join('\n'));
    assert.ok(!got.some((l) => l.includes('讀不到')), got.join('\n'));
    const rec = JSON.parse(store[ROOT + '/.fankeel/build/pane/' + SID + '.json']);
    assert.ok(rec.rows.some((r) => r.text.trim() === '▌▾ 本輪 TODO …'), rec.rows.map((r) => r.text).join(' | '));
});
