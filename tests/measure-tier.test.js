'use strict';

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §1: every task
// carries measure.tier and measure.tierFrom, however it started, and `class`
// stays what it was (lib/render.js dispatchFor reads it).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-7777-4777-8777-777777777777';
const B = 'bbbbbbbb-7777-4777-8777-777777777777';

function run(dir, args) {
  const cfg = path.join(dir, 'cfg');
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
      { encoding: 'utf8', cwd: dir, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
  }
}

// A root with a todo folder, as tests/task-todo.test.js builds one.
function root() {
  const dir = tmp('fankeel-measure-tier-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}

const entry = (dir, id) => registry.readSession(dir, id || A);

function start(dir, args, id) {
  const r = run(dir, ['start', '--session', id || A, '--task', 't', ...args]);
  assert.equal(r.code, 0, r.out);
}

test('a hand-written route with plan is architectural from the route, and sets no class', () => {
  const dir = root();
  start(dir, ['--route', 'survey,plan,build,verify,land']);
  assert.deepEqual(entry(dir).measure, { tier: 'architectural', tierFrom: 'route' });
  assert.equal(entry(dir).class, undefined);
});

test('--todo with no class is patrol, from todo, and sets no class', () => {
  const dir = root();
  start(dir, ['--route', 'build,land', '--todo', 'a-1']);
  assert.deepEqual(entry(dir).measure, { tier: 'patrol', tierFrom: 'todo' });
  assert.equal(entry(dir).class, undefined);
});

test('--class bounded is bounded, from class', () => {
  const dir = root();
  start(dir, ['--class', 'bounded']);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'class' });
  assert.equal(entry(dir).class, 'bounded');
});

test('a route with design and no plan or audit is bounded; one with neither is spike', () => {
  const one = root();
  start(one, ['--route', 'survey,design,build']);
  assert.deepEqual(entry(one).measure, { tier: 'bounded', tierFrom: 'route' });
  const two = root();
  start(two, ['--route', 'build,verify']);
  assert.deepEqual(entry(two).measure, { tier: 'spike', tierFrom: 'route' });
});

test('route recomputes the tier and keeps the other measure keys; a preset route sets class and tierFrom class', () => {
  const dir = root();
  start(dir, ['--route', 'survey,design,plan,build']);
  assert.deepEqual(entry(dir).measure, { tier: 'architectural', tierFrom: 'route' });
  assert.ok(registry.update(dir, A, (d) => { d.measure.planTasks = { 'p.md': 2 }; }));
  let r = run(dir, ['route', 'survey,build', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'spike', tierFrom: 'class', planTasks: { 'p.md': 2 } });
  assert.equal(entry(dir).class, 'spike');
  r = run(dir, ['route', 'survey,design,build', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'route', planTasks: { 'p.md': 2 } });
  assert.equal(entry(dir).class, undefined);
});

test('route keeps a todo-bearing task patrol, from todo', () => {
  const dir = root();
  start(dir, ['--route', 'build,land', '--todo', 'a-1']);
  const r = run(dir, ['route', 'build,verify,land', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'patrol', tierFrom: 'todo' });
});

test('adopt derives patrol, from todo, for a todo-bearing source written before measure existed', () => {
  const dir = root();
  start(dir, ['--route', 'build,land', '--todo', 'a-1'], B);
  assert.ok(registry.update(dir, B, (d) => { delete d.measure; }));
  const r = run(dir, ['adopt', B, '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'patrol', tierFrom: 'todo' });
});

test('adopt carries the source measure whole', () => {
  const dir = root();
  start(dir, ['--class', 'spike'], B);
  assert.ok(registry.update(dir, B, (d) => { d.measure.planTasks = { 'p.md': 2 }; }));
  const r = run(dir, ['adopt', B, '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'spike', tierFrom: 'class', planTasks: { 'p.md': 2 } });
});

test('adopt derives a tier for a source written before measure existed', () => {
  const dir = root();
  start(dir, ['--route', 'survey,design,build'], B);
  assert.ok(registry.update(dir, B, (d) => { delete d.measure; }));
  const r = run(dir, ['adopt', B, '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'route' });
});

test('adopt counts a source class that matches its route as said, for a source written before measure existed', () => {
  const dir = root();
  start(dir, ['--class', 'bounded'], B);
  assert.ok(registry.update(dir, B, (d) => { delete d.measure; delete d.floor; }));
  const r = run(dir, ['adopt', B, '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'class' });
});

test('task "next" replaces the measure: the todo is gone, so the tier is from the route, and no planTasks', () => {
  const dir = root();
  start(dir, ['--route', 'build,land', '--todo', 'a-1']);
  assert.deepEqual(entry(dir).measure, { tier: 'patrol', tierFrom: 'todo' });
  assert.ok(registry.update(dir, A, (d) => { d.measure.planTasks = { 'p.md': 2 }; d.measure.files = 4; d.measure.filesFrom = 'claims'; }));
  const r = run(dir, ['task', 'next', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'spike', tierFrom: 'route' });
  assert.equal(entry(dir).todo, undefined);
});

test('task "next" keeps a said class as the tier', () => {
  const dir = root();
  start(dir, ['--class', 'bounded']);
  const r = run(dir, ['task', 'next', '--session', A]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(entry(dir).measure, { tier: 'bounded', tierFrom: 'class' });
});
