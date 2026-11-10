'use strict';

// docs/90-agent/todo/station-92.md: under 600px the copy button is 44px
// tall and the theme button has 8px of margin before the language switch.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'assets', 'station');
const STATION = fs.readFileSync(path.join(DIR, 'station.css'), 'utf8');
const WEEKLY = fs.readFileSync(path.join(DIR, 'weekly-page.css'), 'utf8');
const RENDER = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8'));

test('station.css: under 600px the theme button stands 8px from the language switch and the bell (pill pad 2px + margin-right 2px + gap 4px); it is already 44px', () => {
    assert.match(STATION, /\n\.themebtn,:root\[data-style=keel\] \.appear \.themebtn,\.fkb\{min-width:44px\}/);
    assert.match(STATION, /\n\/\* station-92[^\n]*\*\/\n@media \(max-width:599px\)\{:root\[data-style=keel\] header\.mast \.appear\{margin-left:8px;margin-right:2px\}\}/);
});

test('weekly-page.css: under 600px the copy button is 44px tall', () => {
    assert.match(WEEKLY, /\n@media \(max-width:599px\)\{\.wk-copy \.btn\.go\{min-height:44px\}\}/);
});

test('render.json shoots the weekly page at 305px', () => {
    const page = RENDER.pages.find((p) => p.name === 'weekly-305');
    assert.ok(page, 'no weekly-305 page');
    assert.equal(page.viewport, '305,900');
    assert.equal(page.url, 'http://127.0.0.1:28888/#/weekly');
});
