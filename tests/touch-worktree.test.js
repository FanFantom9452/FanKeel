'use strict';

// hooks/touch.js run the way Claude Code runs it for a worktree-isolated
// subagent: payload cwd inside `<repo>/.claude/worktrees/agent-<hex>/`, a real
// git worktree there, the task's record in the main tree's registry.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const mkTmp = require('./tmp.js');
const HOOK = path.join(__dirname, '..', 'hooks', 'touch.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';

const git = (cwd, args) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' });

function fixture(opts) {
  const root = fs.realpathSync(mkTmp('fankeel-touch-wt-'));
  git(root, ['init', '-q']);
  fs.mkdirSync(path.join(root, 'scripts'));
  fs.writeFileSync(path.join(root, 'scripts', 'survey.js'), 'x\n');
  fs.writeFileSync(path.join(root, '.gitignore'), '.claude/\n.fankeel/sessions/\n');
  git(root, ['add', '-A']);
  git(root, ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'init']);
  const wt = path.join(root, '.claude', 'worktrees', 'agent-a186fbf1e6e0402a0');
  git(root, ['worktree', 'add', '-q', '--detach', wt]);
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({
    task: 't', stage: 'build', active: true, started: new Date().toISOString(),
  }));
  // What an implementer leaves in its own checkout: a scratch directory, and
  // in the variant that lost claims, a `.fankeel/sessions/` of its own.
  fs.mkdirSync(path.join(wt, '.fankeel', 'build', 'task-x', 'scratch'), { recursive: true });
  if (opts && opts.ownSessions) fs.mkdirSync(path.join(wt, '.fankeel', 'sessions'), { recursive: true });
  return { root, wt };
}

// CLAUDE_PROJECT_DIR: `undefined` leaves it unset, so the payload cwd decides.
function run(projectDir, payload) {
  const env = Object.assign({}, process.env);
  delete env.CLAUDE_PROJECT_DIR;
  if (projectDir) env.CLAUDE_PROJECT_DIR = projectDir;
  return execFileSync(process.execPath, [HOOK], { input: JSON.stringify(payload), env, encoding: 'utf8' });
}

// A Write of a new file, then an Edit of a tracked one, both inside the worktree.
function writeThenEdit(wt, projectDir) {
  const fresh = path.join(wt, 'tests', 'survey-neighbours.test.js');
  fs.mkdirSync(path.dirname(fresh), { recursive: true });
  fs.writeFileSync(fresh, 'y\n');
  const out = run(projectDir, {
    session_id: MINE, cwd: wt, tool_name: 'Write', tool_input: { file_path: fresh, content: 'y\n' },
  });
  const tracked = path.join(wt, 'scripts', 'survey.js');
  fs.appendFileSync(tracked, 'z\n');
  return out + run(projectDir, {
    session_id: MINE, cwd: wt, tool_name: 'Edit', tool_input: { file_path: tracked, old_string: 'x', new_string: 'x' },
  });
}

const claims = (root) => registry.claimsOf(registry.readSession(root, MINE));
const WANT = ['tests/survey-neighbours.test.js', 'scripts/survey.js'];

for (const where of ['main', 'worktree', 'unset']) {
  test(`a Write and an Edit in an agent worktree land as main-tree claims (CLAUDE_PROJECT_DIR ${where})`, () => {
    const { root, wt } = fixture();
    const out = writeThenEdit(wt, where === 'main' ? root : where === 'worktree' ? wt : undefined);
    assert.deepEqual(claims(root), WANT);
    assert.equal(out, '');
  });
}

// The worktree holding a `.fankeel/sessions/` of its own was taken for the
// registry: findStateRoot stopped there, readSession found no record, and the
// hook returned without a word.
for (const where of ['worktree', 'unset']) {
  test(`a worktree's own .fankeel/sessions does not swallow the claim (CLAUDE_PROJECT_DIR ${where})`, () => {
    const { root, wt } = fixture({ ownSessions: true });
    const out = writeThenEdit(wt, where === 'worktree' ? wt : undefined);
    assert.deepEqual(claims(root), WANT);
    assert.equal(out, '');
  });
}
