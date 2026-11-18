'use strict';
// entry-6: the guards on scripts/suite.js --task-baseline and --task —
// (1) no second baseline once a run is kept, (3) --plan read against --root as
// scripts/ledger.js reads it, (4) the task tier judged as it stood at the
// range's start, (5) HEAD at the range's sha and nothing uncommitted the check reads.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const ledger = require('../lib/ledger.js');
const { main } = require('../scripts/suite.js');
const tmp = require('./tmp.js');

delete process.env.FANKEEL_TASK_TIMEOUT_MS;
const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js');
const OK = 'node -e "process.exit(0)"';
const RED = 'node -e "process.exit(1)"';
const PLAN = [
  '# p', '', '## Task 1: change', '', '**Files:**', '- Modify: `api/x.js`', '- Modify: `.fankeel/suite.json`', '',
  '**Dispatch:** implementer, sonnet — x.', '',
].join('\n');

// A repository whose .fankeel/suite.json declares `task` beside `extra` (task
// null: no task key), one directory per name in dirs, the plan at docs/p.md.
// commit() adds only the paths it writes, so a record under a root inside the
// tree stays untracked.
function repo(task, dirs = [], extra = {}) {
  const dir = tmp('fankeel-taskguard-');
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
    g('add', '--', ...Object.keys(map));
    g('commit', '-q', '--no-verify', '-m', msg);
    return g('rev-parse', 'HEAD').trim();
  };
  const keep = Object.fromEntries(dirs.map((d) => [d + '/.keep', '']));
  const conf = task === null ? { ...extra } : { ...extra, task };
  const base = commit({ ...keep, '.fankeel/suite.json': JSON.stringify(conf), 'docs/p.md': PLAN }, 'base');
  return { dir, base, g, write, commit, plan: path.join(dir, 'docs', 'p.md') };
}

const args = (r, root, ...more) => ['--plan', r.plan, '--root', root, ...more];
const check = (r, root, range) => main(['--task', range, '--n', '1', ...args(r, root)]);

test('entry-6 (1): a second --task-baseline before any run replaces the first and says so', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  assert.equal(main(['--task-baseline', ...args(r, root)]).ok, true);
  const again = main(['--task-baseline', ...args(r, root)]);
  assert.equal(again.ok, true, again.text);
  assert.match(again.text, new RegExp('\\ntask-check baseline: replaced the one at ' + r.base.slice(0, 8) + ', which no run had used\\ntask-check baseline: 1 entries at [0-9a-f]{8}$'));
});

test('entry-6 (1): once a run is kept, --task-baseline is refused with exit 2 and the baseline stays', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  main(['--task-baseline', ...args(r, root)]);
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  const ran = check(r, root, r.base + '..' + sha);
  assert.equal(ran.ok, true, ran.text);
  const before = suite.readTaskCheck(root, r.plan).baseline;
  const again = main(['--task-baseline', ...args(r, root)]);
  assert.equal(again.code, 2, again.text);
  assert.equal(again.text, 'task-check baseline: refused — ' + ledger.taskCheckPath(root, r.plan) + ' already holds 1 run judged against the baseline at ' + r.base.slice(0, 8) + '; delete that file to start the build over');
  assert.deepEqual(suite.readTaskCheck(root, r.plan).baseline, before);
});

test('entry-6 (3): a relative --plan is read under --root, as ledger.js reads it, from any working directory', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const elsewhere = tmp('fankeel-taskguard-cwd-');
  const env = { ...process.env };
  delete env.FANKEEL_TASK_TIMEOUT_MS;
  const cli = (...more) => spawnSync(process.execPath, [SUITE, ...more, '--plan', 'docs/p.md', '--root', r.dir], { cwd: elsewhere, encoding: 'utf8', windowsHide: true, env });
  const base = cli('--task-baseline');
  assert.equal(base.status, 0, base.stdout + base.stderr);
  assert.equal(fs.existsSync(ledger.taskCheckPath(r.dir, 'docs/p.md')), true);
  assert.equal(suite.readTaskCheck(r.dir, 'docs/p.md').baseline.sha, r.base);
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  const got = cli('--task', r.base + '..' + sha, '--n', '1');
  assert.equal(got.status, 0, got.stdout + got.stderr);
  assert.equal(suite.readTaskCheck(r.dir, 'docs/p.md').runs[sha].ok, true);
});

const TIER_CHANGED = (r) => 'suite: the range changes the task tier in .fankeel/suite.json — it is judged by the tier at ' + r.base.slice(0, 8) + '; put that change in a commit outside the task\'s range';

test('entry-6 (4): a range that drops the task tier is refused, not passed as no task tier', () => {
  const r = repo([{ dir: 'api', run: RED }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n', '.fankeel/suite.json': '{}' }, 'drop');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.equal(got.text, TIER_CHANGED(r));
  assert.equal(suite.readTaskCheck(root, r.plan), null);
});

test('entry-6 (4): a range that swaps a red check for a green one is refused', () => {
  const r = repo([{ dir: 'api', run: RED }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n', '.fankeel/suite.json': JSON.stringify({ task: [{ dir: 'api', run: OK }] }) }, 'swap');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.equal(got.text, TIER_CHANGED(r));
});

test('entry-6 (4): a range that changes only another tier of suite.json runs as before', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n', '.fankeel/suite.json': JSON.stringify({ daily: [{ dir: 'api', run: OK }], task: [{ dir: 'api', run: OK }] }) }, 'daily');
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.ok, true, got.text);
  assert.equal(got.text, 'green api: ' + OK + ' — exit 0, 0 lines\ntask-check: pass');
});

test('entry-6 (4, 5): no tier at the start nor now is no task tier, even with HEAD moved on', () => {
  const r = repo(null, ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const first = r.commit({ 'api/x.js': 'x\n' }, 'one');
  r.commit({ 'api/y.js': 'y\n' }, 'two');
  assert.deepEqual(check(r, root, r.base + '..' + first), { text: 'task-check: no task tier', ok: true });
});

test('entry-6 (5): HEAD not at the range\'s sha is refused, and nothing is recorded', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const first = r.commit({ 'api/x.js': 'x\n' }, 'one');
  const second = r.commit({ 'api/y.js': 'y\n' }, 'two');
  const got = check(r, root, r.base + '..' + first);
  assert.equal(got.code, 2, got.text);
  assert.match(got.text, new RegExp('^suite: HEAD in .+ is ' + second.slice(0, 8) + ', not ' + first.slice(0, 8) + ' — the check runs on this tree and is recorded under ' + first.slice(0, 8) + '; check it out there, or pass --tree <a worktree at it>$'));
  assert.equal(suite.readTaskCheck(root, r.plan), null);
});

test('entry-6 (5): an uncommitted edit under an entry\'s dir is refused, naming the file', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  r.write({ 'api/x.js': 'changed\n' });
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.equal(got.text, 'suite: uncommitted changes under what the check reads: api/x.js — ' + sha.slice(0, 8) + ' does not hold them, yet the run would be recorded under it; commit them, or pass --tree <a clean worktree at ' + sha.slice(0, 8) + '>');
});

test('entry-6 (4, 5): an uncommitted .fankeel/suite.json is refused even when no entry\'s dir holds it', () => {
  const r = repo([{ dir: 'api', run: RED }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  r.write({ '.fankeel/suite.json': JSON.stringify({ task: [{ dir: 'api', run: OK }] }) });
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.code, 2, got.text);
  assert.match(got.text, /^suite: uncommitted changes under what the check reads: \.fankeel\/suite\.json — /);
});

test('entry-6 (5): an untracked file outside every entry\'s dir does not stop the check', () => {
  const r = repo([{ dir: 'api', run: OK }], ['api']);
  const root = tmp('fankeel-taskguard-root-');
  const sha = r.commit({ 'api/x.js': 'x\n' }, 'task');
  r.write({ 'notes.txt': 'scratch\n' });
  const got = check(r, root, r.base + '..' + sha);
  assert.equal(got.ok, true, got.text);
});

test('entry-6 (5): a root inside the tree — the record it writes there is not a change the check reads', () => {
  const r = repo([{ dir: '.', run: OK }]);
  assert.equal(main(['--task-baseline', ...args(r, r.dir)]).ok, true);
  const sha = r.commit({ 'a.txt': 'a\n' }, 'task');
  const got = check(r, r.dir, r.base + '..' + sha);
  assert.equal(got.ok, true, got.text);
  assert.equal(suite.readTaskCheck(r.dir, r.plan).runs[sha].ok, true);
});
