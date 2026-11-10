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

const EVERY = { survey: 'Recommended', design: 'Recommended', plan: 'Recommended', build: 'Recommended', verify: 'Recommended', land: 'Recommended' };

test('awayAnswers names every stage on the route, so a stage re-entered after Back to has its answer', () => {
  assert.deepEqual(registry.awayAnswers(ROUTE, 'verify'), EVERY, 'verify -> Back to Build: build still answered');
  assert.deepEqual(registry.awayAnswers(ROUTE, 'build'), EVERY);
  assert.deepEqual(registry.awayAnswers(ROUTE, 'land'), EVERY);
  assert.deepEqual(registry.awayAnswers(ROUTE, 'nowhere'), EVERY);
  assert.deepEqual(Object.keys(registry.awayAnswers(null, 'audit')), ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land']);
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

test('a second leave keeps the first leavingAt and only replaces the pre-answers', () => {
  const first = Date.now() - 20 * 60e3;
  const root = project({ leavingAt: first, preanswer: { answers: { build: 'Recommended' }, stops: ['push'], at: first } });
  const some = { land: '暫停' };
  assert.equal(registry.leave(root, SID, some), true);
  const data = read(root);
  assert.equal(data.leavingAt, first, 'the band and the phone keep counting from the first leaving');
  assert.deepEqual(data.preanswer.answers, some);
  assert.deepEqual(data.preanswer.stops, ['push', 'delete', 'merge', 'launch']);
  assert.ok(data.preanswer.at > first, 'the pre-answers are stamped now');
});

test('a leavingAt that is not a finite number is replaced', () => {
  const root = project({ leavingAt: 'soon' });
  assert.equal(registry.leave(root, SID, ALL), true);
  assert.ok(Number.isFinite(read(root).leavingAt));
});

test('after clearAway the next leave is a new leaving with a new leavingAt', () => {
  const old = Date.now() - 60 * 60e3;
  const root = project({ leavingAt: old });
  assert.equal(registry.clearAway(root, SID), true);
  assert.equal(registry.leave(root, SID, ALL), true);
  assert.ok(read(root).leavingAt > old);
});

test('leave on a stood-down entry writes nothing', () => {
  const root = project({ active: false });
  registry.leave(root, SID, ALL);
  assert.equal(read(root).leavingAt, undefined);
  assert.equal(read(root).preanswer, undefined);
});

test('setStopped appends kind, the whole command, why, cwd, head and when', () => {
  const root = project();
  const long = 'git push origin ' + 'x'.repeat(200);
  assert.equal(registry.setStopped(root, SID, 'push', long, { why: 'push the branch', cwd: 'F:/p', head: 'abc1234', queued: true }), true);
  const [s] = registry.stoppedOf(read(root));
  assert.equal(s.kind, 'push');
  assert.equal(s.command, long);
  assert.equal(s.why, 'push the branch');
  assert.equal(s.cwd, 'F:/p');
  assert.equal(s.head, 'abc1234');
  assert.equal(s.queued, true);
  assert.ok(Number.isFinite(s.at));
});

test('the same command from the same place is one entry, the newest; the list keeps the last STOPPED_LIST_MAX', () => {
  const root = project();
  registry.setStopped(root, SID, 'push', 'git push', { cwd: 'F:/p' });
  registry.setStopped(root, SID, 'delete', 'rm a', { cwd: 'F:/p' });
  registry.setStopped(root, SID, 'push', 'git push', { cwd: 'F:/p' });
  assert.deepEqual(registry.stoppedOf(read(root)).map((e) => e.command), ['rm a', 'git push']);
  for (let i = 0; i < registry.STOPPED_LIST_MAX + 5; i++) registry.setStopped(root, SID, 'delete', 'rm f' + i);
  const list = registry.stoppedOf(read(root));
  assert.equal(list.length, registry.STOPPED_LIST_MAX);
  assert.equal(list[list.length - 1].command, 'rm f' + (registry.STOPPED_LIST_MAX + 4));
});

test('an older record holding one object reads as one entry; stoppedLine cuts and counts', () => {
  assert.deepEqual(registry.stoppedOf({ stopped: { kind: 'merge', command: 'git merge', at: 3 } }).map((e) => e.kind), ['merge']);
  assert.deepEqual(registry.stoppedOf({}), []);
  assert.deepEqual(registry.stoppedOf({ stopped: [{ kind: 1 }] }), []);
  assert.equal(registry.stoppedLine('git push', 1), 'git push');
  assert.equal(registry.stoppedLine('git push', 3), 'git push (+2)');
  assert.equal(registry.stoppedLine('x'.repeat(300), 1).length, registry.STOPPED_MAX);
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
