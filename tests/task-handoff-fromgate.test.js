'use strict';
// handoff-6 §3 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §4):
// `next --handoff --from-gate` run after the gate's answer already moved the
// stage, and the fankeel skill's line telling hand off from away.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { handoffPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444466';
const TICKS = '`'.repeat(3);

function run(dir, args) {
  answerGate(dir, args);
  const cfg = path.join(dir, 'cfg');
  try {
    return {
      out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }),
      code: 0,
    };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
}

function writeGate(file, next) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const gate = { questions: [{ question: 'q', header: 'h', multiSelect: false, options: [{ label: 'a', description: 'a' }, { label: 'b', description: 'b' }] }], next };
  fs.writeFileSync(file, 'report\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate) + '\n' + TICKS + '\n');
}

function started(dir) {
  assert.equal(run(dir, ['start', '--session', A, '--task', 'survey then design', '--route', 'survey,design']).code, 0);
  return registry.readSession(dir, A);
}

test('after stage design, next --handoff --from-gate reads the survey gate just answered', () => {
  const dir = tmp('fankeel-fromgate-');
  writeGate(handoffPath(dir, started(dir), 'survey'), 'design 待接手：讀 survey.md');
  const moved = run(dir, ['stage', 'design', '--session', A]);
  assert.equal(moved.code, 0, moved.out);
  const out = run(dir, ['next', '--handoff', '--from-gate', '--session', A]);
  assert.equal(out.code, 0, out.out);
  const data = registry.readSession(dir, A);
  assert.equal(data.next, 'design 待接手：讀 survey.md');
  assert.equal(Number.isFinite(Date.parse(data.handoff)), true);
});

test('the stage now open wins when it has a gate of its own', () => {
  const dir = tmp('fankeel-fromgate-');
  writeGate(handoffPath(dir, started(dir), 'survey'), 'old survey line');
  assert.equal(run(dir, ['stage', 'design', '--session', A]).code, 0);
  writeGate(handoffPath(dir, registry.readSession(dir, A), 'design'), 'design own line');
  const out = run(dir, ['next', '--from-gate', '--session', A]);
  assert.equal(out.code, 0, out.out);
  assert.equal(registry.readSession(dir, A).next, 'design own line');
});

test('with neither gate on disk the refusal names both files and leaves next alone', () => {
  const dir = tmp('fankeel-fromgate-');
  started(dir);
  run(dir, ['next', 'keep this', '--session', A]);
  assert.equal(run(dir, ['stage', 'design', '--session', A]).code, 0);
  const out = run(dir, ['next', '--handoff', '--from-gate', '--session', A]);
  assert.notEqual(out.code, 0);
  assert.match(out.out, /No gate block with a next line in .*design\.md or .*survey\.md/);
  assert.match(out.out, /Give the line yourself: `next "<line>" --handoff`\./);
  assert.equal(registry.readSession(dir, A).next, 'keep this');
});

test('the fankeel skill tells hand off from away and asks when an Other does not say which', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel', 'SKILL.md'), 'utf8');
  assert.match(skill, /`task\.js next --handoff --from-gate`: a new session Adopts/);
  assert.match(skill, /Picking the handover option has the effect of `task\.js away`: this one runs on\./);
  assert.match(skill, /An Other saying 交棒, 離開, away, 自己完成 or 我要離開 but not which: one AskUserQuestion\./);
  assert.ok(Buffer.byteLength(skill) <= 39500, 'skills/fankeel/SKILL.md is ' + Buffer.byteLength(skill) + ' bytes, cap 39500');
});
