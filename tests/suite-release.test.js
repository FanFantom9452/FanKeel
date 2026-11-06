'use strict';
// land-13: suite.js at the land stage refuses a whole run when the code changed since the
// last release commit and package.json still carries that release's number.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const release = require('../lib/release.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const OK = 'node -e "process.exit(0)"';
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

function repo(version) {
  const dir = tmp('fankeel-release-');
  git(dir, ['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version, scripts: { test: 'node --test' } }));
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'chore: ' + version + ' first']);
  return dir;
}

function codeChange(dir, name) {
  fs.writeFileSync(path.join(dir, name), 'x\n');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'feat: ' + name]);
}

function session(dir, id, stage) {
  registry.writeSession(dir, id, { task: 't', stage, active: true, started: '2026-11-06T09:30:12.345Z' });
}

test('unbumped is null with no release commit, and null right after the bump is committed @slow', () => {
  const none = tmp('fankeel-release-none-');
  git(none, ['init', '-q']);
  fs.writeFileSync(path.join(none, 'package.json'), '{"version":"0.1.0"}');
  git(none, ['add', '.']);
  git(none, ['commit', '-qm', 'feat: a']);
  assert.equal(release.unbumped(none), null);
  const dir = repo('0.1.0');
  assert.equal(release.unbumped(dir), null);
  codeChange(dir, 'a.js');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '0.1.1', scripts: { test: 'node --test' } }));
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'chore: 0.1.1 bump']);
  assert.equal(release.unbumped(dir), null);
});

test('unbumped names the changed file and the old number when code changed since the release @slow', () => {
  const dir = repo('0.1.0');
  codeChange(dir, 'a.js');
  assert.match(release.unbumped(dir), /a\.js changed since .*chore: 0\.1\.0.*still says 0\.1\.0.*--no-release/s);
});

test('unbumped is null on a fk/ branch even when code changed since the release @slow', () => {
  const dir = repo('0.1.0');
  git(dir, ['checkout', '-q', '-b', 'fk/abcdef01']);
  codeChange(dir, 'a.js');
  assert.equal(release.unbumped(dir), null);
});

test('a .md-only change since the release is not a code change @slow', () => {
  const dir = repo('0.1.0');
  fs.writeFileSync(path.join(dir, 'notes.md'), 'x\n');
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'docs: notes']);
  assert.equal(release.unbumped(dir), null);
});

test('suite.js at land refuses an unbumped tree, and --no-release runs it anyway @slow', () => {
  const dir = repo('0.1.0');
  codeChange(dir, 'a.js');
  session(dir, 'abcdef0301', 'land');
  const refused = main(['--session', 'abcdef0301', '--root', dir, '--command', OK]);
  assert.equal(refused.ok, false);
  assert.match(refused.text, /^suite: .*a\.js changed since/);
  const bypass = main(['--session', 'abcdef0301', '--root', dir, '--command', OK, '--no-release']);
  assert.equal(bypass.ok, true, bypass.text);
});

test('suite.js outside the land stage does not look at the version @slow', () => {
  const dir = repo('0.1.0');
  codeChange(dir, 'a.js');
  session(dir, 'abcdef0302', 'build');
  const r = main(['--session', 'abcdef0302', '--root', dir, '--command', OK]);
  assert.equal(r.ok, true, r.text);
});
