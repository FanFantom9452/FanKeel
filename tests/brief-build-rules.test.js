'use strict';

// docs/90-agent/todo/brain-2.md and brain-3.md: the build-only worktree rules
// and the second-reviewer rule live in the build brain's brief, not in the
// agent file every stage reads.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { sizeAtReference } = require('../lib/render.js');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function briefFor(stage) {
  const root = mkTmp('fankeel-buildrules-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': [stage] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'rework the colour ramp', claims: ['statusline.ps1'], stage, active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');

test('the build brain brief carries the worktree rules and the second-review rule', () => {
  const build = briefFor('build');
  assert.match(build, /^ {2}- what you send: what `ledger\.js --plan <f> ready --worktree` lists/m);
  assert.match(build, /run `git rev-parse HEAD` yourself and tell each implementer, before its first edit, to run `git checkout --detach <that sha>` in its own worktree/);
  assert.match(build, /a task's commit-file block opens with `worktree <path>`/i);
  assert.match(build, /`conflict <paths>` \(or `<paths>: conflict <paths>`\): send that task once more, fresh, on the new HEAD, without asking; conflicting twice stops the build/);
  assert.match(build, /`kept <path> — <why>` after a range means the worktree stayed/);
  assert.match(build, /^ {2}- second review: when a reviewer's first round returns anything but `clean` \(a render reviewer anything but `ship`\), send one more `fankeel:fankeel-reviewer` in its `## Verify` mode/m);
  assert.match(build, /only what it marks `CONFIRMED` or `PLAUSIBLE` goes to the implementer/);
});

test('no other stage brief carries them', () => {
  for (const stage of ['survey', 'design', 'plan', 'verify', 'audit', 'land']) {
    const text = briefFor(stage);
    assert.doesNotMatch(text, /ready --worktree|git checkout --detach <that sha>|second review:|CONFIRMED/, stage);
  }
});

test('the agent file no longer holds the build-only worktree paragraph, and keeps the refusal', () => {
  // The old paragraph opened "Before you dispatch, run `git rev-parse HEAD` yourself" and told each
  // implementer to start with `isolation: "worktree"`; the one-line checkout --detach sentence is allowed.
  assert.doesNotMatch(AGENT, /Before you dispatch, run\s+`git rev-parse HEAD` yourself|send every implementer with\s+`isolation: "worktree"`|git reset --hard <that sha>/);
  assert.doesNotMatch(AGENT, /`kept <path> — <why>` after a range/);
  assert.doesNotMatch(AGENT, /ready --worktree/);
  assert.match(AGENT, /Do not run `git worktree` or open a worktree yourself/);
  assert.match(AGENT, /On build, what you send is what `ledger\.js ready` lists/);
});

test('the bare build brain brief stays under 9000 at the reference root, leaving room for the task line and facts', () => {
  const size = sizeAtReference(briefFor('build'));
  assert.ok(size <= 9000, 'bare build brief is ' + size + '; shorten the new lines rather than raise this');
});
