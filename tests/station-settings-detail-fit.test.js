'use strict';
// station-94: the English #/settings/detail/archive page must not scroll sideways past v9-page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');
const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const DIR = 'F:\\proj';
// index.html's stylesheets in its order. The page sits in the shell's <main>: that
// column, not the bare viewport, is the width v9-page really gets.
const CSS = ['station.css', 'tip.css', 'live-page.css', 'sessions-page.css', 'projects-page.css', 'project-page.css', 'session-page.css',
    'session-dispatch.css', 'session-talk.css', 'diagram.css', 'docs-page.css', 'settings-page.css', 'settings-steps.css', 'settings-detail.css',
    'weekly-page.css', 'days-page.css'];
function html() {
    const p = page(['settings-page.js', 'settings-steps.js', 'settings-detail.js'], {
        profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: { [DIR]: { values: {}, sources: {}, unreadable: [] } } },
        profileSpec: { keys: {}, efforts: [], agents: [], set: { machine: {}, projects: {} } }, nonce: 'n' });
    p.win.FK_I18N = { lang: 'en' };
    const D = p.M['settings-detail.js']; D.reset();
    return '<div class="shell"><aside id="nav"></aside><main class="page" id="page">'
        + D.page(p.win.STATION, { hash: '#/settings/detail/archive', serve: true, configDir: 'C:\\cfg', redraw() {} }) + '</main></div>';
}
for (const vp of ['1600,1000', '1280,800', '900,800', '390,800']) {
    test('English #/settings/detail/archive does not overflow v9-page sideways at ' + vp + ' @slow', { skip }, () => {
        const got = probe({ viewport: vp, css: CSS, body: html() });
        assert.ok(!got.layout.overflow.includes('v9-page x'), JSON.stringify(got.layout.overflow));
    });
}

// A quick/global settings question's "?" tip (.qk-qh) is a shrink-to-fit box hanging off its
// container's left edge. settings-detail.css's .v9-help .v9-tip sets right:-12px, which the
// .qk-qh rule must cancel, else left:0 + right:-12px + width:auto stretches the box past the edge.
test('a .qk-qh help tip shrinks to its text and stays inside its container @slow', { skip }, () => {
    const body = '<div class="shell"><main class="page"><div class="qk"><div class="qk-q"><div class="qk-qh" id="qh"><h3 class="qk-qt">Q</h3>'
        + '<span class="v9-help"><button type="button" class="v9-qm" aria-expanded="true">?</button>'
        + '<span class="v9-tip" role="tooltip" id="tip">Short why</span></span></div></div></div></main></div>';
    const got = probe({
        viewport: '1280,800', css: CSS, body,
        measure: 'function () { var q = document.getElementById("qh").getBoundingClientRect(), t = document.getElementById("tip").getBoundingClientRect();'
            + ' return { qr: q.right, qw: q.width, tr: t.right, tw: t.width }; }',
    });
    const o = got.out;
    assert.ok(o.tr <= o.qr + 0.5, 'tip reaches past the container: ' + JSON.stringify(o));
    assert.ok(o.tw < o.qw - 20, 'tip stretched to the container: ' + JSON.stringify(o));
});

// This test guards the base rule at assets/station/settings-detail.css:93 (.v9-help .v9-tip, max-width:
// min(380px,calc(100vw - 48px))), which clamps an opened tip at 390. The @media(max-width:900px) rule at
// :267 is redundant at 390, so this test does not cover it. Tips are visibility:hidden until opened, so a
// hidden one never widens v9-page: open every one and measure the tip itself.
test('an opened .v9-tip stays inside a 390px viewport @slow', { skip }, () => {
    const got = probe({
        viewport: '390,800', css: CSS, body: html(),
        measure: 'function () { var qs = document.querySelectorAll(".v9-help .v9-qm"); if (!qs.length) return { n: 0 };'
            + ' var worst = { l: 1e9, r: -1e9 };'
            + ' for (var i = 0; i < qs.length; i++) { qs[i].setAttribute("aria-expanded", "true");'
            + ' var t = qs[i].nextElementSibling.getBoundingClientRect(); worst.l = Math.min(worst.l, t.left); worst.r = Math.max(worst.r, t.right); }'
            + ' return { n: qs.length, l: worst.l, r: worst.r, vw: document.documentElement.clientWidth }; }',
    });
    const o = got.out;
    assert.ok(o.n > 0, 'no .v9-help on the page: ' + JSON.stringify(o));
    assert.ok(o.l >= 0 && o.r <= o.vw, 'tip leaves the viewport: ' + JSON.stringify(o));
});
