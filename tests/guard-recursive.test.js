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
