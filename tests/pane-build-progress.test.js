'use strict';
// pane-38 (handoff-sweep design R19): the ledger keeps when each task went out and came back, and the Pane draws it —
// the tasks tab gives every task its minutes, with no subagent behind any task; the overview's build row is unchanged
// and only guarded here. The overview row itself is hooks/pane-svg.ts stepsOf; planOf's 0/N before a ledger is design §5's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

// `workflow` and `brief` read the profile; pinned to an empty config directory.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-pane-build-progress-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const PLAN = 'docs/plans/2026-11-29-demo.md';
const TIME = /^Time: Task (\d+) (start|end) (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)$/;

const task = (n, file) => ['## Task ' + n + ': task ' + n, '', '**Files:**', '- Modify: `' + file + '`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '', '**Dispatch:** implementer, sonnet', ''].join('\n');
const PLAN_TEXT = ['# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
    task(1, 'lib/a.js'), task(2, 'lib/b.js'), task(3, 'lib/c.js')].join('\n');

function project() {
    const dir = tmp('fankeel-pane-build-progress-');
    execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
    fs.mkdirSync(path.join(dir, 'docs', 'plans'), { recursive: true });
    fs.writeFileSync(path.join(dir, PLAN), PLAN_TEXT);
    return dir;
}
const ledger = (dir, ...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', PLAN, ...args], { cwd: dir, encoding: 'utf8' });
const progressFile = (dir) => path.join(dir, '.fankeel', 'build', '2026-11-29-demo', 'progress.md');
const times = (text) => text.split(/\r?\n/).map((l) => TIME.exec(l)).filter(Boolean).map((m) => [Number(m[1]), m[2]]);

test('brief writes a task\'s start once, complete its end after the completion line; a brief before init writes no ledger', () => {
    const dir = project();
    ledger(dir, 'brief', '1');
    assert.equal(fs.existsSync(progressFile(dir)), false, 'no ledger before init');
    ledger(dir, 'init');
    ledger(dir, 'scan');
    ledger(dir, 'brief', '1');
    ledger(dir, 'brief', '1');
    ledger(dir, 'brief', '2');
    ledger(dir, 'complete', '1', 'one landed');
    ledger(dir, 'brief', '1');
    ledger(dir, 'scan'); // a re-scan replaces the groups block and must stop at the Time: lines
    const text = fs.readFileSync(progressFile(dir), 'utf8');
    assert.deepEqual(times(text), [[1, 'start'], [2, 'start'], [1, 'end']]);
    const all = text.split(/\r?\n/);
    const done = all.findIndex((l) => /^Task 1: complete — one landed/.test(l));
    const end = all.findIndex((l) => /^Time: Task 1 end /.test(l));
    assert.ok(done >= 0 && end === done + 1, 'the end line follows its completion line');
    const at = (n, edge) => Date.parse(TIME.exec(all.find((l) => l.startsWith('Time: Task ' + n + ' ' + edge)))[3]);
    assert.ok(at(1, 'start') <= at(1, 'end'));
    assert.match(ledger(dir, 'show'), /done 1 of 3/);
});

test('a brief into a ledger path that cannot be read fails instead of passing as no ledger', () => {
    const dir = project();
    fs.mkdirSync(progressFile(dir), { recursive: true });
    assert.throws(() => ledger(dir, 'brief', '1'));
});

// The Pane half: hooks/pane.ts planOf over the ledger ledger.js wrote, hooks/pane-status.ts statusRows on the tasks
// tab, hooks/pane-svg.ts paneParts for the overview's build row (unchanged by R19, guarded).
const { pathToFileURL } = require('node:url');
// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const HEAD = '# fankeel build ledger — plan: ' + PLAN;
const MIN = 60000;
const NOW = Date.parse('2026-11-29T10:30:00.000Z');
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
// The engine's fs over the real disk, as planOf reads it.
const disk = () => ({
    fs: {
        exists: async (p) => fs.existsSync(p),
        read: async (p) => fs.readFileSync(p, 'utf8'),
        stat: async (p) => { const s = fs.statSync(p); return { kind: 'file', size: s.size, mtimeMs: s.mtimeMs, isLink: false }; },
        list: async () => [],
    },
    ui: { log: () => {} },
});
const entry = { task: 'build 進度', class: 'bounded', route: ['plan', 'build', 'verify'], stage: 'build', active: true, claims: [PLAN] };
const input = (plan, now, over) => Object.assign({ id: ID, entry, others: [], plan, agents: [], cols: 41, room: 200, now, tab: 'tasks', lang: 'zh', desktop: true }, over);
const lines = (rows) => rows.filter((r) => r.block === 'tasks' && r.segs.length).map((r) => r.segs.map((s) => s.text).join('').trim());

test('planOf reads the ledger ledger.js wrote: the tasks tab gives each task its minutes, the overview still counts 1 / 3, no subagent anywhere', async () => {
    const dir = project();
    ledger(dir, 'init');
    ledger(dir, 'brief', '1');
    ledger(dir, 'complete', '1', 'one landed');
    ledger(dir, 'brief', '2');
    const { planOf } = await hook('pane.ts');
    const { statusRows } = await hook('pane-status.ts');
    const { paneParts } = await hook('pane-svg.ts');
    const plan = await planOf(disk(), dir.replace(/\\/g, '/'), entry, new Map(), { plan: '' });
    assert.deepEqual([plan.done, plan.tasks.map((t) => t.n)], [[1], [1, 2, 3]]);
    assert.deepEqual(Object.keys(plan.times).map(Number), [1, 2]);
    assert.ok(typeof plan.times[1].start === 'number' && typeof plan.times[1].end === 'number' && plan.times[2].end === null);
    const later = Date.now() + 5 * MIN;
    const got = lines(statusRows(input(plan, later)));
    assert.match(got[0], /計畫步驟 1\/3/);
    assert.match(got[1], /^● 1 task 1 · sonnet · \d+ 分$/);
    assert.match(got[2], /^◉ 2 task 2 · sonnet · \d+ 分$/);
    assert.equal(got[3], '○ 3 task 3 · sonnet');
    const ov = input(plan, later, { tab: 'overview', pending: null });
    const row = paneParts(ov, statusRows(ov), { client: true }).find((p) => p.id === 'build-progress');
    assert.ok(row, 'the overview draws the build row');
    assert.match(row.alt, /1 \/ 3 步$/);
});

test('with no ledger yet the plan is 0 / 3 on the overview and its rows carry no minutes', async () => {
    const dir = project();
    const { planOf } = await hook('pane.ts');
    const { statusRows } = await hook('pane-status.ts');
    const { paneParts } = await hook('pane-svg.ts');
    const plan = await planOf(disk(), dir.replace(/\\/g, '/'), entry, new Map(), { plan: '' });
    assert.deepEqual([plan.done, plan.times], [[], undefined]);
    assert.deepEqual(lines(statusRows(input(plan, NOW))).slice(1), ['○ 1 task 1 · sonnet', '○ 2 task 2 · sonnet', '○ 3 task 3 · sonnet']);
    const ov = input(plan, NOW, { tab: 'overview', pending: null });
    const row = paneParts(ov, statusRows(ov), { client: true }).find((p) => p.id === 'build-progress');
    assert.match(row.alt, /0 \/ 3 步$/);
});

test('ledgerTimes keeps a task\'s first start and newest end and refuses another plan\'s ledger; taskMs runs to now while open', async () => {
    const { ledgerTimes, taskMs, statusRows } = await hook('pane-status.ts');
    const at = (hm) => '2026-11-29T' + hm + ':00.000Z';
    const text = [HEAD, 'Time: Task 1 start ' + at('10:00'), 'Time: Task 1 start ' + at('10:05'), 'Task 1: complete — one',
        'Time: Task 1 end ' + at('10:10'), 'Time: Task 1 end ' + at('10:12'), 'Time: Task 2 start ' + at('10:12'),
        'Time: Task 3 start not-a-time', ''].join('\n');
    const t = ledgerTimes(text, PLAN);
    assert.deepEqual(t, { 1: { start: Date.parse(at('10:00')), end: Date.parse(at('10:12')) }, 2: { start: Date.parse(at('10:12')), end: null } });
    assert.equal(ledgerTimes(text, 'docs/plans/other.md'), null);
    const tasks = [1, 2, 3].map((n) => ({ n, name: 'task ' + n, user: false, dispatch: 'implementer, sonnet' }));
    const plan = { name: '2026-11-29-demo', done: [1], tasks, times: t };
    assert.equal(taskMs(plan, 1, NOW), 12 * MIN);
    assert.equal(taskMs(plan, 2, NOW), 18 * MIN);
    assert.equal(taskMs(plan, 3, NOW), null);
    assert.deepEqual(lines(statusRows(input(plan, NOW))).slice(1), ['● 1 task 1 · sonnet · 12 分', '◉ 2 task 2 · sonnet · 18 分', '○ 3 task 3 · sonnet']);
});
