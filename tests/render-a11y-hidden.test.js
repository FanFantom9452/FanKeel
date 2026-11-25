'use strict';
// render-11: a Radix modal sets aria-hidden (or inert) on everything behind it, and a
// disabled control takes neither focus nor a tap. The probe counted them anyway, so m-ask,
// m-scope and m-drawer always carried focus-visible and tap findings that were not real.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

// No outline, no change on focus, 20x20: a focus-visible and a tap-target error wherever it is counted.
const BAD = 'style="outline:none;border:0;background:#eee;color:#000;width:20px;height:20px"';

function a11yOf(html) {
    const dir = tmp('fankeel-a11y-hidden-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8">' + html);
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0].a11y;
}

test('controls under aria-hidden or inert, and disabled ones, are no focus or tap target; the open dialog\'s still are @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const got = a11yOf('<body style="margin:0">'
        + '<div aria-hidden="true"><button id="behind" ' + BAD + '>a</button></div>'
        + '<div inert><button id="frozen" ' + BAD + '>b</button></div>'
        + '<button id="off" disabled ' + BAD + '>c</button>'
        + '<div role="dialog"><button id="inside" ' + BAD + '>d</button></div>'
        + '</body>');
    const named = (id) => got.errors
        .filter((e) => /^(focus-visible|tap-target|tap-spacing)$/.test(e.check) && e.sel.split('|').includes('button#' + id))
        .map((e) => e.check)
        .sort();
    for (const id of ['behind', 'frozen', 'off']) assert.deepEqual(named(id), [], id + ': ' + got.findings.join('; '));
    assert.deepEqual(named('inside'), ['focus-visible', 'tap-target'], got.findings.join('; '));
});

// A closed <details> keeps its content's rect non-zero, but that content cannot take focus(), so every control in it read as "no indicator".
test('a control inside a closed details is out of reach; an open details\' and a closed details\' own summary still are @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const got = a11yOf('<body style="margin:0">'
        + '<details><summary tabindex="0" id="sum" ' + BAD + '>s</summary><button id="shut" ' + BAD + '>a</button></details>'
        + '<details open><summary>o</summary><button id="ajar" ' + BAD + '>b</button></details>'
        + '</body>');
    const named = (id) => got.errors
        .filter((e) => /^(focus-visible|tap-target|tap-spacing)$/.test(e.check) && e.sel.split('|').some((s) => s.endsWith('#' + id)))
        .map((e) => e.check)
        .sort();
    assert.deepEqual(named('shut'), [], got.findings.join('; '));
    assert.deepEqual(named('ajar'), ['focus-visible', 'tap-target'], got.findings.join('; '));
    assert.ok(named('sum').includes('focus-visible'), got.findings.join('; '));
});

// A scroll container clips what is scrolled out of it, but the rect stays non-zero: the probe paired such a row with a control outside the container and reported spacing nobody can see or tap.
test('a control scrolled out of an overflow container is no tap target or spacing; one still in view is @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const SIZED = 'style="position:absolute;outline:none;border:0;background:#eee;color:#000;width:50px;height:50px;';
    const got = a11yOf('<body style="margin:0">'
        + '<button id="anchor" ' + SIZED + 'left:0;top:0">a</button>'
        + '<div id="box" style="position:absolute;top:56px;left:0;width:300px;height:100px;overflow:auto"><div style="position:relative;height:600px">'
        + '<button id="gone" ' + SIZED + 'left:54px;top:0">b</button>'
        + '<button id="seen" ' + SIZED + 'left:54px;top:40px">c</button>'
        + '<button id="tiny" style="position:absolute;left:0;top:400px;width:20px;height:20px">d</button>'
        + '</div></div><script>document.getElementById("box").scrollTop = 40;</script>'
        + '</body>');
    const named = (id) => got.errors
        .filter((e) => /^(tap-target|tap-spacing)$/.test(e.check) && e.sel.split('|').includes('button#' + id))
        .map((e) => e.check);
    assert.deepEqual(named('gone'), [], got.findings.join('; '));
    assert.deepEqual(named('tiny'), [], got.findings.join('; '));
    assert.deepEqual(named('seen'), ['tap-spacing'], got.findings.join('; '));
});
