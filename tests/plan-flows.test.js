'use strict';

// A screen task claims design.md's flow rows with `**Flows:** F1, F3`;
// lint names every row of the flow table no task claims.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const plantasks = require('../lib/plantasks.js');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-flows-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

// The flow table group G's design skill writes, right under `## Use`.
const DESIGN = [
  '# A design', '',
  '## Use', '',
  '| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |',
  '|---|---|---|---|---|---|---|---|',
  '| F1 | owner | file a request | 2 | list | list (new) | form | the row shows |',
  '| F2 | reviewer | approve a request | 1 | inbox | inbox (new) | queue | the badge clears |',
  '| `F3` | owner | cancel a request | 2 | list | list | row | the row is gone |',
  '',
].join('\n');

const task = (n, file, flows) => [
  '## Task ' + n + ': screen ' + n, '',
  '**Files:**', '- Modify: `' + file + '`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ...(flows ? ['**Flows:** ' + flows, ''] : []),
  '**Dispatch:** implementer, sonnet — transcription.', '',
].join('\n');

const plan = (...tasks) => ['# A plan', '', '**Spec:** design.md', '', '**Planned at:** 0123abc', '', '## Risks', '', '- none found', '', ...tasks].join('\n');

const flowLines = (out) => out.filter((l) => l.startsWith('flow '));

test('parsePlan reads a Flows line into the task, and a fenced example declares nothing', () => {
  const text = plan(
    task(1, 'lib/a.js', 'F1, f3'),
    ['## Task 2: example', '', '**Files:**', '- Modify: `lib/b.js`', '', '```markdown', '**Flows:** F2', '```', ''].join('\n'),
  );
  const [one, two] = plantasks.parsePlan(text).tasks;
  assert.deepEqual(one.flows, ['F1', 'F3']);
  assert.deepEqual(two.flows, []);
});

test('three flows with two claimed: lint names the third, with its most frequent task', () => {
  const out = plantasks.lint(plan(task(1, 'lib/a.js', 'F1'), task(2, 'lib/b.js', 'F3')), DESIGN);
  assert.deepEqual(flowLines(out), ['flow F2 (approve a request): no task claims it']);
});

test('every flow claimed, across tasks and with one claimed twice: no flow line', () => {
  const out = plantasks.lint(plan(task(1, 'lib/a.js', 'F1, F2'), task(2, 'lib/b.js', 'F2 F3')), DESIGN);
  assert.deepEqual(flowLines(out), []);
});

test('a design with no flow table asks nothing of the plan, Flows line or not', () => {
  const design = '# A design\n\n## Use\n\n| role | most frequent task |\n|---|---|\n| owner | file a request |\n';
  assert.deepEqual(flowLines(plantasks.lint(plan(task(1, 'lib/a.js', null)), design)), []);
  assert.deepEqual(flowLines(plantasks.lint(plan(task(1, 'lib/a.js', 'F1')), design)), []);
});

test('ledger.js lint prints the unclaimed flow and exits non-zero', () => {
  const dir = tmp('fankeel-flows-');
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const file = path.join(dir, 'plan.md');
  fs.writeFileSync(file, plan(task(1, 'lib/a.js', 'F1'), task(2, 'lib/b.js', 'F3')));
  let out = '';
  let code = 0;
  try {
    out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', file, 'lint'], { encoding: 'utf8' });
  } catch (e) {
    out = String(e.stdout || '');
    code = e.status;
  }
  assert.equal(code, 1);
  assert.match(out, /flow F2 \(approve a request\): no task claims it/);
  assert.doesNotMatch(out, /flow F1|flow F3/);
});
