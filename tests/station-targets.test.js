'use strict';
// station-a11y-1: controls under 24px (WCAG 2.5.8) in the render-head findings:
// a.pt-l2 18px, a.ss-task 20px, a.wk-rng 44px (station-92), the sessions checkbox 16px.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', f), 'utf8');

test('the project row\'s second link is at least 24px high', () => {
    assert.match(read('projects-page.css'), /\.pt-l2\{[^}]*min-height:24px/);
});

test('the sessions task link and its checkbox are at least 24px', () => {
    const css = read('sessions-page.css');
    assert.match(css, /\.ss-t \.ss-task\{[^}]*display:flex;[^}]*min-height:24px/);
    assert.match(css, /\.ss-t input\[type=checkbox\]\{width:24px;height:24px/);
});

test('the weekly range link is at least 44px high', () => {
    assert.match(read('weekly-page.css'), /\.wk-rng\{[^}]*min-height:44px/);
});
