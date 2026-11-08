'use strict';
// design 2026-11-08 §3 (the phone sheet takes the gate page's hierarchy) and TODO design-14: every
// focusable shows focus, separators reach 4.5:1, targets are 44px, the sheet's steps and 細節 have rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const rule = (sel) => { const at = css.indexOf('\n' + sel + '{'); assert.ok(at >= 0, sel + ' has a rule'); return css.slice(at, css.indexOf('}', at)); };

test('one global focus ring', () => {
    assert.match(css, /\n:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
});

test('separators and the machine line meet 4.5:1', () => {
    assert.doesNotMatch(css, /\.sep\{[^}]*color:var\(--faint\)/);
    assert.match(rule('.mms .cr-2 .mms-d'), /color:var\(--ink2\)/);
});

test('the sheet gate: stem, steps, two-layer descriptions', () => {
    assert.match(rule('.qsh .gs-stem'), /display:grid/);
    assert.match(rule('.qsh .gs-stem .gt-q'), /font-size:17px/);
    assert.match(rule('.qsh .gs-step+.gs-step'), /border-top:1px solid var\(--rule\)/);
    assert.match(rule('.qsh .gs-state'), /color:var\(--signal-ink\)/);
    assert.match(rule('.qsh .gs-o .gs-rest'), /color:var\(--ink2\)/);
});

test('44px targets: the whole option row, 細節, the own-answer box', () => {
    assert.match(rule('.qsh .opt.gs-o input'), /inset:0;width:100%;height:100%/);
    assert.match(rule('.qsh .opt.gs-o'), /position:relative/);
    assert.match(rule('.qsh .gs-dt'), /min-height:44px/);
    assert.match(rule('.qsh .opt.other .own'), /min-height:44px/);
    assert.match(rule('.qsh .gs-dt:focus-visible'), /outline:2px solid var\(--keel\)/);
});

// A stray ``` line in front of .sc-btn made the parser drop the rule: 去答 drew as a 25px plain link.
test('no Markdown fence swallows a rule: .sc-btn stands as a 44px pill', () => {
    assert.equal(css.indexOf('```'), -1);
    assert.match(rule('.sc-btn'), /display:inline-flex;align-items:center;gap:4px;min-height:44px/);
});

// render.js --a11y at 412: adjacent targets 8px apart (tab bar, chips, list rows, plan rows, the ask card).
test('adjacent targets sit 8px apart', () => {
    assert.match(rule('.tabbar'), /column-gap:8px/);
    assert.match(rule('.mf'), /gap:8px;/);
    assert.match(rule('.mf.pc'), /gap:0 8px;/);
    assert.match(rule('.cr+.cr'), /margin-top:4px;padding-top:4px/);
    assert.match(rule('.ov-r+.ov-r'), /margin-top:4px;padding-top:4px/);
    assert.match(rule('[data-block="m-ask-inline"]>.qkw:first-child'), /margin-top:4px/);
    assert.match(rule('.mms-alld'), /color:var\(--ink2\)/);
});

// render.js --a11y/--stress at 412 on m-ask-sheet: the own-answer radio sits straight in label.opt.other, not
// in .gs-o, so it needs its own cover rule; the task line above the stem wraps instead of a titleless ellipsis.
test('the sheet: the own-answer radio covers its row, the task line wraps', () => {
    assert.match(rule('.qsh .opt.other>input'), /inset:0;width:100%;height:100%/);
    const line = rule('.qsh-s');
    assert.doesNotMatch(line, /nowrap|ellipsis/);
    assert.match(line, /overflow-wrap:anywhere/);
    assert.match(rule('.qsh-s .cr-t'), /white-space:normal/);
});
