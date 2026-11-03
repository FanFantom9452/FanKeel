'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { agentsFor } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// docs/90-agent/plans/2026-11-04-researcher-agent.md Task 3.
test('survey and design may dispatch the researcher; build, verify, audit and land may not', () => {
    for (const stage of ['survey', 'design']) assert.ok(agentsFor(stage).includes('fankeel:fankeel-researcher'), stage);
    for (const stage of ['build', 'verify', 'audit', 'land']) assert.ok(!agentsFor(stage).includes('fankeel:fankeel-researcher'), stage);
});

test('the brain and the judge name the researcher where they list what they may send', () => {
    const tools = read('agents/fankeel-brain.md').split(/^## /m).find((s) => s.startsWith('Tools')).replace(/\s+/g, ' ');
    assert.match(tools, /`fankeel:fankeel-researcher` for a question only the web answers/);
    const refusals = read('agents/fankeel-judge.md').split(/^## /m).find((s) => s.startsWith('Refusals')).replace(/\s+/g, ' ');
    assert.match(refusals, /one `fankeel:fankeel-researcher`, whose one write is its research file/);
    const job = read('agents/fankeel-judge.md').replace(/\s+/g, ' ');
    assert.match(job, /A checklist line only the web answers .* goes to one `fankeel:fankeel-researcher` instead, in that same response/);
});
