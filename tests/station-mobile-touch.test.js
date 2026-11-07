'use strict';
// design-9, guide rule 7: every tappable target on the phone page is at least 44 x 44.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const rule = sel => { const m = css.split('\n').find(l => l.startsWith(sel + '{')); assert.ok(m, sel); return m; };

test('touch: the app bar back button is 44 x 44 and keeps its arrow where it was', () => {
    const r = rule('.ab .bk');
    assert.match(r, /width:44px/);
    assert.match(r, /height:44px/);
    assert.match(r, /margin-left:-12px/);
});

test('touch: the 44px back button shows a focus outline', () => {
    assert.match(rule('.bk:focus-visible'), /outline:2px solid/);
});

test('touch: the photo count and the limit summary are at least 44 high', () => {
    assert.match(rule('.ph-n'), /min-height:44px/);
    assert.match(rule('.ph-lim summary'), /min-height:44px/);
});

test('touch: the photo meta separator lines up with the 44px targets', () => {
    assert.match(rule('.ph-meta .sep'), /line-height:44px/);
});
