'use strict';
// The three skills that carry the survey-miss loop
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §1, §2, §4).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

test('the survey skill lists neighbours in one call and checks the report before the gate', () => {
    const s = flat('skills/fankeel-survey/SKILL.md');
    assert.match(s, /node <plugin>\/scripts\/survey\.js --neighbours \S+ \S+/);
    assert.match(s, /node <plugin>\/scripts\/survey\.js --check-report /);
    assert.match(s, /- modules: \S+ — not touched — /);
    assert.match(s, /do not count toward the 120 words/);
});

test('the audit skill quotes survey.js --miss as printed', () => {
    assert.match(flat('skills/fankeel-audit/SKILL.md'), /node <plugin>\/scripts\/survey\.js --miss --session <id>/);
});

test('the design skill writes added at gate: for a file the user\'s answer brought in', () => {
    assert.match(flat('skills/fankeel-design/SKILL.md'), /`added at gate: <path>`/);
});
