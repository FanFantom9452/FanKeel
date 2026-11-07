'use strict';

// docs/90-agent/todo/brain-2.md: the build brief's fixed text is shortened so the
// commit-file rule can move into it without crowding BRIEF_MAX.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function buildBrief() {
  const root = mkTmp('fankeel-groupline-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'rework the colour ramp', claims: ['statusline.ps1'], stage: 'build', active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('the group report line points at both headings in one short clause', () => {
  const line = buildBrief().split('\n').find((l) => l.startsWith('  - group report:'));
  assert.ok(line, 'the build brief has a group report line');
  assert.match(line, /^ {2}- group report: \S+ instead of \S+ — rules: your agent file's `## Return` and `## On a build stage`\.$/);
  assert.doesNotMatch(line, /the commit file and the floor model/);
});
