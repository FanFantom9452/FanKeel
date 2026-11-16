'use strict';
// The qualifying test of docs/90-agent/plans/2026-11-16-handover-land-a-land.md
// Task 1 (design.md `unverified:`): can `suite.js --tree <the main checkout>`
// record a green run on the merged main for a task that has its own worktree?
// It cannot: scripts/suite.js refuses --tree for such an entry and writes no
// suite.json. That is why `land.js release` runs the merged main's tests itself
// and writes the land-log `test` line that `land.js clean` reads while away.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

// main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const suite = require('../lib/suite.js');
const registry = require('../lib/registry.js');
const { main } = require('../scripts/suite.js');

const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const ID = 'abcdef0123';

test('suite.js --tree <the main checkout> is refused for an entry with its own worktree and writes no suite.json @slow', () => {
  const dir = tmp('fankeel-suite-tree-main-');
  git(dir, ['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node -e 0' } }));
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'a']);
  const rel = '.fankeel/worktrees/abcdef01';
  git(dir, ['worktree', 'add', '-q', '-b', 'fk/abcdef01', path.join(dir, rel)]);
  const data = { task: 't', stage: 'land', active: true, started: '2026-11-16T08:04:06.000Z', worktree: { path: rel, branch: 'fk/abcdef01' } };
  registry.writeSession(dir, ID, data);
  const mainTree = git(dir, ['rev-parse', '--show-toplevel']);
  const r = main(['--session', ID, '--root', dir, '--tree', mainTree, '--command', 'node -e 0']);
  assert.equal(r.ok, false);
  assert.match(r.text, /has its own worktree/);
  assert.equal(suite.readRecord(dir, data), null);
});
