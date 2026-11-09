'use strict';
// station-a11y-3: the focusable <g> nodes of the diagram and the board had
// outline:none and only a child's stroke to show focus.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', f), 'utf8');

test('a focused diagram node has an outline and keeps its child stroke', () => {
    const css = read('diagram.css');
    assert.doesNotMatch(css, /\.dg-pan \.pele-node:focus-visible\{outline:none\}/);
    assert.match(css, /\.dg-pan \.pele-node:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
    assert.match(css, /\.dg-pan \.pele-node:focus-visible>:is\(rect,path,polygon,circle,ellipse\)\{stroke:var\(--keel\)/);
});

test('a focused board badge has an outline and keeps its hit-area stroke', () => {
    const css = read('board-edit.css');
    assert.match(css, /\.bd-view \.cr-badge:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
    assert.match(css, /\.bd-view \.cr-badge:focus-visible \.cr-badge-hit\{stroke:var\(--keel\)/);
});
