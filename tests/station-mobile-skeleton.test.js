'use strict';
// design-9, guide rule 5: the home screen draws a skeleton while the first /station/mobile.json is on its way.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const NOW = new Date(2026, 10, 7, 9, 0).getTime();
const APP = () => ({ mode: 'app', draft: '', open: {}, note: '', sheet: false, photos: [], over: false, lim: false });

test('skeleton: no data yet on the home route draws three placeholder rows and says it is busy', () => {
    const html = P.screen(null, P.parseRoute(''), NOW, APP());
    assert.equal((html.match(/class="sk-row"/g) || []).length, 3);
    assert.match(html, /aria-busy="true"/);
    assert.match(html, /class="vh">[^<]+<\/span>/);
});

test('skeleton: once the data is here the placeholder is gone', () => {
    const html = P.screen({ host: 'pc', at: NOW, gates: [], tasks: [], stopped: [], done: [] }, P.parseRoute(''), NOW, APP());
    assert.doesNotMatch(html, /sk-row/);
});

test('skeleton: the pair and offline screens never get it', () => {
    assert.doesNotMatch(P.screen(null, null, NOW, { mode: 'pair', camera: false }), /sk-row/);
    assert.doesNotMatch(P.screen(null, null, NOW, { mode: 'off', host: 'pc' }), /sk-row/);
});

test('skeleton: the pulse stops under reduced motion', () => {
    assert.match(css, /\.sk-b\{[^}]*animation:sk /);
    assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\.sk-b\{animation:none\}\}/);
});

test('skeleton: booting the page paints it at once, before mobile.json has answered', () => {
    const { boot } = require('./mobile-dom');
    // The harness answers fetch on a later tick, so #app read synchronously is the first paint.
    const page = boot('', { home: { host: 'pc', at: NOW, gates: [], tasks: [], stopped: [], done: [] } });
    assert.match(page.app.innerHTML, /sk-row/);
});
