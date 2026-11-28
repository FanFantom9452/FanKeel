'use strict';
// pm-station design §1: one requirement id, R<n>, carried from the design's
// promise bullet to the plan's Coverage row and each task's Covers line.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { reqsOf, coverageOf, coversOf, coversLine, lint } = require('../lib/plantasks.js');

const ROOT = path.join(__dirname, '..');
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

const SPEC = [
  '# d', '',
  '## Context', '', '- R9 not a promise: under no numbered heading', '',
  '## 1. Retry', '',
  '- R1 推播失敗要重試三次',
  '  - R7 a nested bullet is detail, not an id',
  '- ~~R2 retry forever~~ — the user dropped it',
  '- a promise with no id', '',
  '```md', '- R8 inside a fence', '```', '',
  '## 2. Log', '', '- R3 every retry is logged', '',
].join('\n');

const task = (n, covers) => [
  '## Task ' + n + ': t' + n, '',
  '**Files:**', '- Modify: `lib/x' + n + '.js`', '',
  '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
  ...(covers === undefined ? [] : ['**Covers:** ' + covers, '']),
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

const COVERAGE = [
  '## Coverage', '',
  '| R | promise | task |', '|---|---|---|',
  '| R1 | 推播失敗要重試三次 | Task 1 |',
  '| R2 | retry forever | struck — the user dropped it |',
  '| R3 | every retry is logged | Task 2 |',
  '| - | a promise with no id | Task 1 |', '',
].join('\n');

const plan = (...parts) => ['# P', '', '**Spec:** d.md', ''].concat(parts).join('\n');

test('reqsOf reads first-level R bullets under numbered sections, struck ones too, in spec order', () => {
  assert.deepEqual(reqsOf(SPEC), [
    { id: 'R1', text: '推播失敗要重試三次', section: '1', struck: false },
    { id: 'R2', text: 'retry forever', section: '1', struck: true },
    { id: 'R3', text: 'every retry is logged', section: '2', struck: false },
  ]);
  assert.deepEqual(reqsOf('## 1. A\n\n- no ids here\n'), []);
});

test('coverageOf reads the three-column table and an old two-column one', () => {
  assert.deepEqual(coverageOf(plan(COVERAGE)), [
    { id: 'R1', promise: '推播失敗要重試三次', task: 1, struck: null },
    { id: 'R2', promise: 'retry forever', task: null, struck: 'the user dropped it' },
    { id: 'R3', promise: 'every retry is logged', task: 2, struck: null },
    { id: null, promise: 'a promise with no id', task: 1, struck: null },
  ]);
  const old = plan('## Coverage', '', '| promise | task |', '|---|---|', '| x is milliseconds | Task 4 |', '');
  assert.deepEqual(coverageOf(old), [{ id: null, promise: 'x is milliseconds', task: 4, struck: null }]);
});

test('coversOf and coversLine read the first Covers line outside a fence', () => {
  assert.deepEqual(coversOf('**Covers:** R1, `R3`'), ['R1', 'R3']);
  assert.deepEqual(coversOf('**Covers:** none — a refactor'), []);
  assert.deepEqual(coversOf('no line'), []);
  assert.deepEqual(coversLine('**Covers:** none — a refactor'), { ids: [], none: true, why: 'a refactor' });
  assert.equal(coversLine('```md\n**Covers:** R1\n```'), null);
});

test('lint is clean when every R has a row and every task a Covers line', () => {
  const out = lint(plan(task(1, 'R1'), task(2, 'R3'), COVERAGE), SPEC);
  assert.deepEqual(out.filter((l) => /R\d|Covers/.test(l)), []);
});

test('lint names an R with no row, a row the spec lacks, and a task with no Covers line', () => {
  const coverage = COVERAGE.replace('| R3 | every retry is logged | Task 2 |', '| R4 | gone | Task 2 |');
  const out = lint(plan(task(1, 'R1, R5'), task(2), task(3, 'none'), coverage), SPEC);
  assert.ok(out.some((l) => l.startsWith('R3 (every retry is logged): no `## Coverage` row')), out.join('\n'));
  assert.ok(out.some((l) => l.startsWith('Coverage row R4 (gone): the spec has no R4')), out.join('\n'));
  assert.ok(out.includes('Task 1: `**Covers:**` names R5, which the spec lacks'), out.join('\n'));
  assert.ok(out.some((l) => l.startsWith('Task 2: no `**Covers:**` line')), out.join('\n'));
  assert.ok(out.includes('Task 3: `**Covers:** none` gives no why — `**Covers:** none — <why>`'), out.join('\n'));
});

test('lint names an id the spec uses twice', () => {
  const twice = SPEC.replace('- R3 every retry is logged', '- R1 every retry is logged');
  const out = lint(plan(task(1, 'R1'), COVERAGE), twice);
  assert.ok(out.includes('spec names R1 2 times — an R id is numbered once per spec'), out.join('\n'));
});

test('a spec with no R bullet asks nothing new of the plan', () => {
  const spec = '## 1. A\n\n- the page gains a column\n';
  const out = lint(plan(task(1), '## Coverage', '', '| promise | task |', '|---|---|', '| the page gains a column | Task 1 |', ''), spec);
  assert.deepEqual(out.filter((l) => /R\d|Covers/.test(l)), []);
});

test('an R bullet is matched by its row, not by its first eight words', () => {
  const out = lint(plan(task(1, 'R1'), task(2, 'R3'), COVERAGE.replace('推播失敗要重試三次', 'reworded')), SPEC);
  assert.ok(!out.some((l) => l.startsWith('promise with no task: R1')), out.join('\n'));
});

test('the design skill tells the author to open each promise with R<n>', () => {
  const text = flat('skills/fankeel-design/SKILL.md');
  assert.match(text, /`- R1 推播失敗要重試三次`/);
  assert.match(text, /`- ~~R2 <text>~~ — <why>`/);
  assert.match(text, /nothing detects a rename/);
});

test('coversLine upper-cases an id and keeps each one once', () => {
  assert.deepEqual(coversLine('**Covers:** r1, R3, `r1`, R3'), { ids: ['R1', 'R3'], none: false, why: '' });
});

test('lint names a Covers line that carries no R id', () => {
  const out = lint(plan(task(1, 'foo'), task(2, 'R1, R3'), COVERAGE), SPEC);
  assert.ok(out.includes('Task 1: `**Covers:**` names no R id — `**Covers:** R1, R3`, or `**Covers:** none — <why>`'), out.join('\n'));
});

test('a struck bullet with no closing ~~ is still a promise lint checks', () => {
  const broken = SPEC.replace('- ~~R2 retry forever~~ — the user dropped it', '- ~~R2 retry forever — dropped');
  const out = lint(plan(task(1, 'R1'), task(2, 'R3'), COVERAGE), broken);
  assert.ok(out.includes('promise with no task: ~~R2 retry forever — dropped'), out.join('\n'));
});

const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-plan-reqs-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(ROOT, 'scripts', 'ledger.js');

function project() {
  const dir = tmp('fankeel-plan-reqs-');
  fs.writeFileSync(path.join(dir, 'd.md'), SPEC);
  fs.writeFileSync(path.join(dir, 'p.md'), plan(task(1, 'R1, R3'), task(2, 'none — a rename'), task(3), COVERAGE));
  return dir;
}

const ledger = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};
const briefOf = (dir, n) => fs.readFileSync(path.join(dir, '.fankeel', 'build', 'p', 'task-' + n + '-brief.md'), 'utf8').split(/\r?\n/);

test('brief prints the Covers ids under the title, none as none, and nothing for a task with no line', () => {
  const dir = project();
  for (const n of [1, 2, 3]) assert.equal(ledger(dir, 'brief', String(n)).code, 0);
  assert.deepEqual(briefOf(dir, 1).slice(0, 2), ['# Task 1 — t1', 'Covers: R1, R3']);
  assert.deepEqual(briefOf(dir, 2).slice(0, 2), ['# Task 2 — t2', 'Covers: none']);
  assert.deepEqual(briefOf(dir, 3).slice(0, 2), ['# Task 3 — t3', '']);
});

test('complete refuses a covering task with no --range, and takes it with one', () => {
  const dir = project();
  const bare = ledger(dir, 'complete', '1', 'landed');
  assert.equal(bare.code, 1);
  assert.equal(bare.out.trim(), 'ledger: Task 1 covers R1, R3 — pass --range <base>..<head>');
  const ranged = ledger(dir, '--range', 'aaaaaaa..bbbbbbb', 'complete', '1', 'landed');
  assert.equal(ranged.code, 0, ranged.out);
  assert.match(ranged.out, /Task 1 complete/);
});

test('complete keeps the range optional for a task covering none, or with no Covers line', () => {
  const dir = project();
  assert.equal(ledger(dir, 'complete', '2', 'landed').code, 0);
  assert.equal(ledger(dir, 'complete', '3', 'landed').code, 0);
});

test('complete with no plan file keeps the range optional, as a bounded or spike route has none', () => {
  const dir = project();
  fs.unlinkSync(path.join(dir, 'p.md'));
  const out = ledger(dir, 'complete', '1', 'landed');
  assert.equal(out.code, 0, out.out);
});

test('complete refuses when the plan is there but cannot be read, rather than skip the range rule', () => {
  const dir = project();
  fs.unlinkSync(path.join(dir, 'p.md'));
  fs.mkdirSync(path.join(dir, 'p.md'));
  const out = ledger(dir, 'complete', '1', 'landed');
  assert.equal(out.code, 1);
  assert.match(out.out, /^ledger: cannot read .*p\.md \(EISDIR\) — Task 1's Covers line decides whether --range is required/);
});

test('the plan skill describes the R Coverage table, the Covers line and the range rule', () => {
  const text = flat('skills/fankeel-plan/SKILL.md');
  assert.match(text, /\| R \| promise \| task \|/);
  assert.match(text, /`\*\*Covers:\*\* none — <why>`/);
  assert.match(text, /ledger: Task <n> covers R… — pass --range <base>\.\.<head>/);
  assert.match(text, /`Covers: R1, R3`/);
});
