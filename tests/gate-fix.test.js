'use strict';

// design 2026-11-13 gate-first-try §2: the two slips in a session's own gate a
// script can mend — a header that is not gateHeader, and option one right but
// for its case. And the plan stage's finding: answeredOf gives the question
// without the four plain lines hooks/gate.js puts under it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { fixGate, formatProblems, answeredOf } = require('../lib/handoff.js');
const { withPlain } = require('../lib/plain.js');

const ROUTE = ['survey', 'plan', 'build', 'verify', 'land'];
const gate = (over, one) => [Object.assign({ header: 'Plan→Build', question: 'Plan -> Build | fankeel : t，要進下一站嗎？', options: [
    { label: one || 'Go to Build (Recommended)', description: 'd' }, { label: 'Stay in Plan', description: 'd' }, { label: '暫停', description: 'd' }] }, over)];

test('a wrong header becomes gateHeader and the case of option one is mended; the input is not touched', () => {
    const asked = gate({ header: 'Plan' }, 'go to build (Recommended)');
    const before = JSON.stringify(asked);
    const got = fixGate(asked, 'build', ROUTE);
    assert.equal(JSON.stringify(asked), before);
    assert.equal(got.questions[0].header, 'Plan→Build');
    assert.equal(got.questions[0].options[0].label, 'Go to Build (Recommended)');
    assert.deepEqual(got.fixed, ['questions[0].header', 'questions[0].options[0].label']);
    assert.deepEqual(formatProblems({ questions: got.questions }, 'build', ROUTE), []);
});

test('Back to an earlier stage is mended; a later stage is not', () => {
    const back = fixGate(gate({ header: 'Plan→Survey', question: 'Plan -> Survey | fankeel : t，要退回去嗎？' }, 'back to survey — 重查'), 'build', ROUTE);
    assert.equal(back.questions[0].options[0].label, 'Back to Survey — 重查');
    assert.deepEqual(back.fixed, ['questions[0].options[0].label']);
    const later = fixGate(gate({}, 'back to verify'), 'build', ROUTE);
    assert.equal(later.questions[0].options[0].label, 'back to verify');
    assert.deepEqual(later.fixed, []);
});

test('a header wider than twelve columns becomes the destination alone', () => {
    const got = fixGate(gate({ header: 'Survey→Plan', question: 'Survey -> Design | fankeel : t，進 design 嗎？' }, 'Go to Design'), 'design', ['survey', 'design', 'plan']);
    assert.equal(got.questions[0].header, '→Design');
    assert.deepEqual(got.fixed, ['questions[0].header']);
});

test('a right gate, a question not opening "<This> -> <Next> |", and no questions are left as they are', () => {
    const right = gate({});
    const got = fixGate(right, 'build', ROUTE);
    assert.deepEqual(got, { questions: right, fixed: [] });
    assert.notEqual(got.questions, right);
    const loose = gate({ header: 'x', question: 'plan -> build | fankeel : t' }, 'go to build');
    assert.deepEqual(fixGate(loose, 'build', ROUTE).fixed, []);
    assert.equal(fixGate(loose, 'build', ROUTE).questions[0].options[0].label, 'go to build');
    assert.deepEqual(fixGate('x', 'build', ROUTE), { questions: 'x', fixed: [] });
    assert.deepEqual(fixGate([], 'build', ROUTE), { questions: [], fixed: [] });
    // At the route's end there is no "Go to" to mend.
    assert.deepEqual(fixGate(gate({}, 'go to build'), null, ROUTE).fixed, []);
});

const PLAIN = { done: '讀者讀了六個 hook。', result: '測試全部通過。', decide: '你要決定進不進 Design。', risk: '手機畫面沒有實際打開過。' };
const HEAD = 'Survey -> Design | fankeel : t，進 design 嗎？';
const PALETTE = 'Which palette base should the ramp use?';
function answered(first) {
    const root = tmp('fankeel-gate-fix-');
    const dir = path.join(root, '.fankeel', 'build', 'task-20260919T093012');
    fs.mkdirSync(dir, { recursive: true });
    const long = withPlain(HEAD, PLAIN);
    fs.writeFileSync(path.join(dir, 'survey-answer.md'), JSON.stringify({
        questions: [{ question: first }, { question: PALETTE }], answers: { [long]: 'Go to Design', [PALETTE]: 'OKLCH' },
    }));
    return answeredOf(root, { stage: 'design', started: '2026-09-19T09:30:12.345Z', route: ['survey', 'design', 'plan'] });
}

test('answeredOf gives the question without the four lines, and lead compares the stripped sentences', () => {
    for (const first of [withPlain(HEAD, PLAIN), HEAD]) {
        assert.deepEqual(answered(first).map((a) => [a.stage, a.question, a.answer, a.lead]), [
            ['survey', HEAD, 'Go to Design', true],
            ['survey', PALETTE, 'OKLCH', false],
        ]);
    }
});
