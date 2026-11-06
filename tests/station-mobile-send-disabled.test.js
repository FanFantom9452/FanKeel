'use strict';
// The answer sheet's send button is disabled until every question has an answer, and the browser
// lays the disabled button out differently from the enabled one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const P = require('../assets/station/mobile.js');
const { findBrowser } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const NO_BROWSER = findBrowser() ? false : 'no Chromium-family browser on this machine';
const PLAIN = [{ question: 'Q1', multiSelect: false, options: [{ label: 'A', description: 'a' }, { label: 'B', description: 'b' }] }];
const REC = [{ question: 'Q1', multiSelect: false, options: [{ label: 'A (Recommended)', description: 'a' }, { label: 'B', description: 'b' }] }];
const btn = (html) => /<button type="submit" class="cta" data-action="answer"([^>]*)>/.exec(html)[1];

test('gateForm: no option ticked, the send button is disabled', () => {
    assert.match(btn(P.gateForm('g1', PLAIN, {})), /\bdisabled\b/);
});

test('gateForm: a recommended option is pre-ticked, so the send button is enabled', () => {
    assert.doesNotMatch(btn(P.gateForm('g1', REC, {})), /disabled/);
});

test('gateSync: ticking an option enables the button, an empty own-answer box disables it again', () => {
    const el = (name, value, checked, own) => ({ name, value, checked, getAttribute: (k) => (k === 'data-own' ? own : null) });
    const send = { disabled: true };
    const inputs = [el('q0', 'A', false, null), el('q0', '__other', false, null), el('', '', false, '0')];
    const form = { querySelectorAll: () => inputs, querySelector: () => send };
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, true);
    inputs[0].checked = true;
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, false);
    inputs[0].checked = false;
    inputs[1].checked = true;
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, true, '__other ticked with no text is no answer');
    inputs[2].value = '自己的答案';
    P.gateSync(form, PLAIN);
    assert.equal(send.disabled, false);
});

test('the browser lays the disabled send button out differently from the enabled one @slow', { skip: NO_BROWSER }, () => {
    const dir = tmp('fankeel-send-disabled-');
    const css = (f) => '<link rel="stylesheet" href="' + pathToFileURL(path.join(__dirname, '..', 'assets', 'station', f)) + '">';
    const page = '<!DOCTYPE html><html data-style="keel"><head><meta charset="utf-8">' + css('station.css') + css('mobile.css') + '</head><body class="m">'
        + P.gateForm('off', PLAIN, {}) + P.gateForm('on', REC, {}) + '<pre id="o"></pre><script>'
        + 'var b = document.querySelectorAll(".cta"), s = function (e) { var c = getComputedStyle(e); return c.backgroundColor + "~" + c.color + "~" + e.disabled; };'
        + 'document.getElementById("o").textContent = "R@" + s(b[0]) + "@" + s(b[1]) + "@";'
        + '</script></body></html>\n';
    const file = path.join(dir, 'p.html');
    fs.writeFileSync(file, page);
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), file, '--out', path.join(dir, 'out'), '--viewport', '412,800'], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    const dom = fs.readFileSync(r.stdout.trim().split('\n')[1], 'utf8');
    const m = /R@([^@]*)@([^@]*)@/.exec(dom);
    assert.ok(m, 'the page measured itself');
    const [offBg, offInk, offDis] = m[1].split('~');
    const [onBg, onInk, onDis] = m[2].split('~');
    assert.equal(offDis, 'true');
    assert.equal(onDis, 'false');
    assert.notEqual(offBg, onBg, 'disabled background differs from enabled');
    assert.notEqual(offInk, onInk, 'disabled text colour differs from enabled');
});
