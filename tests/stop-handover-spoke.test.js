'use strict';

// hooks/stop.js in a handover after the user spoke: the gate and the stop share one rule (awayInForce).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f7';
const HANDOVER_AT = '2026-11-16T01:00:00.000Z';
const SPOKE_AT = Date.parse(HANDOVER_AT) + 1000;

function project(extra) {
  const root = mkTmp('fankeel-stop-spoke-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
    task: 't', claims: [], stage: 'build', active: true, started: '2026-11-16T00:00:00.000Z',
    updated: new Date().toISOString(), handoverAt: HANDOVER_AT, spokeAt: SPOKE_AT,
    preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 },
  }, extra)));
  const tp = path.join(root, 'transcript.jsonl');
  fs.writeFileSync(tp, JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: '等人回來' }] } }) + '\n');
  return { root, tp };
}

function fireStop(p) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SID, cwd: p.root, hook_event_name: 'Stop', stop_hook_active: false, transcript_path: p.tp }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: p.root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

test('handover after the user spoke: an unseen stuck written after spokeAt lets the stop go', () => {
  const stuck = { at: new Date(SPOKE_AT + 5000).toISOString(), why: 'unlisted change', run: 'node x.js', by: 'model' };
  const out = fireStop(project({ stuck: [stuck] }));
  assert.equal(out, '');
  assert.doesNotMatch(out, /nothing in the background will wake this session/);
});

test('handover after the user spoke, no stuck: the handover text, not the idle-stage text', () => {
  const out = fireStop(project());
  assert.match(out, /交棒中，路線還沒走完/);
  assert.doesNotMatch(out, /nothing in the background/);
});
