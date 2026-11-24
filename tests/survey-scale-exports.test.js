'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §3 (survey-9): the
// survey skill writes a ## Scale table and a scale: report line for a screen
// task, and a touched modules: line lists that module's exports.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SURVEY = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-survey', 'SKILL.md'), 'utf8');
const between = (from, to) => {
    const a = SURVEY.indexOf(from);
    const b = SURVEY.indexOf(to);
    assert.ok(a > 0 && b > a, 'no section between ' + from.trim() + ' and ' + to.trim());
    return SURVEY.slice(a, b);
};

test('step 4c writes the ## Scale table and counts machines', () => {
    const step = between('\n### 4c. The user map', '\n### 5. Classify');
    assert.match(step, /`## Scale`/);
    assert.ok(step.includes('| screen | rows now | rows in a year | first-screen payload |'), 'no Scale header');
    assert.match(step, /machines, projects and sessions/);
    assert.match(step, /`scale:` line/);
});

test('the survey report carries a scale: line after users:', () => {
    const out = SURVEY.slice(SURVEY.indexOf('\n## Output'));
    assert.match(out, /^scale: <the screen's ## Scale row, or "none — no screen">$/m);
    assert.ok(out.indexOf('\nusers: ') < out.indexOf('\nscale: '), 'scale: comes before users:');
});

test('a touched modules: line lists the module exports', () => {
    const step = between('\n### 6b.', '\n## The ratchet').replace(/\s+/g, ' ');
    assert.match(step, /- modules: lib\/mobile\.js — touched — exports: read, merge/);
    assert.match(step, /hid `merge\(\)` on 2026-11-21/);
});
