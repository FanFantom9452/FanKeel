'use strict';
// station-a11y-1: the diagram's 圖/原始碼 toggle had no colour rule on the
// focus page (3.46:1), and the settings captions read 4.22:1.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const read = (f) => fs.readFileSync(path.join(ASSETS, f), 'utf8');

test('the diagram view toggle sets its own colours, and the pressed one is the keel tint', () => {
    const css = read('diagram.css');
    assert.match(css, /\.dg \.perseg button\{[^}]*background:transparent;[^}]*color:var\(--ink2\)/);
    assert.match(css, /\.dg \.perseg button\[aria-pressed=true\]\{[^}]*background:var\(--keel-tint\);[^}]*color:var\(--keel-deep\)/);
});

test('the settings captions are --ink2, not --muted', () => {
    const css = read('settings-page.css');
    assert.match(css, /\.qk-cn small\{[^}]*color:var\(--ink2\)/);
    assert.match(css, /\.qk-dl small\{[^}]*color:var\(--ink2\)/);
    assert.match(css, /\.sq-sb small\{[^}]*color:var\(--ink2\)/);
    assert.doesNotMatch(css, /\.(qk-cn|qk-dl|sq-sb) small\{[^}]*color:var\(--muted\)/);
});
