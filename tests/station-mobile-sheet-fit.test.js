'use strict';
// station-83: at 680px high the phone's question sheet holds more options than
// fit, its send bar is sticky at the bottom of the scrolling form, and the
// option the reader moves to has to end above the bar, not behind it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const OPTS = Array.from({ length: 8 }, (_, i) => '<label class="opt"><input type="radio" name="q0" value="' + i + '"><span class="rd" aria-hidden="true"></span>'
    + '<span class="opt-l">選項 ' + (i + 1) + '</span><span class="opt-d">一句話說明這個選項會做什麼。</span></label>').join('');
const BODY = '<section class="rs qsh" role="dialog" data-block="m-ask-sheet"><div class="rs-h"><h2>一個問題</h2></div>'
    + '<form class="qsh-f gopts"><fieldset class="opts">' + OPTS + '</fieldset><button type="submit" class="cta">送出</button></form></section>';
const MEASURE = 'function () {'
    + ' var f = document.querySelector(".qsh-f"), cta = f.querySelector(".cta"), opts = f.querySelectorAll(".opt");'
    + ' var c = cta.getBoundingClientRect(), hit = null;'
    + ' for (var i = 0; i < opts.length; i++) { var r = opts[i].getBoundingClientRect(); if (r.bottom > c.top + 1 && r.top < c.top) { hit = opts[i]; break; } }'
    + ' if (!hit) return { error: "no option sits behind the send bar at scrollTop 0", scrolls: f.scrollHeight > f.clientHeight };'
    + ' hit.scrollIntoView({ block: "nearest" });'
    + ' var after = hit.getBoundingClientRect(), bar = cta.getBoundingClientRect();'
    + ' return { sticky: getComputedStyle(cta).position, covered: after.bottom > bar.top + 1, scrolls: f.scrollHeight > f.clientHeight };'
    + ' }';

test('the option the reader scrolls to ends above the sticky send bar at 412x680 @slow', { skip }, () => {
    const got = probe({ body: BODY, css: ['mobile.css'], viewport: '412,680', bodyClass: 'm', measure: MEASURE });
    assert.equal(got.out.error, undefined, JSON.stringify(got.out));
    assert.equal(got.out.sticky, 'sticky');
    assert.equal(got.out.scrolls, true, 'the fixture has to be taller than the sheet');
    assert.equal(got.out.covered, false, 'the option still sits behind the send bar after scrolling to it');
});
