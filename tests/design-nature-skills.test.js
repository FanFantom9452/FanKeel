'use strict';
// The survey and design skills say where nature: comes from and what --saas is for now.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { designSkillText } = require('./design-skill-text.js');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');

test('the survey user map lists the nature: line, confirmed by the user', () => {
    assert.match(read('skills/fankeel-survey/SKILL.md'), /`nature:` bare line, not a list item, any of `tool`, `saas`, `app`, `landing`, comma-separated, proposed from the repository and confirmed by the user/);
});

test('the design skill passes --nature and keeps --saas for a map with no nature:', () => {
    const text = designSkillText(path.join(__dirname, '..')).replace(/\s+/g, ' ');
    assert.match(text, /\[--saas\] \[--nature <list>\]/);
    assert.match(text, /`--saas` only where users\.md has no `nature:`/);
});
