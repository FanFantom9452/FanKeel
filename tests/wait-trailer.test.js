'use strict';

// wait-2 (docs/90-agent/todo/wait-2.md): wait.js --for wakes on a branch move
// only when a commit in it was made by the session it waits on — its
// `Fankeel-Session` trailer (scripts/commit.js taskTrailers) — or carries no
// trailer at all. Its own commits, and a third session's, keep it waiting.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');

const mkTmp = require('./tmp.js');
const WAIT = path.join(__dirname, '..', 'scripts', 'wait.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';
const OTHER = 'cccccccc-0000-4000-8000-000000000003';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = { task: 'first task', claims: [], stage: 'build', active: true, started: ago(2 * 3600e3), updated: ago(60e3) };
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config directory: liveness cannot be read, so the neighbour counts
// as live (lib/live.js isLive) and only a branch move can end the wait.
const env = () => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: mkTmp('fankeel-wait-cfg-') });
const entryOf = (root, id) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), 'utf8'));

function repo() {
  const root = mkTmp('fankeel-wait-trailer-');
  const git = (args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
  git(['init', '-q', '-b', 'main']);
  git(['commit', '-q', '--allow-empty', '-m', 'one']);
  seed(root, MINE);
  seed(root, THEIRS);
  // A second -m is its own paragraph, so the trailer is the message's last block.
  const commit = (msg, session) => git(['commit', '-q', '--allow-empty', '-m', msg].concat(session ? ['-m', 'Fankeel-Session: ' + session] : []));
  return { root, commit };
}

function start(root) {
  const child = spawn(process.execPath, [WAIT, '--root', root, '--session', MINE, '--for', THEIRS, '--poll', '200', '--max', '30'], { env: env() });
  const state = { child, out: '', code: undefined };
  child.stdout.on('data', (d) => { state.out += d; });
  state.done = new Promise((resolve) => child.on('exit', (code) => { state.code = code; resolve(code); }));
  return state;
}

async function until(pred, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (pred()) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return pred();
}

// waitingFor is written after the starting head is read (scripts/wait.js waitFor),
// so once it is there a commit is a move the wait will see.
const started = (root) => until(() => Boolean(entryOf(root, MINE).waitingFor), 10000);

test('its own commit does not wake it; the waited-on session\'s commit does, exit 0 moved', async () => {
  const { root, commit } = repo();
  const w = start(root);
  try {
    assert.ok(await started(root), 'waitingFor never appeared: ' + w.out);
    commit('mine', MINE);
    assert.ok(await until(() => /with no commit from first task \(bbbbbbbb\) — still waiting/.test(w.out), 10000), w.out);
    assert.equal(w.code, undefined, 'woke on its own commit: ' + w.out);
    commit('theirs', THEIRS);
    const code = await w.done;
    assert.equal(code, 0, w.out);
    assert.match(w.out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
    assert.equal(entryOf(root, MINE).waitingFor, undefined);
  } finally {
    if (w.code === undefined) w.child.kill();
  }
});

test('a third session\'s commit does not wake it, a commit with no trailer does', async () => {
  const { root, commit } = repo();
  const w = start(root);
  try {
    assert.ok(await started(root), 'waitingFor never appeared: ' + w.out);
    commit('other', OTHER);
    assert.ok(await until(() => /still waiting/.test(w.out), 10000), w.out);
    assert.equal(w.code, undefined, 'woke on a third session\'s commit: ' + w.out);
    commit('plain');
    assert.equal(await w.done, 0, w.out);
    assert.match(w.out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
  } finally {
    if (w.code === undefined) w.child.kill();
  }
});

test('one move holding its own commit and the waited-on session\'s wakes it at once', async () => {
  const { root, commit } = repo();
  const w = start(root);
  try {
    assert.ok(await started(root), 'waitingFor never appeared: ' + w.out);
    commit('theirs', THEIRS);
    commit('mine', MINE);
    assert.equal(await w.done, 0, w.out);
    assert.doesNotMatch(w.out, /still waiting/);
    assert.match(w.out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
  } finally {
    if (w.code === undefined) w.child.kill();
  }
});
