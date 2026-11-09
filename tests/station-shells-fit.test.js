'use strict';
// station-layout-2: f-plan-shell reported "page" and "s-shells x" at 1600x1000:
// the last column of a shell row ran past the viewport's right edge.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const { V } = page();
const NOW = Date.parse('2026-10-21T01:00:00.000Z');
const shell = (started) => [{ id: 'bsh1', command: 'node scripts/suite.js', label: 'suite.js', state: 'running', code: null, startedAt: started }];
const FUTURE = new Date(NOW + 3 * 3600e3).toISOString();

test('a shell that started after "now" reads 0m, not a negative age', () => {
    assert.match(V.shellsHtml(shell(FUTURE), NOW), /<span class="sa-for">0m<\/span>/);
});

test('a shell started a minute ago still reads 1m', () => {
    assert.match(V.shellsHtml(shell(new Date(NOW - 60000).toISOString()), NOW), /<span class="sa-for">1m<\/span>/);
});

function shown(label) {
    const html = V.shellsHtml(shell(FUTURE), NOW).replace(/(<span class="sa-for">)[^<]*/, (m, open) => open + label);
    return probe({
        bodyClass: 'focus',
        css: ['station.css', 'gate-frame.css'],
        body: '<div id="focus"><header class="fh"></header>' + html + '<main class="fm" data-block="focus-plan"><section class="panel">plan</section></main></div>',
        measure: 'function () { var s = document.querySelector("[data-block=s-shells]").getBoundingClientRect(), m = document.querySelector(".fm").getBoundingClientRect();'
            + ' return { left: s.left, right: s.right, fmLeft: m.left, fmRight: m.right }; }',
    });
}

test('a long age does not push the block or the page sideways @slow', { skip }, () => {
    const got = shown('12345d12h');
    assert.ok(!got.layout.overflow.includes('s-shells x'), JSON.stringify(got.layout));
    assert.ok(!got.layout.overflow.includes('page'), JSON.stringify(got.layout));
});

test('the block lines up with the page column under it @slow', { skip }, () => {
    const got = shown('3m');
    assert.ok(Math.abs(got.out.left - got.out.fmLeft) <= 1 && Math.abs(got.out.right - got.out.fmRight) <= 1, JSON.stringify(got.out));
});
