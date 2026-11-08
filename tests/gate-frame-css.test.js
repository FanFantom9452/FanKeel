'use strict';
// design 2026-11-08 §3 and TODO design-13: the gate page's one column, the bar back to the
// decision, 44px targets, visible focus, contrast on the separators, hover only where a pointer
// hovers, a pressed state, no double-tap delay, 16px fields on touch.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
const rule = (sel) => { const at = css.indexOf(sel + '{'); assert.ok(at >= 0, sel + ' has a rule'); return css.slice(at, css.indexOf('}', at)); };
// The sheet with every `@media (hover:hover) and (pointer:fine){…}` block taken out, braces balanced.
function withoutHoverMedia(s) {
    const open = '@media (hover:hover) and (pointer:fine){';
    let out = '', i = 0;
    for (;;) {
        const at = s.indexOf(open, i);
        if (at < 0) return out + s.slice(i);
        out += s.slice(i, at);
        let depth = 1, j = at + open.length;
        while (depth && j < s.length) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; }
        i = j;
    }
}

test('one column: no side column or grid rules, and the bar back sticks to the top', () => {
    assert.doesNotMatch(css, /\.gt-grid|\.gt-side|\.gt-pin/);
    assert.match(rule('.gt-jump'), /position:sticky;top:0/);
    assert.match(rule('.gt-read'), /grid-template-columns:minmax\(0,1fr\)/);
    assert.match(css, /\.gt-read \.gv-body :is\(figure,\.mermaid,\.board\)\{width:100%/);
});

test('every target is 44px', () => {
    for (const sel of ['.gq-pick', '.gt-task-more', '.gs-dt', '.gt-jump-a']) assert.match(rule(sel), /min-height:44px/, sel);
    assert.match(rule('.gt-frame .gt-talk'), /height:44px/);
    assert.match(rule('.gt-free .gfrow .gmic'), /width:44px;height:44px/);
    assert.match(rule('.gt-frame .gt-task .gh-link'), /min-height:28px/);
    assert.match(rule('.gt-frame .gt-task .gh-link'), /padding-block:8px/);
});

test('every focusable has a ring', () => {
    for (const sel of ['.gh-link', '.gt-talk', '.gq-pick', '.gt-task-more', '.gs-in', '.gs-dt', '.gt-jump-a', '.gt-free-t', '.gt-free .gfrow .gmic']) {
        assert.match(css, new RegExp(sel.replace(/[.]/g, '\\.').replace(/ /g, ' ') + ':focus-visible\\{outline:2px solid var\\(--keel\\)'), sel);
    }
});

test('separators and the folded rest meet 4.5:1; the lead is body ink', () => {
    assert.match(rule('.gt-meta .sep'), /color:var\(--muted\)/);
    assert.match(rule('.gs-rest'), /color:var\(--ink2\)/);
    assert.match(rule('.gs-lead'), /color:var\(--ink\)/);
});

test('hover only where a pointer hovers; pressed states; no double-tap delay; 16px fields on touch', () => {
    assert.doesNotMatch(withoutHoverMedia(css), /:hover/);
    for (const sel of ['.gq-pick', '.gt-talk', '.gs-dt', '.gt-jump-a']) assert.match(css, new RegExp('\\' + sel + '[^{,]*:active'), sel);
    assert.match(css, /\.gt-frame :is\(button,a,label,summary,input\)\{touch-action:manipulation\}/);
    assert.match(css, /\.gt-frame select\{font-size:16px\}/);
    assert.match(css, /@media \(pointer:coarse\)\{[^@]*\.gt-frame :is\(textarea,input:not\(\.gs-in\)\)\{font-size:16px\}/);
    assert.match(css, /prefers-reduced-motion:reduce/);
});

test('narrow: the frame keeps 8px sides and the talk link drops under the title', () => {
    assert.match(css, /@media \(max-width:640px\)\{\.gt-frame\{padding:16px 8px 40px\}/);
});
