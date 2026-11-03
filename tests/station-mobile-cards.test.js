'use strict';
// The /m rows after the 2026-11-04 compact redesign (.fankeel/build/2026-11-04-mobile-compact/mockup.html):
// one .cl panel of .cr rows — the title on one line, project · stage · state on the next — and a gate
// is a .qk card that is one button.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const NOW = new Date(2026, 9, 26, 11, 2).getTime();
const rule = (sel) => {
    const at = CSS.indexOf('\n' + sel + '{');
    assert.ok(at >= 0, sel + ' rule');
    const from = at + sel.length + 2;
    return CSS.slice(from, CSS.indexOf('}', from));
};
const HOME = { host: 'h', at: NOW, gates: [], done: [], tasks: [
    { id: 'aaaaaaaa-1', root: '/w', task: 'a task', project: 'proj', stage: 'build', route: [], updated: NOW, state: 'running', background: [], last: null }] };

// red when: the row panel loses its background, radius or ring
test('.cl is one panel with its own background, radius and ring', () => {
    const r = rule('.cl');
    assert.match(r, /background:var\(--panel\)/);
    assert.match(r, /border-radius:var\(--r\)/);
    assert.match(r, /box-shadow:inset 0 0 0 1px var\(--rule\)/);
});

// red when: the title wraps instead of ellipsing on one line
test('.cr-t keeps the title on one line', () => {
    const r = rule('.cr-t');
    assert.match(r, /white-space:nowrap/);
    assert.match(r, /text-overflow:ellipsis/);
});

// red when: the expander or a row's tap target drops under 48px
test('the expander and the row link are at least 48px', () => {
    assert.match(rule('.cr-x'), /width:48px;min-height:48px/);
    assert.match(rule('.cr-a'), /min-height:48px/);
    assert.match(rule('.qk.qb'), /min-height:48px/);
});

// red when: the sticky group head stops sticking
test('.gh is sticky', () => {
    assert.match(rule('.gh'), /position:sticky;top:0/);
});

// red when: a running session is drawn as anything but one compact link row
test('a running session is one .cr.go row whose link holds the title and the meta line', () => {
    const html = P.screen(HOME, P.parseRoute('#/'), NOW, { mode: 'app', open: {} });
    assert.match(html, /<div class="cl"><div class="cr go" data-row="h\/aaaaaaaa-1"><a class="cr-a" href="#\/s\/aaaaaaaa-1"><span class="cr-b"><span class="cr-1"><span class="cr-t">a task<\/span>/);
    assert.doesNotMatch(html, /class="sc[ "-]/);
});
