'use strict';

// guard-17: one grep.exe ran 58.7 s over 224,756 files
// (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md). lib/guard.js
// recursiveSearchReason refuses a recursive grep, rg or find over ~/.claude's
// plugin cache or transcripts, or over .fankeel/build, and one outside the
// repository that names no file glob or depth. hooks/guard.js refuses it for
// every subagent, through brainGitReason.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { recursiveSearchReason, brainGitReason } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const REPO = path.join(__dirname, '..');

test('a recursive search of ~/.claude, its plugin cache or its transcripts is refused', () => {
  for (const c of [
    'grep -r foo ~/.claude',
    'grep -rn foo ~/.claude/plugins/cache',
    'rg foo ~/.claude/projects',
    'rg -g "*.js" foo ~/.claude/plugins/cache/fankeel',
    'find ~/.claude -name "*.jsonl"',
    'grep -R foo $HOME',
    'ls && grep -r foo ~/.claude/projects',
  ]) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
});

test('a recursive search of .fankeel/build is refused', () => {
  for (const c of ['grep -r foo .fankeel/build', 'rg foo .fankeel/build/task-1', 'find .fankeel -name "*.md"']) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
});

test('a scoped search in the repository, one file, and git grep all run', () => {
  for (const c of [
    'grep -rn foo --include=*.js lib/',
    'rg foo lib',
    'grep -rn foo lib/ tests/',
    'find lib -name "*.js"',
    'grep foo ~/.claude/settings.json',
    'rg foo ' + path.join(REPO, 'lib', 'guard.js'),
    'git grep foo',
  ]) {
    assert.equal(recursiveSearchReason(c, REPO), null, c);
  }
});

test('outside the repository a recursive search names a file glob or a depth', () => {
  const out = tmp('fankeel-outside-');
  assert.match(recursiveSearchReason('grep -r foo ' + out, REPO) || '', /glob/);
  assert.match(recursiveSearchReason('rg foo ' + out, REPO) || '', /glob/);
  assert.equal(recursiveSearchReason('grep -r --include=*.md foo ' + out, REPO), null);
  assert.equal(recursiveSearchReason('rg -g "*.md" foo ' + out, REPO), null);
  assert.equal(recursiveSearchReason('find ' + out + ' -maxdepth 1', REPO), null);
});

test('brainGitReason carries the refusal for every agent type, and the hook denies it', () => {
  assert.match(brainGitReason('fankeel-implementer', 'grep -r foo ~/.claude') || '', /^fankeel: /);
  assert.equal(brainGitReason('fankeel-implementer', 'grep -rn foo --include=*.js lib/', REPO), null);
  assert.equal(brainGitReason('fankeel-implementer', 'git commit -m x'), null);
  const root = tmp('fankeel-guard-recursive-');
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({
      session_id: 'aaaaaaaa-0000-4000-8000-0000000000f1', cwd: root, tool_name: 'Bash',
      agent_type: 'fankeel:fankeel-implementer', agent_id: 'agt_02', tool_input: { command: 'grep -r foo ~/.claude' },
    }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  });
  assert.match(out, /"permissionDecision":\s*"deny"/);
});

// guard-18 (docs/90-agent/todo/guard-18.md): a subshell or group, a sudo-like
// prefix, rg --files and a cd earlier on the line do not hide the walk.
test('guard-18: a subshell, sudo, rg --files and a leading cd do not hide the walk', () => {
  for (const c of [
    '(grep -r foo ~/.claude)',
    '(cd ~/.claude && grep -r foo .)',
    'echo "$(grep -rl foo ~/.claude/projects)"',
    '{ rg foo ~/.claude/plugins/cache; }',
    'sudo grep -r foo ~/.claude',
    'sudo -u root rg foo ~/.claude/projects',
    'env LC_ALL=C grep -r foo ~/.claude',
    'nohup find ~/.claude -name "*.jsonl"',
    'rg --files ~/.claude/plugins/cache',
    'rg --files -g "*.md" ~/.claude',
    'cd ~/.claude && grep -r foo .',
    'cd ~/.claude/projects; rg foo',
    'cd ~ && find .claude -name "*.jsonl"',
    'cd .fankeel && grep -r foo build',
  ]) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
});

test('guard-18: the scoped searches and quoted mentions still run', () => {
  for (const c of [
    'grep -rn foo --include=*.js lib/',
    'cd lib && grep -rn foo .',
    '(cd tests && rg foo)',
    'rg --files lib',
    'sudo grep foo ~/.claude/settings.json',
    'git commit -m "note: (grep -r foo ~/.claude) is refused"',
    'find lib \\( -name "*.js" -o -name "*.ts" \\)',
    'grep -rn "foo bar" lib/',
  ]) {
    assert.equal(recursiveSearchReason(c, REPO), null, c);
  }
});

test('guard-18: the hook resolves a relative walk from the shell\'s own cwd', () => {
  const root = tmp('fankeel-guard-recursive-cwd-');
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  const cfg = tmp('fankeel-cfg-');
  fs.mkdirSync(path.join(cfg, 'projects'), { recursive: true });
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({
      session_id: 'aaaaaaaa-0000-4000-8000-0000000000f2', cwd: cfg, tool_name: 'Bash',
      agent_type: 'fankeel:fankeel-implementer', agent_id: 'agt_03', tool_input: { command: 'grep -r foo projects' },
    }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: cfg }),
  });
  assert.match(out, /"permissionDecision":\s*"deny"/);
});

test('a cd inside a subshell or substitution does not move the shell that follows it', () => {
  assert.match(recursiveSearchReason('cd ~/.claude && (cd F:/ymlab/fankeel/lib); grep -r foo .', 'F:/ymlab/fankeel') || '', /^fankeel: /);
  assert.match(recursiveSearchReason('cd ~/.claude && echo $(cd F:/ymlab/fankeel/lib); grep -r foo .', 'F:/ymlab/fankeel') || '', /^fankeel: /);
  assert.equal(recursiveSearchReason('cd lib && grep -rn foo .', REPO), null);
});

test('a quoted pattern that starts with < or > is not a redirection, so the ~/.claude search is still refused', () => {
  for (const c of [
    'grep -rn "<div" ~/.claude/',
    "grep -rn '<div' ~/.claude/",
    'grep -rn ">foo" ~/.claude/',
    "grep -rn '>foo' ~/.claude/",
    'grep -rn x ~/.claude > out.txt',
  ]) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
});

// docs/90-agent/judgements/2026-11-18-search-scope.md pick (1) and (2), read
// on recursiveSearchReason itself; tests/guard-search-scope.test.js feeds the
// same rules through the hook.
test('search-scope pick 1: an untimed grep, rg or find from the repository top is refused; under timeout, or in a subdirectory, they run', () => {
  for (const c of [
    'grep -rn foo .',
    'grep -rn --include=*.js foo .',
    'cd lib && grep -r foo ..',
    'grep -r foo .claude/worktrees',
    'find .fankeel/tmp -name x',
    'rg foo .',
    'find . -name "*.js"',
  ]) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
  assert.match(recursiveSearchReason('rg foo .', REPO), /guard-21.*timeout/s);
  // guard-21: the same walks under a timeout run.
  for (const c of ['timeout 120 rg foo .', 'timeout 120 find . -name "*.js"', 'grep -rn foo lib', 'git grep -n foo']) {
    assert.equal(recursiveSearchReason(c, REPO), null, c);
  }
});

test('search-scope pick 2: an interval bound over 1000 is refused, after a pipe too; 1000 runs', () => {
  assert.match(recursiveSearchReason("grep -o 'x.\\{0,2600\\}'", REPO) || '', /cut -c1-2600/);
  assert.match(recursiveSearchReason('cat lib/guard.js | rg -o "x.{0,1001}"', REPO) || '', /cut -c1-1001/);
  assert.match(recursiveSearchReason('grep -e "a\\{2000\\}" lib/guard.js', REPO) || '', /cut -c1-2000/);
  assert.equal(recursiveSearchReason("grep -o 'x.\\{0,1000\\}' lib/guard.js", REPO), null);
  assert.equal(recursiveSearchReason('grep -E "a{2,5}" lib/guard.js', REPO), null);
});
