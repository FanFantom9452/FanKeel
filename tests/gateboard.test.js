'use strict';

// lib/gateboard.js: the board above the report on the gate page, drawn from
// the stage's own report (design 2026-11-27-gate-diagram-fix §4).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const gateboard = require('../lib/gateboard.js');
const { checkBoard, renderBoard } = require('../lib/board.js');
const { flowBoard } = require('../lib/gateflow.js');

const ROOT = path.join(__dirname, '..');
const REC = path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261126T085711');
const rec = (name) => fs.readFileSync(path.join(REC, name), 'utf8');
const recsOf = (text) => text.trim().split('\n').map((l) => JSON.parse(l));
const bad = async (text) => (await checkBoard(text)).problems.filter((p) => p.level === 'error' || p.code === 'unknown-key');
const ORANGE = '#c2410c';

// An index of four groups and their plans, under <root>/docs/plans.
function planRoot() {
  const root = tmp('fankeel-gateboard-');
  const dir = path.join(root, 'docs', 'plans');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'x-index.md'), [
    '# 推播 Implementation Plan — index', '',
    '**Spec:** [d.md](d.md)', '',
    '## 共用介面', '',
    '| 名字 | 產出組 | 使用組 | 精確形狀 |',
    '|---|---|---|---|',
    '| `send(x) → y` | E1 | E2 | lib/a.js |', '',
    '## Groups', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    '| A 發版 | [x-a.md](x-a.md) | §1 | `docs/a.md` | 50 | none | none |',
    '| E1 Web Push 程式庫 | [x-e1.md](x-e1.md) | §2 | `lib/a.js` | 300 | `send` | none |',
    '| E2 站台推播 | [x-e2.md](x-e2.md) | §3 | `lib/b.js` | 200 | none | E1 |',
    '| B 補拍畫面 | [x-b.md](x-b.md) | §4 | `docs/b.md` | 40 | none | none |', '',
    'build order: A, E1 at once; then E2; B last.', '',
  ].join('\n'));
  const task = (n, name, dispatch) => ['## Task ' + n + ': ' + name, '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** ' + dispatch, ''].join('\n');
  fs.writeFileSync(path.join(dir, 'x-a.md'), '# A\n\n' + task(1, 'Ship', 'in-session — x') + task(2, 'User restarts', 'user — 重開'));
  fs.writeFileSync(path.join(dir, 'x-e1.md'), '# E1\n\n' + task(1, 'Library', 'implementer, sonnet') + task(2, 'Key', 'implementer, sonnet'));
  fs.writeFileSync(path.join(dir, 'x-e2.md'), '# E2\n\n' + task(1, 'Loop', 'implementer, sonnet'));
  fs.writeFileSync(path.join(dir, 'x-b.md'), '# B\n\n' + task(1, 'Shoot', 'in-session — x'));
  return root;
}
const PLAN_REPORT = 'docs/plans/x-index.md — 5 tasks in 4 groups\n';

// The 11 groups of task-20261126T085711, as in group B's
// tests/fixtures/plan-11-groups.board: [group, name, tasks, depends on, has a user task].
const ELEVEN = [
  ['A', 'A 發版', 2, 'none', true], ['B', 'B 補拍畫面', 2, 'none', false],
  ['C', 'C 擋整棵樹搜尋', 3, 'none', false], ['D', 'D 任務卡', 3, 'none', false],
  ['E1', 'E1 Web Push 程式庫', 2, 'none', false], ['E2', 'E2 站台推播', 2, 'E1', true],
  ['F', 'F 濃縮與規則', 3, 'none', false], ['G', 'G bench 外部模型', 2, 'E1', false],
  ['H', 'H 禁用表', 3, 'none', false], ['I', 'I 量測報告', 2, 'none', false],
  ['J', 'J 判決對照頁', 2, 'none', false],
];
function elevenRoot() {
  const root = tmp('fankeel-gateboard-');
  const dir = path.join(root, 'docs', 'plans');
  fs.mkdirSync(dir, { recursive: true });
  const file = (g) => 'y-' + g.toLowerCase() + '.md';
  fs.writeFileSync(path.join(dir, 'y-index.md'), [
    '# 十一組 Implementation Plan — index', '',
    '**Spec:** [d.md](d.md)', '',
    '## 共用介面', '',
    '| 名字 | 產出組 | 使用組 | 精確形狀 |',
    '|---|---|---|---|',
    '| `send(x) → y` | E1 | E2 | lib/e1.js |', '',
    '## Groups', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    ...ELEVEN.map(([g, name, , dep]) => '| ' + name + ' | [' + file(g) + '](' + file(g) + ') | §1 | `lib/' + g.toLowerCase() + '.js` | 100 | none | ' + dep + ' |'), '',
    'build order: A, C, D, E1, F, H, I, J at once; then E2, G; B last.', '',
  ].join('\n'));
  for (const [g, , n, , hands] of ELEVEN) {
    const tasks = Array.from({ length: n }, (_, i) => ['## Task ' + (i + 1) + ': Step ' + (i + 1), '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** ' + (hands && i === n - 1 ? 'user — 手' : 'implementer, sonnet'), ''].join('\n'));
    fs.writeFileSync(path.join(dir, file(g)), '# ' + g + '\n\n' + tasks.join(''));
  }
  return root;
}

test('plan gate: one node per group, its task count and order mark, edges along dependsOn', async () => {
  const root = planRoot();
  const text = gateboard.boardFor(null, 'plan', PLAN_REPORT, { root });
  const recs = recsOf(text);
  assert.equal(recs[0].root, 'plan');
  const top = recs.filter((r) => r.node && r.in === 'plan' && r.node.startsWith('g-'));
  assert.deepEqual(top.map((r) => r.label), [
    'A 發版\n2 個・先做 ●',
    'E1 Web Push 程式庫\n2 個・先做',
    'E2 站台推播\n1 個・等 E1',
    'B 補拍畫面\n1 個・最後',
  ]);
  assert.equal(top[0].stroke, ORANGE);
  assert.equal(top[1].stroke, undefined);
  assert.ok(recs.some((r) => r.node === 'legend' && r.label === '● 含你親手做的 task'));
  assert.ok(recs.some((r) => r.edge && r.in === 'plan' && r.from === 'g-E1' && r.to === 'g-E2'));
  assert.deepEqual(await bad(text), []);
});

test('plan gate: each group has a sub view of its tasks, and the group it waits on as a grey box', () => {
  const recs = recsOf(gateboard.boardFor(null, 'plan', PLAN_REPORT, { root: planRoot() }));
  const views = recs.filter((r) => r.view).map((r) => r.view);
  for (const g of recs.filter((r) => r.node && r.node.startsWith('g-'))) assert.ok(views.includes(g.detail), g.detail);
  assert.deepEqual(recs.filter((r) => r.in === 'v-E1' && r.node).map((r) => r.label), ['Task 1：Library', 'Task 2：Key']);
  const wait = recs.find((r) => r.in === 'v-E2' && r.node && r.node.startsWith('w-'));
  assert.equal(wait.label, '等 E1 Web Push 程式庫（別組）');
  assert.equal(wait.stroke, '#94a3b8');
  assert.ok(recs.some((r) => r.edge && r.in === 'v-E2' && r.from === wait.node && r.to === 't-E2-1' && r.dash === true));
  const user = recs.find((r) => r.node === 't-A-2');
  assert.equal(user.label, 'Task 2：User restarts ●');
  assert.equal(user.stroke, ORANGE);
});

// Needs group B (TB layers four to a row): before B lands this one fails.
test('plan gate: the 11-group overview renders at most 760 wide', async () => {
  const text = gateboard.boardFor(null, 'plan', 'docs/plans/y-index.md — 26 tasks in 11 groups\n', { root: elevenRoot() });
  const top = recsOf(text).filter((r) => r.node && r.in === 'plan' && r.node.startsWith('g-'));
  assert.equal(top.length, 11);
  assert.ok(top.every((r) => r.label.split('\n').length === 2));
  const svg = await renderBoard(text);
  const m = /viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/.exec(svg);
  assert.ok(m, 'the svg has a viewBox');
  assert.ok(Number(m[1]) <= 760, 'width ' + m[1]);
  assert.deepEqual(await bad(text), []);
});

// The todo-patrol build order line (tests/fixtures/planindex/2026-11-26-todo-patrol-index.md)
// with I's row left out, so B, E and H — written as `E (after D)` — are the last batch.
test('plan gate: a group with no dependsOn named before a parenthesised wait still gets its mark', () => {
  const root = tmp('fankeel-gateboard-');
  const dir = path.join(root, 'docs', 'plans');
  fs.mkdirSync(dir, { recursive: true });
  const codes = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J'];
  fs.writeFileSync(path.join(dir, 'z-index.md'), [
    '# 盤點 Implementation Plan — index', '', '## Groups', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    ...codes.map((g) => '| ' + g + ' x | [z-' + g + '.md](z-' + g + '.md) | §1 | `lib/' + g + '.js` | 100 | none | none |'), '',
    'build order: A, C, D, F, G and J at once; then B (after A), E (after D) and H (after F) at once; I last, after every other group.', '',
  ].join('\n'));
  for (const g of codes) fs.writeFileSync(path.join(dir, 'z-' + g + '.md'), '# ' + g + '\n\n## Task 1: Step\n\n**Files:**\n- Modify: `lib/a.js`\n\n**Dispatch:** implementer, sonnet\n');
  const recs = recsOf(gateboard.boardFor(null, 'plan', 'docs/plans/z-index.md — 9 tasks in 9 groups\n', { root }));
  const label = (g) => recs.find((r) => r.node === 'g-' + g).label;
  assert.equal(label('A'), 'A x\n1 個・先做');
  for (const g of ['B', 'E', 'H']) assert.equal(label(g), g + ' x\n1 個・最後');
});

test('plan gate: a group whose plan file is not on disk says so, not 0 tasks', () => {
  const root = planRoot();
  fs.rmSync(path.join(root, 'docs', 'plans', 'x-e2.md'));
  const recs = recsOf(gateboard.boardFor(null, 'plan', PLAN_REPORT, { root }));
  assert.equal(recs.find((r) => r.node === 'g-E2').label, 'E2 站台推播\nplan 檔讀不到・等 E1');
  assert.equal(recs.find((r) => r.node === 'g-E1').label, 'E1 Web Push 程式庫\n2 個・先做');
});

test('plan gate: an index the report names but that is not on disk draws nothing', () => {
  assert.equal(gateboard.boardFor(null, 'plan', rec('plan.md'), { root: ROOT }), null);
});

test('build gate: the real build.md splits into 程式, 文件與報告 and 沒做或留給 land, eight rows a zone', async () => {
  const text = gateboard.boardFor(null, 'build', rec('build.md'));
  const recs = recsOf(text);
  const inFrame = (id) => recs.filter((r) => r.frame === id);
  assert.deepEqual(recs.filter((r) => r.shape === 'frame').map((r) => r.node), ['code', 'docs', 'left']);
  const code = inFrame('code');
  assert.equal(code.length, gateboard.ZONE_CAP + 1);
  assert.equal(code[0].label, '～ lib/guard.js（C 組）');
  assert.equal(code.at(-1).label, '另 17 條');
  assert.ok(code.slice(0, -1).every((r) => r.stroke === ORANGE && r.strokeWidth === 3));
  assert.ok(code.every((r) => !r.label.includes('docs/')));
  assert.deepEqual(inFrame('docs').map((r) => r.label), ['～ docs/90-agent/reference/task-card.md（D 組）', '～ docs/90-agent/reports/（A、B、I 組）']);
  const left = inFrame('left');
  assert.equal(left.length, 2);
  assert.match(left[0].label, /^沒做的兩個是使用者自己的手/);
  assert.match(left[1].label, /^docs\/README\.md — /);
  assert.ok(left.every((r) => r.stroke === undefined));
  assert.deepEqual(await bad(text), []);
});

test('audit gate draws the same zones; a zone with no row says 沒有', () => {
  const recs = recsOf(gateboard.boardFor(null, 'audit', '# r\n\n- lib/a.js（A 組）— x\n\ndone: 3 of 3\n'));
  assert.deepEqual(recs.filter((r) => r.frame === 'code').map((r) => r.label), ['～ lib/a.js（A 組）']);
  assert.deepEqual(recs.filter((r) => r.frame === 'docs').map((r) => r.label), ['沒有']);
  assert.deepEqual(recs.filter((r) => r.frame === 'left').map((r) => r.label), ['沒有']);
});

test('verify gate: the real verify.md goes to flowBoard with the stage before it', () => {
  const report = rec('verify.md');
  const gate = JSON.parse(/```json gate\r?\n([\s\S]*?)\r?\n```/.exec(report)[1]);
  const q = gate.questions[0];
  const text = gateboard.boardFor(null, 'verify', report, { prev: 'build' });
  assert.equal(text, flowBoard({ stage: 'verify', prev: 'build', question: q.question, short: undefined, options: q.options.map((o) => ({ label: o.label })) }));
  assert.match(text, /"render":"mermaid"/);
});

test('design and ask gates pass a question\'s short through', () => {
  const report = '# r\n\n```json gate\n' + JSON.stringify({ questions: [{ question: 'Design -> Plan | p : t，進 plan 嗎？', short: '進 plan？', options: [{ label: 'Go to Plan' }, { label: '暫停' }] }] }) + '\n```\n';
  for (const stage of ['design', 'ask']) {
    assert.equal(gateboard.boardFor(null, stage, report, { prev: null }),
      flowBoard({ stage, prev: null, question: 'Design -> Plan | p : t，進 plan 嗎？', short: '進 plan？', options: [{ label: 'Go to Plan' }, { label: '暫停' }] }));
  }
});

test('write puts gate.board in the task directory, and a stage with no board removes the old one', () => {
  const dir = path.join(tmp('fankeel-gateboard-'), '.fankeel', 'build', 'task-20261127T000000');
  const file = gateboard.write(dir, 'build', rec('build.md'));
  assert.equal(file, path.join(dir, gateboard.FILE));
  assert.equal(fs.readFileSync(file, 'utf8'), gateboard.boardFor(dir, 'build', rec('build.md')));
  assert.equal(gateboard.write(dir, 'survey', '# survey\n'), null);
  assert.equal(fs.existsSync(file), false);
  assert.equal(gateboard.write(dir, 'land', '# land\n'), null);
});

test('write removes the old gate.board when a verify report\'s json gate block does not parse', () => {
  const dir = path.join(tmp('fankeel-gateboard-'), '.fankeel', 'build', 'task-20261127T000000');
  const file = gateboard.write(dir, 'build', rec('build.md'));
  assert.equal(gateboard.write(dir, 'verify', '# r\n\n```json gate\n{"questions": [\n```\n'), null);
  assert.equal(fs.existsSync(file), false);
});

// hooks/gate-write.js draws the board whenever this session's current-stage
// report is written — by a stage agent or by the session itself.
const { execFileSync } = require('node:child_process');
const { handoffPath } = require('../lib/handoff.js');

const HOOK = path.join(ROOT, 'hooks', 'gate-write.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000c1';

function seed(root, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({ task: 'gate board', stage: 'build', active: true, started: '2026-11-27T01:02:03.000Z', updated: new Date().toISOString() }, over);
  fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
  return data;
}

function hook(root, file) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'Write', tool_input: { file_path: file } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
  });
}

function report(root, data, stage, text) {
  const file = handoffPath(root, data, stage);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return file;
}

test('hook: a build report the session writes itself gets a gate.board, redrawn on every write', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'build' });
  const file = report(root, data, 'build', rec('build.md'));
  assert.equal(hook(root, file).trim(), '');
  const board = path.join(path.dirname(file), gateboard.FILE);
  assert.equal(fs.readFileSync(board, 'utf8'), gateboard.boardFor(path.dirname(file), 'build', rec('build.md')));
  fs.writeFileSync(file, '# r\n\n- lib/only.js（Z 組）— x\n');
  hook(root, file);
  assert.match(fs.readFileSync(board, 'utf8'), /～ lib\/only\.js（Z 組）/);
});

test('hook: another file in the same directory draws nothing', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'build' });
  const file = report(root, data, 'build', '# r\n');
  const notes = path.join(path.dirname(file), 'notes.md');
  fs.writeFileSync(notes, rec('build.md'));
  hook(root, notes);
  assert.equal(fs.existsSync(path.join(path.dirname(file), gateboard.FILE)), false);
});

test('hook: a verify report gets the flow board with the stage before verify on the route', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'verify' });
  const file = report(root, data, 'verify', rec('verify.md'));
  hook(root, file);
  const board = fs.readFileSync(path.join(path.dirname(file), gateboard.FILE), 'utf8');
  assert.equal(board, gateboard.boardFor(path.dirname(file), 'verify', rec('verify.md'), { prev: 'build' }));
});

test('hook: a plan report reads the index relative to the checkout root', () => {
  const root = planRoot();
  const data = seed(root, { stage: 'plan' });
  const file = report(root, data, 'plan', PLAN_REPORT);
  hook(root, file);
  const board = fs.readFileSync(path.join(path.dirname(file), gateboard.FILE), 'utf8');
  assert.match(board, /"node":"g-E1"/);
});

test('hook: a survey report removes the gate.board the last stage left', () => {
  const root = tmp('fankeel-gateboard-hook-');
  const data = seed(root, { stage: 'survey' });
  const file = report(root, data, 'survey', '# survey\n');
  const board = path.join(path.dirname(file), gateboard.FILE);
  fs.writeFileSync(board, '{"chartroom":1}\n');
  hook(root, file);
  assert.equal(fs.existsSync(board), false);
});
