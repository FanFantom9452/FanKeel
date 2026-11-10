'use strict';
// todo-8: the rule an agent reads when it writes a TODO.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');

test('the contract no longer states a 200-character cap on an entry or its description', () => {
    const page = read('docs', '90-agent', 'reference', 'todo.md');
    assert.doesNotMatch(page, /at most 200 characters/);
    assert.doesNotMatch(page, /a line over 200 characters/);
    assert.match(page, /under 200 characters/, 'the body floor stays');
});

test('the contract and the skill both say a TODO is written in plain language', () => {
    assert.match(read('docs', '90-agent', 'reference', 'todo.md'), /plain language/);
    assert.match(read('skills', 'fankeel', 'SKILL.md'), /plain-language\.md/);
    assert.match(read('docs', '90-agent', 'reference', 'todo.md'), /token (use|count) is not a reason to shorten/);
    assert.match(read('docs', '90-agent', 'reference', 'todo.md'), /plain-language\.md/);
});
