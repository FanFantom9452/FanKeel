'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

test('the plan stage dispatches its group writers as fankeel-planner', () => {
    const dir = path.join(ROOT, 'skills', 'fankeel-plan');
    const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8') + '\n' + fs.readFileSync(path.join(dir, 'split.md'), 'utf8');
    assert.match(skill, /dispatches one `fankeel:fankeel-planner` per group/);
});

test('the guide lists fankeel-planner', () => {
    assert.match(fs.readFileSync(path.join(ROOT, 'docs', '01-guide', 'what-runs.md'), 'utf8'), /^\| `fankeel-planner` \|/m);
});
