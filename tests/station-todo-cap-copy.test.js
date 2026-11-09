'use strict';
// todo-8, station half: the form's help line must not state an entry-length cap the check no longer has.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = { STATION: { serve: true } };
const V = require('../assets/station/station.js');

const I18N = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'i18n.js'), 'utf8');

test('the served form\'s help line states no entry cap and keeps the 200-character body floor', () => {
    const form = V.todoSpot('x', 'docs/station.md', { root: 'R', id: 'I' });
    const help = /<div class="help">([^<]*)<\/div>/.exec(form)[1];
    assert.doesNotMatch(help, /條目 ≤ 200/);
    assert.match(help, /有 todo 資料夾時 body 至少 200 字元/);
});

test('the English line states no entry cap either, and keeps the body floor', () => {
    const line = /'todo\.checkedBeforeSubmit': '([^']*)'/.exec(I18N)[1];
    assert.doesNotMatch(line, /entry ≤ 200/);
    assert.match(line, /a body of at least 200 characters/);
});
