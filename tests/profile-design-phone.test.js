'use strict';
// judgement 2026-11-19-patrol-user-feedback, 第 4 條, then
// docs/99-archive/2026-11-19-design-entry-gate-design.md §7: design.phone
// no longer makes the phone question go away; it only picks which option of
// gate A question 2 comes first.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('design.phone is true or false, and unset by default', () => {
    assert.deepEqual(profile.KEYS['design.phone'].values, ['true', 'false']);
    assert.equal(profile.KEYS['design.phone'].builtin, null);
    assert.deepEqual(profile.parseValue('design.phone', 'true'), { value: true });
    assert.deepEqual(profile.parseValue('design.phone', 'FALSE'), { value: false });
    assert.equal(profile.parseValue('design.phone', 'yes').error, 'design.phone is one of: true, false');
    const got = profile.read(tmp('fankeel-design-phone-'), null);
    assert.equal(got.values['design.phone'], undefined);
    assert.equal(got.sources['design.phone'], undefined);
    assert.match(profile.KEYS['design.phone'].desc, /^[^\n|]+$/);
});

test('profile set design.phone writes the project file, and the answer reads back', () => {
    const d = tmp('fankeel-design-phone-');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    assert.equal(profile.write(profile.projectFile(d), 'design.phone', 'false').ok, true);
    assert.equal(profile.read(d, null).values['design.phone'], false);
    assert.equal(profile.write(profile.projectFile(d), 'design.phone', 'true').ok, true);
    const got = profile.read(d, null);
    assert.equal(got.values['design.phone'], true);
    assert.equal(got.sources['design.phone'], 'project');
});

test('design.phone only picks gate A question 2\'s recommended option, and never says the question is skipped', () => {
    const desc = profile.KEYS['design.phone'].desc;
    assert.match(desc, /關卡 A 題 2/);
    assert.match(desc, /建議項/);
    assert.doesNotMatch(desc, /寫回|問一次/);
});

test('profile-keys.md cites the design skill line that holds the 關卡 A 題 2 sentence', () => {
    const ROOT = path.join(__dirname, '..');
    const hits = [];
    for (const name of ['SKILL.md', 'mockup.md']) {
        const file = path.join(ROOT, 'skills', 'fankeel-design', name);
        if (!fs.existsSync(file)) continue;
        fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((l, i) => {
            if (l.includes('關卡 A 題 2')) hits.push(name + ':' + (i + 1));
        });
    }
    assert.equal(hits.length, 1, 'the design skill holds the 關卡 A 題 2 sentence once: ' + hits.join(', '));
    const page = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md'), 'utf8');
    const row = page.split(/\r?\n/).find((l) => l.startsWith('| `design.phone` |'));
    assert.ok(row, 'profile-keys.md has no design.phone row');
    assert.ok(row.includes('`skills/fankeel-design/' + hits[0] + '`'), 'the row cites ' + hits[0] + ': ' + row);
    assert.doesNotMatch(row, /問一次並寫回/);
});
