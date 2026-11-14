'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const ROOT = path.join(__dirname, '..');
const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const GONE = 'bbbbbbbb-0000-4000-8000-000000000002';
const GONE_PID = 2147483646;
const SENTENCE = /left open when the session was reopened.*ask it again with AskUserQuestion/;

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sid, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, sid + '.json'), JSON.stringify(Object.assign({
    task: 'rework the colour ramp', claims: ['lib/badge.js'], stage: 'plan', active: true,
    route: ['survey', 'plan', 'build'], started: ago(2 * 3600e3), updated: ago(60e3),
  }, over)));
}

const open = () => ({ gateAt: Date.now() - 5000, gateAsked: { stage: 'plan', hash: 'h', at: Date.now() - 5000 } });

function hook(file, payload, cfg) {
  cfg = cfg || tmp('fankeel-cfg-');
  fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: SID }));
  return execFileSync(process.execPath, [path.join(ROOT, 'hooks', file)], {
    input: JSON.stringify(payload), encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg, FANKEEL_SERVE: 'off', FANKEEL_GIT_TIMEOUT: '30000' }),
  });
}
const carry = (root, extra) => hook('carry.js', Object.assign({ session_id: SID, cwd: root, hook_event_name: 'SessionStart', source: 'resume' }, extra));
const inject = (root, prompt) => hook('inject.js', { session_id: SID, cwd: root, hook_event_name: 'UserPromptSubmit', prompt });
const ctx = (out) => JSON.parse(out).hookSpecificOutput.additionalContext;

test('gateLeftOpen: open gate, answered gate, other stage, no gateAt, non-finite gateAt', () => {
  const t = Date.now();
  assert.equal(registry.gateLeftOpen({ stage: 'plan', gateAt: t, gateAsked: { stage: 'plan', at: t } }), true);
  assert.equal(registry.gateLeftOpen({ stage: 'plan', gateAt: t, gateAsked: { stage: 'plan' }, gateAnswered: { stage: 'plan', at: new Date(t - 1000).toISOString() } }), true);
  assert.equal(registry.gateLeftOpen({ stage: 'plan', gateAt: t, gateAsked: { stage: 'plan' }, gateAnswered: { stage: 'plan', at: new Date(t + 1000).toISOString() } }), false);
  assert.equal(registry.gateLeftOpen({ stage: 'plan', gateAt: t, gateAsked: { stage: 'survey' } }), false);
  assert.equal(registry.gateLeftOpen({ stage: 'plan', gateAsked: { stage: 'plan' } }), false);
  assert.equal(registry.gateLeftOpen({ stage: 'plan', gateAt: NaN, gateAsked: { stage: 'plan' } }), false);
  assert.equal(registry.gateLeftOpen({ stage: 'plan', gateAt: '5', gateAsked: { stage: 'plan' } }), false);
  assert.equal(registry.gateLeftOpen(null), false);
});

test('carry resume: an open gate for the current stage re-asks', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, open());
  assert.match(ctx(carry(root)), SENTENCE);
});

test('carry resume: an answer newer than gateAt says nothing', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, Object.assign(open(), { gateAnswered: { stage: 'plan', at: new Date().toISOString() } }));
  assert.equal(carry(root), '');
});

test('carry resume: gateAsked for another stage says nothing', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, Object.assign(open(), { gateAsked: { stage: 'survey', hash: 'h', at: 1 } }));
  assert.equal(carry(root), '');
});

test('carry resume: no gateAt says nothing', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, { gateAsked: { stage: 'plan', hash: 'h', at: 1 } });
  assert.equal(carry(root), '');
});

test('carry resume: no orphan or hand-off offer, with or without an open gate', () => {
  const root = tmp('fankeel-reask-');
  seed(root, GONE, { handoff: new Date().toISOString() });
  assert.equal(carry(root), '');
  seed(root, SID, open());
  const out = ctx(carry(root));
  assert.match(out, SENTENCE);
  assert.doesNotMatch(out, /rework the colour ramp/);
});

test('carry resume: a subagent gets nothing', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, open());
  assert.equal(carry(root, { agent_id: 'x' }), '');
});

test('carry clear: an open gate is not re-asked', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, open());
  assert.equal(carry(root, { source: 'clear' }), '');
});

test('manifest: SessionStart matcher includes resume', () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  assert.equal(plugin.hooks.SessionStart[0].matcher, 'startup|clear|fork|resume');
});

test('inject: an open gate adds the re-ask on a real prompt', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, open());
  assert.match(ctx(inject(root, 'hello')), SENTENCE);
});

test('inject: no gateAt, no re-ask', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, { gateAsked: { stage: 'plan', hash: 'h', at: 1 } });
  assert.doesNotMatch(ctx(inject(root, 'hello')), SENTENCE);
});

test('inject: a task-notification prompt adds no re-ask', () => {
  const root = tmp('fankeel-reask-');
  seed(root, SID, open());
  assert.doesNotMatch(ctx(inject(root, '<task-notification>done</task-notification>')), SENTENCE);
});
