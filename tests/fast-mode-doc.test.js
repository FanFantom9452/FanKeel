'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 5.
test('model-choice.md records fast mode as ruled out, not waiting upstream', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'model-choice.md'), 'utf8');
    const fast = text.split('## Fast mode')[1].split(/\n## /)[0].replace(/\s+/g, ' ');
    assert.match(fast, /On 2026-11-04 the user ruled it out/);
    assert.match(fast, /closed as abandoned/);
    assert.doesNotMatch(fast, /waits upstream/);
});
