'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ledger = require('../lib/ledger.js');
const plantasks = require('../lib/plantasks.js');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-status.ts')).href);
const ID = 'f0a58f35-ae39-4954-89d6-e0b9129a4082';
const NOW = Date.parse('2026-10-11T00:00:00.000Z');
const HOUR = 3600000;
const entry = {
    task: 'fankeel 面板 mod：把任務／階段狀態做成隨 plugin 出貨的 Claude Code mod Pane',
    class: 'architectural',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'],
    stage: 'design',
    active: true,
    guard: 'deny',
    next: '畫 mockup，等使用者看過再進 plan',
    notes: ['Pane 由 /fankeel-panel 開', 'gate 區塊沿用 2026-10-09 核准的設計'],
    claims: ['hooks/mod.ts', 'hooks/pane.ts', 'tests/pane.test.js', 'docs/a/very/long/path/that/goes/on/and/on/file.md'],
    clock: { survey: [1000, 661000], design: [661000, null] },
    waited: { survey: 600000, design: 125000 },
    moves: [['survey', NOW - 49 * 60000, 1], ['design', NOW - 38 * 60000 - 5000, 2]],
};
const other = { id: 'aaaaaaaa-0000-4000-8000-000000000001', entry: { task: '站頁看得到對話全文', stage: 'build', active: true, claims: ['hooks/mod.ts'], updated: '2026-10-10T22:00:00.000Z' } };
const apart = { id: 'bbbbbbbb-0000-4000-8000-000000000002', entry: { task: 'x', stage: 'plan', active: true, claims: ['lib/x.js'] } };
const SECOND = '#8a8a8a';
const RAIL = { clash: '#d7af5f', away: '#d7af5f', gate: '#d7af5f', limits: SECOND, spend: SECOND, view: SECOND, ask: SECOND, tasks: SECOND, agents: SECOND, shells: SECOND, notes: SECOND, todo: SECOND, survey: SECOND, foot: '#585858' };
// A row as the Pane shows it: its segments touch.
const line = (row) => row.segs.map((seg) => seg.text).join('');
const drawn = (rows, block) => rows.filter((r) => r.block === block && r.segs.length);
const text = (rows, block) => drawn(rows, block).map(line);
// A block's rows without the cell each one opens with: its rail, or the space under it.
const body = (rows, block) => drawn(rows, block).map((r) => r.segs.slice(1));
const status = (m, over) => m.statusRows(Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 60, now: NOW }, over));
const blocksOf = (rows) => [...new Set(rows.map((r) => r.block))];

test('the frame is task, clash, notes, foot: a section\'s rail is on its first row alone, and every clash row keeps its own', async () => {
    const m = await load();
    const rows = status(m, { others: [other] });
    assert.deepEqual(blocksOf(rows), ['task', 'clash', 'notes', 'foot']);
    rows.forEach((row, i) => {
        if (!row.segs.length) return;
        const first = i === 0 || !rows[i - 1].segs.length;
        const rail = row.block === 'task' ? { text: '▌' } : { text: '▌', color: RAIL[row.block] };
        assert.deepEqual(row.segs[0], first || row.block === 'clash' ? rail : { text: ' ' }, line(row));
    });
    // The task 8 rows (its head, the title, next wrapped to two, the route's head, then the route wrapped to two), the clash 3, notes 3, the foot 3: the session, then the station and language buttons.
    assert.equal(rows.filter((r) => r.segs.length).map((r) => r.segs[0].text).join(''), '▌       ▌▌▌▌  ▌  ');
    assert.deepEqual(m.RAILS, RAIL);
});

test('one blank row sits above every block but the first, and belongs to the block under it', async () => {
    const m = await load();
    const rows = status(m, { others: [other] });
    assert.ok(rows[0].segs.length && rows[rows.length - 1].segs.length);
    const blanks = rows.map((r, i) => (r.segs.length ? -1 : i)).filter((i) => i >= 0);
    assert.equal(blanks.length, 3);
    for (const i of blanks) {
        assert.equal(rows[i].block, rows[i + 1].block);
        assert.notEqual(rows[i].block, rows[i - 1].block);
    }
});

test('the task block is the title whole and bold, then next: whole, then the route, with no minutes', async () => {
    const m = await load();
    assert.deepEqual(body(status(m), 'task').slice(0, 5), [
        [{ text: '▾ 任務', color: SECOND, bold: true, press: 'fold', fold: 'task' }],
        [{ text: 'fankeel 面板 mod：把任務／階段狀態做成隨', bold: true }],
        [{ text: 'plugin 出貨的 Claude Code mod Pane', bold: true }],
        [{ text: '下一步：', color: SECOND }, { text: ' 畫 mockup，等使用者看過再進' }],
        [{ text: 'plan' }],
    ]);
    assert.deepEqual(text(status(m, { cols: 31 }), 'task').slice(0, 6), [
        '▌▾ 任務',
        ' fankeel 面板 mod：把任務／階段',
        ' 狀態做成隨 plugin 出貨的',
        ' Claude Code mod Pane',
        ' 下一步： 畫 mockup，等使用者看',
        ' 過再進 plan',
    ]);
    const seen = text(status(m), 'task').slice(1, 4).join('\n');
    assert.doesNotMatch(seen, /▸|survey|\[design\]|本站|上站|等你/);
    // Sixty CJK characters and no space: four full rows of thirty cells, nothing cut.
    const long = '把一個很長的任務標題折成好幾行而不是截斷'.repeat(3);
    const rows = text(status(m, { entry: Object.assign({}, entry, { task: long, next: '', route: [] }), cols: 31 }), 'task').slice(1);
    assert.equal(rows.length, 4);
    assert.equal(rows.map((row) => row.slice(1)).join(''), long);
    assert.ok(rows.every((row) => m.width(row) === 31), rows.join(' | '));
    assert.deepEqual(text(status(m, { entry: Object.assign({}, entry, { task: '' }) }), 'task')[1], ' —');
});

test('the route row names the stations in order: those behind green, the current one bold and uncoloured, those ahead grey; no session or quota block', async () => {
    const m = await load();
    const route = ['survey', 'design', 'build', 'verify', 'land'];
    const rows = status(m, { entry: Object.assign({}, entry, { route, stage: 'build' }) });
    const stations = body(rows, 'task').pop().filter((seg) => route.includes(seg.text));
    assert.deepEqual(stations.map((seg) => seg.text), route);
    assert.deepEqual(stations.filter((seg) => seg.bold).map((seg) => seg.text), ['build']);
    assert.deepEqual(stations.map((seg) => seg.color), ['#87af5f', '#87af5f', undefined, '#878787', '#878787']);
    assert.equal(text(rows, 'task').pop(), ' survey › design › build › verify › land');
    assert.ok(body(rows, 'task').pop().filter((seg) => seg.text === ' › ').every((seg) => seg.color === '#878787'));
    assert.ok(rows.every((r) => r.block !== 'session' && r.block !== 'quota'));
    // A route that is empty, or has not the stage, draws no row; a narrow pane wraps between stations.
    const rowsOf = (over, cols) => text(status(m, { entry: Object.assign({}, entry, { next: '' }, over), cols }), 'task').length;
    assert.equal(rowsOf({ route, stage: 'build' }, 41), 5);
    assert.equal(rowsOf({ route: [], stage: 'build' }, 41), 3);
    assert.equal(rowsOf({ route, stage: 'plan' }, 41), 3);
    assert.deepEqual(text(status(m, { entry: Object.assign({}, entry, { next: '', task: 't', route, stage: 'build' }), cols: 22 }), 'task'), ['▌▾ 任務', ' t', ' ▾ 路線 第 3/5 站', ' survey › design', ' build › verify › land']);
});

test('the clash block is each file a neighbour holds too, then that neighbour\'s task, stage and how long since it moved', async () => {
    const m = await load();
    const clash = (others, cols) => status(m, { others, cols: cols || 41 });
    assert.deepEqual(drawn(clash([other]), 'clash'), [
        { block: 'clash', segs: [{ text: '▌', color: '#d7af5f' }, { text: '⚑ 撞檔', color: '#d7af5f', bold: true }] },
        { block: 'clash', segs: [{ text: '▌', color: '#d7af5f' }, { text: '⚑ hooks/mod.ts', color: '#d7af5f', bold: true }] },
        { block: 'clash', segs: [{ text: '▌', color: '#d7af5f' }, { text: '  站頁看得到對話全文' }, { text: ' @ build · 2h', color: SECOND }], who: other.id },
    ]);
    const second = { id: 'cccccccc-0000-4000-8000-000000000003', entry: { task: 'y', stage: 'plan', active: true, claims: ['tests/pane.test.js', 'hooks/mod.ts', 'lib/y.js'], updated: new Date(NOW - 12 * 60000).toISOString() } };
    assert.deepEqual(text(clash([other, second]), 'clash'), [
        '▌⚑ 撞檔', '▌⚑ hooks/mod.ts', '▌  站頁看得到對話全文 @ build · 2h', '▌  y @ plan · 12m',
        '▌⚑ tests/pane.test.js', '▌  y @ plan · 12m',
    ]);
    const who = (others) => [...new Set(drawn(clash(others), 'clash').filter((r) => r.who).map((r) => r.who))];
    assert.deepEqual(who([other, second, apart]), [other.id, second.id]);
    assert.deepEqual(text(clash([apart]), 'clash'), []);
    assert.deepEqual(text(clash([]), 'clash'), []);
    const aged = (updated) => line(drawn(clash([{ id: other.id, entry: Object.assign({}, other.entry, { updated }) }]), 'clash')[2]);
    assert.equal(aged(new Date(NOW - 59 * 60000).toISOString()), '▌  站頁看得到對話全文 @ build · 59m');
    assert.equal(aged(new Date(NOW - 60 * 60000).toISOString()), '▌  站頁看得到對話全文 @ build · 1h');
    assert.equal(aged(new Date(NOW + HOUR).toISOString()), '▌  站頁看得到對話全文 @ build · 0m');
    assert.equal(aged('soon'),'▌  站頁看得到對話全文 @ build');
    assert.equal(aged(undefined), '▌  站頁看得到對話全文 @ build');
    const deep = { id: 'dddddddd-0000-4000-8000-000000000004', entry: { task: '一個很長很長的任務標題，'.repeat(4), stage: 'build', active: true, scope: [entry.claims[3]], updated: other.entry.updated } };
    const [, file, holder] = text(clash([deep], 31), 'clash');
    assert.ok(file.startsWith('▌⚑ …') && file.endsWith('file.md') && m.width(file) <= 31, file);
    assert.ok(holder.endsWith('… @ build · 2h') && m.width(holder) <= 31, holder);
});

test('notes are the newest three, each under the notes heading', async () => {
    const m = await load();
    const many = Object.assign({}, entry, { notes: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] });
    assert.deepEqual(text(status(m, { entry: many }), 'notes'), ['▌筆記', ' · e', ' · f', ' · g']);
    assert.deepEqual(body(status(m), 'notes'), [
        [{ text: '筆記', color: SECOND, bold: true }],
        [{ text: '· Pane 由 /fankeel-panel 開' }],
        [{ text: '· gate 區塊沿用 2026-10-09 核准的設計' }],
    ]);
    assert.deepEqual(text(status(m, { entry: Object.assign({}, entry, { notes: [] }) }), 'notes'), []);
});

test('foot is the session and how to close the pane; a probe is drawn above it, whole, and is never dropped', async () => {
    const m = await load();
    const off = { text: 'station 未啟動', color: SECOND };
    const lang = { text: '換語言：中→EN', press: 'lang' };
    assert.deepEqual(body(status(m), 'foot'), [[{ text: 'f0a58f35 · /fankeel-panel 關閉', color: SECOND }], [off], [lang]]);
    const probe = 'surfaces [terminal, desktop] · surface terminal';
    assert.deepEqual(body(status(m, { cols: 61, probe }), 'foot'), [
        [{ text: probe, color: SECOND }],
        [{ text: 'f0a58f35 · /fankeel-panel 關閉', color: SECOND }],
        [off],
        [lang],
    ]);
    assert.equal(status(m, { cols: 61, probe }).length, status(m, { cols: 61 }).length + 1, 'the probe is its own block, or more than a row');
    assert.deepEqual(text(status(m, { cols: 31, probe }), 'foot'), ['▌surfaces [terminal, desktop] ·', ' surface terminal', ' f0a58f35 · /fankeel-panel 關閉', ' station 未啟動', ' 換語言：中→EN']);
    assert.deepEqual(text(status(m, { cols: 61, room: -9, probe }), 'foot'), ['▌' + probe, ' f0a58f35 · /fankeel-panel 關閉', ' station 未啟動', ' 換語言：中→EN']);
    for (const none of [undefined, null, '']) assert.deepEqual(text(status(m, { probe: none }), 'foot'), ['▌f0a58f35 · /fankeel-panel 關閉', ' station 未啟動', ' 換語言：中→EN']);
});

test('no entry draws only the empty block, with no rail', async () => {
    const m = await load();
    const rows = status(m, { entry: null, others: [other], probe: 'surfaces [terminal]' });
    assert.deepEqual(rows, [
        { block: 'empty', segs: [{ text: '這個 session 沒有進行中的任務' }] },
        { block: 'empty', segs: [{ text: '/fankeel 開一個', color: SECOND }] },
        { block: 'empty', segs: [{ text: 'station 未啟動', color: SECOND }] },
        { block: 'empty', segs: [{ text: '換語言：中→EN', press: 'lang' }] },
    ]);
});

test('with no room notes go first; task, clash and foot never do', async () => {
    const m = await load();
    const rows = (room) => status(m, { others: [other], room });
    assert.equal(rows(60).length, 20);
    assert.deepEqual(blocksOf(rows(20)), ['task', 'clash', 'notes', 'foot']);
    assert.deepEqual(blocksOf(rows(19)), ['task', 'clash', 'foot']);
    assert.deepEqual(blocksOf(rows(-9)), ['task', 'clash', 'foot']);
    assert.equal(rows(-9).length, 16);
    for (const room of [20, 19, 16])assert.ok(rows(room).length <= room, room + ' < ' + rows(room).length);
});

test('no row is wider than the pane, and CJK counts two', async () => {
    const m = await load();
    assert.equal(m.width('ab面板'), 6);
    const long = { id: other.id, entry: Object.assign({}, other.entry, { task: '另一個很長的任務標題，'.repeat(6), claims: entry.claims }) };
    for (const cols of [20, 30, 41, 88]) {
        for (const row of status(m, { others: [long], cols, probe: 'surfaces [terminal, desktop] · surface terminal' })) {
            assert.ok(m.width(line(row)) <= cols, cols + ' < ' + m.width(line(row)) + ': ' + line(row));
        }
    }
});

test('ledgerDoneIds counts what lib/ledger.js completed() counts, for the plan the ledger names', async () => {
    const { ledgerDoneIds } = await load();
    const claim = 'docs/90-agent/plans/2026-10-11-fankeel-pane.md';
    const body = [
        ledger.header(claim),
        ledger.planLine('585391352af5..9d4da4450a28'),
        '',
        'fankeel ledger — 3 groups over 5 tasks',
        ledger.fixLine('Task 2: a test pins the bounds', '0d4be9c..c743946'),
        ledger.completionLine(2, 'gate rows', '0d4be9c..c743946'),
        ledger.rulingLine('Task 1: complete is not a completion here', 'it is a ruling', 'nothing'),
        ledger.completionLine(1, 'status rows'),
        '  ' + ledger.completionLine(4, 'docs'),
        ledger.completionLine(2, 'gate rows, again'),
        'Task 7: completed later',
    ].join('\n') + '\n';
    assert.ok(ledger.owns(body, claim));
    assert.equal(ledgerDoneIds(body, claim).length, new Set(ledger.completed(body)).size);
    assert.equal(ledgerDoneIds(body, claim).length, 3);
    assert.equal(ledgerDoneIds(body.replace(/\n/g, '\r\n'), claim).length, 3);
    for (const foreign of ['docs/90-agent/plans/other.md', '2026-10-11-fankeel-pane.md']) {
        assert.equal(ledger.owns(body, foreign), false);
        assert.equal(ledgerDoneIds(body, foreign), null);
    }
    assert.equal(ledgerDoneIds('', claim), null);
});

test('planTasks counts the headings lib/plantasks.js parseTasks counts', async () => {
    const { planTasks } = await load();
    const fence = '`'.repeat(3);
    const body = ['# Plan', '', '## Global Constraints', '', '## Task 1: one', 'text', fence + 'md', '## Task 9: an example inside a fence', fence,
        '##  Task 2:  two', '### Task 3: a sub-heading', '## Task three: no number', '   ## Task 4: indented', '## Coverage', ''].join('\n');
    assert.equal(plantasks.parseTasks(body).length, 3);
    assert.equal(planTasks(body).length, plantasks.parseTasks(body).length);
    assert.equal(planTasks(body.replace(/\n/g, '\r\n')).length, 3);
    assert.equal(planTasks('').length, 0);
});

// A plan of `n` tasks named `task 1` on, `done` complete, `users` the user's own.
const planOf = (n, done, users) => ({ name: '2026-10-12-pane-band', done, tasks: Array.from({ length: n }, (_, i) => ({ n: i + 1, name: 'task ' + (i + 1), user: (users || []).includes(i + 1) })) });
// The same entry with a subagent out on its stage.
const busy = Object.assign({}, entry, { inflight: { stage: 'design', at: NOW - 12 * 60000 - 30000, group: 2 } });

test('planTasks reads the headings lib/plantasks.js parseTasks reads, and which of them are the user\'s', async () => {
    const { planTasks } = await load();
    const fence = '`'.repeat(3);
    const text = ['# Plan', '', '## Task 1: one', '', '**Dispatch:** implementer, sonnet — the code is in the plan.', '', 'text', '**Dispatch:** user — a later line is prose',
        fence + 'md', '## Task 9: an example inside a fence', '**Dispatch:** user', fence,
        '##  Task 2:  two', '', '**Dispatch:** User — run it by hand', '### Task 3: a sub-heading', '   ## Task 4: indented', 'no dispatch line here',
        '## Coverage', '**Dispatch:** user', ''].join('\n');
    const theirs = plantasks.parseTasks(text);
    assert.deepEqual(planTasks(text).map((t) => [t.n, t.name, t.user]), theirs.map((t) => [t.n, t.name, t.dispatch === 'user']));
    assert.deepEqual(planTasks(text), [{ n: 1, name: 'one', user: false, dispatch: 'implementer, sonnet' }, { n: 2, name: 'two', user: true, dispatch: 'User' }, { n: 4, name: 'indented', user: false, dispatch: '' }]);
    assert.deepEqual(planTasks(text.replace(/\n/g, '\r\n')), planTasks(text));
    assert.equal(planTasks(text).length, 3);
    assert.deepEqual(planTasks(''), []);
});

test('ledgerDoneIds names the tasks lib/ledger.js completed() names, ascending, for the plan the ledger is of', async () => {
    const { ledgerDoneIds } = await load();
    const claim = 'docs/90-agent/plans/2026-10-12-pane-band.md';
    const text = [ledger.header(claim), ledger.completionLine(2, 'b'), ledger.completionLine(1, 'a'), '  ' + ledger.completionLine(4, 'd'),
        ledger.completionLine(2, 'b, again'), 'Task 7: completed later'].join('\n') + '\n';
    assert.deepEqual(ledgerDoneIds(text, claim), [1, 2, 4]);
    assert.deepEqual(ledgerDoneIds(text, claim), [...new Set(ledger.completed(text).map(Number))].sort((a, b) => a - b));
    assert.deepEqual(ledgerDoneIds(text.replace(/\n/g, '\r\n'), claim), [1, 2, 4]);
    assert.equal(ledgerDoneIds(text, 'docs/90-agent/plans/other.md'), null);
    assert.equal(ledgerDoneIds('', claim), null);
    assert.equal(ledgerDoneIds(text, claim).length, 3);
});

test('six tasks or fewer are listed whole: done, open, and the user\'s own', async () => {
    const m = await load();
    const rows = status(m, { plan: planOf(5, [1, 2], [4]) });
    assert.deepEqual(body(rows, 'tasks'), [
        [{ text: '▾ 計畫步驟 2/5', color: SECOND, bold: true, press: 'fold', fold: 'tasks' }],
        [{ text: '●', color: '#87af5f' }, { text: ' 1 task 1', color: SECOND }],
        [{ text: '●', color: '#87af5f' }, { text: ' 2 task 2', color: SECOND }],
        [{ text: '○', color: '#878787' }, { text: ' 3 task 3' }],
        [{ text: '◐', color: '#d7af5f' }, { text: ' 4 task 4' }, { text: ' · 你的', color: SECOND }],
        [{ text: '○', color: '#878787' }, { text: ' 5 task 5' }],
    ]);
    assert.equal(drawn(status(m, { plan: planOf(6, []) }), 'tasks').length, 7);
    assert.deepEqual(text(status(m, { plan: planOf(3, [1, 9]) }), 'tasks')[0], '▌▾ 計畫步驟 1/3');
    assert.deepEqual(blocksOf(status(m, { others: [other], plan: planOf(5, []) })), ['task', 'clash', 'tasks', 'notes', 'foot']);
    assert.deepEqual(text(status(m, { plan: null }), 'tasks'), []);
});

test('an agent out on this stage is marked on the first open task that is not the user\'s, amber from twenty minutes', async () => {
    const m = await load();
    const out = (inflight, plan) => body(status(m, { entry: Object.assign({}, entry, { inflight }), plan: plan || planOf(5, [1, 2]) }), 'tasks');
    assert.deepEqual(out(busy.inflight)[3], [{ text: '◉', color: '#af87d7' }, { text: ' 3 task 3', bold: true }, { text: ' · 出去 12 分', color: '#af87d7' }]);
    assert.deepEqual(out(busy.inflight)[4], [{ text: '○', color: '#878787' }, { text: ' 4 task 4' }]);
    assert.deepEqual(out({ stage: 'design', at: NOW - 20 * 60000 + 1000 })[3][2], { text: ' · 出去 19 分', color: '#af87d7' });
    assert.deepEqual(out({ stage: 'design', at: NOW - 20 * 60000 })[3][2], { text: ' · 出去 20 分', color: '#d7af5f' });
    assert.deepEqual(out({ stage: 'design' })[3][2], { text: ' · 出去 ? 分', color: '#af87d7' });
    assert.deepEqual(out({ stage: 'survey', at: NOW - 60000 })[3], [{ text: '○', color: '#878787' }, { text: ' 3 task 3' }]);
    assert.deepEqual(out([{ stage: 'survey', at: NOW - 60000 }, { stage: 'design', at: NOW - 3 * 60000 }])[3][2], { text: ' · 出去 3 分', color: '#af87d7' });
    // Task 3 is the user's: the agent is out on the one after it.
    const mixed = out(busy.inflight, planOf(5, [1, 2], [3]));
    assert.deepEqual(mixed[3], [{ text: '◐', color: '#d7af5f' }, { text: ' 3 task 3' }, { text: ' · 你的', color: SECOND }]);
    assert.equal(mixed[4][0].text, '◉');
});

test('under ui.lang en the empty block, the foot and the folded tasks are English; unset is Chinese', async () => {
    const m = await load();
    assert.deepEqual(status(m, { entry: null, lang: 'en' }), [
        { block: 'empty', segs: [{ text: 'No task in progress in this session' }] },
        { block: 'empty', segs: [{ text: '/fankeel to start one', color: SECOND }] },
        { block: 'empty', segs: [{ text: 'station not running', color: SECOND }] },
        { block: 'empty', segs: [{ text: 'Lang: EN→雙語', press: 'lang' }] },
    ]);
    assert.deepEqual(text(status(m, { lang: 'en' }), 'foot'), ['▌f0a58f35 · /fankeel-panel to close', ' station not running', ' Lang: EN→雙語']);
    assert.deepEqual(text(status(m, { entry: busy, plan: planOf(13, [1, 2, 3, 4], [13]), lang: 'en' }), 'tasks'), [
        '▌▾ plan steps 4/13',
        ' ✓ 4 done',
        ' ◉  5 task 5 · out 12 min',
        ' ○  6 task 6',
        ' ○  7 task 7',
        ' ○ 6 more, 1 yours',
    ]);
    assert.deepEqual(status(m, { lang: 'zh' }), status(m));
});

test('more than six tasks fold to the count done, the first open task and the two after it, and how many are left', async () => {
    const m = await load();
    assert.deepEqual(text(status(m, { entry: busy, plan: planOf(13, [1, 2, 3, 4], [13]) }), 'tasks'), [
        '▌▾ 計畫步驟 4/13',
        ' ✓ 完成 4',
        ' ◉  5 task 5 · 出去 12 分',
        ' ○  6 task 6',
        ' ○  7 task 7',
        ' ○ 還有 6 個，1 個是你的',
    ]);
    assert.deepEqual(body(status(m, { plan: planOf(13, [1, 2, 3, 4]) }), 'tasks').slice(1).filter((segs) => /完成|還有/.test(segs[1].text)), [
        [{ text: '✓', color: '#87af5f' }, { text: ' 完成 4', color: SECOND }],
        [{ text: '○', color: '#878787' }, { text: ' 還有 6 個', color: SECOND }],
    ]);
    assert.deepEqual(text(status(m, { plan: planOf(7, []) }), 'tasks'), ['▌▾ 計畫步驟 0/7', ' ○ 1 task 1', ' ○ 2 task 2', ' ○ 3 task 3', ' ○ 還有 4 個']);
    // Complete out of order: the window is still the first three that are open.
    assert.deepEqual(text(status(m, { plan: planOf(8, [1, 3, 8]) }), 'tasks'), ['▌▾ 計畫步驟 3/8', ' ✓ 完成 3', ' ○ 2 task 2', ' ○ 4 task 4', ' ○ 5 task 5', ' ○ 還有 2 個']);
    assert.deepEqual(text(status(m, { plan: planOf(9, [1, 2, 3, 4, 5, 6, 7, 8]) }), 'tasks'), ['▌▾ 計畫步驟 8/9', ' ✓ 完成 8', ' ○ 9 task 9']);
    assert.deepEqual(text(status(m, { plan: planOf(7, [1, 2, 3, 4, 5, 6, 7]) }), 'tasks'), ['▌▾ 計畫步驟 7/7', ' ✓ 完成 7']);
    // Three open is the window exactly; four open leaves one.
    assert.deepEqual(text(status(m, { plan: planOf(7, [1, 2, 3, 4]) }), 'tasks').slice(2), [' ○ 5 task 5', ' ○ 6 task 6', ' ○ 7 task 7']);
    assert.deepEqual(text(status(m, { plan: planOf(8, [1, 2, 3, 4]) }), 'tasks').slice(-1), [' ○ 還有 1 個']);
    assert.equal(drawn(status(m, { plan: planOf(7, [1]) }), 'tasks').length, 6);
});

test('thirty tasks never take more than seven rows, however many are done', async () => {
    const m = await load();
    for (let done = 0; done <= 30; done++) {
        const rows = drawn(status(m, { entry: busy, plan: planOf(30, Array.from({ length: done }, (_, i) => i + 1), [29, 30]) }), 'tasks');
        assert.ok(rows.length <= 7, done + ' done: ' + rows.length + ' rows');
        assert.equal(line(rows[0]), '▌▾ 計畫步驟 ' + done + '/30');
    }
});

test('with no ledger there is no tasks block, whether or not an agent is out on this stage', async () => {
    const m = await load();
    const out = (inflight, plan) => body(status(m, { entry: Object.assign({}, entry, { inflight }), plan: plan || null }), 'tasks');
    assert.deepEqual(out(busy.inflight), []);
    assert.deepEqual(out({ stage: 'design' }), []);
    assert.deepEqual(out(busy.inflight, planOf(0, [])), []);
    assert.deepEqual(out(undefined), []);
});

test('a long task name is cut so its row, tail and all, stays inside the pane', async () => {
    const m = await load();
    const long = planOf(5, [1], [4]);
    for (const t of long.tasks) t.name = '把一個很長的任務名稱寫在這裡 ' + t.n;
    for (const cols of [31, 41]) {
        const rows = drawn(status(m, { entry: busy, plan: long, cols }), 'tasks');
        for (const row of rows) assert.ok(m.width(line(row)) <= cols, cols + ' < ' + m.width(line(row)) + ': ' + line(row));
        assert.ok(line(rows[2]).endsWith('… · 出去 12 分'), line(rows[2]));
        assert.ok(line(rows[4]).endsWith('… · 你的'), line(rows[4]));
    }
});

test('a task row names who it went to: the subagent whose title names the task, its model, minutes and tokens; else the plan\'s Dispatch model', async () => {
    const m = await load();
    const plan = { name: 'p', done: [1], tasks: [
        { n: 1, name: 'one', user: false, dispatch: 'implementer, sonnet' },
        { n: 2, name: 'two', user: false, dispatch: 'implementer, opus, high' },
        { n: 3, name: 'three', user: false, dispatch: 'in-session' },
    ] };
    const agent = (id, title, at, end, tokens) => ({ id, title, type: 'fankeel:fankeel-implementer', model: 'sonnet 5.5', effort: 'medium', at, end, tokens, kids: [] });
    const agents = [agent('a2', 'Task 2: two', NOW - 7 * 60000, null, 12345), agent('a1', 'Task 1: one', NOW - 30 * 60000, NOW - 20 * 60000, 800)];
    assert.deepEqual(text(status(m, { plan, agents }), 'tasks'), [
        '▌▾ 計畫步驟 1/3',
        ' ● 1 one · sonnet 5.5 · 10 分 · 800',
        ' ◉ 2 two · sonnet 5.5 · 7 分 · 12.3k',
        ' ○ 3 three · in-session',
    ]);
    assert.deepEqual(body(status(m, { plan, agents }), 'tasks')[2], [{ text: '◉', color: '#af87d7' }, { text: ' 2 two', bold: true }, { text: ' · sonnet 5.5 · 7 分 · 12.3k', color: '#af87d7' }]);
    // No agent yet: the plan's model.
    assert.deepEqual(text(status(m, { plan }), 'tasks').slice(1), [' ● 1 one · sonnet', ' ○ 2 two · opus', ' ○ 3 three · in-session']);
    // An agent under another counts too, and the newest naming the task wins.
    const parent = agent('p', 'group 1', NOW - 40 * 60000, null, null);
    parent.kids = [agent('old', 'implement task 3', NOW - 9 * 60000, NOW - 8 * 60000, null), agent('k', 'implement task 3', NOW - 2 * 60000, null, null)];
    assert.equal(text(status(m, { plan, agents: [parent] }), 'tasks')[3], ' ◉ 3 three · sonnet 5.5 · 2 分');
    assert.equal(m.agentOf([parent], 2), null);
    assert.deepEqual([m.dispatchModel('implementer, opus, high'), m.dispatchModel('in-session — why'), m.dispatchModel('user'), m.dispatchModel('')], ['opus', 'in-session', '', '']);
});

const context = { tokens: 212000, at: 450000 };

test('the Pane draws no context block at any count: the band carries the context', async () => {
    const m = await load();
    for (const tokens of [212000, 360000, 450000, 463000]) {
        assert.deepEqual(text(status(m, { context: { tokens, at: 450000 } }), 'context'), []);
        assert.deepEqual(text(status(m, { context: { tokens, at: Infinity } }), 'context'), []);
    }
});

test('every section of the whole Pane carries one rail, its first row\'s, at any width and however the rows are dropped', async () => {
    const m = await load();
    const whole = (over) => status(m, Object.assign({ entry: busy, others: [other], plan: planOf(13, [1, 2], [13]), probe: 'surfaces [terminal]' }, over));
    const rows = whole({});
    assert.deepEqual(blocksOf(rows), ['task', 'clash', 'tasks', 'notes', 'foot']);
    for (const block of ['task', 'tasks', 'notes', 'foot']) {
        const [head, ...under] = drawn(rows, block);
        assert.deepEqual(head.segs[0], block === 'task' ? { text: '▌' } : { text: '▌', color: RAIL[block] }, block);
        assert.ok(under.length > 0, block + ' is one row: nothing under its rail was looked at');
        for (const row of under) assert.deepEqual(row.segs[0], { text: ' ' }, line(row));
    }
    for (const row of drawn(rows, 'clash')) assert.deepEqual(row.segs[0], { text: '▌', color: '#d7af5f' }, line(row));
    // A tasks block cut to its title row, and the task block's first row, are still first rows.
    assert.deepEqual(text(whole({ room: -9 }), 'tasks'), ['▌▾ 計畫步驟 2/13 · 列數不夠']);
    for (const cols of [20, 30, 41, 88]) {
        for (const room of [60, 20, -9]) {
            const seen = whole({ cols, room });
            seen.forEach((row, i) => {
                if (!row.segs.length) return;
                const first = i === 0 || !seen[i - 1].segs.length;
                assert.equal(row.segs[0].text, first || row.block === 'clash' ? '▌' : ' ', cols + '/' + room + ': ' + line(row));
                assert.ok(m.width(line(row)) <= cols, cols + ' < ' + m.width(line(row)) + ': ' + line(row));
            });
        }
    }
});

test('with no room the blocks go in the order notes, the tasks window', async () => {
    const m = await load();
    const rows = (room) => status(m, { others: [other], plan: planOf(5, [1, 2]), room });
    const all = ['task', 'clash', 'tasks', 'notes', 'foot'];
    // 27 rows: the task 8, the clash 3, tasks 6, notes 3, the foot 3, and four blank rows between.
    assert.equal(rows(60).length, 27);
    assert.deepEqual(blocksOf(rows(27)), all);
    assert.deepEqual(blocksOf(rows(26)), ['task', 'clash', 'tasks', 'foot']);
    assert.equal(drawn(rows(23), 'tasks').length, 6);
    assert.deepEqual(text(rows(22), 'tasks'), ['▌▾ 計畫步驟 2/5 · 列數不夠']);
    assert.deepEqual(blocksOf(rows(-9)), ['task', 'clash', 'tasks', 'foot']);
    assert.equal(rows(-9).length, 18);
    for (const room of [27, 26, 23, 22, 18]) assert.ok(rows(room).length <= room, room + ' < ' + rows(room).length);
});

test('a block the entry lacks is skipped, not removed in its place: with no notes, tasks or clash in a room too small, the task and the foot stay', async () => {
    const m = await load();
    const bare = Object.assign({}, entry, { notes: [], claims: [] });
    assert.deepEqual(blocksOf(status(m, { entry: bare, room: -9 })), ['task', 'foot']);
    assert.deepEqual(blocksOf(status(m, { entry: bare, context, room: -9 })), ['task', 'foot']);
    assert.ok(text(status(m, { entry: bare, room: -9 }), 'foot').length > 0);
});

test('no row of the whole Pane is wider than it, at any width', async () => {
    const m = await load();
    const long = { id: other.id, entry: Object.assign({}, other.entry, { task: '另一個很長的任務標題，'.repeat(6), claims: entry.claims }) };
    for (const cols of [20, 30, 41, 88]) {
        for (const ctx of [context, { tokens: 463000, at: 450000 }]) {
            const todos = ['ready', 'decision', 'blocked', 'watch'].map((state, i) => ({ id: 't-' + i, title: '一個很長的 TODO 標題 ' + i, state }));
            const agents = [{ id: 'a1', title: 'task 13 build', type: 'fankeel:fankeel-implementer', model: 'sonnet 5.5', effort: 'high', at: NOW - 60000, end: null, tokens: 1000, kids: [] }];
            for (const row of status(m, { entry: busy, others: [long], plan: planOf(13, [1, 2], [13]), context: ctx, cols, agents, todos, pkey: 'F:/ws', station: 'http://127.0.0.1:28888/' })) {
                // The terminal draws each Button four cells wider than its label.
                const cells = m.width(line(row)) + 4 * row.segs.filter((seg) => seg.press).length;
                assert.ok(cells <= cols, cols + ' < ' + cells + ': ' + line(row));
            }
        }
    }
});

test('the agents block is a tree: the counts, ○ running, ● stopped, └ under its parent, the model, effort and tokens on each', async () => {
    const { statusRows } = await load();
    const kid = { id: 'r1', title: 'Patrol check group C', type: 'fankeel:fankeel-reader', model: 'sonnet 5.5', effort: 'low', at: NOW - 8 * 60000, end: NOW - 2 * 60000, tokens: null, kids: [] };
    const root = { id: 'b1', title: 'survey stage agent', type: 'fankeel:fankeel-brain', model: 'opus 5.5', effort: 'high', at: NOW - 10 * 60000, end: null, tokens: 79418, kids: [kid] };
    const base = { id: ID, entry, others: [], plan: null, cols: 60, room: 60, now: NOW };
    const text = (r) => r.segs.map((s) => s.text).join('');
    const block = statusRows({ ...base, agents: [root] }).filter((r) => r.block === 'agents' && r.segs.length).map(text);
    assert.deepEqual(block, [
        '▌▾ 代理  1 在跑 · 1 完成',
        ' ○ survey stage agent · opus 5.5 · high · 10 分 · 79.4k',
        '  └ ● Patrol check group C · sonnet 5.5 · low · 6 分',
    ]);
    assert.ok(!statusRows(base).some((r) => r.block === 'agents'));
    assert.ok(!statusRows({ ...base, agents: [] }).some((r) => r.block === 'agents'));
});

test('the agents block opens under a ▾ head and folds to it under ▸, its counts beside the head', async () => {
    const { statusRows } = await load();
    const root = { id: 'b1', title: 'survey stage agent', type: '', model: 'opus 5.5', effort: 'high', at: NOW - 10 * 60000, end: null, tokens: null, kids: [] };
    const base = { id: ID, entry, others: [], plan: null, cols: 60, room: 60, now: NOW, agents: [root] };
    const rows = (over) => statusRows(Object.assign({}, base, over)).filter((r) => r.block === 'agents' && r.segs.length);
    assert.deepEqual(rows({})[0].segs[1], { text: '▾ 代理', color: SECOND, bold: true, press: 'fold', fold: 'agents' });
    assert.equal(rows({}).length, 2);
    const folded = rows({ folded: { agents: true } });
    assert.deepEqual(folded.map((r) => r.segs.map((s) => s.text).join('')), ['▌▸ 代理  1 在跑 · 0 完成']);
    assert.deepEqual(folded[0].segs[1], { text: '▸ 代理', color: SECOND, bold: true, press: 'fold', fold: 'agents' });
});

test('the agents block lists six roots and three under each, and folds the rest', async () => {
    const { statusRows } = await load();
    const node = (id, kids = []) => ({ id, title: id, type: '', model: 'sonnet 5.5', effort: 'medium', at: NOW - 60000, end: null, kids });
    const roots = [node('a', ['k1', 'k2', 'k3', 'k4', 'k5'].map((k) => node(k))), ...['b', 'c', 'd', 'e', 'f', 'g', 'h'].map((id) => node(id))];
    const text = (r) => r.segs.map((s) => s.text).join('');
    const block = statusRows({ id: ID, entry, others: [], plan: null, cols: 60, room: 80, now: NOW, agents: roots }).filter((r) => r.block === 'agents' && r.segs.length).map(text);
    assert.equal(block.filter((t) => / ○ [a-h] /.test(t)).length, 6);
    assert.equal(block.filter((t) => /├|└ ○/.test(t)).length, 3);
    assert.ok(block.includes('  └ 還有 2 個'));
    assert.equal(block[block.length - 1], ' 還有 2 個');
});

test('the foot has one station button for this session and one language button, side by side where they fit, and no url row', async () => {
    const m = await load();
    const url = 'http://127.0.0.1:28888/';
    const station = { text: '開啟 station', press: 'station', to: '#/s/' + ID };
    const lang = { text: '換語言：中→EN', press: 'lang' };
    assert.deepEqual(body(status(m, { station: url }), 'foot').slice(-1), [[station, { text: ' ' }, lang]]);
    const pressed = (rows) => rows.flatMap((r) => r.segs).filter((s) => s.press === 'station' || s.press === 'lang');
    assert.deepEqual(pressed(status(m, { station: url })).map((s) => s.press), ['station', 'lang']);
    assert.ok(!text(status(m, { station: url }), 'foot').join('\n').includes(url));
    // Too narrow for both beside each other: one to a row.
    assert.deepEqual(body(status(m, { station: url, cols: 31 }), 'foot').slice(-2), [[station], [lang]]);
    const empty = status(m, { entry: null, others: [], station: url });
    assert.deepEqual(empty.slice(-1), [{ block: 'empty', segs: [station, { text: ' ' }, lang] }]);
    assert.deepEqual(pressed(status(m, { entry: null, others: [], station: null })).map((s) => s.press), ['lang']);
});

test('under zh the Pane draws none of the English the string table now owns: tasks, shells, Ready, notes', async () => {
    const m = await load();
    const all = { plan: planOf(5, [1]), agents: [tabAgent(1)], shells: [tabShell(1)], todos: [{ id: 'a', title: 'a', state: 'ready' }, { id: 'b', title: 'b', state: 'blocked' }, { id: 'c', title: 'c', state: 'watch' }, { id: 'd', title: 'd', state: 'decision' }], pkey: 'F:/ws', station: 'http://127.0.0.1:28888/', cols: 60, main: { model: 'opus 5.5', effort: null, spend: null } };
    const seen = status(m, all).map(line).join('\n');
    assert.doesNotMatch(seen.replaceAll('全部 TODO', ''), /next:|main|tasks|shells|Ready|Blocked|Watch|decision|notes|route|agents|todo/i);
    for (const word of ['計畫步驟', '背景終端', '可做', '卡住', '觀察', '待決定', '筆記', '路線', '代理', '全部 TODO', '任務', '下一步', '主對話']) assert.ok(seen.includes(word), word);
    // The overview's count row too.
    const overview = status(m, { ...all, tab: 'overview' });
    assert.doesNotMatch(overview.map(line).join('\n').replaceAll('全部 TODO', ''), /tasks|shells|notes|route|agents|todo/i);
    assert.deepEqual(text(overview, 'summary'), ['▌計畫步驟 1/5', ' 代理 1', ' 背景終端 1', ' 筆記 2']);
    // And in English they are the table's English.
    assert.match(status(m, { plan: planOf(5, [1]), lang: 'en' }).map(line).join('\n'), /plan steps 1\/5/);
});

test('route and tasks open under a ▾ head and fold to it under ▸, the route head naming the stage', async () => {
    const m = await load();
    const plan = planOf(5, [1, 2], [4]);
    const heads = (rows) => rows.flatMap((r) => r.segs.filter((s) => s.press === 'fold')).map((s) => [s.fold, s.text]);
    const open = status(m, { plan });
    assert.deepEqual(heads(open), [['task', '▾ 任務'], ['route', '▾ 路線 第 2/7 站'], ['tasks', '▾ 計畫步驟 2/5']]);
    assert.deepEqual(open.flatMap((r) => r.segs).find((s) => s.fold === 'route'), { text: '▾ 路線 第 2/7 站', color: SECOND, bold: true, press: 'fold', fold: 'route' });
    const folded = status(m, { plan, folded: { route: true, tasks: true } });
    assert.deepEqual(heads(folded), [['task', '▾ 任務'], ['route', '▸ 路線 第 2/7 站 design'], ['tasks', '▸ 計畫步驟 2/5']]);
    // Folded, each block is its head row: the two route rows and the task rows go, the title and next: stay.
    assert.deepEqual(text(folded, 'tasks'), ['▌▸ 計畫步驟 2/5']);
    assert.equal(drawn(folded, 'task').length, drawn(open, 'task').length - 2);
    assert.ok(!text(folded, 'task').some((t) => t.includes(' › ')));
    assert.deepEqual(heads(status(m, { plan, folded: { tasks: true } })), [['task', '▾ 任務'], ['route', '▾ 路線 第 2/7 站'], ['tasks', '▸ 計畫步驟 2/5']]);
    // A stage that is not on the route draws no route and no head.
    assert.deepEqual(heads(status(m, { entry: Object.assign({}, entry, { stage: 'nowhere' }) })), [['task', '▾ 任務']]);
});

test('the TODO block is a fold head counting the open entries in 條, then each state that has entries: with a station a Button opening the station on that state, with none grey words and one hint row; no title is listed', async () => {
    const m = await load();
    const url = 'http://127.0.0.1:28888/';
    const pkey = 'F:/ws/app';
    const todos = [...Array.from({ length: 8 }, (_, i) => ({ id: 'r-' + (i + 1), title: 'ready ' + (i + 1), state: 'ready' })),
        { id: 'b-1', title: 'blocked 1', state: 'blocked' }, { id: 'w-1', title: 'watch 1', state: 'watch' }];
    const at = '#/p/F%3A%2Fws%2Fapp/todo/';
    const sp = { text: ' ' };
    const keys = [
        { text: '可做 8 條', press: 'todo', to: at + 'state%3Aready' },
        { text: '卡住 1 條', press: 'todo', to: at + 'state%3Ablocked' },
        { text: '觀察 1 條', press: 'todo', to: at + 'state%3Awatch' },
    ];
    const head = { text: '▾ 全部 TODO 10 條', color: SECOND, bold: true, press: 'fold', fold: 'todo' };
    // Wide: the three counts share one row, and `Needs a decision 0` is not drawn. Narrow: rows of two.
    assert.deepEqual(body(status(m, { station: url, todos, pkey, cols: 100 }), 'todo'), [[head], [keys[0], sp, keys[1], sp, keys[2]]]);
    assert.deepEqual(body(status(m, { station: url, todos, pkey, cols: 30 }), 'todo'), [[head], [keys[0], sp, keys[1]], [keys[2]]]);
    assert.ok(!text(status(m, { station: url, todos, pkey, cols: 100 }), 'todo').join('\n').includes('待決定'));
    for (const cols of [20, 30, 41, 60, 100]) {
        const rows = status(m, { station: url, todos, pkey, cols });
        assert.ok(drawn(rows, 'todo').length <= 3, cols + ': ' + text(rows, 'todo').join(' | '));
        assert.ok(!text(rows, 'todo').join('\n').includes('ready 1'));
        assert.ok(!rows.flatMap((r) => r.segs).some((s) => s.press === 'todoState'));
    }
    // Folded: the head alone. No station: grey counts and one hint row, no count pressed. No entries: no block.
    assert.deepEqual(text(status(m, { station: url, todos, pkey, folded: { todo: true } }), 'todo'), ['▌▸ 全部 TODO 10 條']);
    const off = status(m, { station: null, todos, pkey });
    assert.deepEqual(text(off, 'todo'), ['▌▾ 全部 TODO 10 條', ' 可做 8 條 卡住 1 條 觀察 1 條', ' 開監控站後，點一類看清單']);
    assert.ok(!off.flatMap((r) => r.segs).some((s) => s.press === 'todo'));
    assert.deepEqual(drawn(status(m, { station: url, todos: [], pkey }), 'todo'), []);
    assert.deepEqual(m.TODO_STATES.map((s) => s[0]), ['ready', 'decision', 'blocked', 'watch']);
});

test('with no room the TODO block goes first, down to its head row', async () => {
    const m = await load();
    const todos = Array.from({ length: 3 }, (_, i) => ({ id: 'a-' + i, title: 'entry ' + i, state: 'ready' }));
    const rows = (room) => status(m, { station: 'http://127.0.0.1:28888/', todos, pkey: 'F:/ws', room });
    const full = rows(60).length;
    // Only `ready` has entries, so the block is its head and one row of counts.
    assert.equal(drawn(rows(full), 'todo').length, 2);
    assert.deepEqual(text(rows(full - 1), 'todo'), ['▌▾ 全部 TODO 3 條 · 列數不夠']);
    assert.deepEqual(blocksOf(rows(full - 1)), ['task', 'notes', 'todo', 'foot']);
    assert.deepEqual(blocksOf(rows(-9)), ['task', 'todo', 'foot']);
});

test('with no room the agents\' own agents go before any block does, so the roots and the TODO keep their rows', async () => {
    const m = await load();
    const node = (id, kids = []) => ({ id, title: id, type: '', model: 'sonnet 5.5', effort: 'medium', at: NOW - 60000, end: null, kids });
    const agents = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => node(id, [1, 2, 3, 4].map((k) => node(id + k))));
    const todos = Array.from({ length: 3 }, (_, i) => ({ id: 'a-' + i, title: 'entry ' + i, state: 'ready' }));
    const rows = (room) => status(m, { station: 'http://127.0.0.1:28888/', todos, pkey: 'F:/ws', cols: 60, agents, room });
    const full = rows(80).length;
    // Six roots, three under each and a `└ 還有 1 個` row: 24 rows of their own agents.
    const cut = rows(full - 24);
    assert.deepEqual(text(cut, 'agents'), ['▌▾ 代理  30 在跑 · 0 完成', ...' ○ a· ○ b· ○ c· ○ d· ○ e· ○ f'.split('·').map((t) => t + ' · sonnet 5.5 · medium · 1 分')]);
    assert.equal(drawn(cut, 'todo').length, drawn(rows(80), 'todo').length);
    assert.deepEqual(blocksOf(cut), ['task', 'agents', 'notes', 'todo', 'foot']);
});

test('a head cut down by the room says 列數不夠; a head folded by hand does not', async () => {
    const m = await load();
    const agents = [{ id: 'a', title: 'a', type: '', model: 'm', effort: 'low', at: NOW - 60000, end: null, kids: [] }];
    const todos = [{ id: 't', title: 't', state: 'ready' }];
    const rows = (over) => status(m, Object.assign({ station: 'http://127.0.0.1:28888/', todos, pkey: 'F:/ws', cols: 60, agents }, over));
    const tight = rows({ room: -9 });
    assert.deepEqual(text(tight, 'agents'), ['▌▾ 代理  1 在跑 · 0 完成 · 列數不夠']);
    assert.deepEqual(body(tight, 'todo')[0].slice(-1), [{ text: ' · 列數不夠', color: SECOND }]);
    const folded = rows({ room: -9, folded: { agents: true, todo: true } });
    assert.deepEqual(text(folded, 'agents'), ['▌▸ 代理  1 在跑 · 0 完成']);
    assert.deepEqual(text(folded, 'todo'), ['▌▸ 全部 TODO 1 條']);
});

test('agentOf prefers the implementer: a newer reviewer whose title names the task does not cover its row', async () => {
    const m = await load();
    const node = (id, type, at) => ({ id, title: 'task 7 ' + id, type, model: 'm', effort: 'low', at, end: null, tokens: null, kids: [] });
    const impl = node('impl', 'fankeel:fankeel-implementer', NOW - 9000);
    const review = node('rev', 'fankeel:fankeel-reviewer', NOW - 1000);
    assert.equal(m.agentOf([impl, review], 7).id, 'impl');
    assert.equal(m.agentOf([review], 7).id, 'rev');
});

const MIN = 60000;
const shellOf = (id, command, at, end = null, code = null) => ({ id, command, at, end, code });
const shellsFixture = [
    shellOf('b1', 'node scripts/tune.js serve', NOW - 4 * MIN),
    shellOf('b2', 'node --test', NOW - MIN),
    shellOf('b3', 'node scripts/render.js', NOW - 20 * MIN, NOW - 11 * MIN, 1),
    shellOf('b4', 'git log', NOW - 30 * MIN, NOW - 18 * MIN, 0),
];
const oneAgent = [{ id: 'a1', title: 'shells mockup', type: '', model: 'opus 5.5', effort: 'high', at: NOW - MIN, end: null, tokens: null, kids: [] }];

test('the shells block sits under agents: running first, then the newest ended, three rows, the head counting them all', async () => {
    const m = await load();
    const rows = status(m, { agents: oneAgent, shells: shellsFixture, cols: 60 });
    const order = blocksOf(rows);
    assert.equal(order.indexOf('shells'), order.indexOf('agents') + 1);
    assert.deepEqual(text(rows, 'shells'), [
        '▌▾ 背景終端  2 在跑 · 2 結束',
        ' ○ node --test · 1 分',
        ' ○ tune.js serve · 4 分',
        ' ● render.js · 9 分 · 結束碼 1',
    ]);
    // A non-zero exit is the flag's red; the running mark is OUT's, the ended one DONE's.
    const shown = body(rows, 'shells');
    assert.deepEqual(shown[3][shown[3].length - 1], { text: '結束碼 1', color: '#ff5f5f' });
    assert.equal(shown[1][0].color, m.OUT);
    assert.equal(shown[3][0].color, m.DONE);
});

test('the shells block: exit 0 is dim, a shell with no code says 結束, folded is the head alone, none draws no block', async () => {
    const m = await load();
    const ended = [shellOf('b4', 'git log', NOW - 30 * MIN, NOW - 18 * MIN, 0), shellOf('b5', 'gone', NOW - 3 * MIN, NOW - MIN, null)];
    assert.deepEqual(text(status(m, { shells: ended, cols: 60 }), 'shells').slice(1), [' ● gone · 2 分 · 結束', ' ● git log · 12 分 · 結束碼 0']);
    assert.deepEqual(text(status(m, { shells: shellsFixture, cols: 60, folded: { shells: true } }), 'shells'), ['▌▸ 背景終端  2 在跑 · 2 結束']);
    assert.deepEqual(drawn(status(m, { shells: [] }), 'shells'), []);
    // Ended over an hour ago: nothing left to show.
    assert.deepEqual(drawn(status(m, { shells: [shellOf('old', 'x', NOW - 90 * MIN, NOW - 61 * MIN, 0)] }), 'shells'), []);
    // A long command is cut to the row.
    const long = status(m, { shells: [shellOf('b9', 'node '.repeat(40), NOW - MIN)], cols: 41 });
    assert.ok(text(long, 'shells')[1].endsWith('… · 1 分'));
});

test('a shell row shows the description when there is one, else the command without its cd and script path', async () => {
    const m = await load();
    const rows = status(m, { agents: oneAgent, cols: 60, shells: [
        { id: 'b1', command: 'cd F:/ymlab/fankeel && node F:/ymlab/fankeel/scripts/await.js --session s', description: 'await: survey stage agent', at: NOW - MIN, end: null, code: null },
        { id: 'b2', command: 'cd F:/ymlab/fankeel && node F:/ymlab/fankeel/scripts/suite.js --fast', at: NOW - MIN, end: null, code: null },
    ] });
    const lines = text(rows, 'shells');
    assert.ok(lines.some((l) => l.includes('await: survey stage agent')), lines.join('\n'));
    assert.ok(lines.some((l) => l.includes('suite.js --fast')), lines.join('\n'));
    assert.ok(!lines.some((l) => l.includes('cd F:')), lines.join('\n'));
});

test('with no room the shells block goes down to its head row before agents loses a row', async () => {
    const m = await load();
    const bare = Object.assign({}, entry, { notes: [] });
    const rows = (room) => status(m, { entry: bare, agents: oneAgent, shells: shellsFixture, cols: 60, room });
    const full = rows(99).length;
    assert.equal(drawn(rows(full), 'shells').length, 4);
    assert.deepEqual(text(rows(full - 1), 'shells'), ['▌▾ 背景終端  2 在跑 · 2 結束 · 列數不夠']);
    assert.equal(drawn(rows(full - 1), 'agents').length, 2);
});

test('a leaving entry draws an away block: minutes, the gates passed, the stop that waits', async () => {
    const m = await load();
    const left = Object.assign({}, entry, { leavingAt: NOW - 7 * 60000, preanswered: { verify: { label: 'x', at: NOW } }, stopped: { kind: 'merge', command: 'git merge main', at: NOW } });
    const rows = m.statusRows({ id: 'aaaaaaaa-0000-4000-8000-000000000001', entry: left, others: [], cols: 60, room: 40, now: NOW });
    const texts = rows.map((r) => r.segs.map((s) => s.text).join(''));
    assert.ok(texts.some((t) => /離開中 7 分/.test(t)), texts.join('\n'));
    assert.ok(texts.some((t) => /代答過：verify/.test(t)));
    assert.ok(texts.some((t) => /停在 merge：git merge main/.test(t)));
    assert.equal(rows.find((r) => /離開中/.test(r.segs.map((s) => s.text).join(''))).block, 'away');
    const plain = m.statusRows({ id: 'aaaaaaaa-0000-4000-8000-000000000001', entry, others: [], cols: 60, room: 40, now: NOW });
    assert.ok(!plain.some((r) => r.block === 'away'));
});

test('the foot and the empty Pane name the loaded version, v? when it could not be read', async () => {
    const m = await load();
    const has = (rows, block, s) => text(rows, block).some((t) => t.includes(s));
    assert.ok(has(status(m, { version: '9.9.9' }), 'foot', 'fankeel v9.9.9'));
    assert.ok(has(status(m, { version: null }), 'foot', 'fankeel v?'));
    assert.ok(has(status(m, { entry: null, version: '9.9.9' }), 'empty', 'fankeel v9.9.9'));
    assert.ok(has(status(m, { entry: null, version: null }), 'empty', 'fankeel v?'));
});


// The desktop Pane's tabs (hooks/pane.ts): `tab` absent draws as the terminal does.
const tabAgent = (i, end = null) => ({ id: 'a' + i, title: 'agent number ' + i, type: '', model: 'opus 5.5', effort: 'high', at: NOW - 60000, end, tokens: null, kids: [] });
const tabShell = (i) => ({ id: 's' + i, command: 'sleep ' + i, description: 'sleeper ' + i, at: NOW - 60000, end: null, code: null });
const tabAway = { ...entry, leavingAt: NOW - 5 * 60000, preanswered: { design: 1 } };

test('the six tabs, in the order the bar draws them: away went into tasks, the TODO into the station', async () => {
    const m = await load();
    assert.deepEqual(m.TABS, ['overview', 'agents', 'shell', 'tasks', 'todo', 'spend']);
    assert.equal(m.tabAt, undefined);
});

test('the overview swaps agents, shells and notes for a count row each, nothing at 0, and keeps the TODO block, 0 條 when empty', async () => {
    const m = await load();
    const summary = (over) => text(status(m, { tab: 'overview', ...over }), 'summary');
    const rows = status(m, { tab: 'overview', agents: [tabAgent(1)], shells: [tabShell(1)] });
    for (const gone of ['agents', 'shells', 'notes']) assert.ok(!rows.some((r) => r.block === gone), gone);
    assert.deepEqual(text(rows, 'todo'), ['▌▾ 全部 TODO 0 條']);
    assert.deepEqual(summary({ entry: { ...entry, notes: [] } }), []);
    assert.deepEqual(summary({ entry: { ...entry, notes: [] }, agents: [tabAgent(1)] }), ['▌代理 1']);
    const todos = [{ id: 'a', title: 'a', state: 'ready' }, { id: 'b', title: 'b', state: 'ready' }];
    assert.deepEqual(summary({ agents: [tabAgent(1), tabAgent(2), tabAgent(3)], shells: [tabShell(1), tabShell(2)], todos, station: 'http://127.0.0.1:28888/', pkey: 'F:/ws' }), ['▌代理 3', ' 背景終端 2', ' 筆記 2']);
    assert.deepEqual(summary({ lang: 'en', entry: { ...entry, notes: ['one'] } }), ['▌notes 1']);
});

test('each tab keeps its own block: Agents the tree under its 在跑 fold, twenty a level; Shell the shells; the overview none; the TODO the overview alone', async () => {
    const m = await load();
    const agents = Array.from({ length: 9 }, (_, i) => tabAgent(i + 1));
    const names = (tab) => text(status(m, { tab, agents, shells: [tabShell(1)], room: 5 }), 'agents').filter((l) => /agent number/.test(l));
    assert.equal(names('agents').length, 9);
    assert.ok(text(status(m, { tab: 'agents', agents, room: 5 }), 'agents').includes(' ▾ 在跑 9'));
    assert.equal(text(status(m, { tab: 'agents', agents, shells: [tabShell(1)] }), 'shells').length, 0);
    assert.equal(text(status(m, { tab: 'shell', agents, shells: [tabShell(1)], room: 5 }), 'shells').length, 2);
    assert.equal(names('overview').length, 0);
    assert.equal(text(status(m, { tab: 'tasks' }), 'notes').length, 3);
    assert.equal(text(status(m, { tab: 'tasks', entry: { ...entry, notes: ['1', '2', '3', '4', '5'] } }), 'notes').length, 6);
    assert.equal(text(status(m, { tab: 'tasks' }), 'agents').length, 0);
    const todos = [{ id: 'a', title: 'a todo', state: 'ready' }];
    for (const tab of m.TABS) assert.equal(text(status(m, { tab, todos, station: 'http://127.0.0.1:28888/', pkey: 'F:/ws' }), 'todo').length > 0, tab === 'overview', tab);
});

test('the gate, the clash and the foot are on every tab; the task and the away on the overview and Tasks alone', async () => {
    const m = await load();
    for (const tab of m.TABS) {
        const rows = status(m, { tab, entry: tabAway, others: [other], gateAt: NOW - 1000 });
        for (const block of ['gate', 'clash', 'foot']) assert.ok(drawn(rows, block).length, tab + ' ' + block);
        for (const block of ['task', 'away']) assert.equal(drawn(rows, block).length > 0, tab === 'overview' || tab === 'tasks', tab + ' ' + block);
    }
});

test('no tab given draws every block as the terminal does', async () => {
    const m = await load();
    const rows = status(m, { agents: [tabAgent(1)] });
    assert.ok(rows.some((r) => r.block === 'agents'));
    assert.ok(!rows.some((r) => r.block === 'summary'));
});

test('the away rows (離開中, 代答, 停在) are GUARD yellow, not the clash red, and a cut one keeps its whole text in title', async () => {
    const m = await load();
    const GUARD = '#d7af5f';
    const stop = 'git merge main --no-ff ' + 'x'.repeat(60);
    const away = { ...entry, leavingAt: NOW - 7 * 60000, preanswered: { verify: 1 }, stopped: { kind: 'merge', command: stop, at: NOW } };
    const rows = drawn(status(m, { entry: away, cols: 41 }), 'away');
    assert.equal(rows.length, 3);
    for (const r of rows) assert.ok(r.segs.every((s) => s.color === GUARD), line(r));
    assert.ok(rows[2].segs[1].text.endsWith('…'));
    assert.equal(rows[2].segs[1].title, '· 停在 merge：' + stop);
    assert.equal(rows[1].segs[1].title, undefined);
});

test('every tab but the overview opens with its question, then the gate and the clash, then its own blocks; the overview puts what needs the user above the task', async () => {
    const m = await load();
    const away = { ...entry, leavingAt: NOW - 5 * 60000, preanswered: { design: 1 } };
    const main = { model: 'opus 5.5', effort: null, spend: { peak: 1000, usd: 1, written: 0 } };
    const all = { entry: away, others: [other], plan: planOf(5, [1]), agents: [tabAgent(1)], shells: [tabShell(1)], limits: { ctx: 21, five: 34, seven: 41 }, main, room: 99 };
    const lists = { agents: ['agents'], shell: ['shells'], tasks: ['task', 'away', 'tasks', 'notes'], todo: ['view'], spend: ['limits', 'spend'] };
    for (const tab of m.TABS) {
        const order = blocksOf(status(m, { ...all, tab })).filter((b) => b !== 'summary' && b !== 'foot');
        assert.deepEqual(order, tab === 'overview' ? ['clash', 'away', 'task', 'limits', 'todo', 'spend'] : ['ask', 'clash', ...lists[tab]], tab);
    }
    assert.deepEqual(blocksOf(status(m, all)).slice(0, 4), ['task', 'clash', 'away', 'limits']);
});

test('the main row is cut at the model name first: ctx and $ stay, the effort goes before the model is cut, and the whole text is in title', async () => {
    const m = await load();
    const spend = { peak: 214000, usd: 2.5, written: 1000 };
    const main = (model, effort, cols) => drawn(status(m, { entry: { ...entry, route: [], next: '' }, main: { model, effort, spend }, cols }), 'task').pop().segs[1];
    assert.equal(main('opus 5.5', 'medium', 60).text, '主對話 · opus 5.5 · medium · ctx 214k · $2.50');
    assert.equal(main('opus 5.5', 'medium', 60).title, undefined);
    // No room for the effort: it goes, the model stays.
    assert.equal(main('opus 5.5', 'medium', 38).text, '主對話 · opus 5.5 · ctx 214k · $2.50');
    // No room for the model: it is cut, ctx and $ are not.
    const cutOne = main('a-very-long-model-name 5.5', 'medium', 38);
    assert.ok(cutOne.text.includes('…') && cutOne.text.endsWith(' · ctx 214k · $2.50') && m.width(cutOne.text) <= 37, cutOne.text);
    assert.equal(cutOne.title, '主對話 · a-very-long-model-name 5.5 · medium · ctx 214k · $2.50');
});

test('opening: the station button reads 開啟中… and keeps its press and page, in the foot and in the no-task view; absent or false it reads 開啟 station', async () => {
    const m = await load();
    const url = 'http://127.0.0.1:28888/';
    const seg = (rows) => rows.flatMap((r) => r.segs).find((s) => s.press === 'station');
    assert.equal(seg(status(m, { station: url, opening: true })).text, '開啟中…');
    assert.equal(seg(status(m, { station: url, opening: true })).to, '#/s/' + ID);
    assert.equal(seg(status(m, { station: url, opening: true, lang: 'en' })).text, 'Opening…');
    assert.equal(seg(status(m, { station: url, opening: false })).text, '開啟 station');
    assert.equal(seg(status(m, { station: url })).text, '開啟 station');
    assert.equal(seg(status(m, { entry: null, station: url, opening: true })).text, '開啟中…');
});

test('a tab with nothing of its own draws grey lines saying what fills it; the overview and the terminal draw none', async () => {
    const m = await load();
    const view = (over) => text(status(m, over), 'view');
    const bare = { ...entry, notes: [] };
    for (const tab of ['agents', 'shell', 'tasks', 'todo', 'spend']) assert.ok(view({ tab, entry: bare }).length >= 1, tab);
    assert.deepEqual(view({ tab: 'tasks', entry: tabAway }), []);
    assert.deepEqual(view({ tab: 'todo', survey: null }), []);
    assert.deepEqual(view({ tab: 'overview' }), []);
    assert.deepEqual(view({}), []);
    assert.ok(view({ tab: 'shell', lang: 'en' })[0].startsWith('▌No background shells'), view({ tab: 'shell', lang: 'en' })[0]);
    for (const r of drawn(status(m, { tab: 'spend' }), 'view')) {
        assert.ok(m.width(line(r)) <= 41, line(r));
        assert.equal(r.segs[1].color, SECOND);
    }
    assert.deepEqual(drawn(status(m, { tab: 'spend' }), 'view')[0].segs[0], { text: '▌', color: SECOND });
});

test('the overview count rows are one a kind, and none is cut', async () => {
    const m = await load();
    const rows = status(m, { tab: 'overview', lang: 'both', agents: [tabAgent(1)], shells: [tabShell(1)], cols: 24 });
    assert.deepEqual(text(rows, 'summary').map((l) => l.slice(1)), ['代理 1', '背景終端 1', '筆記 2']);
});

test('a shared file name and a holder\'s task cut to fit keep their whole text in title; one that fits has none', async () => {
    const m = await load();
    const deep = { id: 'dddddddd-0000-4000-8000-000000000004', entry: { task: '一個很長很長的任務標題，'.repeat(4), stage: 'build', active: true, claims: [entry.claims[3]], updated: other.entry.updated } };
    const [, file, holder] = drawn(status(m, { others: [deep], cols: 31 }), 'clash');
    assert.equal(file.segs[1].title, entry.claims[3]);
    assert.equal(holder.segs[1].title, deep.entry.task);
    const [, f2] = drawn(status(m, { others: [other], cols: 41 }), 'clash');
    assert.equal(f2.segs[1].title, undefined);
});

test('F12: the names the band and the Pane shared are defined in pane-status.ts with the band\'s values, and it imports nothing from pane-band.ts', async () => {
    const m = await load();
    const src = require('node:fs').readFileSync(path.join(__dirname, '..', 'hooks', 'pane-status.ts'), 'utf8');
    assert.doesNotMatch(src, /from '\.\/pane-band\.ts'/);
    assert.deepEqual(m.RAMP, { survey: '#5f5f87', design: '#5f5fd7', plan: '#5f87af', build: '#5f87d7', verify: '#5fafff', audit: '#5fd787', land: '#5fd7ff' });
    assert.deepEqual([m.TODO, m.GUARD, m.FLAG, m.WHERE, m.CLASH, m.INK, m.CONNECTED], ['#878787', '#d7af5f', '#ff5f5f', '#8a8a8a', '#ff0000', '#000000', '#87af5f']);
    assert.equal(m.stageColor('plan'), '#5f87af');
    assert.equal(m.stageColor('init'), '#8a8a8a');
    assert.deepEqual(m.claimsOf({ claims: ['b'], scope: ['a'] }), ['b']);
    assert.deepEqual(m.claimsOf({ scope: ['a'] }), ['a']);
    assert.equal(m.clashes(entry, [other, apart]), 1);
    assert.equal(m.since(entry, 'design'), NOW - 38 * 60000 - 5000);
    assert.equal(m.since({ clock: { plan: [5, null] } }, 'plan'), 5);
    assert.equal(m.since({}, 'build'), null);
    assert.deepEqual(m.lastStopped([{ kind: 'a' }, { kind: 'b', command: 'c' }]), { kind: 'b', command: 'c', more: 1 });
    assert.deepEqual(m.lastStopped({ kind: 'x' }), { kind: 'x', more: 0 });
    assert.equal(m.lastStopped(null), null);
    assert.equal(m.awaySince({ leavingAt: 5, handoverAt: '2026-10-11T00:00:00.000Z' }), 5);
    assert.equal(m.awaySince({ handoverAt: '2026-10-11T00:00:00.000Z' }), NOW);
    assert.equal(m.awaySince({}), undefined);
    const left = { ...entry, leavingAt: NOW - 7 * 60000, preanswered: { verify: 1 }, stopped: [{ kind: 'merge', command: 'git merge main' }, { kind: 'push', command: 'git push' }] };
    assert.deepEqual(m.awaySegs(left, NOW), [
        { text: ' 離開中 7 分 ', backgroundColor: '#d7af5f', color: '#000000', bold: true, gap: 2 },
        { text: '代答 verify', color: '#d7af5f', gap: 1 },
        { text: '停在 push：git push +1', color: '#ff5f5f', bold: true, gap: 1 },
    ]);
    assert.deepEqual(m.awaySegs(entry, NOW), []);
});

test('a leaving entry opens with the away group in English: minutes away, the gates passed, the stop that waits', async () => {
    const m = await load();
    const left = { ...entry, leavingAt: NOW - 125 * 60000, preanswered: { build: 1, verify: 1 }, stopped: { kind: 'push', command: 'git push origin main' } };
    assert.deepEqual(m.awaySegs(left, NOW, 'en').map((s) => s.text), [
        ' away 125 min ',
        'passed build verify',
        'stopped at push: git push origin main',
    ]);
});

test('F12: the clash is a warning, GUARD on every row, not the error red', async () => {
    const m = await load();
    const rows = drawn(status(m, { others: [other] }), 'clash');
    assert.ok(rows.length >= 3);
    for (const r of rows) assert.ok(r.segs.every((s) => s.color === undefined || s.color === m.GUARD || s.color === SECOND), line(r));
    assert.equal(m.RAILS.clash, m.GUARD);
});

test('F12: an open gate is one GUARD row on every tab and the terminal, its seconds counted from gateAt', async () => {
    const m = await load();
    const gate = (over) => text(status(m, { gateAt: NOW - 82000, ...over }), 'gate');
    assert.deepEqual(gate({}), ['▌gate 在等 · 已等 82 秒']);
    for (const tab of m.TABS) assert.deepEqual(gate({ tab }), ['▌gate 在等 · 已等 82 秒'], tab);
    assert.deepEqual(gate({ lang: 'en' }), ['▌gate waiting · 82s so far']);
    assert.deepEqual(text(status(m, { gateAt: null }), 'gate'), []);
    assert.deepEqual(drawn(status(m, { gateAt: NOW - 1000 }), 'gate')[0].segs[0], { text: '▌', color: '#d7af5f' });
});

test('F12: limits draw ctx, 5h and 7d a row each on the overview and the terminal, a null reading left out, none on the other tabs', async () => {
    const m = await load();
    const limits = { ctx: 21, five: 34, seven: 41 };
    const rows = text(status(m, { limits }), 'limits');
    assert.equal(rows.length, 3, rows.join('|'));
    assert.ok(rows[0].startsWith('▌ctx ') && rows[0].endsWith(' 21%'), rows[0]);
    assert.ok(rows[1].startsWith(' 5h  ') && rows[1].endsWith(' 34%'), rows[1]);
    assert.ok(rows[2].startsWith(' 7d  ') && rows[2].endsWith(' 41%'), rows[2]);
    assert.equal(text(status(m, { limits, tab: 'overview' }), 'limits').length, 3);
    const hot = text(status(m, { limits: { ctx: null, five: 97, seven: null } }), 'limits');
    assert.equal(hot.length, 1);
    assert.ok(hot[0].endsWith(' ⚠'), hot[0]);
    for (const tab of ['agents', 'shell', 'tasks', 'todo']) assert.deepEqual(drawn(status(m, { limits, tab }), 'limits'), [], tab);
    assert.equal(text(status(m, { limits, tab: 'spend' }), 'limits').length, 3);
    assert.deepEqual(drawn(status(m, {}), 'limits'), []);
    for (const r of drawn(status(m, { limits, cols: 20 }), 'limits')) assert.ok(m.width(line(r)) <= 20, line(r));
});

test('design §4: the main row carries no 遠端 — Remote Control is the overview ask row (hooks/pane-svg.ts askSvg)', async () => {
    const m = await load();
    const main = { model: 'opus 5.5', effort: 'medium', spend: null };
    const last = (over) => drawn(status(m, { main, cols: 60, ...over }), 'task').pop();
    for (const remote of [true, false, null, undefined]) assert.equal(line(last({ remote })).slice(1), '主對話 · opus 5.5 · medium', String(remote));
    for (const remote of [true, false, null]) assert.ok(!drawn(status(m, { main: undefined, remote, cols: 60 }), 'task').some((r) => line(r).includes('遠端')), String(remote));
});

test('F12: the overview is gate, clash, away, task, limits, summary, todo, spend, foot — the plan steps a count, the away one brief row, the spend one row', async () => {
    const m = await load();
    const away = { ...entry, leavingAt: NOW - 187 * 60000, preanswered: { survey: 1, design: 1 }, stopped: [{ kind: 'merge', command: 'git merge main' }] };
    const agent = { ...tabAgent(1), spend: { peak: 90000, usd: 1.62, written: 1000 } };
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 214000, usd: 2.5, written: 1000 } };
    const rows = status(m, { tab: 'overview', entry: away, others: [other], gateAt: NOW - 82000, plan: planOf(5, [1, 2]), agents: [agent], limits: { ctx: 21, five: 34, seven: 41 }, remote: true, main, room: 99 });
    assert.deepEqual(blocksOf(rows), ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'todo', 'spend', 'foot']);
    assert.deepEqual(text(rows, 'away'), ['▌離開中 187 分：代答 2 站 · 停在 1 個']);
    assert.deepEqual(text(rows, 'summary'), ['▌計畫步驟 2/5', ' 代理 1', ' 筆記 2']);
    assert.deepEqual(text(rows, 'spend'), ['▌花費 $4.12 · 主對話 $2.50 · 代理 $1.62']);
    assert.deepEqual(drawn(rows, 'tasks'), []);
    assert.deepEqual(m.OVERVIEW, ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot']);
    // Nothing priced: no spend row. Short of rows: the spend row goes first, whole.
    assert.deepEqual(drawn(status(m, { tab: 'overview' }), 'spend'), []);
    assert.deepEqual(drawn(status(m, { tab: 'overview', main, room: 5 }), 'spend'), []);
});

// design §3: the Agents tab's tree — every level, twenty to a level under three folds, a fold per agent, its spend and Σ, stalled apart.
const treeNode = (id, kids = [], over = {}) => ({ id, title: id, type: '', model: 'sonnet 5.5', effort: 'medium', at: NOW - 60000, end: null, tokens: null, stalled: false, spend: { peak: 1000, usd: 0.25, written: 0 }, kids, ...over });
const agentRows = (rows) => drawn(rows, 'agents').filter((r) => r.agent);

test('362 agents: the Agents tab lists at most twenty a level under the 在跑 fold, the 21st row 還有 N 個 with no agent, every row its own spend', async () => {
    const m = await load();
    const grand = Array.from({ length: 322 }, (_, i) => treeNode('g' + i));
    const kids = Array.from({ length: 20 }, (_, i) => treeNode('k' + i, i ? [] : grand));
    const roots = Array.from({ length: 20 }, (_, i) => treeNode('r' + i, i ? [] : kids));
    const rows = status(m, { tab: 'agents', agents: roots, cols: 80 });
    const at = (d) => agentRows(rows).filter((r) => r.agent.depth === d).length;
    assert.deepEqual([at(0), at(1), at(2)], [20, 20, 20]);
    const more = drawn(rows, 'agents').filter((r) => !r.agent && /還有/.test(line(r)));
    assert.deepEqual(more.map((r) => line(r).trim()), ['└ 還有 302 個']);
    assert.equal(drawn(rows, 'agents').length, 1 + 1 + 60 + 1);
    assert.deepEqual(text(rows, 'agents').slice(0, 2), ['▌▾ 代理  362 在跑 · 0 完成', ' ▾ 在跑 362']);
    for (const r of agentRows(rows)) {
        assert.equal(r.agent.spend, 0.25);
        assert.ok(line(r).includes('$0.25'), line(r));
    }
    assert.equal(m.AGENT_LEVEL, 20);
});

test('a collapsed agent hides only its own descendants and reads Σ of its subtree; open again, its grandchildren are drawn', async () => {
    const m = await load();
    const tree = [treeNode('a', [treeNode('b', [treeNode('c')]), treeNode('d')]), treeNode('e')];
    const rowsOf = (over) => agentRows(status(m, { tab: 'agents', agents: tree, cols: 80, ...over }));
    const ids = (over) => rowsOf(over).map((r) => r.agent.id);
    assert.deepEqual(ids({}), ['a', 'b', 'c', 'd', 'e']);
    assert.deepEqual(rowsOf({}).map((r) => r.agent.depth), [0, 1, 2, 1, 0]);
    assert.deepEqual(ids({ collapsed: ['b'] }), ['a', 'b', 'd', 'e']);
    assert.deepEqual(ids({ collapsed: ['a'] }), ['a', 'e']);
    const [a] = rowsOf({ collapsed: ['a'] });
    assert.deepEqual(a.agent, { id: 'a', depth: 0, kids: 2, spend: 0.25, sum: 1, folded: true, stalled: false, group: false });
    assert.ok(line(a).endsWith(' · Σ $1.00'), line(a));
    // Open, no Σ; a leaf in collapsed is no fold, having nothing to hide.
    assert.ok(!line(rowsOf({})[0]).includes('Σ'));
    assert.equal(rowsOf({ collapsed: ['e'] }).pop().agent.folded, false);
});

test('a stalled agent is counted apart from running: ○ in GUARD, 停住 on its row, and the head says how many', async () => {
    const m = await load();
    const agents = [treeNode('run'), treeNode('quiet', [], { stalled: true }), treeNode('done', [], { end: NOW })];
    const rows = status(m, { tab: 'agents', agents, cols: 80 });
    assert.equal(text(rows, 'agents')[0], '▌▾ 代理  1 在跑 · 1 停住 · 1 完成');
    const quiet = agentRows(rows).find((r) => r.agent.id === 'quiet');
    assert.equal(quiet.agent.stalled, true);
    assert.deepEqual(quiet.segs[1], { text: '○', color: m.GUARD });
    assert.ok(line(quiet).includes(' · 停住'), line(quiet));
    assert.equal(text(status(m, { tab: 'agents', agents: [treeNode('run')], cols: 80 }), 'agents')[0], '▌▾ 代理  1 在跑 · 0 完成');
});

test('design §1: each tab but the overview opens with the one question it answers, grey, above the gate', async () => {
    const m = await load();
    const asks = { agents: '誰在跑、跑多久、誰派了誰？', shell: '哪些背景指令還在跑、結果如何？', tasks: '任務走到哪、這一站還剩幾步？', todo: '這輪要做哪幾條 TODO？', spend: '錢和額度花在哪？' };
    for (const [tab, q] of Object.entries(asks)) {
        const rows = status(m, { tab, gateAt: NOW - 1000 });
        assert.equal(rows[0].block, 'ask', tab);
        assert.equal(line(rows[0]), '▌' + q, tab);
        assert.equal(rows[0].segs[1].color, SECOND);
    }
    assert.ok(!status(m, { tab: 'overview' }).some((r) => r.block === 'ask'));
    assert.ok(!status(m, {}).some((r) => r.block === 'ask'));
    assert.equal(line(status(m, { tab: 'spend', lang: 'en' })[0]), '▌Where did the money and the quota go?');
});

test('design §2: on the overview each block jumps to its tab — task and away to tasks, limits and spend to spend, the gate to the station — and the clash nowhere', async () => {
    const m = await load();
    const away = { ...entry, leavingAt: NOW - 5 * 60000, preanswered: { design: 1 } };
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 1000, usd: 1, written: 0 } };
    const rows = status(m, { tab: 'overview', entry: away, others: [other], gateAt: NOW - 1000, plan: planOf(5, [1]), agents: [tabAgent(1)], shells: [tabShell(1)], limits: { ctx: 21, five: 34, seven: 41 }, main, room: 99 });
    const jumps = (block) => [...new Set(drawn(rows, block).map((r) => r.jump))];
    assert.deepEqual(jumps('gate'), ['gate']);
    assert.deepEqual(jumps('task'), ['tasks']);
    assert.deepEqual(jumps('away'), ['tasks']);
    assert.deepEqual(jumps('limits'), ['spend']);
    assert.deepEqual(jumps('spend'), ['spend']);
    assert.deepEqual(jumps('clash'), [undefined]);
    assert.deepEqual(jumps('foot'), [undefined]);
    assert.deepEqual(drawn(rows, 'summary').map((r) => [line(r).slice(1), r.jump]), [['計畫步驟 1/5', 'tasks'], ['代理 1', 'agents'], ['背景終端 1', 'shell'], ['筆記 2', 'tasks']]);
    // Off the overview nothing jumps.
    assert.ok(status(m, { tab: 'tasks', entry: away, gateAt: NOW - 1000 }).every((r) => r.jump === undefined));
});

test('route.count draws 第 k/n 站 in zh and route stage k/n in en', async () => {
    const m = await load();
    const route = ['survey', 'design', 'build', 'verify', 'land'];
    const e = Object.assign({}, entry, { next: '', route, stage: 'build' });
    assert.ok(text(status(m, { entry: e }), 'task').includes(' ▾ 路線 第 3/5 站'));
    assert.ok(text(status(m, { entry: e, lang: 'en' }), 'task').includes(' ▾ route stage 3/5'));
});

const stepList = (...marks) => marks.map((m, i) => ({ content: 'step ' + (i + 1), status: m === 'x' ? 'completed' : m === '>' ? 'in_progress' : 'pending' }));

test('steps reach the tasks tab: the 本站步驟 head, where they come from, then ● ◉ ○ rows unnumbered', async () => {
    const m = await load();
    const rows = status(m, { tab: 'tasks', steps: stepList('x', '>', '.') });
    assert.deepEqual(text(rows, 'tasks'), ['▌▾ 本站步驟 做完 1/3 步', ' session 自己列的；有計畫時改列計畫步驟', ' ● step 1', ' ◉ step 2', ' ○ step 3']);
    assert.ok(!text(rows, 'view').some((l) => l.includes('還沒列步驟')));
    assert.deepEqual(text(status(m, { tab: 'tasks', lang: 'en', cols: 60, steps: stepList('x') }), 'tasks').slice(0, 2), ['▌▾ stage steps 1/1 done', " the session's own list; a plan replaces it"]);
});

test('more than six steps fold like the plan\'s: ✓ done count, the next three open, the rest as one row', async () => {
    const m = await load();
    const rows = status(m, { tab: 'tasks', steps: stepList('x', 'x', '>', '.', '.', '.', '.', '.', '.') });
    assert.deepEqual(text(rows, 'tasks').slice(2), [' ✓ 完成 2', ' ◉ step 3', ' ○ step 4', ' ○ step 5', ' ○ 還有 4 個']);
    assert.equal(text(status(m, { tab: 'tasks', steps: stepList('.', '.', '.', '.', '.', '.') }), 'tasks').length, 8);
});

test('a plan with tasks wins over steps', async () => {
    const m = await load();
    const rows = status(m, { tab: 'tasks', plan: planOf(2, []), steps: stepList('x', '>') });
    assert.ok(!text(rows, 'tasks').some((l) => l.includes('本站步驟')));
    assert.ok(text(rows, 'tasks').some((l) => l.includes('計畫步驟 0/2')));
});

test('steps null keeps the 還沒列步驟 sentence; unread adds the 讀不到 line, and only unread does', async () => {
    const m = await load();
    const bare = { ...entry, notes: [] };
    const none = text(status(m, { tab: 'tasks', entry: bare, steps: null }), 'view').join('');
    assert.match(none, /這一站還沒列步驟/);
    assert.ok(!none.includes('讀不到步驟清單'));
    const bad = text(status(m, { tab: 'tasks', entry: bare, steps: 'unread' }), 'view').join('');
    assert.match(bad, /這一站還沒列步驟/);
    assert.match(bad, /這個 session 讀不到步驟清單/);
    assert.match(text(status(m, { tab: 'tasks', entry: bare, steps: 'unread', lang: 'en' }), 'view').join(''), /step list cannot be read/);
});
