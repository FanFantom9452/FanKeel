'use strict';
// render-15, first state: a page in .fankeel/render.json may declare `contrast`
// (more | less), and --contrast does the same for one page; render.js sends it
// as prefers-contrast through Emulation.setEmulatedMedia. A page without it sends what it sent before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser, mediaFeatures, contrastOf } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'render.js');
const run = (args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
const NO_BROWSER = findBrowser() ? false : 'no Chromium-family browser on this machine';
const PAGE = '<!DOCTYPE html><html><body><div id="o"></div><script>'
    + 'document.getElementById("o").textContent = "C-" + (matchMedia("(prefers-contrast: more)").matches ? "MORE" : matchMedia("(prefers-contrast: less)").matches ? "LESS" : "PLAIN");'
    + '</script></body></html>\n';

test('a page with no contrast sends the media features it sent before', () => {
    assert.deepEqual(mediaFeatures({}), [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    assert.deepEqual(mediaFeatures({ theme: 'dark' }), [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'dark' }]);
});

test('a contrast adds prefers-contrast last', () => {
    assert.deepEqual(mediaFeatures({ theme: 'light', contrast: 'more' }), [
        { name: 'prefers-reduced-motion', value: 'reduce' },
        { name: 'prefers-color-scheme', value: 'light' },
        { name: 'prefers-contrast', value: 'more' },
    ]);
});

test('contrastOf reads more and less per page and refuses anything else naming the page', () => {
    const conf = (c) => JSON.stringify({ pages: [{ name: 'a', url: 'a.html', contrast: c }, { name: 'b', url: 'b.html' }], roles: [{ name: 'guest' }] });
    assert.deepEqual([...contrastOf(conf('more'))], [['a', 'more']]);
    assert.deepEqual([...contrastOf(conf('less'))], [['a', 'less']]);
    assert.throws(() => contrastOf(conf('high')), /^Error: render.json: pages\[0\] \("a"\) has a `contrast` that is not more or less$/);
});

test('--contrast and a bad render.json contrast are refused before a browser is looked for', () => {
    const a = run(['--contrast', 'high', 'x.html']);
    assert.equal(a.status, 2);
    assert.match(a.stderr, /--contrast takes more or less/);
    const dir = tmp('fankeel-render-contrast-');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'a', url: 'a.html', contrast: 'high' }], roles: [{ name: 'guest' }] }));
    const b = spawnSync(process.execPath, [CLI, '--config', cfg, '--out', dir], { encoding: 'utf8', windowsHide: true, timeout: 60000, env: Object.assign({}, process.env, { FANKEEL_BROWSER: path.join(dir, 'no-browser.exe'), FANKEEL_NO_FALLBACK: '1' }) });
    assert.equal(b.status, 2, b.stderr);
    assert.match(b.stderr, /has a `contrast` that is not more or less/);
});

test('the repo render.json shoots one page at prefers-contrast: more', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8');
    assert.equal(contrastOf(text).get('now-contrast'), 'more');
});

test('in a browser: a declared contrast reaches matchMedia and the index row; an undeclared page reads no preference @slow', { skip: NO_BROWSER }, () => {
    const dir = tmp('fankeel-render-contrast-');
    fs.writeFileSync(path.join(dir, 'p.html'), PAGE);
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'plain', url: 'p.html' }, { name: 'more', url: 'p.html', contrast: 'more' }], roles: [{ name: 'guest' }] }));
    const r = run(['--config', cfg, '--out', path.join(dir, 'out')]);
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'out', 'index.json'), 'utf8')).cells;
    const by = Object.fromEntries(rows.map((c) => [c.page, c]));
    assert.equal(by.more.contrast, 'more');
    assert.equal(by.plain.contrast, undefined);
    assert.match(fs.readFileSync(by.more.html, 'utf8'), /C-MORE/);
    assert.match(fs.readFileSync(by.plain.html, 'utf8'), /C-PLAIN/);
    const one = run([path.join(dir, 'p.html'), '--out', path.join(dir, 'one'), '--contrast', 'less']);
    assert.equal(one.status, 0, one.stderr);
    assert.match(fs.readFileSync(path.join(dir, 'one', 'render.html'), 'utf8'), /C-LESS/);
});
