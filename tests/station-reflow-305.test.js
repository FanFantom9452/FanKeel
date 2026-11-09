'use strict';
// station-a11y-3: below 1000px the keel header's own padding is 16px (the narrow rule's lower
// specificity otherwise left `:root[data-style=keel] .mast` at 32px). Whether the real
// 317px-wide pages stop scrolling sideways is not measured here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const CSS = fs.readFileSync(path.join(ASSETS, 'station.css'), 'utf8');
const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';

// index.html's own header, with what station.js writes into it replaced by boxes of the widths
// .fankeel/build/render-head/guest/home.html shows: a 32px theme button, a 32px bell, the
// language button, the page title.
const INDEX = fs.readFileSync(path.join(ASSETS, 'index.html'), 'utf8');
const HEADER = /<header class="mast"[\s\S]*?<\/header>/.exec(INDEX)[0]
    .replace('<nav class="crumbs" id="side" aria-label="位置"></nav>', '<nav class="crumbs" id="side"><h1 class="ptitle">現在</h1></nav>')
    .replace('<div class="appear" id="appear" role="group" aria-label="外觀"></div>', '<div class="appear" id="appear"><button type="button" class="themebtn" style="width:32px;height:32px"></button></div>')
    .replace('<div class="fk" id="fk" data-block="bell"></div>', '<div class="fk" id="fk" data-block="bell"><button type="button" class="fkb" style="width:32px;height:32px"></button></div>');

test('the narrow-screen block gives the keel header its own 16px padding', () => {
    const at = CSS.indexOf('@media (max-width:999px){');
    const media = CSS.slice(at, CSS.indexOf('\n}', at));
    assert.match(media, /:root\[data-style=keel\] \.mast\{padding-left:16px;padding-right:16px\}/);
});

test('the keel header padding is 16px at 305px and the stand-in page does not overflow @slow', { skip }, () => {
    const got = probe({
        viewport: '305,900',
        css: ['station.css'],
        body: HEADER + '<div class="shell"><aside id="nav"></aside><main class="page" id="page"></main></div>',
        measure: 'function () { var de = document.documentElement; return { sw: de.scrollWidth, cw: de.clientWidth,'
            + ' pl: getComputedStyle(document.querySelector(".mast")).paddingLeft }; }',
    });
    // The stand-in header fits at 305px with or without the rule; only the padding assertion
    // exercises the change. The no-overflow checks below are a sanity check, not proof of a scroll fix.
    assert.equal(got.out.pl, '16px');
    assert.ok(!got.layout.overflow.includes('page'), JSON.stringify(got.layout) + ' ' + JSON.stringify(got.out));
    assert.ok(got.out.sw <= got.out.cw, 'scrollWidth ' + got.out.sw + ' over clientWidth ' + got.out.cw);
});
