'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 4.
test('survey and design send a question only the web answers to the researcher', () => {
    const survey = read('skills/fankeel-survey/SKILL.md').replace(/\s+/g, ' ');
    assert.match(survey, /A question only the web answers — an upstream's documentation, prior art outside this repository — goes to one `fankeel:fankeel-researcher`/);
    const step2 = read('skills/fankeel-design/SKILL.md').split('### 2. One approach')[1].split('### 3.')[0].replace(/\s+/g, ' ');
    assert.match(step2, /send one `fankeel:fankeel-researcher` with that question/);
});
