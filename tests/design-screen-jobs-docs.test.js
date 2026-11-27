'use strict';
// The stages that write and read users.md name kind:, and the guide points at the module.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\s+/g, ' ');

test('survey writes kind: per screen', () => {
    assert.match(read('skills', 'fankeel-survey', 'SKILL.md'), /`## Screens`: one line per screen, `- <screen> — kind: <kind>`/);
});

test('design names the kinds and the phone-home frame', () => {
    const s = designSkillText(ROOT).replace(/\s+/g, ' ');
    assert.match(s, /Screen kinds are `dashboard`, `pricing`, `sign-in`, `sign-up`, `onboarding`, `integrations` and `phone-home`/);
    assert.match(s, /`design\.phone` decides only which of its two options is Recommended,\s+as a user map's `kind: phone-home` does \(it Recommends `加畫手機版`\)/);
});

test('the guide points operate screens at the module', () => {
    assert.match(read('skills', 'fankeel-design', 'design-guide.md'), /rules\/screen-jobs\.md/);
});
