'use strict';

// docs/90-agent/todo/brief-9.md: fit() dropped every fact, answer and touched
// path and still left a plan brain brief over BRIEF_MAX when the task line
// itself ran past ~1100 characters. The last step cuts the task line's tail.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { sizeAtReference, BRIEF_MAX } = require('../lib/render.js');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function briefOf(stage, agentType, taskLen) {
  const root = mkTmp('fankeel-taskcut-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build', 'plan'], 'model.lang': '繁體中文' }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'rework the ramp: ' + 'x'.repeat(taskLen),
    claims: ['statusline.ps1', 'statusline.sh'],
    stage,
    active: true,
    started: '2026-09-19T09:30:12.345Z',
    updated: new Date().toISOString(),
  }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: agentType }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('a stage agent brief over the cap with nothing else left to drop has its task line cut and pointed at task.js show', () => {
  for (const stage of ['build', 'plan']) {
    const text = briefOf(stage, 'fankeel:fankeel-brain', 2500);
    assert.ok(sizeAtReference(text) <= BRIEF_MAX, stage + ' brief is ' + sizeAtReference(text) + ' at the reference root');
    const first = text.split('\n')[0];
    assert.ok(first.startsWith('FANKEEL — you are the stage agent for: rework the ramp: ' + 'x'.repeat(400)), 'the task keeps its first 400 characters');
    assert.match(first, /… \(full task: node \S+\/scripts\/task\.js show --session aaaaaaaa-0000-4000-8000-000000000001\) @ /);
    assert.ok(first.length < 2500, 'the task line was cut');
  }
});

test('a plain subagent brief is cut the same way', () => {
  const text = briefOf('build', 'Explore', 9800);
  assert.ok(sizeAtReference(text) <= BRIEF_MAX, 'reader brief is ' + sizeAtReference(text));
  assert.match(text.split('\n')[0], /^FANKEEL — you are a subagent of: rework the ramp: x+ … \(full task: node /);
});

test('a task that fits is left whole', () => {
  const text = briefOf('plan', 'fankeel:fankeel-brain', 600);
  assert.ok(text.split('\n')[0].includes('x'.repeat(600)));
  assert.doesNotMatch(text, /full task:/);
});
