'use strict';
// render-13: a control a screen reader cannot name — no text, aria-label,
// aria-labelledby, <label>, title or img alt — is an a11y `name` error.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify } = require('../lib/probes/a11y.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const raw = (o) => Object.assign({ reflow: { sw: 320, cw: 320 }, focus: [], contrast: [], targets: [], motion: { declared: 0, media: false } }, o);

test('a control with no name is a name error; a raw without names gives none', () => {
    const got = classify(raw({ names: [{ sel: 'button#icon' }] }));
    assert.deepEqual(got.errors, [{ check: 'name', sel: 'button#icon', detail: 'no accessible name (no text, aria-label, aria-labelledby, label, title or img alt)' }]);
    assert.deepEqual(got.findings, ['name button#icon: no accessible name (no text, aria-label, aria-labelledby, label, title or img alt)']);
    assert.deepEqual(classify(raw({})).errors, []);
});

test('measured lists seven checks, name last, and the header says seven', () => {
    assert.deepEqual(classify(raw({})).measured, ['reflow', 'focus-visible', 'contrast', 'tap-target', 'tap-spacing', 'reduced-motion', 'name']);
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'probes', 'a11y.js'), 'utf8');
    assert.match(src, /seven checks/);
    assert.doesNotMatch(src, /six checks/);
});

function cells(pages) {
    const dir = tmp('fankeel-a11y-name-');
    const list = pages.map(([name, html]) => {
        const page = path.join(dir, name + '.html');
        fs.writeFileSync(page, '<!doctype html><meta charset="utf-8">' + html);
        return { name, url: page };
    });
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: list, roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 240000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells;
    return (name) => rows.find((c) => c.page === name).a11y;
}

const BTN = 'style="width:60px;height:50px;outline:2px solid #00f;border:0;background:#eee;color:#000"';
const ICON = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/></svg>';
const named = (a11y) => a11y.errors.filter((e) => e.check === 'name').map((e) => e.sel);

test('in a browser: an svg-only button is reported, the same button with aria-label, title or labelledby is not @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const get = cells([
        ['icon', '<body><button id="icon" ' + BTN + '>' + ICON + '</button></body>'],
        ['labelled', '<body><button id="labelled" aria-label="Close" ' + BTN + '>' + ICON + '</button></body>'],
        ['others', '<body><span id="cap">Search</span>'
            + '<button id="by" aria-labelledby="cap" ' + BTN + '>' + ICON + '</button>'
            + '<button id="titled" title="Menu" ' + BTN + '>' + ICON + '</button>'
            + '<a id="pic" href="#x" style="display:inline-block;width:60px;height:50px"><img alt="Home" width="20" height="20" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></a>'
            + '<label for="q">Query</label><input id="q" style="width:120px;height:44px">'
            + '<div role="button" tabindex="0" id="roled" ' + BTN + '>' + ICON + '</div>'
            + '<div aria-hidden="true"><button id="behind" ' + BTN + '>' + ICON + '</button></div>'
            + '</body>'],
        ['broken', '<body><button id="ghost" aria-labelledby="nope" ' + BTN + '>' + ICON + '</button></body>'],
        ['huge', '<body style="margin:0"><p style="position:absolute;margin:0;color:#000;background:#fff">page</p><div role="button" tabindex="0" id="wall" style="width:100vw;height:100vh;outline:2px solid #00f"></div></body>'],
    ]);
    assert.deepEqual(named(get('icon')), ['button#icon']);
    assert.deepEqual(named(get('labelled')), []);
    assert.deepEqual(named(get('others')), ['div#roled'], get('others').findings.join('; '));
    assert.deepEqual(named(get('broken')), []);
    assert.ok(get('broken').unmeasured.some((u) => u.startsWith('name button#ghost:')), get('broken').unmeasured.join('; '));
    assert.deepEqual(named(get('huge')), []);
    assert.ok(get('huge').unmeasured.some((u) => u.startsWith('name div#wall:')), get('huge').unmeasured.join('; '));
    assert.ok(get('icon').measured.includes('name'));
});
