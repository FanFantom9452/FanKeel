'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', ...rel.split('/')), 'utf8');

test('fankeel-ask runs why.js before the brief and hands an outside answer to judge.js followup', () => {
    const skill = read('skills/fankeel-ask/SKILL.md');
    assert.match(skill, /scripts\/why\.js <詞或路徑>/);
    assert.match(skill, /judge\.js followup --session <id>/);
    assert.match(skill, /or picked by the user at the follow-up/);
    assert.ok(!skill.includes('only a free-text or\n   off-branch answer earns a second `/fankeel-ask`'), 'step 3b still asks the user to type the second ask');
});

test('fankeel-ask step 3b says what to do with a follow-up that is also outside', () => {
    assert.match(read('skills/fankeel-ask/SKILL.md'), /追問也在分支外 — 照回答處理` means\s+follow the person's answer as given, no further follow-up/);
});

test('the survey history lens runs why.js over the scanned terms', () => {
    assert.match(read('skills/fankeel-survey/SKILL.md'), /also runs `node <plugin>\/scripts\/why\.js/);
});
