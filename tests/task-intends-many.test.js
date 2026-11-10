'use strict';
// task-4: intends over several plans records the union of their files.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const ONE = '# P\n\n## Task 1: one\n\n**Files:**\n- Modify: `lib/a.js` — x\n- Test: `tests/a.test.js`\n';
const TWO = '# Q\n\n## Task 1: two\n\n**Files:**\n- Modify: `lib/b.js` — y\n- Modify: `lib/a.js` — z\n- Test: `tests/b.test.js`\n';

function setup() {
  const dir = tmp('fankeel-intends-many-');
  const sessions = path.join(dir, '.fankeel', 'sessions');
  fs.mkdirSync(sessions, { recursive: true });
  fs.writeFileSync(path.join(sessions, A + '.json'), JSON.stringify({ task: 't', stage: 'plan', active: true,
    started: new Date(Date.now() - 3600e3).toISOString(), updated: new Date().toISOString() }) + '\n');
  fs.writeFileSync(path.join(dir, 'one.md'), ONE);
  fs.writeFileSync(path.join(dir, 'two.md'), TWO);
  return dir;
}

function intends(dir, files) {
  const cfg = path.join(dir, 'cfg');
  return execFileSync(process.execPath, [SCRIPT, 'intends', ...files, '--session', A, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

test('two plans\' files are both recorded, a shared path once', () => {
  const dir = setup();
  const out = intends(dir, [path.join(dir, 'one.md'), path.join(dir, 'two.md')]);
  assert.deepEqual(registry.readSession(dir, A).intends, ['lib/a.js', 'tests/a.test.js', 'lib/b.js', 'tests/b.test.js']);
  assert.match(out, /^fankeel — intends: 4 paths from .*one\.md, .*two\.md$/m);
});

test('one plan still works as before', () => {
  const dir = setup();
  intends(dir, [path.join(dir, 'one.md')]);
  assert.deepEqual(registry.readSession(dir, A).intends, ['lib/a.js', 'tests/a.test.js']);
});

test('a file that cannot be read stops the whole call and records nothing', () => {
  const dir = setup();
  assert.throws(() => intends(dir, [path.join(dir, 'one.md'), path.join(dir, 'missing.md')]));
  assert.deepEqual(registry.intendsOf(registry.readSession(dir, A)), []);
});
