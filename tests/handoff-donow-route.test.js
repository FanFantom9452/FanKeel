'use strict';
// 2026-11-25 todo-patrol (pane-35): a patrol's do-now line is read on any patrol route — survey first, plan and
// build on it — not only survey,plan,build,verify,land. That task's own route carried design, and its survey's
// do-now line was never linted. Off the exact route only the do-now lint runs: no line per open entry is owed there.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const todo = require('../lib/todo.js');
const PLAIN = require('./plain-fixture.js');
const { readGate, isPatrol, isPatrolRoute, patrolEntries, reportProblem } = require('../lib/handoff.js');

const TICKS = '`'.repeat(3);
const PATROL = ['survey', 'plan', 'build', 'verify', 'land'];
const DESIGNED = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const GATE = { plain: PLAIN, questions: [{ header: 'Survey→Plan', question: 'Survey -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [
    { label: 'Go to Plan (Recommended)', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: 'pause', description: 'c' }] }], next: 'plan' };

function store() {
    const dir = tmp('fankeel-donow-route-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    todo.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready' });
    todo.add(dir, { label: 'a', title: 'two', description: 'second', state: 'ready' });
    return { dir, ids: todo.load(dir).all.map((e) => e.id) };
}

// A report whose one entry line catches `id` as do now, `head` above its first heading.
function report(dir, head, id) {
    const f = path.join(dir, 'survey.md');
    fs.writeFileSync(f, head + '## Ready\n- ' + id + ' one — 查了 x：do now\n\n' + TICKS + 'json gate\n' + JSON.stringify(GATE) + '\n' + TICKS + '\n');
    return f;
}

test('a patrol route starts at survey and carries plan and build; isPatrol stays the exact route', () => {
    assert.equal(isPatrolRoute(PATROL), true);
    assert.equal(isPatrolRoute(DESIGNED), true);
    assert.equal(isPatrolRoute(['survey', 'design', 'build', 'verify', 'land']), false);
    assert.equal(isPatrolRoute(['survey', 'plan', 'verify', 'land']), false);
    assert.equal(isPatrolRoute(['design', 'survey', 'plan', 'build']), false);
    assert.equal(isPatrolRoute(null), false);
    assert.equal(isPatrol({ stage: 'survey', route: DESIGNED }), false);
});

test('patrolEntries answers at survey on the design route too, marked doNowOnly; on the exact route it is not', () => {
    const { dir, ids } = store();
    const wide = patrolEntries(dir, { stage: 'survey', route: DESIGNED });
    assert.ok(Array.isArray(wide), 'a survey on survey,design,plan,build,verify,land is read for its do-now line');
    assert.deepEqual(wide.map((e) => e.id), ids);
    assert.equal(wide.doNowOnly, true);
    assert.deepEqual(Object.keys(wide), ids.map((_, i) => String(i)), 'the mark is not enumerable');
    const exact = patrolEntries(dir, { stage: 'survey', route: PATROL });
    assert.deepEqual(exact.map((e) => e.id), ids);
    assert.equal(exact.doNowOnly, undefined);
    assert.equal(patrolEntries(dir, { stage: 'design', route: DESIGNED }), null);
    assert.equal(patrolEntries(dir, { stage: 'survey', route: ['survey', 'design', 'build', 'verify', 'land'] }), null);
});

test('on the design route readGate lints the do-now line and nothing more; a title alone does not name an entry', () => {
    const { dir, ids } = store();
    const entries = patrolEntries(dir, { stage: 'survey', route: DESIGNED });
    const bad = readGate(report(dir, '結論。\n\n', ids[0]), 'plan', DESIGNED, { patrol: entries });
    assert.equal(bad && bad.invalid, 'report', JSON.stringify(bad));
    assert.match(bad.detail, new RegExp(ids[0]));
    const titled = readGate(report(dir, '結論。\n- do now：one\n\n', ids[0]), 'plan', DESIGNED, { patrol: entries });
    assert.equal(titled && titled.invalid, 'report', JSON.stringify(titled));
    assert.match(titled.detail, /named by title only/);
    const good = readGate(report(dir, '結論。\n- do now：' + ids[0] + ' 短標題\n\n', ids[0]), 'plan', DESIGNED, { patrol: entries });
    assert.equal(good.invalid, undefined, JSON.stringify(good));
    const full = readGate(report(dir, '結論。\n- do now：' + ids[0] + ' 短標題\n\n', ids[0]), 'plan', PATROL,
        { patrol: patrolEntries(dir, { stage: 'survey', route: PATROL }) });
    assert.equal(full.invalid, 'report', 'the exact route still owes a line to ' + ids[1]);
    assert.match(full.detail, new RegExp(ids[1]));
});

test('a missing report is left to the report check off the exact route', () => {
    const { dir } = store();
    const missing = path.join(dir, 'nowhere.md');
    assert.equal(reportProblem(missing, patrolEntries(dir, { stage: 'survey', route: DESIGNED })), null);
    assert.equal(reportProblem(missing, patrolEntries(dir, { stage: 'survey', route: PATROL })).at, 'file');
});
