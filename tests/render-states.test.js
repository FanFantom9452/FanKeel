'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify } = require('../lib/probes/states.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('a data block with no variants is missing all three; each variant drawn removes one', () => {
    const raw = (variants) => ({ data: ['list'], variants });
    assert.deepEqual(classify(raw([])).missing, ['list:empty', 'list:loading', 'list:error']);
    assert.deepEqual(classify(raw([{ block: 'list', state: 'empty' }, { block: 'list', state: 'error' }])).missing, ['list:loading']);
    assert.deepEqual(classify(raw(['empty', 'loading', 'error'].map((state) => ({ block: 'list', state })))).missing, []);
});

test('the mockup agent is told to draw the three variants', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-mockup.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(text, /`data-state="empty"`, `"loading"` and `"error"`/);
});

test('only populated is flagged by --states, and drawing the three clears it @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-states-');
    const cfg = path.join(dir, 'render.json');
    const shoot = (body) => {
        const page = path.join(dir, 'p.html');
        fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body>' + body + '</body>');
        fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
        const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', dir, '--states'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
        assert.equal(r.status, 0, r.stderr + r.stdout);
        return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0].states;
    };
    const populated = '<div data-block="list" data-rows="[1,2]"><p>row</p></div>';
    assert.deepEqual(shoot(populated).missing, ['list:empty', 'list:loading', 'list:error']);
    const drawn = ['empty', 'loading', 'error'].map((s) => '<div data-block="list" data-state="' + s + '"><p>' + s + '</p></div>').join('');
    const got = shoot(populated + drawn);
    assert.deepEqual(got.missing, []);
    assert.equal(got.shots.length, 3);
});
