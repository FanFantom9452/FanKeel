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

// station-a11y-3 (render review): every page's own content, measured on the real pages at 305px,
// pushed the page past the viewport. Each rule below is the one that stopped it on that page.
const own = (f) => fs.readFileSync(path.join(ASSETS, f), 'utf8');

test('each page keeps the rule that lets its content shrink to 305px', () => {
    const rules = {
        'live-page.css': /@media \(max-width:640px\)\{[\s\S]*?\.sx-hnote\{min-width:0;white-space:normal\}/,
        'project-page.css': /@media \(max-width:640px\)\{\s*:root\[data-style=keel\] \.dcard\.ph\{grid-template-columns:auto minmax\(0,1fr\)[^}]*\}[\s\S]*\.ptd-tabs\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/,
        'sessions-page.css': /@media \(max-width:480px\)\{\.ss-pts\{grid-template-columns:minmax\(0,1fr\)\}\}/,
        'settings-page.css': /\.sq-trig b\{min-width:0;overflow:hidden;text-overflow:ellipsis;/,
        'days-page.css': /\.dframe\{display:grid;grid-template-columns:minmax\(0,1fr\)[^}]*\}[\s\S]*\.ov\{display:grid;grid-template-columns:minmax\(0,1fr\)/,
        'weekly-page.css': /\.wk-cap\{[^}]*flex-wrap:wrap/,
        'projects-page.css': /@media \(max-width:480px\)\{\.pt\{--pt-cols:minmax\(0,1fr\) 5rem 4\.2rem\}\}/,
        'docs-page.css': /\.dq\{[^}]*min-width:0/,
    };
    for (const [f, re] of Object.entries(rules)) assert.match(own(f), re, f);
    assert.match(CSS, /@media \(max-width:480px\)\{[^@]*:root\[data-style=keel\] \.mast\{gap:4px\}/);
});

// The health table's screen-reader spans are absolutely positioned: with the scroller itself
// static they escape its clip and widen the page, which only showed on the real page.
test('the docs health table scrolls inside its card at 305px without widening the page @slow', { skip }, () => {
    const cols = '<col><col class="c"><col class="c"><col class="c"><col class="c"><col class="c"><col class="c ctx">';
    const row = '<tr><th>project</th>' + '<td><span class="hm-sr">none</span></td>'.repeat(6) + '</tr>';
    const got = probe({
        viewport: '305,900',
        css: ['station.css', 'docs-page.css'],
        body: '<div class="shell"><main class="page" id="page"><div id="dh-body"><table class="dh-t"><colgroup>' + cols + '</colgroup><tbody>' + row + '</tbody></table></div></main></div>',
        measure: 'function () { var de = document.documentElement; var b = document.getElementById("dh-body"); return { sw: de.scrollWidth, cw: de.clientWidth, bsw: b.scrollWidth, bcw: b.clientWidth }; }',
    });
    assert.ok(got.out.bsw > got.out.bcw, 'the table should be wider than its card: ' + JSON.stringify(got.out));
    assert.ok(got.out.sw <= got.out.cw, 'scrollWidth ' + got.out.sw + ' over clientWidth ' + got.out.cw);
});
