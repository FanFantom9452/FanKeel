'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §1: `later:` notes live in
// their own field, and the queued list after the handover is not cut at
// STOPPED_LIST_MAX — the 收工清單 lists every one.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const { landList, writeLandList, landLines } = require('../lib/queued.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000a1';

function fresh(extra) {
    const root = tmp('fankeel-registry-later-');
    registry.writeSession(root, SID, Object.assign({
        task: 'later test', route: ['plan', 'build', 'verify', 'land'], stage: 'verify', active: true,
        started: '2026-11-12T00:00:00.000Z', updated: new Date().toISOString(),
    }, extra));
    return root;
}
const read = (root) => registry.readSession(root, SID);

test('21 queued after the handover: all kept, and the 收工清單 lists all 21', () => {
    const root = fresh({ handoverAt: '2026-11-12T01:00:00.000Z' });
    for (let i = 1; i <= 21; i++) registry.setStopped(root, SID, 'push', 'git push origin b' + i, { queued: true, cwd: '/w' });
    const data = read(root);
    assert.equal(registry.stoppedOf(data).length, 21);
    const file = path.join(root, 'queued.sh');
    const list = writeLandList(file, data, () => null);
    assert.equal(list.queued.length, 21);
    const lines = landLines(file, list);
    assert.match(lines, /21 條排隊/);
    assert.match(lines, /\n {2}1\. push · git push origin b1\n/);
    assert.match(lines, /\n {2}21\. push · git push origin b21$/);
    assert.match(fs.readFileSync(file, 'utf8'), /21 command\(s\) queued/);
});

test('asked entries stay capped at STOPPED_LIST_MAX while queued ones are all kept', () => {
    const root = fresh();
    for (let i = 0; i < 3; i++) registry.setStopped(root, SID, 'push', 'git push q' + i, { queued: true });
    for (let i = 0; i < registry.STOPPED_LIST_MAX + 5; i++) registry.setStopped(root, SID, 'delete', 'rm f' + i);
    const list = registry.stoppedOf(read(root));
    assert.equal(list.filter((e) => e.queued === true).length, 3);
    const asked = list.filter((e) => e.queued !== true);
    assert.equal(asked.length, registry.STOPPED_LIST_MAX);
    assert.equal(asked[0].command, 'rm f5');
    assert.equal(list[list.length - 1].command, 'rm f' + (registry.STOPPED_LIST_MAX + 4));
});

test('later notes, then 5 more notes after verify: notes keep their five, later keeps every one', () => {
    const root = fresh();
    assert.equal(registry.addNote(root, SID, 'later: Task 3 — 在手機上按一次'), true);
    assert.equal(registry.addNote(root, SID, 'later: Task 5 — 在 Chrome 標一個 node'), true);
    for (let i = 1; i <= 5; i++) registry.addNote(root, SID, 'verify note ' + i);
    const data = read(root);
    assert.deepEqual(registry.notesOf(data), ['verify note 1', 'verify note 2', 'verify note 3', 'verify note 4', 'verify note 5']);
    const want = ['Task 3 — 在手機上按一次', 'Task 5 — 在 Chrome 標一個 node'];
    assert.deepEqual(registry.laterOf(data), want);
    assert.deepEqual(landList(data).later, want);
});

test('a later entry is cut at MAX_LATER_LEN with …, a repeat is dropped, and a legacy later: note still reaches the 收工清單', () => {
    const root = fresh({ notes: ['later: Task 9 — 舊格式'] });
    assert.equal(registry.addNote(root, SID, 'later: ' + 'x'.repeat(600)), true);
    assert.equal(registry.addNote(root, SID, 'later: ' + 'x'.repeat(600)), false);
    const data = read(root);
    assert.equal(registry.MAX_LATER_LEN, 500);
    assert.equal(registry.laterOf(data)[0].length, registry.MAX_LATER_LEN);
    assert.deepEqual(landList(data).later, ['Task 9 — 舊格式', 'x'.repeat(499) + '…']);
});
