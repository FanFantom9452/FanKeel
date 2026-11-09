'use strict';
// station-a11y-3: three rules blanked an element's own focus indicator and drew
// a substitute the probe (and the element) could not carry: the projects name
// link, the days plot's rects and the docs search input.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', f), 'utf8');

test('the project name link has an outline of its own', () => {
    const css = read('projects-page.css');
    assert.doesNotMatch(css, /\.pt-nm>a:focus-visible\{outline:none\}/);
    assert.match(css, /\.pt-nm>a:focus-visible\{outline:2px solid var\(--keel\)/);
});

test('a focused day-plot rect keeps its stroke and gains an outline', () => {
    const css = read('days-page.css');
    assert.doesNotMatch(css, /\.tvu-plot rect:focus-visible\{outline:none/);
    assert.match(css, /\.tvu-plot rect:focus-visible\{outline:2px solid var\(--ink\);[^}]*stroke:var\(--ink\);stroke-width:2\}/);
});

test('the docs search input draws its own ring', () => {
    const css = read('docs-page.css');
    assert.match(css, /\.dq-box input:focus-visible\{outline:2px solid var\(--keel\)/);
});

test('a focused overview hit rect draws an outline, not only a stroke the probe cannot see', () => {
    const css = read('days-page.css');
    assert.doesNotMatch(css, /\.ovsvg \.hit:focus\{outline:none\}/);
    assert.match(css, /\.ovsvg \.hit:focus-visible\{outline:2px solid var\(--keel\);/);
});
