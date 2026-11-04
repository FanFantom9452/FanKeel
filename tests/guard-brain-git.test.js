'use strict';

// 2026-11-04 judgement A1 (user chose a hook deny) and the judge's
// context.js add refusal (user chose to allow it).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { brainGitReason, writesFiles } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-00000000b9a1';

function seed(root) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 'x', stage: 'build', active: true, started: now, updated: now }) + '\n');
}

function run(root, agentType, command) {
  const cfg = tmp('fankeel-cfg-');
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: MINE, tool_name: 'Bash', agent_type: agentType, agent_id: 'agt_01', tool_input: { command } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: cfg }),
  });
}

test('brainGitReason names git add and git commit for a brain only', () => {
  assert.ok(brainGitReason('fankeel:fankeel-brain', 'git add lib/a.js'));
  assert.ok(brainGitReason('fankeel-brain', 'git -C sub commit -m x'));
  assert.equal(brainGitReason('fankeel-implementer', 'git commit -m x'), null);
  assert.equal(brainGitReason('fankeel-brain', 'git status'), null);
  assert.equal(brainGitReason('fankeel-brain', 'node scripts/commit.js --file c.md'), null);
  assert.equal(brainGitReason('fankeel-brain', 'node scripts/task.js note "then git commit"'), null);
});

test('the hook denies a brain running git commit', () => {
  const root = tmp('fankeel-bg-');
  seed(root);
  const out = run(root, 'fankeel:fankeel-brain', 'git commit -m "x"');
  assert.match(out, /"permissionDecision":\s*"deny"/);
  assert.match(out, /commit\.js/);
});

test('a read-only agent may run context.js add, even with > in the quoted fact', () => {
  assert.equal(writesFiles('node scripts/context.js add "a > b holds" --at lib/a.js:3 --session ' + MINE), false);
  assert.equal(writesFiles('node F:/p/scripts/context.js add "x" --at a.js:1 --session ' + MINE + ' > out.txt'), true);
  assert.equal(writesFiles('node scripts/context.js clear'), true);
});

test('context.js add chained with another context.js verb still writes', () => {
  const add = 'node scripts/context.js add "x" --at a.js:1';
  assert.equal(writesFiles('node scripts/context.js clear && ' + add), true);
  assert.equal(writesFiles('node scripts/context.js clear; ' + add), true);
  assert.equal(writesFiles('node scripts/context.js clear # context.js add'), true);
  assert.equal(writesFiles(add), false);
});

test('a brain is denied git with options before the verb, not near-misses', () => {
  for (const c of ['git -c a=b commit -m x', 'git --no-pager add .', 'git.exe commit -m x',
    'git -C sub -c a=b --no-pager commit -m x', 'git -c a=b -C sub add f']) {
    assert.ok(brainGitReason('fankeel-brain', c), c);
  }
  for (const c of ['git status', 'git commit-graph write', 'git diff --stat', 'git --no-pager log', 'echo "git commit"']) {
    assert.equal(brainGitReason('fankeel-brain', c), null, c);
  }
});
