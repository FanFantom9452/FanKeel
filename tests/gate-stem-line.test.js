'use strict';

// gate-25: the stem is one line (lib/stages.js ALWAYS[1]) and now a gate that
// breaks it is refused; the rule says background goes in the descriptions,
// consequence first.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gateProblems, gateHeader } = require('../lib/handoff.js');
const { ALWAYS } = require('../lib/stages.js');

const ROUTE = ['survey', 'design', 'plan', 'build', 'land'];
const gate = (question) => ({
    questions: [{ header: gateHeader('Plan', 'Build'), question, multiSelect: false,
        options: [{ label: 'Go to Build', description: 'Start build.' }, { label: 'Stay in Plan', description: 'Rewrite.' }, { label: '暫停', description: 'Stop here.' }] }],
    next: 'pause here',
});

test('a one-line stem passes, a stem with a line break is refused at the question', () => {
    assert.deepEqual(gateProblems(gate('Plan -> Build | fankeel : t，要進 build 嗎？'), 'build', ROUTE), []);
    for (const q of ['Plan -> Build | fankeel : t\n背景：很長', 'Plan -> Build | fankeel : t\r\n背景']) {
        const all = gateProblems(gate(q), 'build', ROUTE);
        assert.equal(all[0].at, 'questions[0].question');
        assert.match(all[0].detail, /one line/);
    }
});

test('the second always-rule keeps its opening, says consequence first, and is no longer than before', () => {
    const rule = ALWAYS[1];
    assert.ok(rule.startsWith('Background belongs in the option'));
    assert.ok(rule.includes('consequence first'));
    assert.ok(rule.includes('stem is one line'));
    assert.ok(rule.length <= 84, 'was 84 characters, now ' + rule.length);
});
