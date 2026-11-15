'use strict';
// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 2 and 11: the brief
// an implementer gets ends, after the fixed rules, on the project's task-tier
// checks, so it runs them before it returns. A project with no task tier gets
// the brief it always got, byte for byte.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { prefix } = require('../scripts/ledger.js');

// `workflow` reads the profile; pinned to an empty config directory.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ledger-brief-task-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const LEAD = '- Before you return, run each check below from its directory and fix what it reports at the cause — never switch the check off: ';
const RETURN = '- Return, and nothing else:';
const TIER = { task: [{ dir: '.', run: 'npm run lint' }, { dir: 'web', run: 'npm run typecheck' }] };
const LINE = LEAD + '`.`: `npm run lint`; `web`: `npm run typecheck`';

const task = (n, file) => [
  '## Task ' + n + ': task ' + n, '',
  '**Files:**', '- Modify: `' + file + '`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

// Three disjoint tasks: group 1 is `workflow` (tests/ledger-workflow.test.js).
const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  task(1, 'lib/a.js'), task(2, 'lib/b.js'), task(3, 'lib/c.js'),
].join('\n');

function project(conf, repo) {
  const dir = tmp('fankeel-ledger-brief-task-');
  if (repo !== false) execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
  fs.writeFileSync(path.join(dir, 'p.md'), PLAN);
  fs.mkdirSync(path.join(dir, 'web'));
  if (conf) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(conf));
  }
  return dir;
}

const ledger = (dir, ...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' });
const briefFile = (dir, n) => fs.readFileSync(path.join(dir, '.fankeel', 'build', 'p', 'task-' + n + '-brief.md'), 'utf8');

// The non-blank lines after the fixed footer's last rule.
function after(text) {
  const lines = String(text).split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith(RETURN));
  assert.notEqual(at, -1, 'the footer is there');
  return lines.slice(at + 1).filter((l) => l.trim());
}

test('brief <n> ends on the task tier\'s checks, after the fixed rules', () => {
  const dir = project(TIER);
  ledger(dir, 'brief', '1');
  assert.deepEqual(after(briefFile(dir, 1)), [LINE]);
});

// Byte for byte: the same directory's brief with no suite.json is the
// FOOTER-only form; writing each non-declaring suite.json must leave it equal.
test('no task tier, an empty one, or no repository: the whole brief equals the one written with no suite.json', () => {
  for (const [conf, repo] of [[{ daily: [{ dir: '.', run: 'npm test' }] }, true], [{ task: [] }, true], [TIER, false]]) {
    const dir = project(null, repo);
    ledger(dir, 'brief', '1');
    const plain = briefFile(dir, 1);
    assert.deepEqual(after(plain), [], 'with no suite.json the brief ends on the fixed rules');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(conf));
    ledger(dir, 'brief', '1');
    assert.equal(briefFile(dir, 1), plain, JSON.stringify(conf) + (repo ? '' : ', no repository'));
    assert.equal(prefix(dir, 'p.md', 1).includes('Before you return'), false);
  }
});

test('workflow --group 1 writes every brief with the same closing line', () => {
  const dir = project(TIER);
  ledger(dir, 'workflow', '--group', '1');
  for (const n of [1, 2, 3]) assert.deepEqual(after(briefFile(dir, n)), [LINE], 'task ' + n);
});

test('brief --prefix carries the line too, and only where the tier is declared', () => {
  assert.deepEqual(after(prefix(project(TIER), 'p.md', 1)), [LINE]);
  assert.deepEqual(after(prefix(project(null), 'p.md', 1)), []);
});
