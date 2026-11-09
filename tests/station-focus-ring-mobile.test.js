'use strict';
// station-a11y-3: .mf a:focus-visible{outline:none} left the machine-chip links
// with no indicator of their own on m-home, m-offline and m-rc.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');

test('the machine-chip link keeps an outline of its own when focused', () => {
    assert.doesNotMatch(CSS, /\.mf a:focus-visible\{outline:none\}/);
    assert.match(CSS, /\.mf a:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px/);
});

test('no rule gives the ring to the chip inside it any more', () => {
    assert.doesNotMatch(CSS, /\.mf a:focus-visible \.chip\{outline/);
});
