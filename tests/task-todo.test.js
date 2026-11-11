'use strict';

// start --todo, and the land step that closes what it named
// (docs/99-archive/2026-09-29-todo-files-design.md §4).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const lib = require('../lib/todo.js');
const { byName } = require('../lib/stages.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-5555-4555-8555-555555555555';

function task(dir, args) {
  answerGate(dir, args, A);
  const cfg = path.join(dir, 'cfg');
  return execFileSync(process.execPath, [SCRIPT, ...args, '--session', A, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function root(withFolder) {
  const dir = tmp('fankeel-tasktodo-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  if (withFolder) {
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
      { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  }
  return dir;
}

test('start --todo, repeated, records every id and the start output says them', () => {
  const dir = root(true);
  const out = task(dir, ['start', '--task', 'close two', '--route', 'build,land', '--todo', 'a-1', '--todo', 'a-2']);
  assert.deepEqual(registry.todosOf(registry.readSession(dir, A)), ['a-1', 'a-2']);
  assert.match(out, /^ {2}todo:\n {4}a-1\n {4}a-2$/m);
  task(dir, ['task', 'something else']);
  assert.deepEqual(registry.todosOf(registry.readSession(dir, A)), [], 'a new task names no entry');
});

test('stage land no longer prints todo.js done lines; record.js write does, after filed:', () => {
  const dir = root(true);
  lib.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready' });
  task(dir, ['start', '--task', 'close one', '--route', 'build,land', '--todo', 'a-1']);
  const out = task(dir, ['stage', 'land']);
  assert.doesNotMatch(out, /todo\.js done \S+ --sha/);
  assert.doesNotMatch(out, /close at land/);
  assert.ok(out.includes('stage rules:'), out);
  assert.ok(out.trimEnd().endsWith('進到這一站後在同一回合開工，不要先收回合。'), out);
});

test('a titled entry prints id：title under todo: in the description', () => {
  const dir = root(true);
  lib.add(dir, { label: 'demo', title: '示範標題', description: 'first', state: 'ready' });
  const started = task(dir, ['start', '--task', 'close demo', '--route', 'build,land', '--todo', 'demo-1']);
  assert.match(started, /^ {2}todo:\n {4}demo-1：示範標題$/m);
});

test('an entry folder that cannot be read prints bare ids at start instead of throwing', () => {
  const dir = root(true);
  // A directory where an entry file belongs: readdir lists it and reading it throws EISDIR.
  fs.mkdirSync(path.join(dir, 'docs', 'todo', 'broken-1.md'));
  const started = task(dir, ['start', '--task', 'close demo', '--route', 'build,land', '--todo', 'demo-1']);
  assert.match(started, /^ {2}todo:\n {4}demo-1$/m);
  assert.doesNotMatch(task(dir, ['stage', 'land']), /todo\.js done \S+ --sha/);
});

test('with no entry folder stage land prints no todo.js line', () => {
  const dir = root(false);
  task(dir, ['start', '--task', 'plain', '--route', 'build,land', '--todo', 'x-1']);
  // The land rules name `todo.js done` themselves; what must be absent is the
  // closing block and a line for this task's id.
  const out = task(dir, ['stage', 'land']);
  assert.doesNotMatch(out, /close at land/);
  assert.doesNotMatch(out, /todo\.js done x-1/);
});

test('the land rule names the todo.js done lines and still runs todo-check', () => {
  const rule = byName('land').rules.find((r) => r.includes('Close the TODO entries'));
  assert.match(rule, /`todo\.js done`/);
  assert.match(rule, /`node \{\{TODO_CHECK\}\}`/);
  assert.match(rule, /only after `record\.js write` prints `filed:`/);
  assert.match(rule, /--record/);
});

test('adopt carries the todo ids to the successor session', () => {
  const dir = root(true);
  const B = 'bbbbbbbb-5555-4555-8555-555555555555';
  task(dir, ['start', '--task', 'close two', '--route', 'build,land', '--todo', 'a', '--todo', 'b']);
  const cfg = path.join(dir, 'cfg');
  execFileSync(process.execPath, [SCRIPT, 'adopt', A, '--session', B, '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
  assert.deepEqual(registry.todosOf(registry.readSession(dir, B)), ['a', 'b']);
});

test('the stage rules say TODO, not TODO.md, where both modes are meant', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'stages.js'), 'utf8');
  assert.doesNotMatch(src, /Read `TODO\.md` at the root|TODO\.md clusters|one TODO\.md entry|<TODO\.md entry|Close the TODO\.md entries/);
});
