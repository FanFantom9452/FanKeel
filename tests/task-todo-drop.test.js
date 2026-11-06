'use strict';

// task-2: a patrol entry the survey gate split into its own task is taken off
// this task, so stage land has nothing to close for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-6666-4666-8666-666666666666';

function task(dir, args) {
  const cfg = path.join(dir, 'cfg');
  return execFileSync(process.execPath, [SCRIPT, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function root() {
  const dir = tmp('fankeel-taskdrop-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  return dir;
}

test('todo --drop takes one id off the task and keeps the others', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land', '--todo', 'a-1', '--todo', 'a-2']);
  const out = task(dir, ['todo', '--drop', 'a-1']);
  assert.match(out, /dropped a-1/);
  assert.deepEqual(registry.todosOf(registry.readSession(dir, A)), ['a-2']);
});

test('dropping the last id leaves no todo key', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land', '--todo', 'a-1']);
  task(dir, ['todo', '--drop', 'a-1']);
  assert.equal(registry.readSession(dir, A).todo, undefined);
});

test('an id the task does not hold is refused, and nothing changes', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land', '--todo', 'a-1']);
  assert.throws(() => task(dir, ['todo', '--drop', 'zz-9']), (e) => e.status === 1 && /does not close zz-9/.test(String(e.stdout)));
  assert.deepEqual(registry.todosOf(registry.readSession(dir, A)), ['a-1']);
});

test('todo with no --drop says what it needs', () => {
  const dir = root();
  task(dir, ['start', '--task', 'patrol', '--route', 'build,land']);
  assert.throws(() => task(dir, ['todo']), (e) => e.status === 1 && /--drop/.test(String(e.stdout)));
});
