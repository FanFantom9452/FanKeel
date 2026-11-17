'use strict';
// tests/helpers/repo.js (test-25): a template repository per kind, built once
// per test file and copied per test, and the real git binary rather than the
// cmd\git.exe wrapper.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const repos = require('./helpers/repo.js');

test('findGit takes the ucrt64 binary under Program Files on Windows', () => {
  const want = path.win32.join('C:\\PF', 'Git', 'ucrt64', 'bin', 'git.exe');
  assert.equal(repos.findGit({ ProgramFiles: 'C:\\PF' }, 'win32', (p) => p === want), want);
});

test('findGit takes mingw64 where ucrt64 is missing', () => {
  const want = path.win32.join('C:\\PF', 'Git', 'mingw64', 'bin', 'git.exe');
  assert.equal(repos.findGit({ ProgramFiles: 'C:\\PF' }, 'win32', (p) => p === want), want);
});

test('findGit falls back to git when no binary is under Program Files, and off Windows', () => {
  assert.equal(repos.findGit({ ProgramFiles: 'C:\\PF' }, 'win32', () => false), 'git');
  assert.equal(repos.findGit({}, 'linux', () => true), 'git');
});

test('FANKEEL_TEST_GIT names the binary outright', () => {
  assert.equal(repos.findGit({ FANKEEL_TEST_GIT: '/opt/git/bin/git' }, 'win32', () => true), '/opt/git/bin/git');
});

test('the real binary leads PATH, so a bare git spawned from this process is it', () => {
  if (!path.isAbsolute(repos.GIT)) return; // no Program Files binary: nothing was moved
  assert.equal(process.env.PATH.split(path.delimiter)[0], path.dirname(repos.GIT));
  assert.equal(execFileSync('git', ['--version'], { encoding: 'utf8' }),
    execFileSync(repos.GIT, ['--version'], { encoding: 'utf8' }));
});

test('gitEnv carries the quiet settings and lets the caller add to them', () => {
  const env = repos.gitEnv({ GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z' });
  const pairs = {};
  for (let i = 0; i < Number(env.GIT_CONFIG_COUNT); i++) pairs[env['GIT_CONFIG_KEY_' + i]] = env['GIT_CONFIG_VALUE_' + i];
  assert.deepEqual(pairs, { 'gc.auto': '0', 'maintenance.auto': 'false', 'commit.gpgsign': 'false', 'tag.gpgsign': 'false' });
  assert.equal(env.GIT_AUTHOR_DATE, '2026-01-01T00:00:00Z');
});

test('init copies one template per kind: built once, each copy its own repository', () => {
  const before = repos.builds();
  const a = repos.init(tmp('fankeel-repo-a-'), { branch: 'once' });
  const b = repos.init(tmp('fankeel-repo-b-'), { branch: 'once' });
  assert.equal(repos.builds() - before, 1, 'the second init built a template again');
  assert.equal(repos.git(a, ['symbolic-ref', '--short', 'HEAD']), 'once');
  assert.equal(repos.git(a, ['config', 'user.email']), 'test@example.invalid');
  assert.equal(repos.git(a, ['config', 'commit.gpgsign']), 'false');
  fs.writeFileSync(path.join(a, 'x.txt'), 'x\n');
  repos.git(a, ['add', '-A']);
  repos.git(a, ['commit', '-qm', 'x']);
  assert.throws(() => repos.git(b, ['rev-parse', '--verify', '-q', 'HEAD']), 'a commit in one copy reached the other');
});

test('init defaults to main with no commit, and makes the directory it is given', () => {
  const d = repos.init(path.join(tmp('fankeel-repo-parent-'), 'nested', 'inner'));
  assert.equal(repos.git(d, ['symbolic-ref', '--short', 'HEAD']), 'main');
  assert.throws(() => repos.git(d, ['rev-parse', '--verify', '-q', 'HEAD']));
});

test('init with commit and files gives a clean committed tree', () => {
  const d = repos.init(tmp('fankeel-repo-c-'), { commit: 'first', files: { 'README.md': '# r\n', 'docs/a.md': '# a' } });
  assert.equal(fs.readFileSync(path.join(d, 'README.md'), 'utf8'), '# r\n');
  assert.equal(fs.readFileSync(path.join(d, 'docs', 'a.md'), 'utf8'), '# a');
  assert.equal(repos.git(d, ['status', '--porcelain']), '');
  assert.equal(repos.git(d, ['log', '--format=%s']), 'first');
  const e = repos.init(tmp('fankeel-repo-d-'), { commit: true });
  assert.equal(repos.git(e, ['log', '--format=%s']), 'init');
});

// The control the TODO asks for: put back init plus three configs per test and
// this fails. Five of each, the template built before the clock starts.
test('a copy costs under half of building the repository the old way', () => {
  const legacy = () => {
    const d = tmp('fankeel-repo-legacy-');
    for (const args of [['init', '-q'], ['config', 'user.email', 'x@x'], ['config', 'user.name', 'x'], ['config', 'commit.gpgsign', 'false']]) {
      execFileSync(repos.GIT, args, { cwd: d, stdio: 'ignore' });
    }
  };
  repos.init(tmp('fankeel-repo-warm-'));
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 5; i++) legacy();
  const t1 = process.hrtime.bigint();
  for (let i = 0; i < 5; i++) repos.init(tmp('fankeel-repo-copy-'));
  const t2 = process.hrtime.bigint();
  assert.ok((t2 - t1) * 2n < t1 - t0, 'copies ' + (t2 - t1) / 1000000n + ' ms, builds ' + (t1 - t0) / 1000000n + ' ms');
});

// test-25's control in the other direction: a converted file that goes back
// to building its own repositories fails here, by name.
const CONVERTED = ['card-route-e2e', 'docs-check', 'ledger', 'ledger-lint', 'ledger-ranges', 'map',
  'orient', 'profile', 'survey', 'task-control', 'todo-check-folder', 'worktree-paths'];

test('the converted test files take their repositories from the template, not git init', () => {
  for (const name of CONVERTED) {
    const text = fs.readFileSync(path.join(__dirname, name + '.test.js'), 'utf8');
    assert.doesNotMatch(text, /['"]init['"]\s*,\s*['"]-q/, name + '.test.js still runs git init');
    assert.match(text, /require\('\.\/helpers\/repo\.js'\)/, name + '.test.js does not require tests/helpers/repo.js');
  }
});
