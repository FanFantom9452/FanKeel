'use strict';
// tests/station-probe.js: a page built from the station's real stylesheets,
// laid out by scripts/render.js at a viewport, with one function run inside it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';

test('probe lays a block out at the viewport and reads a measurement back out of the page @slow', { skip }, () => {
    const got = probe({
        viewport: '600,400',
        body: '<div data-block="b" style="width:300px;height:20px">b</div>',
        measure: 'function () { return { w: document.querySelector("[data-block=b]").getBoundingClientRect().width, iw: innerWidth }; }',
    });
    assert.equal(got.out.w, 300);
    assert.equal(got.out.iw, 600);
    assert.deepEqual(got.layout.overflow, []);
});

test('probe reports a block wider than its box in layout.overflow, and a stylesheet from assets/station applies @slow', { skip }, () => {
    const wide = probe({
        viewport: '600,400',
        body: '<div data-block="w" style="width:100px;white-space:nowrap">' + 'x'.repeat(80) + '</div>',
    });
    assert.ok(wide.layout.overflow.includes('w x'), JSON.stringify(wide.layout));
    const styled = probe({
        viewport: '1600,1000', // station.css line 2002 zeroes body min-width on narrow viewports
        css: ['station.css'],
        body: '<p id="p" style="margin:0">hello</p>',
        measure: 'function () { return getComputedStyle(document.body).minWidth; }',
    });
    assert.equal(styled.out, '1000px', 'body{min-width:1000px} comes from station.css line 77');
});
