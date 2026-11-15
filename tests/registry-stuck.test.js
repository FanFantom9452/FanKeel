'use strict';

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §2, §5: the handover's
// approved deletions travel as preanswer.deletes, and a task that has nothing
// left it can do leaves a stuck entry, marked seen once the user is back.

const test = require('node:test');
const assert = require('node:assert/strict');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000b1';

function fresh(extra) {
    const root = tmp('fankeel-registry-stuck-');
    registry.writeSession(root, SID, Object.assign({
        task: 'stuck test', route: ['plan', 'build', 'verify', 'land'], stage: 'build', active: true,
        started: '2026-11-16T00:00:00.000Z', updated: new Date().toISOString(),
    }, extra));
    return root;
}
const read = (root) => registry.readSession(root, SID);
const iso = (s) => typeof s === 'string' && new Date(Date.parse(s)).toISOString() === s;

test('handover stores a copy of deletes; anything not an array is []', () => {
    const root = fresh();
    const list = ['src/old.js', 'docs/gone.md'];
    assert.equal(registry.handover(root, SID, { build: 'Recommended' }, [], list), true);
    list.push('src/late.js');
    const d = read(root);
    assert.ok(registry.handedOver(d));
    assert.deepEqual(d.preanswer.deletes, ['src/old.js', 'docs/gone.md']);
    registry.handover(root, SID, { build: 'Recommended' }, [], 'src/old.js');
    assert.deepEqual(read(root).preanswer.deletes, []);
    registry.handover(root, SID, { build: 'Recommended' }, []);
    assert.deepEqual(read(root).preanswer.deletes, []);
});

test('leave writes deletes: [] whatever it was before', () => {
    const root = fresh();
    registry.handover(root, SID, { build: 'Recommended' }, [], ['src/old.js']);
    registry.leave(root, SID, { build: 'Recommended' }, []);
    assert.deepEqual(read(root).preanswer.deletes, []);
});

test('addStuck appends newest last as { at, why, run, by }', () => {
    const root = fresh();
    assert.equal(registry.addStuck(root, SID, { why: 'rm src/old.js 被擋', run: 'rm src/old.js', by: 'model' }), true);
    assert.equal(registry.addStuck(root, SID, { why: '交棒中推了 3 次沒有進展', by: 'stop' }), true);
    const s = read(root).stuck;
    assert.equal(s.length, 2);
    assert.deepEqual(Object.keys(s[0]).sort(), ['at', 'by', 'run', 'why']);
    assert.ok(iso(s[0].at));
    assert.equal(s[0].why, 'rm src/old.js 被擋');
    assert.equal(s[0].run, 'rm src/old.js');
    assert.equal(s[0].by, 'model');
    assert.equal(s[1].run, null);
    assert.equal(s[1].by, 'stop');
});

test('addStuck refuses a stood-down task, an empty why and an unknown by', () => {
    const down = fresh({ active: false });
    assert.equal(registry.addStuck(down, SID, { why: 'x', by: 'model' }), false);
    assert.equal(read(down).stuck, undefined);
    const root = fresh();
    assert.equal(registry.addStuck(root, SID, { why: '   ', by: 'model' }), false);
    assert.equal(registry.addStuck(root, SID, { why: 'x', by: 'user' }), false);
    assert.equal(registry.addStuck(root, SID, null), false);
    assert.equal(read(root).stuck, undefined);
});

test('every by the interface names is taken', () => {
    const root = fresh();
    for (const by of ['model', 'gate', 'stop', 'StopFailure']) assert.equal(registry.addStuck(root, SID, { why: by, by }), true);
    assert.deepEqual(read(root).stuck.map((e) => e.by), ['model', 'gate', 'stop', 'StopFailure']);
});

test('unseenStuck lists the entries with no seen, in order; no field is []', () => {
    assert.deepEqual(registry.unseenStuck({}), []);
    assert.deepEqual(registry.unseenStuck(null), []);
    const data = { stuck: [
        { at: '2026-11-16T01:00:00.000Z', why: 'a', run: null, by: 'model', seen: '2026-11-16T02:00:00.000Z' },
        { at: '2026-11-16T03:00:00.000Z', why: 'b', run: 'git push', by: 'gate' },
        { at: '2026-11-16T04:00:00.000Z', why: 'c', run: null, by: 'StopFailure' },
    ] };
    assert.deepEqual(registry.unseenStuck(data), [
        { at: '2026-11-16T03:00:00.000Z', why: 'b', run: 'git push', by: 'gate' },
        { at: '2026-11-16T04:00:00.000Z', why: 'c', run: null, by: 'StopFailure' },
    ]);
    assert.equal(registry.stuckOf(data).length, 3);
});

test('markStuckSeen marks each unseen entry once and returns how many', () => {
    const root = fresh();
    registry.addStuck(root, SID, { why: 'one', by: 'model' });
    registry.addStuck(root, SID, { why: 'two', by: 'stop' });
    assert.equal(registry.markStuckSeen(root, SID), 2);
    const first = read(root).stuck;
    assert.ok(first.every((e) => iso(e.seen)));
    assert.deepEqual(registry.unseenStuck(read(root)), []);
    assert.equal(registry.markStuckSeen(root, SID), 0);
    registry.addStuck(root, SID, { why: 'three', by: 'model' });
    assert.deepEqual(registry.unseenStuck(read(root)).map((e) => e.why), ['three']);
    assert.equal(registry.markStuckSeen(root, SID), 1);
    const after = read(root).stuck;
    assert.equal(after[0].seen, first[0].seen);
    assert.equal(after[1].seen, first[1].seen);
});

test('markStuckSeen on a record with no stuck is 0', () => {
    assert.equal(registry.markStuckSeen(fresh(), SID), 0);
});

test('clearAway keeps the stuck list: land lists the seen ones too', () => {
    const root = fresh();
    registry.leave(root, SID, { build: 'Recommended' }, []);
    registry.addStuck(root, SID, { why: 'kept', by: 'model' });
    registry.clearAway(root, SID);
    const d = read(root);
    assert.equal(d.leavingAt, undefined);
    assert.deepEqual(d.stuck.map((e) => e.why), ['kept']);
});

test('the list keeps the newest 50', () => {
    const root = fresh();
    for (let i = 1; i <= 51; i++) registry.addStuck(root, SID, { why: 'w' + i, by: 'stop' });
    const s = read(root).stuck;
    assert.equal(s.length, 50);
    assert.equal(s[0].why, 'w2');
    assert.equal(s[49].why, 'w51');
});
