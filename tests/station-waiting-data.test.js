'use strict';
// station-102 (docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §D):
// the overview's rows carry who waits on whom — `waiting` on the waiter,
// `waitedBy` on the one waited on — read through registry.waitersOn, and
// both are gone once the waiter's waitingFor is cleared.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const station = require('../lib/station.js');
const mobile = require('../lib/mobile.js');
const tmp = require('./tmp.js');

const HOLDER = 'aaaaaaaa-0000-4000-8000-000000000001';
const WAITER = 'bbbbbbbb-0000-4000-8000-000000000002';
const OTHER = 'cccccccc-0000-4000-8000-000000000003';
const ELSEWHERE = 'dddddddd-0000-4000-8000-000000000004';
// A pid no operating system hands out: signalling it is ESRCH.
const GONE_PID = 2147483646;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const SINCE = ago(30e3);
const HOLDER_TASK = '參照 Lauren Tan〈All Code Is Slop〉演講';
const WHY = '修 suite 紅燈 tests/x.test.js';

function seed(root, id, over) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    const data = Object.assign({ task: 'task ' + id.slice(0, 8), claims: [], stage: 'land', active: true, started: ago(2 * 3600e3), updated: ago(60e3) }, over);
    fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(data, null, 2) + '\n');
}
const waitingFor = (over) => ({ waitingFor: Object.assign({ session: HOLDER, why: WHY, since: SINCE, pid: process.pid }, over) });
const opts = (root) => ({ configDir: tmp('fankeel-waiting-cfg-'), roots: [root], details: false, desktopRoots: [] });
function rows(root) {
    const reg = station.gather(opts(root)).registries.find((r) => !r.gone);
    return Object.fromEntries(reg.sessions.map((s) => [s.sessionId, s]));
}
function three() {
    const root = tmp('fankeel-waiting-');
    seed(root, HOLDER, { task: HOLDER_TASK });
    seed(root, WAITER, waitingFor());
    seed(root, OTHER, {});
    return root;
}

test('the waiter row carries waiting, the row waited on carries waitedBy', () => {
    const got = rows(three());
    assert.deepEqual(got[WAITER].waiting, { session: HOLDER, task: HOLDER_TASK, why: WHY, since: SINCE });
    assert.equal(got[WAITER].waitedBy, 0);
    assert.equal(got[HOLDER].waiting, null);
    assert.equal(got[HOLDER].waitedBy, 1);
    assert.equal(got[OTHER].waiting, null);
    assert.equal(got[OTHER].waitedBy, 0);
});

test('once waitingFor is cleared both marks are gone', () => {
    const root = three();
    assert.equal(rows(root)[HOLDER].waitedBy, 1);
    seed(root, WAITER, {});
    const got = rows(root);
    assert.equal(got[WAITER].waiting, null);
    assert.equal(got[HOLDER].waitedBy, 0);
});

test('a wait whose wait.js has gone draws no mark on either row', () => {
    const root = tmp('fankeel-waiting-');
    seed(root, HOLDER, { task: HOLDER_TASK });
    seed(root, WAITER, waitingFor({ pid: GONE_PID }));
    const got = rows(root);
    assert.equal(got[WAITER].waiting, null);
    assert.equal(got[HOLDER].waitedBy, 0);
});

test('a wait on a session this registry does not list keeps an empty task', () => {
    const root = tmp('fankeel-waiting-');
    seed(root, WAITER, waitingFor({ session: ELSEWHERE, why: '' }));
    assert.deepEqual(rows(root)[WAITER].waiting, { session: ELSEWHERE, task: '', why: '', since: SINCE });
});

test('a waitingFor whose pid is no number does not stop the page', () => {
    const root = tmp('fankeel-waiting-');
    seed(root, HOLDER, {});
    seed(root, WAITER, waitingFor({ pid: { not: 'a number' } }));
    const got = rows(root);
    assert.equal(got[HOLDER].waitedBy, 0);
    assert.equal(got[WAITER].waiting, null);
});

test('lib/mobile.js hands waiting and waitedBy from the gather row to the phone task row', () => {
    const w = { session: HOLDER, task: HOLDER_TASK, why: WHY, since: SINCE };
    const model = { registries: [{ root: '/w', sessions: [
        { sessionId: HOLDER, state: 'live', task: HOLDER_TASK, stage: 'land', waiting: null, waitedBy: 1 },
        { sessionId: WAITER, state: 'live', task: '鄰座等待', stage: 'design', waiting: w, waitedBy: 0 },
        // A row from before station-102 carries neither field.
        { sessionId: OTHER, state: 'live', task: 'old', stage: 'build' },
    ] }] };
    const by = Object.fromEntries(mobile.mobileModel(model, Date.now(), 'h').tasks.map((r) => [r.id, r]));
    assert.deepEqual(by[WAITER].waiting, w);
    assert.equal(by[WAITER].waitedBy, 0);
    assert.equal(by[HOLDER].waiting, null);
    assert.equal(by[HOLDER].waitedBy, 1);
    assert.equal(by[OTHER].waiting, null);
    assert.equal(by[OTHER].waitedBy, 0);
});

test('serialize hands waiting and waitedBy to the page', () => {
    const root = three();
    const text = station.serialize(station.gather(opts(root)), {});
    const S = JSON.parse(text.slice('window.STATION = '.length, text.lastIndexOf(';')));
    const by = Object.fromEntries(S.sessions.map((s) => [s.id, s]));
    assert.deepEqual(by[WAITER].waiting, { session: HOLDER, task: HOLDER_TASK, why: WHY, since: SINCE });
    assert.equal(by[HOLDER].waitedBy, 1);
    assert.equal(by[HOLDER].waiting, null);
    assert.equal(by[OTHER].waitedBy, 0);
});
