'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

test('the planner writes its notes to a -notes.md file, not into its return', () => {
    const agent = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-planner.md'), 'utf8');
    assert.doesNotMatch(agent, /in (your|the) return/);
    assert.match(agent, /-notes\.md/);
});

test('the plan skill reads a planner notes file and batches dispatch by dispatch.inflight', () => {
    const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-plan', 'SKILL.md'), 'utf8');
    const start = skill.indexOf('**Each group has its own writer.**');
    const end = skill.indexOf('## The header');
    const section = skill.slice(start, end);
    assert.ok(start > 0 && end > start);
    assert.match(section, / notes: /);
    assert.doesNotMatch(section, /in one response/);
    assert.match(section, /dispatch\.inflight/);
});
