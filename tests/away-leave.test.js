'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md: `leave` writes leavingAt and
// this task's pre-answers in one update; `setStopped` records the hard stop a
// pre-answered task waits at; clearAway takes stopped away with the two marks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000a2';
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const ALL = { build: 'Recommended', verify: 'Recommended', land: 'Recommended' };

function project(over) {
  const root = tmp('fankeel-leave-');
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, SID + '.json'), JSON.stringify(Object.assign({
    task: 't', stage: 'build', active: true, route: ROUTE, started: now, updated: now,
  }, over), null, 2) + '\n');
  return root;
}
const read = (root) => registry.readSession(root, SID);

test('awayAnswers names this stage and every later one, each at Recommended', () => {
  assert.deepEqual(registry.awayAnswers(ROUTE, 'build'), ALL);
  assert.deepEqual(registry.awayAnswers(ROUTE, 'land'), { land: 'Recommended' });
  assert.deepEqual(registry.awayAnswers(ROUTE, 'nowhere'), { survey: 'Recommended', design: 'Recommended', plan: 'Recommended', build: 'Recommended', verify: 'Recommended', land: 'Recommended' });
  assert.deepEqual(Object.keys(registry.awayAnswers(null, 'audit')), ['audit', 'land']);
  assert.equal(require('../lib/stages.js').PREANSWER_RECOMMENDED, 'Recommended', 'the word hooks/gate.js reads');
});

test('leave writes leavingAt and the pre-answers in one update, stamped alike', () => {
  const root = project();
  assert.equal(registry.leave(root, SID, ALL), true);
  const data = read(root);
  assert.ok(Number.isFinite(data.leavingAt));
  assert.deepEqual(data.preanswer.answers, ALL);
  assert.deepEqual(data.preanswer.stops, ['push', 'delete', 'merge', 'launch']);
  assert.equal(data.preanswer.at, data.leavingAt);
  assert.equal(data.awayAt, undefined);
});

test('leave on a stood-down entry writes nothing', () => {
  const root = project({ active: false });
  registry.leave(root, SID, ALL);
  assert.equal(read(root).leavingAt, undefined);
  assert.equal(read(root).preanswer, undefined);
});

test('setStopped records the kind, the command cut to STOPPED_MAX, and when', () => {
  const root = project();
  const long = 'git push origin ' + 'x'.repeat(200);
  assert.equal(registry.setStopped(root, SID, 'push', long), true);
  const s = read(root).stopped;
  assert.equal(s.kind, 'push');
  assert.equal(s.command.length, registry.STOPPED_MAX);
  assert.ok(long.startsWith(s.command));
  assert.ok(Number.isFinite(s.at));
});

test('clearAway takes stopped away with leavingAt and awayAt, and leaves preanswer', () => {
  const root = project({ leavingAt: 1, awayAt: 2, stopped: { kind: 'push', command: 'git push', at: 3 }, preanswer: { answers: ALL, stops: [], at: 1 } });
  assert.equal(registry.clearAway(root, SID), true);
  const data = read(root);
  assert.equal(data.stopped, undefined);
  assert.equal(data.leavingAt, undefined);
  assert.equal(data.awayAt, undefined);
  assert.deepEqual(data.preanswer.answers, ALL);
  const only = project({ stopped: { kind: 'merge', command: 'git merge', at: 3 } });
  assert.equal(registry.clearAway(only, SID), true);
  assert.equal(read(only).stopped, undefined);
});
