'use strict';
// station-96: an --act step can press a key, so a real browser can check that
// Esc leaves a drilled-in diagram without closing the docs reader's dialog.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseSteps, KEYS } = require('../lib/act.js');
const { findBrowser } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('parseSteps reads a key step and refuses a key it cannot press, naming the step', () => {
    assert.deepEqual(parseSteps('[{"key":"Escape"},{"key":"Enter"}]'), [{ kind: 'key', key: 'Escape' }, { kind: 'key', key: 'Enter' }]);
    assert.equal(KEYS.Escape, 27);
    for (const text of ['[{"key":"Esc"}]', '[{"key":5}]', '[{"key":""}]']) {
        assert.throws(() => parseSteps(text), { message: /^step 1: key is one of Escape, Enter, Tab, ArrowLeft, ArrowUp, ArrowRight, ArrowDown$/ }, text);
    }
    assert.throws(() => parseSteps('[{"key":"Escape","click":"#a"}]'), { message: /^step 1: names more than one of/ });
});

test('with a browser, a key step reaches the focused element @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-key-');
    const page = path.join(dir, 'page.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><p>key</p>'
        + '<input id="k" onkeydown="this.setAttribute(\'data-k\', event.key)">');
    const steps = path.join(dir, 'steps.json');
    fs.writeFileSync(steps, JSON.stringify([{ click: '#k' }, { key: 'Escape' }, { expect: '#k[data-k="Escape"]', within: 2000 }]));
    const out = path.join(dir, 'out');
    const r = spawnSync(process.execPath, [RENDER, page, '--act', steps, '--out', out, '--size', '800,600'], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    assert.match(fs.readFileSync(path.join(out, 'render.html'), 'utf8'), /data-k="Escape"/);
});
