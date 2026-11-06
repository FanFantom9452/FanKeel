'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser } = require('../lib/browser.js');
const { INIT } = require('../lib/stable.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('the init script freezes Date, stops animation and masks data-render-mask', () => {
    assert.match(INIT, /Date\.now|F\.now/);
    assert.match(INIT, /animation:none!important/);
    assert.match(INIT, /\[data-render-mask\]\{visibility:hidden!important\}/);
});

test('an animation, Date.now() and a data-render-mask element shoot the same twice @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stable-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><style>@keyframes s{from{margin-left:0}to{margin-left:90px}}#a{animation:s 2s infinite;width:20px;height:20px;background:#c00}</style>'
        + '<div id="a"></div><p id="t"></p><p data-render-mask id="m"></p>'
        + '<script>document.getElementById("t").textContent=String(Date.now());document.getElementById("m").textContent=String(Math.random())</script>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const shoot = (out) => {
        const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', out], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
        assert.equal(r.status, 0, r.stderr + r.stdout);
        return fs.readFileSync(path.join(out, 'guest', 'p.png'));
    };
    assert.ok(shoot(path.join(dir, 'one')).equals(shoot(path.join(dir, 'two'))), 'two shots differ');
});
