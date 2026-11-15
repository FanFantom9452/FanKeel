'use strict';
// docs/90-agent/plans/2026-11-16-task-check-design.md 成功條件 2, 3, 4:
// scripts/suite.js --task-baseline and --task on a scratch repository, the
// record read back through lib/suite.js readTaskCheck.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const { main } = require('../scripts/suite.js');
const tmp = require('./tmp.js');

delete process.env.FANKEEL_TASK_TIMEOUT_MS;
const OK = 'node -e "process.exit(0)"';
// Prints n.txt's number of lines and exits 1, or exits 0 at 0.
const COUNT = "const n = Number(require('fs').readFileSync('n.txt', 'utf8')); for (let i = 0; i < n; i++) console.log('error ' + i); process.exit(n ? 1 : 0);\n";
const PLAN = [
  '# p', '', '## Task 1: change', '', '**Files:**', '- Modify: `api/x.js`', '- Modify: `eslint.config.js:1-5`', '',
  '**Dispatch:** implementer, sonnet — x.', '',
].join('\n');

// A repository whose .fankeel/suite.json declares `task`, with one directory
// per name in dirs, `files` written, the plan at docs/p.md, all committed.
function repo(task, dirs = [], files = {}) {
  const dir = tmp('fankeel-taskcli-');
  const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  g('init', '-q', '-b', 'main');
  g('config', 'user.name', 't');
  g('config', 'user.email', 't@t');
  g('config', 'commit.gpgsign', 'false');
  const write = (map) => {
    for (const [f, body] of Object.entries(map)) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), body);
    }
  };
  const commit = (map, msg) => {
    write(map);
    g('add', '-A');
    g('commit', '-q', '--no-verify', '-m', msg);
    return g('rev-parse', 'HEAD').trim();
  };
  const keep = Object.fromEntries(dirs.map((d) => [d + '/.keep', '']));
  const base = commit({ ...keep, ...files, '.fankeel/suite.json': JSON.stringify({ task }), 'docs/p.md': PLAN }, 'base');
  return { dir, base, commit, plan: path.join(dir, 'docs', 'p.md') };
}

const args = (r, root, ...more) => ['--plan', r.plan, '--root', root, ...more];
const check = (r, root, range) => main(['--task', range, '--n', '1', ...args(r, root)]);

test('成功條件 2: a range that changes only api/ runs api, skips web, and records the skip', () => {
  const r = repo([{ dir: 'api', run: OK }, { dir: 'web', run: OK }], ['api', 'web']);
  const root = tmp('fankeel-taskroot-');
  const base = main(['--task-baseline', ...args(r, root)]);
  assert.equal(base.ok, true, base.text);
  assert.match(base.text, /^baseline api: node -e "process\.exit\(0\)" — exit 0, 0 lines, \d+ ms\nbaseline web: .+\ntask-check baseline: 2 entries at [0-9a-f]{8}$/);
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.ok, true, got.text);
  assert.equal(got.text, 'green api: ' + OK + ' — exit 0, 0 lines (base 0)\nskipped web: ' + OK + '\ntask-check: pass');
  const run = suite.readTaskCheck(root, r.plan).runs[sha];
  assert.deepEqual([run.ok, run.n, run.range], [true, 1, r.base + '..' + sha]);
  assert.deepEqual(run.entries.map((e) => [e.dir, e.verdict]), [['api', 'green'], ['web', 'skipped']]);
});

test('成功條件 3: red at the start and still 3 lines passes saying 起點就紅; 4 lines is red with both counts', () => {
  const r = repo([{ dir: '.', run: 'node count.js' }], [], { 'count.js': COUNT, 'n.txt': '3' });
  const root = tmp('fankeel-taskroot-');
  assert.match(main(['--task-baseline', ...args(r, root)]).text, /^baseline \.: node count\.js — exit 1, 3 lines, \d+ ms\n/);
  const same = r.commit({ 'api/x.js': 'x\n' }, 'same');
  const held = check(r, root, r.base + '..' + same);
  assert.equal(held.ok, true, held.text);
  assert.equal(held.text, 'held .: node count.js — exit 1, 3 lines (base 3)\n起點就紅：.: node count.js、3 行\ntask-check: pass');
  const more = r.commit({ 'n.txt': '4' }, 'more');
  const grew = check(r, root, same + '..' + more);
  assert.equal(grew.ok, false);
  assert.equal(grew.code, undefined, 'a red check exits 1, not the usage 2');
  assert.match(grew.text, /^grew \.: node count\.js — exit 1, 4 lines \(base 3\)\ntask-check: red\n--- \.: node count\.js\nerror 0\nerror 1\nerror 2\nerror 3\n修根本原因，不要關掉檢查$/);
  assert.equal(suite.readTaskCheck(root, r.plan).runs[more].ok, false);
});

test('fewer lines pass and become the base the next task is judged by', () => {
  const r = repo([{ dir: '.', run: 'node count.js' }], [], { 'count.js': COUNT, 'n.txt': '3' });
  const root = tmp('fankeel-taskroot-');
  main(['--task-baseline', ...args(r, root)]);
  const two = r.commit({ 'n.txt': '2' }, 'two');
  assert.equal(check(r, root, r.base + '..' + two).text, 'fewer .: node count.js — exit 1, 2 lines (base 3)\ntask-check: pass');
  assert.equal(suite.readTaskCheck(root, r.plan).baseline.entries[0].lines, 2);
  const three = r.commit({ 'n.txt': '3' }, 'three');
  assert.match(check(r, root, two + '..' + three).text, /^grew \.: node count\.js — exit 1, 3 lines \(base 2\)\n/);
});

test('成功條件 4: a check sleeping past the limit is stopped, recorded as timeout, and passes with a timeout line', () => {
  process.env.FANKEEL_TASK_TIMEOUT_MS = '1500';
  try {
    const r = repo([{ dir: '.', run: 'node sleep.js' }], [], { 'sleep.js': 'setTimeout(() => {}, 60000);\n' });
    const root = tmp('fankeel-taskroot-');
    const sha = r.commit({ 'a.txt': 'a\n' }, 'task');
    const started = Date.now();
    const got = check(r, root, r.base + '..' + sha);
    assert.ok(Date.now() - started < 30000, 'the sleeping check was not stopped');
    assert.equal(got.ok, true, got.text);
    assert.equal(got.text, 'timeout .: node sleep.js — exit timeout, 0 lines\ntask-check: pass');
    const e = suite.readTaskCheck(root, r.plan).runs[sha].entries[0];
    assert.deepEqual([e.verdict, e.code, e.timeout, e.baseLines], ['timeout', null, true, null]);
  } finally {
    delete process.env.FANKEEL_TASK_TIMEOUT_MS;
  }
});

test('a block-level suppression the range adds is red; a settings file the task names is no config block', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskroot-');
  const sha = r.commit({ 'api/x.js': '// @ts-ignore\nconst x = 1;\n', 'eslint.config.js': 'module.exports = [];\n' }, 'task');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.ok, false, got.text);
  assert.match(got.text, /\nblock api\/x\.js:1 no-rule - — -\ntask-check: red\n/);
  assert.doesNotMatch(got.text, /eslint\.config\.js/);
  assert.equal(suite.readTaskCheck(root, r.plan).runs[sha].suppressions.block.length, 1);
});

test('diff.noprefix and a non-ASCII path under a declared dir: the entry runs and the suppression names the plain path', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  execFileSync('git', ['config', 'diff.noprefix', 'true'], { cwd: r.dir });
  const root = tmp('fankeel-taskroot-');
  const sha = r.commit({ 'api/檔案.js': '// @ts-ignore\nconst x = 1;\n' }, 'task');
  const got = check(r, root, r.base + '..' + sha);
  const run = suite.readTaskCheck(root, r.plan).runs[sha];
  assert.deepEqual(run.entries.map((e) => [e.dir, e.verdict]), [['api', 'green']], got.text);
  assert.deepEqual(run.suppressions.block.map((h) => h.file), ['api/檔案.js']);
  assert.match(got.text, /\nblock api\/檔案\.js:1 no-rule - — -\n/);
});

test('diff.noprefix keeps a path that starts with b/ whole', () => {
  const r = repo([{ dir: 'b/svc', run: OK }], ['b/svc']);
  execFileSync('git', ['config', 'diff.noprefix', 'true'], { cwd: r.dir });
  const root = tmp('fankeel-taskroot-');
  const sha = r.commit({ 'b/svc/x.js': '// @ts-ignore\nconst x = 1;\n' }, 'task');
  const got = check(r, root, r.base + '..' + sha);
  const run = suite.readTaskCheck(root, r.plan).runs[sha];
  assert.deepEqual(run.suppressions.block.map((h) => h.file), ['b/svc/x.js'], got.text);
  assert.deepEqual(run.entries.map((e) => [e.dir, e.verdict]), [['b/svc', 'green']], got.text);
});

test('no task tier, nothing to run, and usage errors exit 2', () => {
  const none = repo([], []);
  assert.deepEqual(main(['--task-baseline', ...args(none, tmp('fankeel-taskroot-'))]), { text: 'task-check: no task tier', ok: true });
  const r = repo([{ dir: 'web', run: OK }], ['web']);
  const root = tmp('fankeel-taskroot-');
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  assert.deepEqual(check(r, root, r.base + '..' + sha), { text: 'task-check: nothing to run', ok: true });
  const run = suite.readTaskCheck(root, r.plan).runs[sha];
  assert.deepEqual([run.ok, run.entries.map((e) => e.verdict)], [true, ['skipped']]);
  assert.equal(check(r, root, 'HEAD').code, 2);
  assert.equal(main(['--task', r.base + '..' + sha, ...args(r, root)]).code, 2);
  assert.equal(main(['--task', r.base + '..' + sha, '--n', '9', ...args(r, root)]).code, 2);
  assert.equal(main(['--task-baseline', '--root', root]).code, 2);
  const cli = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'suite.js'), '--task', 'HEAD', '--n', '1', ...args(r, root)], { encoding: 'utf8', windowsHide: true });
  assert.equal(cli.status, 2, cli.stdout + cli.stderr);
});

// lib/lenses.js counts a removed check config as touched; the task's Delete line names it like Modify does.
function removalRange(named) {
  const r = repo([{ dir: 'api', run: OK }], ['api'], { 'tsconfig.json': '{}\n' });
  if (named) fs.writeFileSync(r.plan, PLAN.replace('\n\n**Dispatch', '\n- Delete: `tsconfig.json`\n\n**Dispatch'));
  const g = (...a) => execFileSync('git', a, { cwd: r.dir, encoding: 'utf8' });
  g('rm', '-q', 'tsconfig.json');
  g('commit', '-q', '--no-verify', '-m', 'rm');
  return check(r, tmp('fankeel-taskroot-'), r.base + '..' + g('rev-parse', 'HEAD').trim());
}

test('a removed settings file the task names under Delete is no config block; the same removal unnamed is', () => {
  const named = removalRange(true);
  assert.doesNotMatch(named.text, /tsconfig\.json/, named.text);
  const unnamed = removalRange(false);
  assert.match(unnamed.text, /block tsconfig\.json:\d+ config/, unnamed.text);
});
