'use strict';

// design-11: ui-guide rule 8 on the phone page — every margin, padding and gap
// length in assets/station/mobile.css is a multiple of 4px.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const DECL = /(?:^|[;{\s])((?:margin|padding)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?|(?:row-|column-)?gap)\s*:([^;}]*)/gm;

test('mobile.css: no margin, padding or gap length that is not a multiple of 4px', () => {
    const all = [...CSS.matchAll(DECL)];
    assert.ok(all.length > 200, 'the scan found ' + all.length + ' declarations, it is looking at the wrong thing');
    const bad = [];
    for (const m of all) {
        for (const px of m[2].matchAll(/(-?\d*\.?\d+)px/g)) {
            if (Number(px[1]) % 4 !== 0) bad.push(m[1] + ':' + m[2].trim());
        }
    }
    assert.deepEqual(bad, []);
});

test('mobile.css: a second pair-form button is a ghost the same size as the solid one', () => {
    assert.match(CSS, /\n\.mm-pair \.ghost\{width:auto;min-height:44px;padding:0 16px\}/);
});

test('mobile.css: the gate page link, the link row and the mockup button on a pane are styled', () => {
    assert.match(CSS, /\n\.pg-link\{[^}]*text-decoration:underline/);
    assert.match(CSS, /\n\.gt-links\{display:grid;gap:8px;margin:12px 0 0/);
    assert.match(CSS, /\n\.ov>\.ghost\{[^}]*margin:12px 0 0/);
});

test('mobile.css: a gate page link is a 44px tap target with 8px between links', () => {
    const rule = (CSS.match(/\n\.gt-links \.pg-link\{([^}]*)\}/) || [])[1] || '';
    const bare = (CSS.match(/\n\.pg-link\{([^}]*)\}/) || [])[1] || '';
    assert.doesNotMatch(bare, /display|min-height/);
    assert.match(rule, /min-height:44px/);
    assert.match(rule, /display:(?:inline-flex|flex|block)/);
    assert.match(rule, /align-items:center/);
    assert.match(CSS, /\n\.gt-links\{[^}]*gap:8px/);
});
