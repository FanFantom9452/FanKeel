'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify, ratio } = require('../lib/probes/a11y.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const raw = (o) => Object.assign({ reflow: { sw: 320, cw: 320 }, focus: [], contrast: [], targets: [], motion: { declared: 0, media: false } }, o);

test('a page wider than 320 at 320 is a reflow error', () => {
    assert.deepEqual(classify(raw({ reflow: { sw: 400, cw: 320 } })).errors.map((e) => e.check), ['reflow']);
    assert.deepEqual(classify(raw({ reflow: { sw: 321, cw: 320 } })).errors, []);
});

test('a focusable with no indicator is a focus-visible error', () => {
    const got = classify(raw({ focus: [{ sel: 'button#go', indicator: false }, { sel: 'a#ok', indicator: true }] }));
    assert.deepEqual(got.errors, [{ check: 'focus-visible', sel: 'button#go', detail: 'no outline, shadow or colour change when focused' }]);
    assert.deepEqual(got.findings, ['focus-visible button#go: no outline, shadow or colour change when focused']);
});

test('contrast below 4.5:1 (3:1 for large text) is an error, per state', () => {
    assert.ok(Math.abs(ratio([0, 0, 0], [255, 255, 255]) - 21) < 0.01);
    const got = classify(raw({ contrast: [
        { sel: 'p#a', state: 'default', fg: [119, 119, 119], bg: [255, 255, 255], large: false },
        { sel: 'h1#b', state: 'default', fg: [119, 119, 119], bg: [255, 255, 255], large: true },
    ] }));
    assert.deepEqual(got.errors.map((e) => [e.check, e.sel]), [['contrast', 'p#a']]);
});

test('a target under 44x44 is a tap-target error; two targets under 8px apart are tap-spacing', () => {
    const t = (sel, x, y, w, h) => ({ sel, x, y, w, h });
    const got = classify(raw({ targets: [t('a', 0, 0, 30, 30), t('b', 0, 100, 44, 44), t('c', 50, 100, 44, 44)] }));
    assert.deepEqual(got.errors.map((e) => [e.check, e.sel]), [['tap-target', 'a'], ['tap-spacing', 'b|c']]);
});

test('motion declared over 200ms with no prefers-reduced-motion rule is an error', () => {
    assert.deepEqual(classify(raw({ motion: { declared: 2, media: false } })).errors.map((e) => e.check), ['reduced-motion']);
    assert.deepEqual(classify(raw({ motion: { declared: 2, media: true } })).errors, []);
});

// Before the probe existed the same run wrote no `a11y` key at all, so the two
// entries below were never in index.json (the condition's "before" half).
test('a button with outline:none and a 400px block at width 320 give two errors in index.json @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-a11y-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><button id="b" style="outline:none;border:0;background:#eee">go</button><div data-block="wide" style="width:400px;height:20px;background:#ccc"></div></body>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const checks = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0].a11y.errors.map((e) => e.check);
    assert.ok(checks.includes('focus-visible') && checks.includes('reflow'), checks.join(','));
});
