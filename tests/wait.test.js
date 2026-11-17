'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync, execFileSync } = require('node:child_process');

const mkTmp = require('./tmp.js');
const WAIT = path.join(__dirname, '..', 'scripts', 'wait.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const THEIRS = 'bbbbbbbb-0000-4000-8000-000000000002';

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'first task',
    claims: [],
    stage: 'build',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(60e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

// An empty config directory: liveness cannot be measured from it, so every
// active claim counts as live (lib/live.js isLive) and only `active: false`
// lets go — which is what these tests drive.
const env = () => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: mkTmp('fankeel-wait-cfg-') });
const args = (root, extra) => [WAIT, '--root', root, '--session', MINE, '--path', 'web/a.js', '--poll', '200'].concat(extra);

test('a live neighbour holding the file is still held at --max, exit 3, with the clear command', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/a.js'] });
  const r = spawnSync(process.execPath, args(root, ['--max', '1']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: web\/a\.js still held by first task @ build after \d+ s/);
  assert.match(r.stdout, new RegExp('task\\.js clear ' + THEIRS + ' --force --session ' + MINE));
});

test('the wait ends, exit 0, once the holder stands down mid-wait', async () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/a.js'] });
  const child = spawn(process.execPath, args(root, ['--max', '20']), { env: env() });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  setTimeout(() => seed(root, THEIRS, { claims: ['web/a.js'], active: false }), 600);
  const code = await new Promise((resolve) => child.on('exit', resolve));
  assert.equal(code, 0, out);
  assert.match(out, /wait: web\/a\.js is free — first task is down/);
});

test('a file nobody holds is free at once', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { claims: ['web/b.js'] });
  const r = spawnSync(process.execPath, args(root, ['--max', '5']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: web\/a\.js is free/);
});

test('no --path is a usage error, exit 2', () => {
  const r = spawnSync(process.execPath, [WAIT, '--session', MINE], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage: wait\.js --path <rel> --session <id>/);
});

// --for (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §1-2): waits
// on a session rather than a file, and marks the wait on this session's entry.
const forArgs = (root, extra) => [WAIT, '--root', root, '--session', MINE, '--for', THEIRS, '--poll', '200'].concat(extra);
const entryOf = (root, id) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), 'utf8'));

function run(child) {
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  return new Promise((resolve) => child.on('exit', (code) => resolve({ code, out })));
}

// One repository with a single commit on main, built once per file and copied
// into each root that needs a branch to watch (test-26): init and the first
// commit were two git starts per test, a copy is none.
let repoTemplate = null;
function withRepo(root) {
  if (!repoTemplate) {
    repoTemplate = mkTmp('fankeel-wait-tpl-');
    const git = (args) => execFileSync('git', ['-C', repoTemplate, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'one']);
  }
  fs.cpSync(repoTemplate, root, { recursive: true, preserveTimestamps: true });
}

test('--for a live neighbour is still waiting at --max, exit 3, and takes an 8-character prefix', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const r = spawnSync(process.execPath, [WAIT, '--root', root, '--session', MINE, '--for', 'bbbbbbbb', '--poll', '200', '--max', '1'],
    { encoding: 'utf8', env: env() });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: still waiting on first task \(bbbbbbbb\) @ build after \d+ s — run the same command again/);
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});

test('--for marks waitingFor on its own entry while waiting, ends exit 0 down once the neighbour stands down, and clears it', async () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const done = run(spawn(process.execPath, forArgs(root, ['--max', '20', '--why', 'tests/a.test.js red']), { env: env() }));
  let seen = null;
  for (let i = 0; i < 50 && !seen; i++) {
    await new Promise((r) => setTimeout(r, 100));
    seen = entryOf(root, MINE).waitingFor || null;
  }
  assert.ok(seen, 'waitingFor never appeared');
  assert.equal(seen.session, THEIRS);
  assert.equal(seen.why, 'tests/a.test.js red');
  assert.ok(Number.isInteger(seen.pid) && !Number.isNaN(Date.parse(seen.since)), JSON.stringify(seen));
  seed(root, THEIRS, { active: false });
  const { code, out } = await done;
  assert.equal(code, 0, out);
  assert.match(out, /wait: first task \(bbbbbbbb\) is down — rerun the suite/);
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});

test('--for ends exit 0 moved when a commit lands on the branch mid-wait', async () => {
  const root = mkTmp('fankeel-wait-');
  const git = (args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
  withRepo(root);
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const done = run(spawn(process.execPath, forArgs(root, ['--max', '20']), { env: env() }));
  await new Promise((r) => setTimeout(r, 1000));
  git(['commit', '-q', '--allow-empty', '-m', 'two']);
  const { code, out } = await done;
  assert.equal(code, 0, out);
  assert.match(out, /wait: main moved [0-9a-f]{8}\.\.[0-9a-f]{8} — rerun the suite/);
});

test('--for a neighbour whose liveness cannot be read and silent past 12 h is presumed gone, exit 4, with the clear command', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, { updated: ago(13 * 3600e3) });
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '5']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: first task \(bbbbbbbb\) presumed gone — its liveness cannot be read and it was last seen 13h ago/);
  assert.match(r.stdout, new RegExp('task\\.js clear ' + THEIRS + ' --force --session ' + MINE));
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});

test('--for a session that is not there is exit 1, and --path with --for is a usage error', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '1']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, new RegExp('wait: no session ' + THEIRS));
  const both = spawnSync(process.execPath, forArgs(root, ['--path', 'web/a.js']), { encoding: 'utf8', env: env() });
  assert.equal(both.status, 2);
});

test('--for says so, and keeps waiting, when it cannot record waitingFor on its own entry', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  // A fresh lock directory nobody releases makes registry.update give up and return false.
  // Its mtime sits an hour ahead: registry breaks a lock older than 5 s, and a
  // loaded machine can take that long to start wait.js.
  const lock = path.join(root, '.fankeel', 'sessions', MINE + '.lock');
  fs.mkdirSync(lock);
  const ahead = new Date(Date.now() + 3600 * 1000);
  fs.utimesSync(lock, ahead, ahead);
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '1']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: could not record that you are waiting — the holder will not see it/);
  assert.match(r.stdout, /wait: still waiting on first task \(bbbbbbbb\)/);
});

test('--for with a --branch that does not resolve says it will not wake on a move, and keeps waiting', () => {
  const root = mkTmp('fankeel-wait-');
  withRepo(root);
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '1', '--branch', 'no-such-branch']), { encoding: 'utf8', env: env() });
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: no-such-branch not readable — will not wake on a move/);
  const ok = spawnSync(process.execPath, forArgs(root, ['--max', '1']), { encoding: 'utf8', env: env() });
  assert.doesNotMatch(ok.stdout, /not readable/);
});

// wait-1: liveness that can be read — this session's own liveness file names
// MINE under a running pid (lib/live.js readLive) — with the neighbour absent
// from it is `gone`, not live, even though its entry is still active.
test('--for a neighbour still active whose process is gone ends exit 0, is gone, and clears waitingFor', () => {
  const root = mkTmp('fankeel-wait-');
  seed(root, MINE, {});
  seed(root, THEIRS, {});
  const cfg = mkTmp('fankeel-wait-cfg-');
  fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: MINE }));
  const r = spawnSync(process.execPath, forArgs(root, ['--max', '5']),
    { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /wait: first task \(bbbbbbbb\) is gone — rerun the suite/);
  assert.equal(entryOf(root, MINE).waitingFor, undefined);
});
