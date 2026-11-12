'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §1-§2: survey writes
// the user map for a project with a front end, the user confirms it at the
// survey gate, and the report says where it is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rulesFor } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const SURVEY = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-survey', 'SKILL.md'), 'utf8');

test('survey has a user-map step between the second pass and the class', () => {
    const at = SURVEY.indexOf('\n### 4c. The user map');
    const next = SURVEY.indexOf('\n### 5. Classify');
    assert.ok(at > SURVEY.indexOf('\n### 4b.') && at < next, 'no 4c between 4b and 5');
    const step = SURVEY.slice(at, next);
    for (const s of ['`users.md`', '`## Frame`', '`## Roles`', '`unknown`', 'roles ↔ render.json', 'Stay in Survey', '`package.json`', '`lib/shots.js`', 'optional']) {
        assert.ok(step.includes(s), 'step 4c does not name ' + s);
    }
    assert.ok(step.includes('| role | the problem it comes to solve | the three things it sees first | most frequent task: entry → steps → done (steps) | cannot see or do |'), 'step 4c has no table header');
});

test('the survey report carries a users: line', () => {
    const out = SURVEY.slice(SURVEY.indexOf('\n## Output'));
    assert.match(out, /^users: <path, or "none — <why>">$/m);
});

test('survey\'s pointer names the user map', () => {
    assert.match(rulesFor('survey').join(' '), /Read the fankeel-survey skill on entry: ratchet the class with task\.js route; user map; --neighbours\./);
});
