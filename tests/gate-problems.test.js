'use strict';

// gate-23: formatProblem returned at the first mistake, so a gate wrong in two
// places was refused twice (SBIR, 2026-11-05). gateProblems lists them all.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gateProblems, gateProblem, formatProblems, formatProblem, readGate } = require('../lib/handoff.js');
const { main } = require('../scripts/gate-check.js');
const tmp = require('./tmp.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '```';
const ROUTE = ['survey', 'plan', 'build', 'verify', 'land'];

const gate = (one, two) => ({
    questions: [{ header: 'Plan→Build', question: 'Plan -> Build | fankeel : t　要進 build 嗎？', multiSelect: false,
        options: [{ label: one, description: 'a' }, { label: two, description: 'b' }, { label: '暫停', description: 'c' }] }],
    next: 'pause here',
});

test('option one and option two both wrong: two problems, in field order', () => {
    const all = gateProblems(gate('Go to BUILD', 'Stay in PLAN'), 'build', ROUTE);
    assert.deepEqual(all.map((p) => p.at), ['questions[0].options[0].label', 'questions[0].options[1].label']);
});

test('a sound gate has none; the single-problem helpers still return the first', () => {
    assert.deepEqual(gateProblems(gate('Go to Build', 'Stay in Plan'), 'build', ROUTE), []);
    assert.equal(gateProblem(gate('Go to Build', 'Stay in Plan'), 'build', ROUTE), null);
    const bad = gate('Go to BUILD', 'Stay in PLAN');
    assert.equal(formatProblem(bad, 'build', ROUTE).at, 'questions[0].options[0].label');
    assert.equal(formatProblems(bad, 'build', ROUTE).length, 2);
    assert.equal(gateProblem(bad, 'build', ROUTE).at, 'questions[0].options[0].label');
});

test('a malformed question still reports option two beside it', () => {
    const bad = gate('Go to Build', 'Stay in PLAN');
    bad.questions[0].question = '要進 build 嗎？';
    assert.deepEqual(formatProblems(bad, 'build', ROUTE).map((p) => p.at), ['questions[0].question', 'questions[0].options[1].label']);
});

test('a structural fault is the only problem reported', () => {
    const bad = gate('Go to Build', 'Stay in Plan');
    bad.questions[0].options = [bad.questions[0].options[0]];
    const all = gateProblems(bad, 'build', ROUTE);
    assert.equal(all.length, 1);
    assert.equal(all[0].at, 'questions[0].options');
});

function project() {
    const root = tmp('fankeel-gate-problems-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
        task: 't', claims: [], stage: 'plan', active: true, route: ROUTE,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }));
    return root;
}

test('readGate carries every problem; gate-check prints them all, first one as before', () => {
    const root = project();
    const file = path.join(root, 'plan.md');
    fs.writeFileSync(file, '# plan\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate('Go to BUILD', 'Stay in PLAN')) + '\n' + TICKS + '\n');
    const read = readGate(file, 'build', ROUTE, null);
    assert.equal(read.problems.length, 2);
    assert.equal(read.invalid, read.problems[0].at);
    const out = main(['--session', SESSION, '--root', root, file]);
    assert.equal(out.code, 1);
    assert.match(out.text, /invalid at questions\[0\]\.options\[0\]\.label: /);
    assert.match(out.text, /also at questions\[0\]\.options\[1\]\.label: /);
});
