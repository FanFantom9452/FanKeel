'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1: one line per
// intercepted tool call, one file per UTC day, never changing the decision.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const project = () => { const root = tmp('fankeel-intercepts-'); fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true }); return root; };
const row = (over) => Object.assign({ at: '2026-11-11T03:00:00.000Z', session: SID, task: 'task-20261111T131810', agent: '', stage: 'build', hook: 'guard', rule: 'delete', decision: 'ask', digest: 'rm -rf src', mode: 'preanswer' }, over);

test('record appends one line to the UTC day file and read gives it back', () => {
    const root = project();
    assert.equal(lib.record(root, row()), true);
    assert.equal(lib.record(root, row({ at: '2026-11-11T23:59:59.000Z' })), true);
    const file = path.join(lib.dirFor(root), '2026-11-11.jsonl');
    assert.equal(fs.readFileSync(file, 'utf8').trim().split('\n').length, 2);
    assert.equal(lib.read(root, '2026-11-11').length, 2);
    assert.equal(typeof lib.read(root, '2026-11-11')[0].at, 'string');
});

test('no .fankeel: false and nothing created; an unwritable directory: false, no throw', () => {
    const bare = tmp('fankeel-intercepts-bare-');
    assert.equal(lib.record(bare, row()), false);
    assert.equal(fs.existsSync(path.join(bare, '.fankeel')), false);
    const root = project();
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'intercepts'), 'a file, not a directory');
    assert.equal(lib.record(root, row()), false);
});

test('a torn line is skipped', () => {
    const root = project();
    lib.record(root, row());
    fs.appendFileSync(path.join(lib.dirFor(root), '2026-11-11.jsonl'), '{"at":"2026-11-11T0\n');
    assert.equal(lib.read(root, '2026-11-11').length, 1);
});

test('summary groups by hook and rule, filters by session and task, newest ten first', () => {
    const root = project();
    for (let i = 0; i < 12; i++) lib.record(root, row({ at: '2026-11-11T03:00:' + String(i).padStart(2, '0') + '.000Z' }));
    lib.record(root, row({ rule: 'push', decision: 'queued' }));
    lib.record(root, row({ session: 'bbbbbbbb-0000-4000-8000-000000000002', task: '' }));
    const all = lib.summary(root, { since: '2026-11-11' });
    assert.equal(all.total, 14);
    const mine = lib.summary(root, { since: '2026-11-11', session: SID });
    assert.equal(mine.total, 13);
    assert.deepEqual(mine.byRule[0], { hook: 'guard', rule: 'delete', n: 12, decisions: { ask: 12 } });
    assert.equal(mine.byRule[1].decisions.queued, 1);
    assert.equal(mine.recent.length, 10);
    assert.ok(Date.parse(mine.recent[0].at) >= Date.parse(mine.recent[9].at));
    // task '' is the rows with no task, not "no filter": only the second session's row.
    assert.equal(lib.summary(root, { since: '2026-11-11', task: '' }).total, 1);
    assert.equal(lib.summary(root, { since: '2026-11-11', task: 'task-20261111T131810' }).total, 13);
});

test('until bounds the last day file; both ends are inclusive and either may be left out', () => {
    const root = project();
    lib.record(root, row({ at: '2026-11-10T23:59:59.000Z' }));
    lib.record(root, row({ at: '2026-11-11T00:00:00.000Z' }));
    lib.record(root, row({ at: '2026-11-12T00:00:00.000Z' }));
    assert.equal(lib.summary(root, { since: '2026-11-10', until: '2026-11-11' }).total, 2);
    assert.equal(lib.summary(root, { since: '2026-11-11', until: '2026-11-11' }).total, 1);
    assert.equal(lib.summary(root, { until: '2026-11-10' }).total, 1);
    assert.equal(lib.summary(root, {}).total, 3);
});

test('summary with no log is empty; an unreadable directory carries error', () => {
    assert.deepEqual(lib.summary(project(), { since: '2026-11-11' }), { total: 0, byRule: [], recent: [] });
    const root = project();
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'intercepts'), 'not a directory');
    const out = lib.summary(root, { since: '2026-11-11' });
    assert.equal(out.total, 0);
    assert.equal(typeof out.error, 'string');
});

test('rowOf: task from started, mode from the record, digest one line of 200', () => {
    const payload = { session_id: SID, agent_type: 'fankeel-reader', tool_input: { command: 'rm -rf src\n' + 'x'.repeat(300) } };
    const data = { started: '2026-09-19T09:30:12.345Z', stage: 'build', active: true, preanswer: { answers: { build: 'Recommended' } } };
    const r = lib.rowOf({ at: '2026-11-11T03:00:00.000Z', payload, data, hook: 'guard', rule: 'delete', decision: 'ask' });
    assert.equal(r.task, 'task-20260919T093012');
    assert.equal(r.mode, 'preanswer');
    assert.equal(r.agent, 'fankeel-reader');
    assert.equal(r.digest.includes('\n'), false);
    assert.equal(r.digest.length, 200);
    assert.equal(lib.rowOf({ at: r.at, payload, data: null, hook: 'guard', decision: 'deny' }).task, '');
    assert.equal(lib.rowOf({ at: r.at, payload, data: null, hook: 'guard', decision: 'deny' }).rule, 'other');
    assert.equal(lib.rowOf({ at: r.at, payload, data: Object.assign({}, data, { handoverAt: '2026-11-11T02:00:00.000Z' }), hook: 'guard', decision: 'ask' }).mode, 'handover');
    assert.equal(lib.rowOf({ at: r.at, payload, data: Object.assign({}, data, { leavingAt: 1 }), hook: 'guard', decision: 'ask' }).mode, 'away');
    assert.equal(lib.rowOf({ at: r.at, payload, data: { started: data.started }, hook: 'guard', decision: 'ask' }).mode, 'present');
    const q = { session_id: SID, tool_input: { questions: [{ question: '進 build？' }] } };
    assert.equal(lib.rowOf({ at: r.at, payload: q, data: null, hook: 'gate', rule: 'x', decision: 'answered' }).digest, '進 build？');
});

test('ruleOf names the refusal from its words', () => {
    assert.equal(lib.ruleOf('fankeel: this is a subagent call (agent_id is set) with the read-only agent_type x'), 'read-only-agent');
    assert.equal(lib.ruleOf('fankeel: build is a controlled stage — this command writes'), 'controlled-stage');
    assert.equal(lib.ruleOf('fankeel: the user has not seen this gate\'s plain explanation.'), 'plain-unprinted');
    assert.equal(lib.ruleOf('fankeel: already awaiting a1 — another await'), 'one-await');
    assert.equal(lib.ruleOf('something new'), 'other');
});
