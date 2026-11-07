'use strict';

// docs/90-agent/todo/brain-2.md: the commit-file rule is the build stage's alone, so
// the build brain's brief carries it and agents/fankeel-brain.md, which every stage
// reads, does not.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { sizeAtReference, BRIEF_MAX } = require('../lib/render.js');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function briefFor(stage) {
  const root = mkTmp('fankeel-commitrule-');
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

const MARK = /one block per task that returned since the last commit/;

test('the build brain brief carries the commit-file rule', () => {
  const build = briefFor('build');
  assert.match(build, /^ {2}- commit file: \S+ — you cannot commit/m);
  assert.match(build, MARK);
  assert.match(build, /a line `---` between blocks/);
  assert.match(build, /opening `into <path>` when your brief has a `worktree:` line/);
  assert.match(build, /return `commit \S+` and nothing else/);
  assert.match(build, /The controller commits and messages you `<base>\.\.<sha>`/);
  assert.match(build, /`tests\/escape-scan\.test\.js`, not `<repo>\/tests\/escape-scan\.test\.js`/);
  assert.match(build, /`commit\.js: block <n>: <why>`/);
  assert.match(build, /`profile: <file> does not parse — its values were skipped` is a warning/);
});

test('no other stage brief carries it', () => {
  for (const stage of ['survey', 'design', 'plan', 'verify', 'audit', 'land']) {
    const text = briefFor(stage);
    assert.doesNotMatch(text, MARK, stage);
    assert.doesNotMatch(text, /commit\.js: block <n>/, stage);
  }
});

test('the agent file no longer holds the commit-file bullet, and keeps the rest of the build section', () => {
  const agent = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');
  assert.doesNotMatch(agent, /You cannot commit: `git commit` and `git add` are refused to you/);
  assert.doesNotMatch(agent, MARK);
  assert.match(agent, /## On a build stage/);
  assert.match(agent, /You have no Edit\. A task whose Dispatch line says in-session/);
  assert.match(agent, /A group goes as one Workflow/);
});

test('the bare build brief stays within the margins with the rule in it', () => {
  const size = sizeAtReference(briefFor('build'));
  assert.ok(size <= 9000, 'bare build brief is ' + size + '; shorten the rule rather than raise 9000');
  assert.ok(size <= BRIEF_MAX, 'bare build brief is ' + size + ' over BRIEF_MAX');
});
