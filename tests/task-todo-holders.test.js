'use strict';

// start --todo against ids another session already holds (todoHolders).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-5555-4555-8555-555555555555';
const B = 'bbbbbbbb-5555-4555-8555-555555555555';

function world() {
  const root = tmp('fankeel-starthold-');
  const cfg = path.join(root, 'cfg');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(cfg, 'sessions', A + '.json'), JSON.stringify({ sessionId: A, pid: process.pid }));
  return { root, cfg };
}

function neighbour(w, id, data, isRunning) {
  fs.writeFileSync(path.join(w.root, '.fankeel', 'sessions', id + '.json'),
    JSON.stringify(Object.assign({ task: 'other work', stage: 'build', active: true, configDir: w.cfg }, data)));
  if (isRunning) fs.writeFileSync(path.join(w.cfg, 'sessions', id + '.json'), JSON.stringify({ sessionId: id, pid: process.pid }));
}

function start(w, todo, extra, session) {
  const args = [SCRIPT, 'start', '--task', 'mine', '--route', 'build,land', '--session', session || A,
    '--root', w.root, '--claude-dir', w.cfg, ...extra];
  for (const t of todo) args.push('--todo', t);
  return spawnSync(process.execPath, args, { encoding: 'utf8', cwd: w.root, env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: w.cfg }) });
}

test('one held id of several refuses, naming only the held one, and writes no entry', () => {
  const w = world();
  neighbour(w, B, { todo: ['t-2'] }, true);
  const r = start(w, ['t-1', 't-2', 't-3'], []);
  assert.notEqual(r.status, 0);
  const out = r.stdout + r.stderr;
  assert.match(out, /refused: t-2 held by live session bbbbbbbb \(other work\)\. Drop them, or --force\./);
  assert.doesNotMatch(out, /t-1|t-3/);
  assert.equal(registry.readSession(w.root, A), null);
});

test('two holders are listed in the one line', () => {
  const w = world();
  const C = 'cccccccc-5555-4555-8555-555555555555';
  neighbour(w, B, { todo: ['t-1'] }, true);
  neighbour(w, C, { todo: ['t-2'], task: 'third' }, true);
  const r = start(w, ['t-1', 't-2'], []);
  const out = r.stdout + r.stderr;
  assert.match(out, /t-1 held by live session bbbbbbbb \(other work\); t-2 held by live session cccccccc \(third\)\./);
});

test('the holder being this session does not refuse', () => {
  const w = world();
  neighbour(w, A, { todo: ['t-1'], task: '', stage: 'init' }, true);
  const r = start(w, ['t-1'], []);
  assert.equal(r.status, 0, r.stderr);
});

test('a handed-off holder refuses with no process running', () => {
  const w = world();
  neighbour(w, B, { todo: ['t-1'], handoff: '2026-11-26T10:00:00Z', next: 'carry on' }, false);
  const r = start(w, ['t-1'], []);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /refused: t-1 held by live session bbbbbbbb/);
});

test('a refusal opens no worktree', () => {
  const w = world();
  // a real repo with a commit: openWorktree would succeed if the refusal came after it
  const git = (...a) => execFileSync('git', a, { cwd: w.root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'base');
  neighbour(w, B, { todo: ['t-1'] }, true);
  fs.writeFileSync(path.join(w.root, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }));
  const r = start(w, ['t-1'], []);
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(git('worktree', 'list'), /worktrees/);
  assert.equal(git('branch', '--list', 'fk/*').trim(), '');
  assert.equal(fs.existsSync(path.join(w.root, '.fankeel', 'worktrees')), false);
  assert.equal(registry.readSession(w.root, A), null);
});

test('a neighbour with no configDir, running in CLAUDE_CONFIG_DIR, still refuses', () => {
  const w = world();
  neighbour(w, B, { todo: ['t-1'], configDir: undefined }, true);
  const r = start(w, ['t-1'], []);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /refused: t-1 held by live session bbbbbbbb/);
});

test('--force starts anyway on a held id', () => {
  const w = world();
  neighbour(w, B, { todo: ['t-1'] }, true);
  const r = start(w, ['t-1'], ['--force']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(registry.todosOf(registry.readSession(w.root, A)), ['t-1']);
});

test('liveness that cannot be read does not refuse', () => {
  const w = world();
  neighbour(w, B, { todo: ['t-1'], configDir: path.join(w.cfg, 'no-such-dir') }, false);
  const r = start(w, ['t-1'], []);
  assert.equal(r.status, 0, r.stderr);
});
