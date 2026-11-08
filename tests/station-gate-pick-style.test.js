'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
const rule = (sel) => {
    const at = css.indexOf(sel + '{');
    assert.ok(at >= 0, sel + ' has a rule');
    return css.slice(at, css.indexOf('}', at));
};

// station-65 kept the gate's buttons bordered like the station's own; design-13 makes them 44px.
// Since 2026-11-08 the only .gq-pick on the page is the gate's one send.
test('the gate button is bordered and 44px; the send is filled', () => {
    const pick = rule('.gq-pick');
    assert.match(pick, /min-height:44px/);
    assert.match(pick, /border:1px solid var\(--rule2\)/);
    assert.match(pick, /box-shadow:none/);
    assert.doesNotMatch(pick, /inset/);
    assert.match(rule('.gt-send'), /border-color:var\(--keel-deep\)/);
    assert.match(rule('.gt-send'), /background:var\(--keel\)/);
});
