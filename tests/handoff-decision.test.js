'use strict';
// design 2026-11-08-gate-board-design §1, §2: a new gate's stem carries the decision after the
// task, and no option description runs past 100 characters (a CJK character counts one). Both
// live in formatProblems, so a gate read without a next stage (an old record) is not held to them.
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatProblem, formatProblems, gateProblems, gateHeader } = require('../lib/handoff.js');
const { ALWAYS } = require('../lib/stages.js');

const ROUTE = ['survey', 'design', 'plan', 'build', 'land'];
const STEM = 'Plan -> Build | fankeel : 盤點，照 plan 進 build？';
const gate = (question, d1) => ({
    questions: [{ header: gateHeader('Plan', 'Build'), question, multiSelect: false, options: [
        { label: 'Go to Build (Recommended)', description: d1 === undefined ? '開始 build。' : d1 },
        { label: 'Stay in Plan', description: '重寫 plan。' },
        { label: '暫停', description: '停在 plan。' }] }],
    next: 'pause here',
});

test('a stem with the decision after the task passes', () => {
    assert.deepEqual(gateProblems(gate(STEM), 'build', ROUTE), []);
});

test('a stem with no decision clause is refused at the question, naming the clause', () => {
    for (const q of ['Plan -> Build | fankeel : 盤點', 'Plan -> Build | fankeel : 盤點 要進 build 嗎？',
        'Plan -> Build | fankeel : 盤點，？', 'Plan -> Build | fankeel : 盤點，進 build']) {
        const p = formatProblem(gate(q), 'build', ROUTE);
        assert.ok(p, q);
        assert.equal(p.at, 'questions[0].question', q);
        assert.match(p.detail, /，<決定>？/);
    }
});

test('a description of 101 characters is refused and 100 passes, a CJK character counting one', () => {
    assert.deepEqual(gateProblems(gate(STEM, '字'.repeat(100)), 'build', ROUTE), []);
    const p = formatProblem(gate(STEM, '字'.repeat(101)), 'build', ROUTE);
    assert.equal(p.at, 'questions[0].options[0].description');
    assert.match(p.detail, /101 characters, 100 is the cap/);
    const two = gate(STEM);
    two.questions.push({ header: 'Q2', question: '第二題？', multiSelect: false,
        options: [{ label: 'a', description: 'x'.repeat(101) }, { label: 'b', description: 'y' }] });
    assert.equal(formatProblems(two, 'build', ROUTE).at(-1).at, 'questions[1].options[0].description');
});

test('the older rules come first, so a gate refused before keeps its first reason', () => {
    const bad = gate('Plan -> Build | fankeel : 盤點');
    bad.questions[0].header = 'Plan';
    assert.equal(formatProblem(bad, 'build', ROUTE).at, 'questions[0].header');
});

test('a gate read without a next stage, as an old record is, is not held to the new rules', () => {
    assert.deepEqual(gateProblems(gate('Plan -> Build | fankeel : 盤點', '字'.repeat(232))), []);
});

test('the always-on rule shows the decision after the task, and stays under the pinned openings', () => {
    assert.match(ALWAYS[0], /stem `This -> Next \| project : task，<決定>？`, initial capital\./);
    assert.ok(ALWAYS[1].length <= 84);
});
