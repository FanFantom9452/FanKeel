'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (name) => fs.readFileSync(path.join(__dirname, '..', 'skills', name, 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');

test('survey rewrites a step-shaped ask as a result before classifying', () => {
    const t = read('fankeel-survey');
    assert.match(t, /and then what\?/);
    assert.match(t, /this kind of crash no longer appears/);
    assert.match(t, /already a result, copy it unchanged/);
    assert.ok(t.indexOf('and then what?') < t.indexOf('| Class | Route |'), 'before the class table');
});

test('design criterion table has a row for a step with no stated purpose', () => {
    const t = read('fankeel-design');
    assert.match(t, /a step with no stated purpose/);
    assert.match(t, /the result it serves first/);
});

test('ask swaps nouns for verbs on open-ended questions only', () => {
    const t = read('fankeel-ask');
    assert.match(t, /swap the nouns for verbs/);
    assert.match(t, /borrows a practice, not a role-play/);
    assert.match(t, /closed question/);
});
