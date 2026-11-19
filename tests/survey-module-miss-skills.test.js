'use strict';
// The three skills that carry the survey-miss loop
// (docs/99-archive/2026-11-12-survey-module-miss-design.md §1, §2, §4).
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

test('the design skill reads a gap itself and writes read at design:, never added at gate:', () => {
    const s = flat('skills/fankeel-design/SKILL.md');
    assert.match(s, /`not found:`, `unknown:` and `skipped:`/);
    assert.match(s, /dispatch one `fankeel:fankeel-reader`/);
    assert.match(s, /`read at design: <path>` — never `added at gate:`/);
    assert.ok(s.indexOf('`read at design: <path>`') < s.indexOf('`added at gate: <path>`'), 'the gap paragraph comes before the gate paragraph');
});

test('the audit skill names the read at design: line and keeps those paths in the count', () => {
    const a = flat('skills/fankeel-audit/SKILL.md');
    assert.match(a, /`of which read at design: <n> — <path, …>`/);
    assert.match(a, /A `read at design:` path stays in the count/);
});
