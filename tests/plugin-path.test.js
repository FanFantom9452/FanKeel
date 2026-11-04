'use strict';

// The `<plugin>` rules, once (docs/90-agent/plans/2026-11-04-skill-slim.md
// Task 3): ten SKILL.md files carried them in four wordings. PLUGIN_PATH is
// the one definition. Every stage agent's brief prints it once; the fankeel
// skill's `## Script paths` says it word for word, for the main session. The
// init and per-prompt blocks do not carry it: the per-prompt block sits at
// BLOCK_CAP, and the init cap is not raised after the fact.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const mkTmp = require('./tmp.js');
const { PLUGIN_PATH, NAMES } = require('../lib/stages.js');
const { renderInit, render, BRIEF_MAX, sizeAtReference } = require('../lib/render.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const count = (text) => text.split(PLUGIN_PATH).length - 1;
const fold = (s) => s.replace(/\s+/g, ' ').trim();

function brainBrief(stage) {
  const root = mkTmp('fankeel-plugin-path-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': [stage] }) + '\n');
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'rework the colour ramp', claims: ['statusline.ps1'], stage, active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }) + '\n');
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('PLUGIN_PATH holds the three rules in 300 characters at most', () => {
  assert.ok(PLUGIN_PATH.length <= 300, 'PLUGIN_PATH is ' + PLUGIN_PATH.length);
  assert.match(PLUGIN_PATH, /against `<plugin>` alone/);
  assert.match(PLUGIN_PATH, /never the working directory, a home directory or a copy found by name/);
  assert.match(PLUGIN_PATH, /names `fankeel`, run the working tree's scripts/);
  assert.match(PLUGIN_PATH, /A missing script stops the stage: name the path you resolved\./);
});

test('the fankeel skill has one ## Script paths, and it says PLUGIN_PATH word for word', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel', 'SKILL.md'), 'utf8');
  const parts = skill.split(/\r?\n## Script paths\r?\n/);
  assert.equal(parts.length, 2, 'the fankeel skill has ' + (parts.length - 1) + ' ## Script paths sections');
  assert.equal(fold(parts[1].split(/\r?\n## /)[0]), fold(PLUGIN_PATH));
});

test('every stage agent brief prints PLUGIN_PATH once, under the skill it reads, inside BRIEF_MAX', () => {
  for (const stage of NAMES) {
    const text = brainBrief(stage);
    assert.equal(count(text), 1, stage);
    const lines = text.split('\n');
    const read = lines.findIndex((l) => l.includes('/skills/fankeel-' + stage + '/SKILL.md'));
    assert.ok(read >= 0, stage + ': no skill read line');
    assert.ok(lines[read + 1].startsWith('  - <plugin> = ') && lines[read + 1].endsWith(PLUGIN_PATH), stage + ': ' + lines[read + 1]);
    assert.ok(sizeAtReference(text) <= BRIEF_MAX, stage + ' brief is ' + sizeAtReference(text));
  }
});

test('neither the init block nor the per-prompt block prints PLUGIN_PATH', () => {
  assert.equal(count(renderInit({ sessionId: SESSION })), 0, 'init');
  const profile = { values: {}, sources: {}, unreadable: [] };
  for (const stage of NAMES) {
    const out = render({ mine: { sessionId: SESSION, data: { task: 't', claims: [], stage, active: true, started: new Date().toISOString(), updated: new Date().toISOString() } }, others: [], now: Date.now(), profile });
    assert.equal(count(out), 0, stage);
  }
});
