'use strict';

// docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md §3: the sessions
// waiting on this one, read off the `waitingFor` each waiter wrote on its own entry.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const tmp = require('./tmp.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const WAITER = 'bbbbbbbb-0000-4000-8000-000000000002';
const KILLED = 'cccccccc-0000-4000-8000-000000000003';
const ELSEWHERE = 'dddddddd-0000-4000-8000-000000000004';
const DOWN = 'eeeeeeee-0000-4000-8000-000000000005';
const GHOST = 'ffffffff-0000-4000-8000-000000000006';
// A pid no operating system hands out: signalling it is ESRCH.
const GONE_PID = 2147483646;

const ago = (ms) => new Date(Date.now() - ms).toISOString();

function seed(root, sessionId, over) {
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const data = Object.assign({
    task: 'fix the red',
    claims: [],
    stage: 'land',
    active: true,
    started: ago(2 * 3600e3),
    updated: ago(60e3),
  }, over);
  fs.writeFileSync(path.join(dir, sessionId + '.json'), JSON.stringify(data, null, 2) + '\n');
}

const waiting = (session, over) => ({
  waitingFor: Object.assign({ session, why: 'red on main', since: ago(30e3), pid: process.pid }, over),
});

// An empty config dir: liveness cannot be measured, so every entry counts as
// live and only presumedGone (13 h silent) and a dead wait pid drop one.
test('waitersOn lists the active, live entries waiting on this session, and only those', () => {
  const root = tmp('fankeel-waiters-');
  seed(root, MINE, {});
  seed(root, WAITER, waiting(MINE));
  seed(root, KILLED, waiting(MINE, { pid: GONE_PID }));
  seed(root, ELSEWHERE, waiting(DOWN));
  seed(root, DOWN, Object.assign({ active: false }, waiting(MINE)));
  seed(root, GHOST, Object.assign({ updated: ago(13 * 3600e3) }, waiting(MINE)));
  const state = live.readLive(tmp('fankeel-waiters-cfg-'), MINE);
  const got = registry.waitersOn(root, MINE, state, Date.now());
  assert.deepEqual(got.map((w) => w.sessionId), [WAITER]);
  assert.equal(got[0].why, 'red on main');
  assert.equal(got[0].task, 'fix the red');
  assert.equal(registry.waitersLine(got), '有 1 個 session 在等你：bbbbbbbb red on main');
});

test('nobody waiting is an empty list', () => {
  const root = tmp('fankeel-waiters-');
  seed(root, MINE, {});
  seed(root, WAITER, {});
  const state = live.readLive(tmp('fankeel-waiters-cfg-'), MINE);
  assert.deepEqual(registry.waitersOn(root, MINE, state), []);
});
