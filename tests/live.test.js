'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const live = require('../lib/live.js');
const tmp = require('./tmp.js');

const SID = '23916a07-5213-4e61-a3f0-70b5c462fd82';
const OTHER = '8f2c1d90-0000-4000-8000-000000000001';

// A pid no operating system hands out: Linux caps `pid_max` at 2^22 and Windows
// never comes near it, so signalling it is ESRCH on both. Spawning a process and
// waiting for it to die would test the same thing while leaving the answer to
// whether the pid got reused in the meantime.
const GONE_PID = 2147483646;

function tmpConfig() {
  const dir = tmp('fankeel-live-');
  fs.mkdirSync(path.join(dir, 'sessions'));
  return dir;
}

// Named for the pid and carrying it inside, which is how Claude Code writes them.
function seed(configDir, pid, sessionId) {
  const data = {
    pid,
    sessionId,
    cwd: 'F:\\ymlab\\fankeel',
    startedAt: Date.now(),
    procStart: '134310286479529478',
    version: '2.1.228',
    kind: 'interactive',
    entrypoint: 'cli',
    status: 'idle',
  };
  fs.writeFileSync(path.join(configDir, 'sessions', pid + '.json'), JSON.stringify(data));
}

function seedRaw(configDir, name, text) {
  fs.writeFileSync(path.join(configDir, 'sessions', name), text);
}

// `process.ppid` is the runner that spawned this file and is waiting on its
// result, so it is a second real pid that cannot have gone while the test runs.
test('a session whose file is there and whose pid is running is live', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seed(dir, process.ppid, OTHER);
  const state = live.readLive(dir, SID);
  assert.equal(state.known, true);
  assert.equal(live.isLive(state, OTHER), true);
});

// Claude Code deletes its own entry on a clean exit, so the file being gone is
// the exit itself rather than a hint about one.
test('a session with no file in the registry has exited', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  const state = live.readLive(dir, SID);
  assert.equal(state.known, true);
  assert.equal(live.isLive(state, OTHER), false);
});

// The orphan a crash leaves behind, which is why the pid is checked and not just
// the file counted.
test('an orphaned file whose pid is gone is not live', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seed(dir, GONE_PID, OTHER);
  const state = live.readLive(dir, SID);
  assert.equal(state.known, true);
  assert.equal(live.isLive(state, OTHER), false);
});

// Stubbed rather than aimed at a real privileged pid, because which pid answers
// EPERM is a fact about the platform and this is a fact about the branch.
test('a pid this user cannot signal counts as dead rather than live', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seed(dir, 4, OTHER);
  const real = process.kill;
  process.kill = (pid, signal) => {
    if (pid === 4) {
      const err = new Error('kill EPERM');
      err.code = 'EPERM';
      throw err;
    }
    return real.call(process, pid, signal);
  };
  try {
    const state = live.readLive(dir, SID);
    assert.equal(state.known, true);
    assert.equal(live.isLive(state, OTHER), false);
  } finally {
    process.kill = real;
  }
});

// The whole fallback rests on this: the session doing the reading is running, so
// a registry that cannot see it is not the registry this machine is using.
test('a registry this session cannot find itself in makes liveness unknown', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, OTHER);
  const state = live.readLive(dir, SID);
  assert.equal(state.known, false);
  assert.equal(state.ids.size, 0);
});

test('unknown liveness makes every session live, because unknown means warn', () => {
  const unknown = { known: false, ids: new Set() };
  assert.equal(live.isLive(unknown, SID), true);
  assert.equal(live.isLive(unknown, OTHER), true);
  assert.equal(live.isLive(null, SID), true);
});

test('a file that is not JSON does not take its siblings down with it', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seed(dir, process.ppid, OTHER);
  seedRaw(dir, '9001.json', '{ not json');
  const state = live.readLive(dir, SID);
  assert.equal(state.known, true);
  assert.equal(live.isLive(state, SID), true);
  assert.equal(live.isLive(state, OTHER), true);
});

// The directory really does hold `.key` files beside the entries, and a version
// that stops writing one of these fields must cost that entry and no other.
test('an entry with no pid, one with no sessionId and a file that is not .json are skipped', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seedRaw(dir, '4001.json', JSON.stringify({ sessionId: OTHER, status: 'idle' }));
  seedRaw(dir, '4002.json', JSON.stringify({ pid: process.pid }));
  seedRaw(dir, '4003.38b3835161c49faafce33e456866c58.key', 'not json at all');
  const state = live.readLive(dir, SID);
  assert.equal(state.known, true);
  assert.deepEqual([...state.ids], [SID]);
});

// Empty would mean every claim is dead and every warning is suppressed, which is
// the one wrong answer that fails silently.
test('a missing sessions directory is unknown rather than nobody being live', () => {
  const dir = tmp('fankeel-live-');
  const state = live.readLive(dir, SID);
  assert.equal(state.known, false);
  assert.equal(state.ids.size, 0);
  assert.equal(live.isLive(state, OTHER), true);
});

test('liveConfigDir follows CLAUDE_CONFIG_DIR and falls back to ~/.claude', () => {
  const saved = process.env.CLAUDE_CONFIG_DIR;
  process.env.CLAUDE_CONFIG_DIR = 'X:/elsewhere/.claude';
  try {
    assert.equal(live.liveConfigDir(), 'X:/elsewhere/.claude');
    delete process.env.CLAUDE_CONFIG_DIR;
    assert.equal(live.liveConfigDir(), path.join(os.homedir(), '.claude'));
  } finally {
    if (saved === undefined) delete process.env.CLAUDE_CONFIG_DIR; else process.env.CLAUDE_CONFIG_DIR = saved;
  }
});

// The third reader of liveness, and the one with no self-check. `readLive` is
// built on it, so the running-set behaviour is covered there; what is new is the
// null, which is how a caller tells an unreadable directory from an idle machine.
test('runningIds separates a directory it cannot read from one holding nobody', () => {
  assert.equal(live.runningIds(path.join(os.tmpdir(), 'fankeel-no-such-config')), null);

  const cfg = tmpConfig();
  assert.deepEqual(live.runningIds(cfg), new Set());

  seed(cfg, process.pid, SID);
  seed(cfg, GONE_PID, OTHER);
  assert.deepEqual(live.runningIds(cfg), new Set([SID]));
});

// A neighbour running under a different CLAUDE_CONFIG_DIR writes its liveness
// file somewhere this session never looks, and the self-check still passes — so
// the answer came back `known: true` with the neighbour missing, which is a
// confident "dead" about a session that is running. Its claims then dropped out
// of all four readers.
test('a neighbour under another config dir is live, not dead', () => {
  const mine = tmpConfig();
  const theirs = tmpConfig();
  seed(mine, process.pid, SID);
  seed(theirs, process.ppid, OTHER);

  const state = live.readLive(mine, SID);
  assert.equal(state.known, true, 'the self-check still passes');
  assert.equal(live.isLive(state, OTHER), false, 'without their directory, still invisible');
  assert.equal(live.isLive(state, OTHER, theirs), true, 'with it, alive');
});

// A record written before this carries no directory, and the answer for one that
// cannot say has to be the one this module already gave.
test('a record that does not say which config dir it runs under keeps the old answer', () => {
  const mine = tmpConfig();
  seed(mine, process.pid, SID);
  const state = live.readLive(mine, SID);
  assert.equal(live.isLive(state, OTHER, undefined), false, 'no third argument is the old answer');
  assert.equal(live.isLive(state, OTHER, ''), false, 'an empty string is not a directory');
});

// A directory that cannot be read at all is unknown, and unknown is live.
test('a neighbour naming a directory that is not there is live rather than dead', () => {
  const mine = tmpConfig();
  seed(mine, process.pid, SID);
  const state = live.readLive(mine, SID);
  assert.equal(live.isLive(state, OTHER, path.join(mine, 'no-such-dir')), true);
});

// One scan per directory, and no longer than the answer it belongs to. Module
// scope would outlive it and would need a reset nobody could test around.
test('a neighbouring config dir is scanned once per readLive, not once per question', () => {
  const mine = tmpConfig();
  const theirs = tmpConfig();
  seed(mine, process.pid, SID);
  seed(theirs, process.ppid, OTHER);

  const state = live.readLive(mine, SID);
  live.isLive(state, OTHER, theirs);
  assert.equal(state.others.size, 1);
  live.isLive(state, SID, theirs);
  assert.equal(state.others.size, 1, 'asked twice, scanned once');
  assert.equal(live.readLive(mine, SID).others.size, 0, 'a fresh scan starts empty');
});

// The refusal in `task.js` has to name the sessions that are running, not only
// count them: an id on its own is not something anyone can recognise, and the
// directory each was opened in is what makes the list readable.
test('runningSessions carries the cwd beside the id', () => {
  const dir = tmpConfig();
  seedRaw(dir, process.pid + '.json',
    JSON.stringify({ pid: process.pid, sessionId: SID, cwd: '/somewhere/else' }));

  const rows = live.runningSessions(dir);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].sessionId, SID);
  assert.equal(rows[0].cwd, '/somewhere/else');
});

// The same rule the whole module keeps: a directory that cannot be read is not
// an empty machine, and the two must not answer the same.
test('runningSessions is null when the directory cannot be read', () => {
  assert.equal(live.runningSessions(path.join(os.tmpdir(), 'fankeel-no-such-dir-x')), null);
});

// `runningIds` is what every existing caller reads. Rebuilding it on the rows
// must not change what it answers, the dead-pid filter included.
test('runningIds still drops a session whose process is gone', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seed(dir, GONE_PID, OTHER);

  const ids = live.runningIds(dir);
  assert.equal(ids.has(SID), true);
  assert.equal(ids.has(OTHER), false);
});

// The station tells an agent the running process owns from one an earlier
// process of the same session left open, and for that it needs when the
// process started. Claude Code writes a number; a fixture may write a date.
test('runningSessions carries when each process started, from a number or an ISO string', () => {
  const num = tmpConfig();
  seedRaw(num, process.pid + '.json', JSON.stringify({ pid: process.pid, sessionId: SID, cwd: '/a', startedAt: 1789780091319 }));
  assert.equal(live.runningSessions(num)[0].startedAt, 1789780091319);
  const iso = tmpConfig();
  seedRaw(iso, process.pid + '.json', JSON.stringify({ pid: process.pid, sessionId: SID, startedAt: '2026-09-19T01:00:00.000Z' }));
  assert.equal(live.runningSessions(iso)[0].startedAt, Date.parse('2026-09-19T01:00:00.000Z'));
  const none = tmpConfig();
  seedRaw(none, process.pid + '.json', JSON.stringify({ pid: process.pid, sessionId: SID }));
  assert.equal(live.runningSessions(none)[0].startedAt, null);
});

test('keyAlive: a live pid with <pid>.<hash>.key is alive; without the key, or dead with it, is not', () => {
  const dir = tmpConfig();
  assert.equal(live.keyAlive(dir, process.pid), false);
  fs.writeFileSync(path.join(dir, 'sessions', process.pid + '.abc.key'), '');
  assert.equal(live.keyAlive(dir, process.pid), true);
  fs.writeFileSync(path.join(dir, 'sessions', GONE_PID + '.abc.key'), '');
  assert.equal(live.keyAlive(dir, GONE_PID), false);
  assert.equal(live.keyAlive(path.join(dir, 'nope'), process.pid), false);
  const other = tmpConfig();
  fs.writeFileSync(path.join(other, 'sessions', GONE_PID + '.abc.key'), '');
  assert.equal(live.keyAlive(other, process.pid), false);
});

test('sightOf: pid from CLAUDE_PID, NaN when unset; account reads the config dir sign-in', () => {
  const keys = ['CLAUDE_PID', 'CLAUDE_CONFIG_DIR', 'CLAUDE_CODE_HOST_SESSION_ID', 'CLAUDE_CODE_ACCOUNT_UUID'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const dir = tmp('fankeel-sight-acct-');
  fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: 'acct-1' } }));
  try {
    process.env.CLAUDE_PID = '4242';
    assert.equal(live.sightOf().pid, 4242);
    delete process.env.CLAUDE_PID;
    assert.ok(Number.isNaN(live.sightOf().pid));
    delete process.env.CLAUDE_CODE_HOST_SESSION_ID;
    delete process.env.CLAUDE_CODE_ACCOUNT_UUID;
    process.env.CLAUDE_CONFIG_DIR = dir;
    assert.equal(live.sightOf().account(), 'acct-1');
  } finally {
    for (const k of keys) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
  }
});

test('sightOf: CLAUDE_CODE_ACCOUNT_UUID is the account, and a different config dir sign-in is the login', () => {
  const keys = ['CLAUDE_CONFIG_DIR', 'CLAUDE_CODE_HOST_SESSION_ID', 'CLAUDE_CODE_ACCOUNT_UUID'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const dir = tmp('fankeel-sight-env-');
  fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: 'acct-cli' } }));
  try {
    delete process.env.CLAUDE_CODE_HOST_SESSION_ID;
    process.env.CLAUDE_CONFIG_DIR = dir;
    process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-env';
    assert.equal(live.sightOf().account(), 'acct-env');
    assert.equal(live.sightOf().login(), 'acct-cli');
    process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-cli';
    assert.equal(live.sightOf().login(), null, 'the same account is not a login of its own');
    delete process.env.CLAUDE_CODE_ACCOUNT_UUID;
    assert.equal(live.sightOf().account(), 'acct-cli');
    assert.equal(live.sightOf().login(), null);
    fs.rmSync(path.join(dir, '.claude.json'));
    process.env.CLAUDE_CODE_ACCOUNT_UUID = 'acct-env';
    assert.equal(live.sightOf().account(), 'acct-env', 'no .claude.json still leaves the env account');
    assert.equal(live.sightOf().login(), null);
  } finally {
    for (const k of keys) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
  }
});

test('keyAlive: with the recorded key name only that file counts, so a reused pid with another hash is not alive', () => {
  const dir = tmpConfig();
  fs.writeFileSync(path.join(dir, 'sessions', process.pid + '.newhash.key'), '');
  assert.equal(live.keyAlive(dir, process.pid, process.pid + '.oldhash.key'), false);
  assert.equal(live.keyAlive(dir, process.pid, process.pid + '.newhash.key'), true);
  assert.equal(live.keyAlive(dir, process.pid), true, 'no recorded name keeps the any-key answer');
});

test('sightOf: key is the <pid>.<hash>.key file beside CLAUDE_PID, empty when there is none', () => {
  const keys = ['CLAUDE_PID', 'CLAUDE_CONFIG_DIR'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const dir = tmpConfig();
  try {
    process.env.CLAUDE_CONFIG_DIR = dir;
    process.env.CLAUDE_PID = String(process.pid);
    assert.equal(live.sightOf().key, '');
    fs.writeFileSync(path.join(dir, 'sessions', process.pid + '.abc.key'), '');
    fs.writeFileSync(path.join(dir, 'sessions', '99999.zzz.key'), '');
    assert.equal(live.sightOf().key, process.pid + '.abc.key');
    delete process.env.CLAUDE_PID;
    assert.equal(live.sightOf().key, '');
  } finally {
    for (const k of keys) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
  }
});

test('sightOf: transcript is the path handed in, empty for anything that is not a string', () => {
  assert.equal(live.sightOf('/x/y.jsonl').transcript, '/x/y.jsonl');
  assert.equal(live.sightOf().transcript, '');
  assert.equal(live.sightOf(42).transcript, '');
});

test('sightOf: a Desktop tab (host id in the environment) takes its account from the Desktop store folder', () => {
  const keys = ['CLAUDE_CODE_HOST_SESSION_ID', 'CLAUDE_CONFIG_DIR', 'LOCALAPPDATA', 'CLAUDE_CODE_ACCOUNT_UUID'];
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  const cfg = tmp('fankeel-sight-desk-cfg-');
  fs.writeFileSync(path.join(cfg, '.claude.json'), JSON.stringify({ oauthAccount: { accountUuid: 'cfg-acct' } }));
  const local = tmp('fankeel-sight-desk-local-');
  fs.mkdirSync(path.join(local, 'Claude-Data', 'claude_x', 'claude-code-sessions', 'desk-acct', 'org'), { recursive: true });
  fs.writeFileSync(path.join(local, 'Claude-Data', 'claude_x', 'claude-code-sessions', 'desk-acct', 'org', 'local_t1.json'), '{}');
  try {
    process.env.CLAUDE_CONFIG_DIR = cfg;
    process.env.LOCALAPPDATA = local;
    process.env.CLAUDE_CODE_HOST_SESSION_ID = 'local_t1';
    delete process.env.CLAUDE_CODE_ACCOUNT_UUID;
    assert.equal(live.sightOf().account(), 'desk-acct');
    delete process.env.CLAUDE_CODE_HOST_SESSION_ID;
    assert.equal(live.sightOf().account(), 'cfg-acct');
  } finally {
    for (const k of keys) if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k];
  }
});

// neighbour-waiter: presumedGone is the one place a 12 h threshold applies, and
// only where liveness could not be read at all.
test('presumedGone is false for a measured-live session however idle', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  seed(dir, process.ppid, OTHER);
  const state = live.readLive(dir, SID);
  const idle = { updated: new Date(Date.now() - 48 * 3600e3).toISOString() };
  assert.equal(state.known, true);
  assert.equal(live.presumedGone(state, OTHER, undefined, idle, Date.now()), false);
});

test('presumedGone is true for an unmeasurable entry silent past 12 h, false for a fresh one', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, OTHER);
  const state = live.readLive(dir, SID);
  const now = Date.now();
  const stale = { updated: new Date(now - 13 * 3600e3).toISOString() };
  const fresh = { updated: new Date(now - 3600e3).toISOString() };
  assert.equal(state.known, false);
  assert.equal(live.presumedGone(state, OTHER, undefined, stale, now), true);
  assert.equal(live.presumedGone(state, OTHER, undefined, fresh, now), false);
  assert.equal(live.presumedGone(null, OTHER, undefined, stale, now), true);
});

test('presumedGone measures a neighbour in its own config dir: unreadable and stale is presumed gone', () => {
  const dir = tmpConfig();
  seed(dir, process.pid, SID);
  const state = live.readLive(dir, SID);
  const now = Date.now();
  const stale = { updated: new Date(now - 13 * 3600e3).toISOString() };
  assert.equal(live.presumedGone(state, OTHER, path.join(dir, 'no-such-config'), stale, now), true);
  const theirs = tmpConfig();
  seed(theirs, process.ppid, OTHER);
  assert.equal(live.presumedGone(state, OTHER, theirs, stale, now), false);
});
