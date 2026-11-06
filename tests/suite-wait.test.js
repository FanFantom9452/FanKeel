'use strict';
// scripts/suite.js --wait: a stage agent that started the suite in the
// background blocks on its record in the foreground, under the 10-minute cap
// on one Bash call, instead of ending its turn on a pending shell (2026-11-04).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const suite = require('../lib/suite.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');
const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js');

const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-04T04:21:57.000Z' };

function repo(session) {
  const dir = tmp('fankeel-suite-wait-');
  git(dir, ['init', '-q']);
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'a']);
  registry.writeSession(dir, session, { ...DATA });
  return { dir, sha: git(dir, ['rev-parse', 'HEAD']) };
}

const holdLock = (session) => fs.writeFileSync(process.env.FANKEEL_SUITE_LOCK, JSON.stringify({ pid: process.pid, at: new Date().toISOString(), session }));

test('--wait on a green record at the sha prints its line at once and is ok; HEAD names the same sha', () => {
  const { dir, sha } = repo('abcdef9a01');
  suite.record(dir, DATA, { sha, ok: true, pass: 7, fail: 0, fast: true });
  const r = main(['--session', 'abcdef9a01', '--root', dir, '--wait', sha.slice(0, 10)]);
  assert.equal(r.text, 'suite: 7 pass, 0 fail @ ' + sha.slice(0, 8));
  assert.equal(r.ok, true);
  assert.equal(main(['--session', 'abcdef9a01', '--root', dir, '--wait', 'HEAD']).ok, true);
});

test('--wait on a red record says so with the failing names and is not ok', () => {
  const { dir, sha } = repo('abcdef9a02');
  suite.record(dir, DATA, { sha, ok: false, pass: 6, fail: 1, failed: ['b breaks'] });
  const r = main(['--session', 'abcdef9a02', '--root', dir, '--wait', sha]);
  assert.equal(r.text, 'suite: 6 pass, 1 fail @ ' + sha.slice(0, 8) + ' — failed: b breaks');
  assert.equal(r.ok, false);
});

test('--wait while this session\'s suite still holds the lock says still running with exit code 3, even over an older record at the sha', () => {
  const { dir, sha } = repo('abcdef9a03');
  suite.record(dir, DATA, { sha, ok: true, pass: 1, fail: 0 });
  holdLock('abcdef9a03');
  try {
    const r = main(['--session', 'abcdef9a03', '--root', dir, '--wait', sha, '--max', '1']);
    assert.match(r.text, /^suite: still running @ [0-9a-f]{8} after \d+ s — run the same --wait again, in the foreground\.$/);
    assert.equal(r.code, 3);
  } finally {
    fs.rmSync(process.env.FANKEEL_SUITE_LOCK, { force: true });
  }
});

test('--wait with no lock held and no record at the sha says no run is going', () => {
  const { dir, sha } = repo('abcdef9a04');
  suite.record(dir, DATA, { sha: 'f'.repeat(40), ok: true, pass: 1, fail: 0 });
  const r = main(['--session', 'abcdef9a04', '--root', dir, '--wait', sha, '--max', '1']);
  assert.match(r.text, /^suite: no run at [0-9a-f]{8} is going or recorded/);
  assert.equal(r.ok, false);
  assert.match(main(['--session', 'abcdef9a04', '--root', dir, '--wait', 'nope-not-a-ref']).text, /is not a commit in/);
});

const cli = (session, dir, sha) => {
  const r = require('node:child_process').spawnSync(process.execPath, [SUITE, '--session', session, '--root', dir, '--wait', sha, '--max', '1'], { env: process.env, encoding: 'utf8' });
  return r;
};

test('the CLI exits 3 for a still-running --wait, not the ok-derived 1', () => {
  const { dir, sha } = repo('abcdef9a06');
  holdLock('abcdef9a06');
  try {
    const r = cli('abcdef9a06', dir, sha);
    assert.match(r.stdout, /^suite: still running/);
    assert.equal(r.status, 3);
  } finally {
    fs.rmSync(process.env.FANKEEL_SUITE_LOCK, { force: true });
  }
});

test('the CLI exits 1 for a --wait with no lock and no record at the sha', () => {
  const { dir, sha } = repo('abcdef9a07');
  const r = cli('abcdef9a07', dir, sha);
  assert.match(r.stdout, /^suite: no run at/);
  assert.equal(r.status, 1);
});

test('--wait blocks while the run holds the lock and returns its record once the run ends', { timeout: 60000 }, async () => {
  const { dir, sha } = repo('abcdef9a05');
  holdLock('abcdef9a05');
  const child = spawn(process.execPath, [SUITE, '--session', 'abcdef9a05', '--root', dir, '--wait', sha, '--max', '40'], { env: process.env });
  let out = '';
  child.stdout.on('data', (d) => { out += d; });
  const done = new Promise((resolve) => child.on('exit', (code) => resolve(code)));
  try {
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(child.exitCode, null, '--wait returned while the run still held the lock: ' + out);
    suite.record(dir, DATA, { sha, ok: true, pass: 3, fail: 0 });
    fs.rmSync(process.env.FANKEEL_SUITE_LOCK, { force: true });
    assert.equal(await done, 0);
    assert.equal(out.trim(), 'suite: 3 pass, 0 fail @ ' + sha.slice(0, 8));
  } finally {
    child.kill();
    fs.rmSync(process.env.FANKEEL_SUITE_LOCK, { force: true });
  }
});
