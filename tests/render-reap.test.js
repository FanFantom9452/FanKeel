'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const reap = require('../lib/reap.js');
const { browserEnv, launchArgs, findBrowser } = require('../scripts/render.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('browserEnv drops __COMPAT_LAYER and keeps the rest', () => {
    const env = browserEnv({ __COMPAT_LAYER: 'DetectorsAppHealth', A: '1' });
    assert.equal('__COMPAT_LAYER' in env, false);
    assert.equal(env.A, '1');
});

test('launchArgs tells Edge not to relaunch, and leaves Chrome alone', () => {
    assert.ok(launchArgs('C:\\E\\msedge.exe', 'C:\\T\\p', '800,600').includes('--edge-skip-compat-layer-relaunch'));
    assert.ok(!launchArgs('C:\\G\\chrome.exe', 'C:\\T\\p', '800,600').includes('--edge-skip-compat-layer-relaunch'));
    assert.ok(launchArgs('chrome', 'C:\\T\\p', '800,600').includes('--user-data-dir=C:\\T\\p'));
});

test('--max refuses a value that is not a positive number', () => {
    const r = spawnSync(process.execPath, [RENDER, 'x.html', '--max', '0'], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--max takes seconds/);
});

test('@slow no browser outlives a render, even under the compat layer that makes Edge relaunch', { skip: process.platform !== 'win32' || !findBrowser() }, () => {
    const dir = tmp('fankeel-reaptest-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><title>x</title><p id="a">hi</p>');
    // The profile goes under this test's own dir, so a browser another test
    // file or session is running cannot be mistaken for one this run left.
    const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', path.join(dir, 'out')], {
        encoding: 'utf8', windowsHide: true, timeout: 120000,
        env: Object.assign({}, process.env, { __COMPAT_LAYER: 'DetectorsAppHealth', TEMP: dir, TMP: dir }),
    });
    assert.equal(r.status, 0, r.stderr);
    const mine = reap.select(reap.processes(), { now: Date.now() }).filter((p) => p.cmd.toLowerCase().includes(dir.toLowerCase()));
    assert.deepEqual(mine.map((p) => p.cmd), []);
});

test('@slow the --max timer stops the run and leaves no browser behind', { skip: process.platform !== 'win32' || !findBrowser() }, () => {
    const dir = tmp('fankeel-reaptest-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><title>x</title><p id="a">hi</p>');
    const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--max', '0.05', '--out', path.join(dir, 'out')], {
        encoding: 'utf8', windowsHide: true, timeout: 120000,
        env: Object.assign({}, process.env, { TEMP: dir, TMP: dir }),
    });
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /stopped after/);
    const mine = reap.select(reap.processes(), { now: Date.now() }).filter((p) => p.cmd.toLowerCase().includes(dir.toLowerCase()));
    assert.deepEqual(mine.map((p) => p.cmd), []);
});
