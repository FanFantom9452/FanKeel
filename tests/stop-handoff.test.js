'use strict';
// handoff-6 §4 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §4):
// an entry marked handed off (task.js next --handoff) waits for a new
// session's Adopt, and the stop hook says so instead of pushing work.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mkTmp = require('./tmp.js');
const { refusal, inHandover } = require('../lib/stop.js');

const asst = (text) => ({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } });
const user = (content) => ({ type: 'user', message: { role: 'user', content } });

function transcript(list) {
  const file = path.join(mkTmp('fankeel-stop-handoff-'), 't.jsonl');
  fs.writeFileSync(file, list.map((e) => JSON.stringify(e)).join('\n') + '\n');
  return file;
}

const OFF = { active: true, stage: 'build', next: 'pick up at verify', handoff: '2026-11-24T01:00:00.000Z' };
const PRE = { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const idle = () => transcript([user('GO TO BUILD AND 交棒'), asst('已交棒')]);

test('a handed-off entry is told it waits for Adopt, never to dispatch', () => {
  const r = refusal(OFF, idle(), 'sid-1');
  assert.match(r, /這個 session 已交棒（2026-11-24T01:00:00\.000Z），等新 session Adopt/);
  assert.doesNotMatch(r, /dispatch it/);
});

test('handed off is not handed over, so the hook blocks once rather than nudging three times', () => {
  const both = { ...OFF, preanswer: PRE, handoverAt: '2026-11-24T00:00:00.000Z' };
  assert.equal(inHandover(both), false);
  assert.doesNotMatch(refusal(both, idle(), 'sid-1'), /交棒中，路線還沒走完/);
});

test('awayAt still lets a handed-off stop through', () => {
  assert.equal(refusal({ ...OFF, awayAt: Date.now() }, idle(), 'sid-1'), null);
});

test('with no handoff the idle-stage text is unchanged', () => {
  const { handoff, ...plain } = OFF;
  assert.equal(handoff, '2026-11-24T01:00:00.000Z');
  assert.match(refusal(plain, idle(), 'sid-1'), /build is open[\s\S]*dispatch it/);
});
