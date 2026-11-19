'use strict';

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §3: intends
// writes measure.planTasks per plan path; land writes measure.files from the
// land log's merge record, or the claims count where there is none.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const landlog = require('../lib/landlog.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-8888-4888-8888-888888888888';

const PLAN = ['# P', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js` — x', '',
  '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js` — y', '',
  '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js` — z', ''].join('\n');
const DESIGN = '# D\n\n| file | why |\n|---|---|\n| `lib/b.js` | y |\n';

function run(dir, args) {
  const cfg = path.join(dir, 'cfg');
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
      { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
  }
}

function started(dir) {
  const r = run(dir, ['start', '--session', A, '--task', 'ship it']);
  assert.equal(r.code, 0, r.out);
}

test('intends counts a plan\'s tasks once per path, and a design adds no count', () => {
  const dir = tmp('fankeel-measure-size-');
  started(dir);
  fs.writeFileSync(path.join(dir, 'plan.md'), PLAN);
  fs.writeFileSync(path.join(dir, 'x-design.md'), DESIGN);
  for (let i = 0; i < 2; i++) {
    const r = run(dir, ['intends', path.join(dir, 'plan.md'), '--session', A]);
    assert.equal(r.code, 0, r.out);
  }
  assert.equal(run(dir, ['intends', path.join(dir, 'x-design.md'), '--session', A]).code, 0);
  const counts = registry.readSession(dir, A).measure.planTasks;
  assert.deepEqual(Object.values(counts), [3]);
  assert.match(Object.keys(counts)[0], /(^|\/)plan\.md$/);
  assert.equal(registry.readSession(dir, A).measure.tierFrom, 'route', 'the tier keys survive');
});

// A repo whose HEAD commit changed three files: { git, base, sha }.
function repo(dir) {
  const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args],
    { cwd: dir, encoding: 'utf8' }).trim();
  git(['init', '-q', '-b', 'main']);
  fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
  git(['add', 'a.txt']);
  git(['commit', '-q', '-m', 'base']);
  const base = git(['rev-parse', 'HEAD']);
  fs.writeFileSync(path.join(dir, 'a.txt'), 'two\n');
  fs.writeFileSync(path.join(dir, 'b.txt'), 'b\n');
  fs.writeFileSync(path.join(dir, 'c.txt'), 'c\n');
  git(['add', 'a.txt', 'b.txt', 'c.txt']);
  git(['commit', '-q', '-m', 'merged']);
  return { git, base, sha: git(['rev-parse', 'HEAD']) };
}

// Started with two claims and a merge record `ends` logged as `phase`; the
// measure `land merge` leaves.
function landed(dir, phase, ends) {
  started(dir);
  assert.ok(registry.update(dir, A, (d) => { d.claims = ['lib/a.js', 'lib/b.js']; }));
  assert.ok(landlog[phase](landlog.fileFor(dir, registry.readSession(dir, A)), 'merge', ends));
  const r = run(dir, ['land', 'merge', '--session', A]);
  assert.equal(r.code, 0, r.out);
  return registry.readSession(dir, A).measure;
}

test('land after a logged merge counts the files that merge changed', () => {
  const dir = tmp('fankeel-measure-size-');
  const { base, sha } = repo(dir);
  const m = landed(dir, 'done', { base, sha });
  assert.equal(m.files, 3);
  assert.equal(m.filesFrom, 'merge');
});

test('land with a merge record only begun counts the claims', () => {
  const dir = tmp('fankeel-measure-size-');
  const { base, sha } = repo(dir);
  const m = landed(dir, 'begin', { base, sha });
  assert.equal(m.files, 2);
  assert.equal(m.filesFrom, 'claims');
});

test('land with a merge record missing base or sha counts the claims', () => {
  for (const drop of ['base', 'sha']) {
    const dir = tmp('fankeel-measure-size-');
    const { git, base, sha } = repo(dir);
    const ends = { base, sha };
    // A ref named `undefined` makes String(undefined) something git can diff,
    // so only the missing-key check keeps this off the merge count.
    git(['branch', 'undefined', drop === 'base' ? base : sha]);
    delete ends[drop];
    const m = landed(dir, 'done', ends);
    assert.equal(m.files, 2, drop);
    assert.equal(m.filesFrom, 'claims', drop);
  }
});

test('land where git diff fails on the merge record counts the claims', () => {
  const dir = tmp('fankeel-measure-size-');
  const { base } = repo(dir);
  const m = landed(dir, 'done', { base, sha: 'f'.repeat(40) });
  assert.equal(m.files, 2);
  assert.equal(m.filesFrom, 'claims');
});

test('land with no merge record counts the claims, and says they are the source', () => {
  const dir = tmp('fankeel-measure-size-');
  started(dir);
  assert.ok(registry.update(dir, A, (d) => { d.claims = ['lib/a.js', 'lib/b.js']; }));
  const r = run(dir, ['land', 'stay', '--session', A]);
  assert.equal(r.code, 0, r.out);
  const m = registry.readSession(dir, A).measure;
  assert.equal(m.files, 2);
  assert.equal(m.filesFrom, 'claims');
  assert.equal(m.tier, 'architectural');
});
