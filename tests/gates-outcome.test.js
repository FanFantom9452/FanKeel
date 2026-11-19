'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const gates = require('../lib/gates.js');
const replay = require('../lib/replay.js');

// One AskUserQuestion with the stage-gate options, answered with `answer`;
// `undefined` leaves the answers object empty, the way an unanswered gate
// arrives. `replay.answerOf` is what `hooks/leave.js:156` passes.
const OPTIONS = [
    { label: 'Go to Design (Recommended)', description: 'the survey answered it' },
    { label: 'Back to Survey', description: 'two callers were never read' },
    { label: 'Stay in Survey', description: 'one more reader' },
    { label: 'Wrap up here', description: 'stop at survey' },
    { label: 'Pause', description: 'hand over' },
];

function asked(answer, options) {
    return [
        {
            type: 'assistant', timestamp: '2026-11-19T00:00:00.000Z',
            message: { content: [{
                type: 'tool_use', id: 'a1', name: 'AskUserQuestion',
                input: { questions: [{ question: 'Which way?', header: 'Survey→Design', options: options || OPTIONS }] },
            }] },
        },
        {
            type: 'user', timestamp: '2026-11-19T00:00:01.000Z',
            message: { content: [{ type: 'tool_result', tool_use_id: 'a1' }] },
            toolUseResult: { answers: answer === undefined ? {} : { 'Which way?': answer } },
        },
    ];
}

const gate = (answer, options) => gates.gatesFrom(asked(answer, options), [], replay.answerOf)[0];

test('Go to … with its (Recommended) suffix is go, and carries no reason', () => {
    const g = gate('Go to Design (Recommended)');
    assert.equal(g.outcome, 'go');
    assert.equal('reason' in g, false);
});

test('a picked label without the (Recommended) its option carries is still go, not typed', () => {
    assert.equal(gate('Go to Design').outcome, 'go');
});

test('Wrap up … is go', () => {
    assert.equal(gate('Wrap up here').outcome, 'go');
});

test('Back to … is back, and its reason is that option\'s description', () => {
    const g = gate('Back to Survey');
    assert.equal(g.outcome, 'back');
    assert.equal(g.reason, 'two callers were never read');
});

test('Stay in … is stay, and its reason is that option\'s description', () => {
    const g = gate('Stay in Survey');
    assert.equal(g.outcome, 'stay');
    assert.equal(g.reason, 'one more reader');
});

test('any other listed option is other, with no reason', () => {
    const g = gate('Pause');
    assert.equal(g.outcome, 'other');
    assert.equal('reason' in g, false);
});

test('an answer matching no label is typed, and its reason is the typed text', () => {
    const g = gate('read the two callers first, then come back');
    assert.equal(g.outcome, 'typed');
    assert.equal(g.reason, 'read the two callers first, then come back');
});

test('an unanswered gate has outcome null, no reason, and picked stays null', () => {
    const g = gate(undefined);
    assert.equal(g.outcome, null);
    assert.equal(g.picked, null);
    assert.equal('reason' in g, false);
});

test('back with an empty description writes no reason rather than an empty one', () => {
    const g = gate('Back to Survey', [{ label: 'Go to Design' }, { label: 'Back to Survey' }]);
    assert.equal(g.outcome, 'back');
    assert.equal('reason' in g, false);
});

test('the whole row keeps every old key in order and adds outcome after picked', () => {
    assert.deepEqual(Object.keys(gate('Back to Survey')),
        ['at', 'stage', 'header', 'question', 'labels', 'descriptions', 'picked', 'outcome', 'reason']);
});

// design §成功條件 檢查產出: back rows equal the rows whose picked starts with `Back to`.
test('the back count equals the count of picked values that begin Back to', () => {
    const rows = ['Go to Design (Recommended)', 'Back to Survey', 'Stay in Survey', 'Back to Survey', 'Pause', 'typed', undefined]
        .map((a) => gate(a));
    assert.equal(rows.filter((g) => g.outcome === 'back').length,
        rows.filter((g) => typeof g.picked === 'string' && g.picked.startsWith('Back to')).length);
});

test('outcomeOf is exported and answers on its own', () => {
    assert.deepEqual(gates.outcomeOf(['Go to Plan', 'Back to Design'], ['', 'why'], 'Back to Design'), { outcome: 'back', reason: 'why' });
    assert.deepEqual(gates.outcomeOf(['Go to Plan'], [''], null), { outcome: null });
    assert.deepEqual(gates.outcomeOf(['Go to Plan（建議）'], [''], 'Go to Plan'), { outcome: 'go' });
});
