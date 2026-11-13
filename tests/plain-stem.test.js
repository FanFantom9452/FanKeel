'use strict';

// design 2026-11-13 gate-first-try §1: hooks/gate.js puts the four plain lines
// under the gate's question, so the answer is keyed by the question with them.
// withPlain adds them, stripPlain takes them off again, and answerKeyed finds
// an answer whichever form of the question each side holds.
const test = require('node:test');
const assert = require('node:assert/strict');
const { withPlain, stripPlain, answerKeyed, plainLines, PLAIN_RULE } = require('../lib/plain.js');
const { gatesFrom } = require('../lib/gates.js');
const replay = require('../lib/replay.js');

const GOOD = { done: '讀者讀了六個 hook。', result: '測試全部通過，因為 gate 有擋下空白欄位。', decide: '你要決定進不進 Build。', risk: '手機畫面沒有實際打開過。' };
const EN = { done: 'Read six hooks.', result: 'Tests pass.', decide: 'Go to Build or not.', risk: 'The phone page was not opened.' };
const Q = 'Plan -> Build | fankeel : t，要進下一站嗎？';

test('withPlain puts the four lines under the question after a blank line', () => {
    assert.equal(withPlain(Q, GOOD), Q + '\n\n' + plainLines(GOOD));
    assert.ok(withPlain(Q, GOOD).endsWith('還沒驗過或有風險：手機畫面沒有實際打開過。'));
    assert.equal(withPlain(Q, EN), Q + '\n\nDone: Read six hooks.\nResult: Tests pass.\nYou decide: Go to Build or not.\nNot checked or risky: The phone page was not opened.');
});

test('withPlain leaves the question alone when the lines are there or a part is missing', () => {
    const once = withPlain(Q, GOOD);
    assert.equal(withPlain(once, GOOD), once);
    assert.equal(withPlain(Q + '\n' + plainLines(GOOD), GOOD), Q + '\n' + plainLines(GOOD));
    assert.equal(withPlain(Q, Object.assign({}, GOOD, { risk: '' })), Q);
    assert.equal(withPlain(Q, Object.assign({}, GOOD, { decide: 3 })), Q);
    assert.equal(withPlain(Q, null), Q);
});

test('stripPlain cuts from the blank line before 做了什麼： or Done: to the end', () => {
    assert.equal(stripPlain(withPlain(Q, GOOD)), Q);
    assert.equal(stripPlain(withPlain(Q, EN)), Q);
    assert.equal(stripPlain(Q), Q);
    // Only the first blank line is looked at.
    assert.equal(stripPlain('A\n\nB\n\n做了什麼：x'), 'A\n\nB\n\n做了什麼：x');
    assert.equal(stripPlain('A\n\nnot plain'), 'A\n\nnot plain');
    assert.equal(stripPlain(undefined), '');
    assert.equal(stripPlain(7), '');
});

test('answerKeyed: its own key first, else the key whose stem matches, else undefined', () => {
    const long = withPlain(Q, GOOD);
    assert.equal(answerKeyed({ [Q]: 'Go to Build' }, Q), 'Go to Build');
    assert.equal(answerKeyed({ [long]: 'Go to Build' }, Q), 'Go to Build');
    assert.equal(answerKeyed({ [Q]: 'Go to Build' }, long), 'Go to Build');
    assert.deepEqual(answerKeyed({ [long]: ['a', 'b'] }, long), ['a', 'b']);
    assert.equal(answerKeyed({ other: 'x' }, Q), undefined);
    assert.equal(answerKeyed({}, Q), undefined);
    assert.equal(answerKeyed(null, Q), undefined);
    // An inherited name is not a key.
    assert.equal(answerKeyed({}, 'toString'), undefined);
});

test('PLAIN_RULE says hooks/gate.js shows the plain lines', () => {
    assert.match(PLAIN_RULE, /hooks\/gate\.js shows it/);
    assert.match(PLAIN_RULE, /one line each opening 做了什麼：\/結果：\/要你決定：\/還沒驗過或有風險：/);
    assert.doesNotMatch(PLAIN_RULE, /before asking, print/);
    // lib/render.js:257 puts it in every stage block; tests/render.test.js:579 caps that at 230 characters.
    assert.ok(PLAIN_RULE.length <= 230, String(PLAIN_RULE.length));
});

const T = (ms) => new Date(Date.UTC(2026, 10, 13, 1) + ms).toISOString();
// The answer is keyed by the rewritten question (hooks/resume.js:209 reads tool_response);
// the tool_use may hold either form, which nobody has measured.
const asked = (question) => [
    { type: 'assistant', requestId: 'r1', timestamp: T(0), message: { model: 'claude-opus-5', usage: { input_tokens: 1 }, content: [
        { type: 'tool_use', id: 'q1', name: 'AskUserQuestion', input: { questions: [{ header: 'Plan→Build', question, options: [{ label: 'Go to Build' }, { label: 'Stay in Plan' }] }] } }] } },
    { type: 'user', timestamp: T(1000), toolUseResult: { answers: { [withPlain(Q, GOOD)]: 'Go to Build' } },
        message: { content: [{ type: 'tool_result', tool_use_id: 'q1', content: 'answered' }] } },
];

test('gatesFrom finds the answer for either form of the question, and stores the stem', () => {
    for (const question of [Q, withPlain(Q, GOOD)]) {
        const [g] = gatesFrom(asked(question), [], replay.answerOf);
        assert.equal(g.picked, 'Go to Build');
        assert.equal(g.question, Q);
    }
});

test('replay finds the same answer for either form of the question', () => {
    for (const question of [Q, withPlain(Q, GOOD)]) {
        const gate = replay.eventsOf(asked(question), {}).events.find((e) => e.kind === 'gate');
        assert.equal(gate.qs[0].a, 'Go to Build');
        assert.equal(gate.qs[0].q, Q);
        assert.equal(gate.qs[0].own, false);
    }
});
