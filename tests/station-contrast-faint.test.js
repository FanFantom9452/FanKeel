'use strict';
// station-a11y-1: text set in --faint read 2.82:1 on the dark panel, and the
// compare tray's hint read 4.03:1 over its amber tint. Both need 4.5:1.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ratio } = require('../lib/probes/a11y.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const read = (f) => fs.readFileSync(path.join(ASSETS, f), 'utf8');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const block = (css, head) => { const at = css.indexOf(head); return css.slice(at, css.indexOf('}', at)); };
const token = (b, name) => new RegExp('--' + name + ':(#[0-9a-fA-F]{6})').exec(b)[1];
const mix = (fg, a, bg) => '#' + [0, 1, 2].map((i) => Math.round(rgb(fg)[i] * a + rgb(bg)[i] * (1 - a)).toString(16).padStart(2, '0')).join('');

const STATION = read('station.css');
const LIGHT = block(STATION, ':root[data-style=keel]{');
const DARK = block(STATION, ':root[data-style=keel][data-theme=dark]{');

test('the palette says what the probe measured: faint is under 4.5, muted and ink2 are over', () => {
    for (const [name, b] of [['light', LIGHT], ['dark', DARK]]) {
        const panel = rgb(token(b, 'panel'));
        assert.ok(ratio(rgb(token(b, 'faint')), panel) < 4.5, name + ' faint');
        assert.ok(ratio(rgb(token(b, 'muted')), panel) >= 4.5, name + ' muted');
    }
    const tint = mix('#f4b72e', 0.16, token(DARK, 'panel'));
    assert.ok(ratio(rgb(token(DARK, 'muted')), rgb(tint)) < 4.5, 'dark muted over the amber tint is the 4.03:1 finding');
    assert.ok(ratio(rgb(token(DARK, 'ink2')), rgb(tint)) >= 4.5, 'ink2 clears it');
});

test('no text rule the probe named is set in --faint, and the tray hint uses --ink2', () => {
    const live = read('live-page.css'), sessions = read('sessions-page.css');
    assert.doesNotMatch(live, /\.sxr>\.sx-usd\.z\{[^}]*color:var\(--faint\)/);
    assert.doesNotMatch(sessions, /\.ss-t td\.r\.z\{[^}]*color:var\(--faint\)/);
    assert.doesNotMatch(sessions, /\.ss-pg \.gap\{[^}]*color:var\(--faint\)/);
    assert.doesNotMatch(STATION, /\.fp-row i\{[^}]*color:var\(--faint\)/);
    assert.match(live, /\.sxr>\.sx-usd\.z\{color:var\(--muted\)\}/);
    assert.match(sessions, /\.ss-t td\.r\.z\{color:var\(--muted\)\}/);
    assert.match(sessions, /\.ss-pg \.gap\{[^}]*color:var\(--muted\)/);
    assert.match(STATION, /\.fp-row i\{[^}]*color:var\(--muted\)/);
    assert.match(sessions, /\.ss-tray \.hint\{[^}]*color:var\(--ink2\)/);
});

test('the weekly table\'s zero cells are set in --muted, not --faint', () => {
    const weekly = read('weekly-page.css');
    assert.doesNotMatch(weekly, /\.wk-t td\.r\.z\{[^}]*color:var\(--faint\)/);
    assert.match(weekly, /\.wk-t td\.r\.z\{color:var\(--muted\);font-weight:500\}/);
});

// The a11y probe measured these cells at 2.82:1 dark / 2.06:1 light while the
// rule already said --muted: that render was of a station still serving the
// --faint stylesheet. Re-rendered from this tree the probe reports no contrast
// finding on weekly, weekly-412, weekly-light, weekly-412-light, so what is left
// to pin is that nothing in the cascade dims the cell and that --muted clears
// 4.5:1 over what the cell sits on: the panel, and the panel under the row's hover wash.
test('the weekly zero cell is not dimmed and --muted clears 4.5:1 on its panel and on the hovered row', () => {
    const weekly = read('weekly-page.css');
    for (const [name, css] of [['weekly-page.css', weekly], ['station.css', STATION]]) {
        for (const m of css.matchAll(/([^{}]*)\{([^}]*)\}/g)) {
            if (/\.wk-t|\bdcard\.wk-list|\.wk\b/.test(m[1]) && /(^|;)\s*opacity\s*:/.test(m[2])) assert.fail(name + ': ' + m[1].trim() + ' sets opacity');
        }
    }
    assert.doesNotMatch(weekly, /\.wk-t[^{]*\.z[^{]*\{[^}]*(opacity|filter)/);
    for (const [name, b] of [['light', LIGHT], ['dark', DARK]]) {
        const panel = token(b, 'panel');
        const w = /--wash:rgba\((\d+),(\d+),(\d+),([.\d]+)\)/.exec(b);
        const hover = mix('#' + [1, 2, 3].map((i) => Number(w[i]).toString(16).padStart(2, '0')).join(''), Number(w[4]), panel);
        assert.ok(ratio(rgb(token(b, 'muted')), rgb(panel)) >= 4.5, name + ' muted on the panel');
        assert.ok(ratio(rgb(token(b, 'muted')), rgb(hover)) >= 4.5, name + ' muted on the hovered row');
    }
});
