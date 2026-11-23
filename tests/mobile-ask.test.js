'use strict';
// mobile-station design §3: /station/mobile.json rows carry the ask they wait at, so the /m
// inbox answers on the row without station-data.js; phone.json's gate carries the report text.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const mobile = require('../lib/mobile.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const NOW = Date.parse('2026-11-23T10:00:00.000Z');
const SID = 'bbbbbbbb-1111-4111-8111-0000000000c1';
const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const Q = [{ question: '核准這份 design？', header: 'Design', multiSelect: false, options: [{ label: '核准，進 plan (Recommended)', description: '照這份做' }, { label: '改 mockup', description: '回去改畫面' }] }];
const row = (o) => Object.assign({ sessionId: SID, task: 't', project: '', stage: 'design', route: ['survey', 'design'], state: 'live', updated: NOW - 60e3, ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null }, o);
const model = (root, sessions) => ({ registries: [{ root, profiles: {}, sessions }] });
const held = (o) => row(Object.assign({ pending: { questions: Q, at: NOW - 1e3, until: NOW + 60e3 }, gateAt: NOW - 1e3 }, o));
// readGate (lib/handoff.js) refuses a block with no `next` pause line or an option with no description.
const GATE = { questions: Q, next: '先停在 design', plain: { done: '畫好了手機版的設計', decide: '要不要照這份進 plan' } };
const REPORT = '# design\n\nAn approach.\n\nspec: `docs/design.md`\n\n```json gate\n' + JSON.stringify(GATE) + '\n```\n';

// A registry holding SID at design, its design.md written where gatereport.read looks.
function fixture() {
    const r = tmp('fankeel-mobile-ask-');
    registry.ensureLayout(r);
    registry.writeSession(r, SID, { task: 't', stage: 'design', route: ['survey', 'design'], active: true, started: STARTED, moves: [['design', 1]] });
    fs.mkdirSync(path.join(r, TASK), { recursive: true });
    fs.writeFileSync(path.join(r, TASK, 'design.md'), REPORT);
    return r;
}

test('a running row held at an ask carries its questions; one with no report reads no plain', () => {
    const m = mobile.mobileModel(model('/ws/none', [held(), row({ sessionId: 'free' })]), NOW, 'ymlab-pc');
    const by = Object.fromEntries(m.tasks.map((x) => [x.id, x]));
    assert.equal(by[SID].gate, true);
    assert.deepEqual(by[SID].ask, { questions: Q, plain: [] });
    assert.equal(by.free.gate, false);
    assert.equal(by.free.ask, null);
});

test('an ask past its wait is no ask, and a stopped session still held carries one', () => {
    const m = mobile.mobileModel(model('/ws/none', [
        held({ sessionId: 'over', pending: { questions: Q, at: NOW - 9e5, until: NOW - 1 } }),
        held({ sessionId: 'gone', state: 'down' }),
    ]), NOW, 'ymlab-pc');
    assert.equal(m.tasks.find((x) => x.id === 'over').ask, null);
    assert.deepEqual(m.stopped.find((x) => x.id === 'gone').ask, { questions: Q, plain: [] });
});

test('the ask\'s plain is the gate report\'s plain block, the lines phone.json draws', () => {
    const r = fixture();
    const p = mobile.phoneModel(model(r, [held()]), SID, NOW, new Set(), null);
    assert.equal(p.gate.plain.length, 2, 'the fixture\'s gate block reads: done and decide');
    const m = mobile.mobileModel(model(r, [held()]), NOW, 'ymlab-pc');
    assert.deepEqual(m.tasks[0].ask.plain, p.gate.plain);
    assert.ok(m.tasks[0].ask.plain.some((l) => l.includes('畫好了手機版的設計')));
    assert.deepEqual(m.tasks[0].ask.questions, Q);
});

test('phone.json\'s gate carries the report text; no gate, no report', () => {
    const r = fixture();
    const p = mobile.phoneModel(model(r, [held()]), SID, NOW, new Set(), null);
    assert.equal(p.gate.report, REPORT);
    assert.equal(mobile.phoneModel(model('/ws/none', [held()]), SID, NOW, new Set(), null).gate.report, null);
    assert.equal(mobile.phoneModel(model(r, [row()]), SID, NOW, new Set(), null).gate, null);
});
