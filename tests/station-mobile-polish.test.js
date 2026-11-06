'use strict';
// render-13 polish: the undo toast keeps its countdown and button, the 送出答案 button stays AA
// even disabled, and the answer sheet's form packs its rows to the top.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const rule = sel => { const m = css.split('\n').find(l => l.startsWith(sel + '{')); assert.ok(m, sel); return m; };

test('m-undo: the toast text wraps to two lines instead of one clipped line', () => {
    const r = rule('.ut .ut-t');
    assert.ok(r.includes('-webkit-line-clamp:2'));
    assert.ok(!r.includes('white-space:nowrap'));
});

test('m-ask-sheet: the answer button is not faded when disabled (light 5.68:1, dark 7.96:1)', () => {
    assert.match(rule('.qsh-f .cta:disabled'), /opacity:1/);
});

test('m-ask-sheet: the form packs its rows at the top, no dead area under the options', () => {
    assert.match(rule('.qsh-f'), /align-content:start/);
});
