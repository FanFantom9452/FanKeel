'use strict';
// lib/handoff.js: `parked` in awaitState / awaitHandoff, and markFiles.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { awaitState, awaitHandoff, markFiles, handoffPath, commitPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const T = Date.parse('2026-11-07T00:00:00.000Z');

function activityFile(dir) {
    const file = path.join(dir, 'agent.jsonl');
    fs.writeFileSync(file, '{}\n');
    fs.utimesSync(file, T / 1000, T / 1000);
    return file;
}

test('awaitState says parked once the shells\' last sign and every activity file are parkMs old', () => {
    const dir = tmp('fankeel-handoff-parked-');
    const base = { handoff: path.join(dir, 'h.md'), commit: [], since: 0, activity: [activityFile(dir)], idleMs: 999000, started: T - 10000,
        parked: () => ({ last: T, shells: ['fast suite'] }), parkMs: 300000 };
    assert.equal(awaitState({ ...base, now: T + 400000 }), 'parked');
    assert.equal(awaitState({ ...base, now: T + 100000 }), null, 'not yet parkMs old');
    assert.equal(awaitState({ ...base, now: T + 400000, parked: () => null }), null, 'a brain that is not parked is judged as before');
    assert.equal(awaitState({ ...base, now: T + 400000, parked: undefined }), null);
});

test('a handoff written after since still wins over parked', () => {
    const dir = tmp('fankeel-handoff-parked-');
    const handoff = path.join(dir, 'h.md');
    fs.writeFileSync(handoff, 'report');
    fs.utimesSync(handoff, (T + 1000) / 1000, (T + 1000) / 1000);
    const state = awaitState({ handoff, commit: [], since: T, activity: [activityFile(dir)], idleMs: 999000, started: T - 10000, now: T + 400000, parkMs: 300000,
        parked: () => ({ last: T, shells: ['x'] }), handedBack: true });
    assert.equal(state, 'handoff');
});

test('awaitHandoff resolves parked on its first look and does not need the idle timer', async () => {
    const dir = tmp('fankeel-handoff-parked-');
    const state = await awaitHandoff({ handoff: path.join(dir, 'h.md'), commit: [], since: 0, activity: () => [activityFile(dir)], idleMs: 999000, timeoutMs: 20000,
        parked: () => ({ last: Date.now() - 5000, shells: ['x'] }), parkMs: 1000 });
    assert.equal(state, 'parked');
});

test('awaitHandoff wakes for parkMs when that falls due before the idle mark', async () => {
    const dir = tmp('fankeel-handoff-parked-');
    const file = path.join(dir, 'agent.jsonl');
    fs.writeFileSync(file, '{}\n');
    const last = Date.now();
    const state = await awaitHandoff({ handoff: path.join(dir, 'h.md'), commit: [], since: 0, activity: () => [file], idleMs: 999000, timeoutMs: 20000,
        parked: () => ({ last, shells: ['x'] }), parkMs: 400 });
    assert.equal(state, 'parked');
});

test('markFiles reads lap, kind and group off the mark, and names the handoff and commit files', () => {
    const root = tmp('fankeel-mark-files-');
    const data = { stage: 'build', started: '2026-11-04T04:21:57.000Z' };
    const close = markFiles(root, data, { kind: 'close', group: 6, lap: 2 }, null, null);
    assert.equal(close.kind, 'close');
    assert.equal(close.group, undefined, 'a close mark watches the plain handoff whatever number it carries');
    assert.equal(close.lap, 2);
    assert.equal(close.handoff, handoffPath(root, data, 'build', 2, undefined));
    assert.deepEqual(close.commit, [commitPath(root, data, 'build', 2, undefined)].filter(Boolean));
    const group = markFiles(root, data, { kind: 'group', group: 3 }, null, null);
    assert.equal(group.group, 3);
    assert.equal(group.handoff, handoffPath(root, data, 'build', undefined, 3));
    const survey = markFiles(root, { stage: 'survey', started: data.started }, { group: 3 }, null, null);
    assert.equal(survey.group, undefined, 'only build names a group handoff');
});

test('markFiles adds the plan-stem ledger commit file on build', () => {
    const root = tmp('fankeel-mark-files-');
    const data = { stage: 'build', started: '2026-11-04T04:21:57.000Z' };
    const got = markFiles(root, data, { kind: 'close' }, null, '/x/docs/plans/2026-11-04-demo.md');
    assert.ok(got.commit.some((f) => f.endsWith('/.fankeel/build/2026-11-04-demo/build-commit.md')), got.commit.join(','));
});
