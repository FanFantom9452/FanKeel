'use strict';

// handback-1: a SendMessage to an agent that has already handed back resumes
// it, and its second report never reaches the controller. hooks/wake-gate.js
// refuses that send, except to a fankeel-brain or a fankeel-judge, whose
// second reports do arrive.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const HOOK = path.join(ROOT, 'hooks', 'wake-gate.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000e7';
const AGENT = 'a1b2c3d4e5f6a7b8c';

function line(o) {
  return JSON.stringify(o) + '\n';
}

// A transcript whose agent called SubagentHandback and was told it succeeded.
function handedBackLines() {
  return line({ type: 'assistant', timestamp: '2026-11-18T01:00:00.000Z', message: { content: [{ type: 'tool_use', id: 'toolu_hb', name: 'SubagentHandback', input: { message: 'done' } }] } })
    + line({ type: 'user', timestamp: '2026-11-18T01:00:01.000Z', message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_hb', content: '{"success": true}' }] } });
}

function workingLines() {
  return line({ type: 'assistant', timestamp: '2026-11-18T01:00:00.000Z', message: { content: [{ type: 'text', text: 'reading' }] } });
}

// One project: a session record, a spawn record per agent (unless type is
// undefined) and each agent's transcript under <session>/subagents/.
function project(agents, active = true) {
  const root = tmp('fankeel-wake-gate-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 't', claims: [], stage: 'build', active, started: '2026-11-18T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  const spawn = path.join(root, '.fankeel', 'build', 'spawn');
  fs.mkdirSync(spawn, { recursive: true });
  const transcript = path.join(root, 'transcripts', SESSION + '.jsonl');
  const sub = path.join(root, 'transcripts', SESSION, 'subagents');
  fs.mkdirSync(sub, { recursive: true });
  fs.writeFileSync(transcript, '');
  for (const [id, a] of Object.entries(agents)) {
    if (a.type !== undefined) {
      fs.writeFileSync(path.join(spawn, id + '.json'), JSON.stringify({ prompt: 'p', subagentType: a.type, parentAgentId: '', at: '2026-11-18T00:59:00.000Z' }));
    }
    fs.writeFileSync(path.join(sub, 'agent-' + id + '.jsonl'), a.back ? handedBackLines() : workingLines());
  }
  return { root, transcript };
}

function send(p, to) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({
      session_id: SESSION, cwd: p.root, transcript_path: p.transcript, hook_event_name: 'PreToolUse',
      tool_name: 'SendMessage', tool_input: { to, message: 'one more thing' },
    }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: p.root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  });
}

test('a SendMessage to an implementer that handed back is denied, with a fresh dispatch asked for', () => {
  const out = JSON.parse(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: true } }), AGENT));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  const why = out.hookSpecificOutput.permissionDecisionReason;
  assert.match(why, /^fankeel: agent a1b2c3d4e5f6a7b8c \(fankeel-implementer\) has already handed back/);
  assert.match(why, /Dispatch a fresh fankeel-implementer/);
  assert.match(why, /agent-a1b2c3d4e5f6a7b8c\.jsonl/);
});

test('a brain and a judge that handed back are still woken: their flows depend on it', () => {
  for (const type of ['fankeel:fankeel-brain', 'fankeel-brain', 'fankeel:fankeel-judge']) {
    assert.equal(send(project({ [AGENT]: { type, back: true } }), AGENT), '', type);
  }
});

test('an agent that has not handed back is messaged as before', () => {
  assert.equal(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: false } }), AGENT), '');
});

test('a name, a missing spawn record and a session with no active task all pass', () => {
  assert.equal(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: true } }), 'reviewer-1'), '');
  assert.equal(send(project({ [AGENT]: { type: undefined, back: true } }), AGENT), '');
  assert.equal(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: true } }, false), AGENT), '');
});

test('the manifest runs wake-gate.js beside relay-cap.js under the SendMessage matcher', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  const group = manifest.hooks.PreToolUse.find((g) => g.hooks.some((h) => h.command.includes('hooks/relay-cap.js')));
  assert.ok(group, 'relay-cap.js is not registered on PreToolUse');
  assert.equal(group.matcher, 'SendMessage|mcp__ccd_session_mgmt__send_message');
  const wake = group.hooks.find((h) => h.command.includes('hooks/wake-gate.js'));
  assert.ok(wake, 'wake-gate.js is not in the SendMessage group');
  assert.equal(wake.timeout, 5);
});
