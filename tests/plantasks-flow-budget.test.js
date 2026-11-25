'use strict';

// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §2 (design-19,
// 任務一): a design with `## Situation` and no flow table, and a `budget:`
// line no task claims with `**Budget:**`, each lint as one line. The budget
// line's shape is the round index's 共用介面 row: one bare `budget: …` line
// under `## Situation`, not bold, not listed, under no other heading.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const plantasks = require('../lib/plantasks.js');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-budget-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

const FLOW_TABLE = [
  '| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |',
  '|---|---|---|---|---|---|---|---|',
  '| F1 | owner | open the list | 1 | list | list (new) | rows | the first row shows |',
];

const design = ({ situation = true, flows = true, budget = null } = {}) => [
  '# A design', '',
  ...(situation ? [
    '## Situation', '',
    'who: owner, from the chat link',
    'volume: 600 rows now, 3000 in a year, first screen 2.1 MB',
    ...(budget ? ['budget: ' + budget] : []),
    'confirmed: yes', '',
  ] : []),
  '## Use', '',
  'When a gate waits, the owner wants to open it, so that the run goes on.', '',
  ...(flows ? [...FLOW_TABLE, ''] : []),
].join('\n');

const task = (n, { flows = 'F1', budget = null, tests = [] } = {}) => [
  '## Task ' + n + ': screen ' + n, '',
  '**Files:**', '- Modify: `lib/s' + n + '.js`', ...tests.map((p) => '- Test: `' + p + '`'), '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ...(flows ? ['**Flows:** ' + flows, ''] : []),
  ...(budget ? ['**Budget:** `' + budget + '`', ''] : []),
  '**Dispatch:** implementer, sonnet — transcription.', '',
].join('\n');

const plan = (...tasks) => ['# A plan', '', '**Spec:** design.md', '', '**Planned at:** 0123abc', '', '## Risks', '', '- none found', '', ...tasks].join('\n');

// The lines this file is about; the rest of lint is other tests' business —
// a promise line quoting a design bullet that says "budget" is not one of ours.
const ours = (out) => out.filter((l) => !l.startsWith('promise with no task:') && /## Situation|budget|Budget/.test(l));

test('a design with ## Situation and no flow table lints one line naming the table', () => {
  const out = ours(plantasks.lint(plan(task(1, { flows: null })), design({ flows: false })));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^design has `## Situation` but no flow table/);
  assert.match(out[0], /\*\*Flows:\*\*/);
});

test('with the flow table, or with no ## Situation at all, nothing is asked', () => {
  assert.deepEqual(ours(plantasks.lint(plan(task(1)), design())), []);
  // This round's own spec: numbered sections, no ## Situation, no flow table.
  const numbered = '# A design\n\n## 2. 工作流從使用者出發\n\n- `lib/plantasks.js` 的 lint 會標出缺少流程表的 plan，以及 budget 沒有對應任務的 plan。\n';
  assert.deepEqual(ours(plantasks.lint(plan(task(1, { flows: null })), numbered)), []);
  assert.deepEqual(ours(plantasks.lint(plan(task(1, { flows: null })), design({ situation: false, flows: false }))), []);
});

test('a ## Situation inside a fence, or a ### Situation, is not the section', () => {
  const text = '# A design\n\n```markdown\n## Situation\nbudget: 1 s\n```\n\n### Situation\n\nbudget: 2 s\n';
  assert.deepEqual(plantasks.situationOf(text), { has: false, budget: null });
  assert.deepEqual(ours(plantasks.lint(plan(task(1, { flows: null })), text)), []);
});

test('a budget: line no task claims lints one line quoting it', () => {
  const out = ours(plantasks.lint(plan(task(1)), design({ budget: '首屏 800 ms，payload 500 KB 以內' })));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^design budget `首屏 800 ms，payload 500 KB 以內`: no task claims it/);
  assert.match(out[0], /\*\*Budget:\*\*/);
});

test('a task whose **Budget:** names one of its own Test: files claims it', () => {
  const t = task(1, { budget: 'tests/home-budget.test.js', tests: ['tests/home-budget.test.js'] });
  assert.deepEqual(ours(plantasks.lint(plan(t), design({ budget: '800 ms' }))), []);
});

test('a **Budget:** naming a file the task does not test claims nothing, and says so', () => {
  const out = ours(plantasks.lint(plan(task(1, { budget: 'tests/home-budget.test.js' })), design({ budget: '800 ms' })));
  assert.equal(out.length, 2, out.join('\n'));
  assert.match(out[0], /^design budget `800 ms`: no task claims it/);
  assert.equal(out[1], 'Task 1: `**Budget:**` names `tests/home-budget.test.js`, which is not one of its `Test:` files');
});

test('a budget: line outside ## Situation, under a heading inside it, or fenced inside it, is not the design budget', () => {
  const text = ['# A design', '', '## Situation', '', '```text', 'budget: 1 s', '```', 'confirmed: yes', '',
    '### Notes', '', 'budget: 3 s', '',
    '## 2. Loading', '', 'budget: 2 s', '', '## Use', '', ...FLOW_TABLE, ''].join('\n');
  assert.deepEqual(plantasks.situationOf(text), { has: true, budget: null });
  assert.deepEqual(ours(plantasks.lint(plan(task(1)), text)), []);
});

test('only the bare budget: line is the budget — listed, bold, indented or capitalised is not', () => {
  for (const line of ['- budget: 1 s', '* budget: 1 s', '**budget:** 1 s', '**budget: 1 s**', '  budget: 1 s', 'Budget: 1 s']) {
    const text = ['# A design', '', '## Situation', '', line, 'confirmed: yes', '', '## Use', '', ...FLOW_TABLE, ''].join('\n');
    assert.deepEqual(plantasks.situationOf(text), { has: true, budget: null }, line);
  }
  const bare = ['# A design', '', '## Situation', '', 'budget: 首屏 800 ms  ', 'confirmed: yes', ''].join('\n');
  assert.deepEqual(plantasks.situationOf(bare), { has: true, budget: '首屏 800 ms' });
});

test('parsePlan reads the Budget line; flowsClaimed gives one task its flows, or every task', () => {
  const text = plan(task(1, { flows: 'F1, F3' }), task(2, { flows: 'f2 F1', budget: 'tests/b.test.js', tests: ['tests/b.test.js'] }));
  const [one, two] = plantasks.parsePlan(text).tasks;
  assert.deepEqual(one.budget, []);
  assert.deepEqual(two.budget, ['tests/b.test.js']);
  assert.deepEqual(plantasks.flowsClaimed(text, 2), ['F2', 'F1']);
  assert.deepEqual(plantasks.flowsClaimed(text, '1'), ['F1', 'F3']);
  assert.deepEqual(plantasks.flowsClaimed(text), ['F1', 'F3', 'F2']);
  assert.deepEqual(plantasks.flowsClaimed(text, null), ['F1', 'F3', 'F2']);
  assert.deepEqual(plantasks.flowsClaimed(text, 9), []);
});

test('ledger.js lint prints the unclaimed budget and exits non-zero', () => {
  const dir = tmp('fankeel-budget-');
  fs.writeFileSync(path.join(dir, 'design.md'), design({ budget: '800 ms first screen' }));
  const file = path.join(dir, 'plan.md');
  fs.writeFileSync(file, plan(task(1)));
  let out = '';
  let code = 0;
  try {
    out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, 'lint'], { encoding: 'utf8' });
  } catch (e) {
    out = String(e.stdout || '');
    code = e.status;
  }
  assert.equal(code, 1);
  assert.match(out, /design budget `800 ms first screen`: no task claims it/);
  assert.doesNotMatch(out, /no flow table/);
});

// design-2.md §3 (task-20261125T080438): a flow's `entry screen` cell opens
// with a backticked `.fankeel/render.json` page name, or `new:<name>` for a
// page a task of this plan registers. No render.json, no check.
const PAGES = ['home', 'f-board', 'f-gate', 'work-gate', 'files', 'settings', 'review'];

const flowDesign = (entry) => ['# A design', '', '## Use', '', FLOW_TABLE[0], FLOW_TABLE[1],
  '| F1 | guest | answer the gate | 1 | ' + entry + ' | gate | rows | the gate shows |', ''].join('\n');

const project = (names) => {
  const dir = tmp('fankeel-entry-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'),
    JSON.stringify({ pages: names.map((name) => ({ name, url: 'http://127.0.0.1:1/' + name })) }));
  return dir;
};

const entryLines = (out) => out.filter((l) => / entry screen /.test(l));

test('an entry cell opening with a registered page name lints nothing', () => {
  const dir = project(PAGES);
  assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('`f-gate` 站台 gate 頁'), dir)), []);
  assert.deepEqual(plantasks.lint(plan(task(1)), flowDesign('`f-gate` 站台 gate 頁'), dir).filter((l) => /^flow F1/.test(l)), []);
});

test('free text in the entry cell lints one line naming the flow, the text and the pages to choose from', () => {
  const dir = project(PAGES);
  const out = entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'), dir));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^flow F1 \(answer the gate\): entry screen "站台 gate 頁" is not a page in \.fankeel\/render\.json/);
  assert.match(out[0], /open the cell with a backticked page name \(`[^`]+`(, `[^`]+`){4}, … 2 more\) or `new:<name>`$/);
});

test('a backticked name that is not registered offers the closest page first', () => {
  const dir = project(PAGES);
  const out = entryLines(plantasks.lint(plan(task(1)), flowDesign('`work-gat` 站台 gate 頁'), dir));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^flow F1 \(answer the gate\): entry screen `work-gat` is not a page in \.fankeel\/render\.json — open the cell with a backticked page name \(`work-gate`, /);
});

test('an empty entry cell, or one past 40 characters, is shown as found', () => {
  const dir = project(['home']);
  const empty = entryLines(plantasks.lint(plan(task(1)), flowDesign(''), dir));
  assert.match(empty[0], /^flow F1 \(answer the gate\): entry screen \(empty\) is not a page in \.fankeel\/render\.json — open the cell with a backticked page name \(`home`\) or `new:<name>`$/);
  const long = entryLines(plantasks.lint(plan(task(1)), flowDesign('x'.repeat(50)), dir));
  assert.match(long[0], new RegExp('entry screen "' + 'x'.repeat(40) + '…" is not'));
});

test('new:<name> passes only when a task modifies .fankeel/render.json', () => {
  const dir = project(PAGES);
  const design = flowDesign('`new:pane-todo` Pane TODO 分頁');
  const out = entryLines(plantasks.lint(plan(task(1)), design, dir));
  assert.deepEqual(out, ['flow F1 (answer the gate): entry screen `new:pane-todo` is a new page, and no task has `Modify: .fankeel/render.json` to register `pane-todo`']);
  const registering = task(2, { flows: null }).replace('- Modify: `lib/s2.js`', '- Modify: `lib/s2.js`\n- Modify: `.fankeel/render.json`');
  assert.deepEqual(entryLines(plantasks.lint(plan(task(1), registering), design, dir)), []);
});

test('a project without .fankeel/render.json, a bad one, or a lint with no root checks no entry', () => {
  const bare = tmp('fankeel-entry-bare-');
  assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'), bare)), []);
  assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'))), []);
  const broken = tmp('fankeel-entry-broken-');
  fs.mkdirSync(path.join(broken, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(broken, '.fankeel', 'render.json'), '{ not json');
  assert.deepEqual(entryLines(plantasks.lint(plan(task(1)), flowDesign('站台 gate 頁'), broken)), []);
});

test('flowRows keeps the entry cell', () => {
  assert.deepEqual(plantasks.flowRows(flowDesign('`f-gate` 站台 gate 頁')), [{ id: 'F1', task: 'answer the gate', entry: '`f-gate` 站台 gate 頁' }]);
});

test('ledger.js lint prints the entry line and exits non-zero', () => {
  const dir = project(PAGES);
  fs.writeFileSync(path.join(dir, 'design.md'), flowDesign('站台 gate 頁'));
  const file = path.join(dir, 'plan.md');
  fs.writeFileSync(file, plan(task(1)));
  let out = '';
  let code = 0;
  try {
    out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, 'lint'], { encoding: 'utf8' });
  } catch (e) {
    out = String(e.stdout || '');
    code = e.status;
  }
  assert.equal(code, 1);
  assert.match(out, /flow F1 \(answer the gate\): entry screen "站台 gate 頁" is not a page in \.fankeel\/render\.json/);
});
