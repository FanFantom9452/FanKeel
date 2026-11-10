'use strict';
// station-92: the weekly page's range link is a 44px tap target (guide: 44x44), like .themebtn.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'weekly-page.css'), 'utf8');

test('the weekly range link is at least 44px tall', () => {
    const rule = css.split('\n').find((l) => l.startsWith('.wk-rng{'));
    assert.ok(rule, '.wk-rng rule');
    assert.match(rule, /min-height:44px/);
});
