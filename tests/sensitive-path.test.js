'use strict';
// test-19: the guard's scan across cd, -C and quoted paths, split out of tests/sensitive.test.js.

// docs/90-agent/plans/2026-09-30-init-design.md §2c: a commit carrying a word
// from .fankeel/sensitive.txt is warned about, or blocked, whichever the
// profile says — through the Bash|PowerShell hook and through commit.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const sensitive = require('../lib/sensitive.js');
const commit = require('../scripts/commit.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-00000000c0de';

function git(dir, ...args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository with one commit, a word list, and docs/plan.md staged holding
// ACME on its line 3. `session` false leaves no fankeel entry at all.
function repo(words, mode, session) {
  const dir = tmp('fankeel-sensitive-');
  git(dir, 'init', '-q');
  git(dir, 'config', 'user.email', 'test@example.invalid');
  git(dir, 'config', 'user.name', 'test');
  git(dir, 'config', 'commit.gpgsign', 'false');
  fs.mkdirSync(path.join(dir, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nsensitive.txt\nprofile.json\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'sensitive.txt'), words.join('\n') + '\n');
  if (mode) fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'sensitive.mode': mode }));
  if (session !== false) {
    const at = new Date().toISOString();
    fs.writeFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({ task: 't', stage: 'build', active: true, started: at, updated: at }));
  }
  fs.writeFileSync(path.join(dir, 'base.txt'), 'base\n');
  git(dir, 'add', 'base.txt', '.fankeel/.gitignore');
  git(dir, 'commit', '-qm', 'base');
  fs.mkdirSync(path.join(dir, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'plan.md'), '# plan\n\nShip it to acme on Friday.\n');
  git(dir, 'add', 'docs/plan.md');
  return dir;
}

function hook(dir, tool, command) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: MINE, cwd: dir, tool_name: tool, tool_input: { command } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: dir, CLAUDE_CONFIG_DIR: tmp('fankeel-sensitive-cfg-') }),
  }).trim();
}

// repo(), with docs/plan.md unstaged: an untracked file holding ACME, and
// base.txt tracked and clean.
function loose(words, mode) {
  const dir = repo(words, mode);
  git(dir, 'reset', '-q');
  return dir;
}
const verdict = (dir, command, tool) => {
  const raw = hook(dir, tool || 'Bash', command);
  return raw ? JSON.parse(raw).hookSpecificOutput : null;
};
const denied = (out) => out && out.permissionDecision === 'deny';

// loose() plus a sub/ directory holding a listed-word file.
function withSub(name, file) {
  const dir = loose(['ACME'], 'block');
  fs.mkdirSync(path.join(dir, 'sub'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'sub', name), 'acme\n');
  if (file) fs.writeFileSync(path.join(dir, 'sub', file), 'nothing\n');
  return dir;
}

test('add -f, --force and a combined -fA scan a git-ignored file; a plain add does not', () => {
  for (const command of ['git add -f docs/ignored.md && git commit -m x', 'git add --force docs/ignored.md && git commit -m x', 'git add -fA && git commit -m x']) {
    const dir = loose(['ACME'], 'block');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'docs/ignored.md\n');
    fs.writeFileSync(path.join(dir, 'docs', 'ignored.md'), 'acme\n');
    const out = verdict(dir, command);
    assert.equal(denied(out), true, command);
    assert.match(out.permissionDecisionReason, /docs\/ignored\.md:1/, command);
    assert.equal(hook(dir, 'Bash', 'git add docs/ignored.md && git commit -m x').includes('ignored.md:1'), false, 'plain add');
  }
});

test('a cd before the add moves the paths the add and the commit name', () => {
  const dir = withSub('secret.md');
  assert.equal(denied(verdict(dir, 'cd sub && git add secret.md && git commit -m x')), true);
  assert.equal(denied(verdict(dir, 'cd "sub" ; git add secret.md ; git commit -m x')), true);
  assert.equal(denied(verdict(dir, 'cd sub && git commit -m x -- secret.md')), true);
  assert.equal(hook(dir, 'Bash', 'git add secret.md && git commit -m x'), '', 'without the cd it names nothing');
});

test('a commit message holding ; or && before -- does not hide the path after it', () => {
  for (const msg of ['"a; b"', '"a && b"', "'a || b'"]) {
    const dir = loose(['ACME'], 'block');
    const out = verdict(dir, 'git commit -m ' + msg + ' -- docs/plan.md');
    assert.equal(denied(out), true, msg);
    assert.match(out.permissionDecisionReason, /docs\/plan\.md:3/, msg);
  }
});

test('a cd to a directory the shell would expand, or one that is not there, does not empty the scan', () => {
  for (const arg of ['$REPO', '"$(pwd)"', '~', '%CD%', '-', 'nowhere']) {
    const dir = loose(['ACME'], 'block');
    const out = verdict(dir, 'cd ' + arg + ' && git add docs/plan.md && git commit -m x');
    assert.equal(denied(out), true, arg);
    assert.match(out.permissionDecisionReason, /docs\/plan\.md:3/, arg);
  }
});

test('git -C dir add resolves against dir, not the hook cwd', () => {
  const dir = withSub('secret.md', 'clean.md');
  assert.equal(denied(verdict(dir, 'git -C sub add secret.md && git commit -m x')), true);
  assert.equal(hook(dir, 'Bash', 'git -C sub add clean.md && git commit -m x'), '');
  assert.equal(hook(dir, 'Bash', 'git add secret.md && git commit -m x'), '', 'secret.md is not at the top');
});

test('add takes -C and -c in any order and any number', () => {
  const dir = withSub('secret.md');
  for (const pre of ['-c a=b -C sub', '-C sub -c a=b', '-c a=b -c c=d -C sub', '-C sub -c a=b -c c=d', '-C . -C sub', '-c a=b -C sub -c c=d']) {
    assert.equal(denied(verdict(dir, 'git ' + pre + ' add secret.md && git commit -m x')), true, pre);
  }
});

test('a quoted path with a space is one path', () => {
  const dir = loose(['ACME'], 'block');
  fs.writeFileSync(path.join(dir, 'my file.md'), 'acme\n');
  for (const command of ['git add "my file.md" && git commit -m x', "git add 'my file.md' && git commit -m x"]) {
    const out = verdict(dir, command);
    assert.equal(denied(out), true, command);
    assert.match(out.permissionDecisionReason, /my file\.md:1/, command);
  }
});

test('a .fankeel that is a regular file is no list: silent, not refused', () => {
  const dir = repo(['ACME'], 'block', false);
  git(dir, 'rm', '-rq', '--cached', '.fankeel');
  fs.rmSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel'), 'not a directory\n');
  assert.equal(hook(dir, 'Bash', 'git commit -m x'), '');
  assert.deepEqual(sensitive.scan(dir, ['base.txt']), []);
  // Windows reports ENOENT for a path through a file; POSIX says ENOTDIR. Say it
  // outright so the ENOTDIR arm is exercised on both.
  const real = fs.readFileSync;
  fs.readFileSync = (p, ...rest) => {
    if (String(p).endsWith('sensitive.txt')) throw Object.assign(new Error('not a directory'), { code: 'ENOTDIR' });
    return real(p, ...rest);
  };
  try {
    assert.deepEqual(sensitive.scan(dir, ['base.txt']), []);
    assert.equal(sensitive.commitVerdict({ cwd: dir, command: 'git commit -m x', mode: 'block' }), null);
  } finally { fs.readFileSync = real; }
});

test('a directory after -- is scanned by the files it carries, whole segment or cut by a ; in the message; a clean one is not stopped', () => {
  for (const command of ['git commit -m x -- docs', 'git commit -m "a; b" -- docs', 'git commit -m x -- docs/']) {
    const dir = loose(['ACME'], 'block');
    const out = verdict(dir, command);
    assert.equal(denied(out), true, command);
    assert.match(out.permissionDecisionReason, /docs\/plan\.md:3/, command);
  }
  const dir = loose(['ACME'], 'block');
  fs.mkdirSync(path.join(dir, 'tidy'));
  fs.writeFileSync(path.join(dir, 'tidy', 'a.md'), 'nothing\n');
  assert.equal(hook(dir, 'Bash', 'git commit -m x -- tidy'), '');
  assert.equal(hook(dir, 'Bash', 'git commit -m "a; b" -- tidy'), '');
});

test('cd, chdir, set-location, sl and cd /d each move the directory the later add and commit path name', () => {
  const dir = withSub('secret.md');
  for (const cd of ['cd sub', 'chdir sub', 'set-location sub', 'Set-Location sub', 'sl sub', 'cd /d sub', 'cd /D sub']) {
    assert.equal(denied(verdict(dir, cd + ' && git add secret.md && git commit -m x')), true, cd + ' add');
    assert.equal(denied(verdict(dir, cd + ' && git commit -m x -- secret.md')), true, cd + ' commit');
  }
});

test('a cd to a directory that is there but that the shell would expand does not move the scan', () => {
  const dir = withSub('secret.md');
  for (const arg of ['$X', '~sub', '%CD%', '(sub']) {
    fs.mkdirSync(path.join(dir, arg), { recursive: true });
    fs.writeFileSync(path.join(dir, arg, 'secret.md'), 'acme\n');
    assert.equal(hook(dir, 'Bash', 'cd ' + arg + ' && git add secret.md && git commit -m x'), '', arg);
  }
});

test('a commit under git -C resolves its -- paths against that directory, and a path outside the repository, file or directory, is not added', () => {
  const dir = withSub('secret.md', 'clean.md');
  assert.equal(denied(verdict(dir, 'git -C sub commit -m x -- secret.md')), true);
  fs.mkdirSync(path.join(dir, 'sub', 'inner'));
  fs.writeFileSync(path.join(dir, 'sub', 'inner', 'deep.md'), 'acme\n');
  assert.match(verdict(dir, 'git -C sub commit -m x -- inner').permissionDecisionReason, /sub\/inner\/deep\.md:1/, 'a directory under -C');
  assert.equal(hook(dir, 'Bash', 'git -C sub commit -m x -- clean.md'), '');
  assert.equal(hook(dir, 'Bash', 'git commit -m x -- secret.md'), '', 'secret.md is not at the top');
  // A directory of its own beside the repository: a fixed name here was one
  // every concurrent copy of the suite created and removed under the others.
  const out = tmp('outside-acme-dir-'); // tmp() puts it in os.tmpdir(), the parent of dir
  fs.writeFileSync(path.join(out, 'x.md'), 'acme\n');
  try {
    assert.equal(hook(dir, 'Bash', 'git commit -m x -- ../' + path.basename(out)), '');
    assert.equal(hook(dir, 'Bash', 'git commit -m "a; b" -- ../' + path.basename(out)), '');
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});
