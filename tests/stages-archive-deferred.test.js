'use strict';

// archive-plan-1 (survey 2026-11-18): with land.archivePlan true or cited, a
// plan whose hands step was deferred to the 收工清單 is not archived at land;
// the TODO tracking that step archives it once the step is done. Asking
// (`land.archivePlan` unset or false) already puts the user in the loop.
// The land skill says the same at its archive step.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rulesFor } = require('../lib/stages.js');
const { buildRegistry } = require('../lib/stage-registry.js');

const ROOT = path.join(__dirname, '..');
const land = (values) => rulesFor('land', null, values).join('\n');
const TAIL = /, unless a step is deferred: its TODO archives it/;

test('archivePlan true and cited both keep a plan with a deferred step and hand its archiving to that step\'s TODO', () => {
    for (const value of [true, 'cited']) assert.match(land({ 'land.archivePlan': value }), TAIL, String(value));
});

test('the exception rides the existing wording rather than replacing it', () => {
    assert.match(land({ 'land.archivePlan': true }), /archived; the profile said so, no question, unless a step is deferred: its TODO archives it\./);
    assert.match(land({ 'land.archivePlan': 'cited' }), /no question, unless a step is deferred: its TODO archives it; its promote list goes in the gate\./);
});

test('the asking rule carries no exception: the user is asked either way', () => {
    assert.doesNotMatch(land({}), TAIL);
    assert.doesNotMatch(land({ 'land.archivePlan': false }), TAIL);
});

test('land stays inside its byte budget with the tail, cited included', () => {
    const stage = buildRegistry(ROOT).stages.find((s) => s.name === 'land');
    assert.ok(stage.prompt_bytes <= stage.prompt_byte_budget, stage.prompt_bytes + ' of ' + stage.prompt_byte_budget);
});

test('the land skill keeps a plan with a later: Task step and puts its archive.js line in that step\'s TODO', () => {
    const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-land', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
    assert.ok(skill.includes('Either way the plan is then archived: no question when `land.archivePlan` is `true` or `cited`, **after asking** otherwise.'), 'the archive sentence');
    assert.ok(skill.includes('A plan with a `later: Task` step stays unarchived, and that step\'s TODO gains the `archive.js` line below in its `## 要做的`.'), 'the deferred-step exception');
    assert.ok(!skill.includes('in its 完成條件'), 'the land skill still files the archive.js line under 完成條件');
    assert.ok(skill.includes('An unarchived plan gets read as current.'), 'the reason stays');
});
