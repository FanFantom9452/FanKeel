// tests/stagegate-errors.test.js
'use strict';

// gate-batch: gateErrors is every reason a stage's gate cannot go out: the
// gate's own problems, then the verify report's adversary line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { gateErrors, adversaryLine } = require('../lib/stagegate.js');

function report(lines) {
    const file = path.join(tmp('fankeel-stagegate-errors-'), 'verify.md');
    fs.writeFileSync(file, '# report\n\n' + lines + '\n');
    return file;
}

// what readGate returns for a bad gate: the first problem on the object,
// the whole list on a non-enumerable `problems`
function bad(problems) {
    const gate = { invalid: problems[0].at, detail: problems[0].detail, next: 'land' };
    return Object.defineProperty(gate, 'problems', { value: problems });
}

const OK = { next: 'land' };

test('adversaryLine returns the text of the line, half- or full-width colon', () => {
    assert.equal(adversaryLine(report('- adversary: nothing — re-ran the suite')), 'nothing — re-ran the suite');
    assert.equal(adversaryLine(report('- adversary：nothing')), 'nothing');
});

test('adversaryLine is empty when the line or the file is missing', () => {
    assert.equal(adversaryLine(report('- claim one — held')), '');
    assert.equal(adversaryLine(path.join(tmp('fankeel-stagegate-errors-'), 'none.md')), '');
});

test('a sound gate outside verify has no errors, whatever the report says', () => {
    assert.deepEqual(gateErrors(OK, { stage: 'design' }, report('- claim one — held')), []);
});

test('a verify report without an adversary line is one adversary error', () => {
    const errors = gateErrors(OK, { stage: 'verify' }, report('- claim one — held'));
    assert.equal(errors.length, 1);
    assert.equal(errors[0].at, 'adversary');
    assert.match(errors[0].detail, /no `- adversary: \.\.\.` line/);
});

test('a verify report whose adversary has not returned is an adversary error quoting the line', () => {
    const errors = gateErrors(OK, { stage: 'verify' }, report('- adversary: still running'));
    assert.equal(errors.length, 1);
    assert.equal(errors[0].at, 'adversary');
    assert.match(errors[0].detail, /has not returned — "still running"/);
});

test('a verify report with an adversary line and a sound gate has no errors', () => {
    assert.deepEqual(gateErrors(OK, { stage: 'verify' }, report('- adversary: nothing — re-ran the suite')), []);
});

test('gate problems come first, all of them, then the adversary problem', () => {
    const gate = bad([{ at: 'questions[0].question', detail: 'a' }, { at: 'questions[0].options[0].label', detail: 'b' }]);
    const errors = gateErrors(gate, { stage: 'verify' }, report('- claim one — held'));
    assert.deepEqual(errors.map((e) => e.at), ['questions[0].question', 'questions[0].options[0].label', 'adversary']);
});

test('a bad gate without a problems list is its one invalid/detail pair', () => {
    const errors = gateErrors({ invalid: 'next', detail: 'd', next: 'x' }, { stage: 'design' }, report(''));
    assert.deepEqual(errors, [{ at: 'next', detail: 'd' }]);
});
