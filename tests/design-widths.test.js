'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

// design-entry-gate §6: the phone is the user's answer to 關卡 A 題 2. The old
// three steps — render.json first, then design.phone, then ask once — are gone,
// and so is the skill's mobileDeclared call on render.json's text, which since
// mobileDeclared(root) would read that text as a directory and print null.
test('the design skill no longer lets render.json answer the phone question', () => {
    const design = designSkillText(ROOT).replace(/\s+/g, ' ');
    assert.match(design, /關卡 A 題 2/);
    assert.doesNotMatch(design, /mobileDeclared\(fs\.readFileSync/);
    assert.doesNotMatch(design, /The project declared a phone, and nobody is asked/);
    assert.doesNotMatch(design, /ask the user once, through AskUserQuestion, whether this project needs a phone layout/);
    assert.doesNotMatch(design, /逐塊/);
});

test('the mockup agent draws one width unless the prompt names a phone', () => {
    const agent = flat('agents/fankeel-mockup.md');
    assert.match(agent, /^---.*## Widths /);
    assert.match(agent, /one frame at the desktop width/);
    assert.match(agent, /`ui` and `ix`/);
    assert.match(agent, /narrow fallbacks and touch targets are CSS only/);
    assert.ok(agent.indexOf('## Widths') < agent.indexOf('## Check it served'), 'Widths comes before Check it served');
});
