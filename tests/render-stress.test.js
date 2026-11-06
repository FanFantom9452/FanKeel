'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { newOnly, stressText } = require('../lib/probes/stress.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const none = { overflow: [], clipped: [], overlap: [], cutNoTitle: [] };

test('stressText: numbers become 9,999,999, short names 60 characters, long text 2.5 times', () => {
    assert.equal(stressText('1,234'), '9,999,999');
    assert.equal(stressText('Bob').length, 60);
    assert.equal(stressText('x'.repeat(100)).length, 250);
});

test('newOnly keeps only what the stress added', () => {
    const base = Object.assign({}, none, { clipped: ['a x'], overlap: ['a|b'] });
    const stressed = Object.assign({}, none, { clipped: ['a x', 'cell x'], overlap: ['a|b'], cutNoTitle: ['name'] });
    assert.deepEqual(newOnly(base, stressed), { overflow: [], clipped: ['cell x'], overlap: [], cutNoTitle: ['name'] });
});

test('a fixed-width cell that fits "Bob" is clipped by --stress and not before @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stress-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><div data-block="cell" style="width:80px;overflow:hidden;white-space:nowrap">Bob</div></body>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', dir, '--layout', '--stress'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const cell = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0];
    assert.deepEqual(cell.layout.clipped, []);
    assert.deepEqual(cell.stress.added.clipped, ['cell x']);
});
