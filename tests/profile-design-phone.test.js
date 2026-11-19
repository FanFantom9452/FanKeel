'use strict';
// judgement 2026-11-19-patrol-user-feedback, 第 4 條: whether a project wants
// a phone layout is asked once and kept in design.phone; unset means ask.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('design.phone is true or false, and unset by default so design asks once', () => {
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
