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
for (const vp of ['1600,1000', '1280,800', '900,800']) {
    test('English #/settings/detail/archive does not overflow v9-page sideways at ' + vp + ' @slow', { skip }, () => {
        const got = probe({ viewport: vp, css: CSS, body: html() });
        assert.ok(!got.layout.overflow.includes('v9-page x'), JSON.stringify(got.layout.overflow));
    });
}
