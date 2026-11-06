'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser, NONE_FOUND } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const touch = (...p) => { const f = path.join(...p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, ''); return f; };

test('CHROME_PATH and PUPPETEER_EXECUTABLE_PATH are tried, in that order, after FANKEEL_BROWSER', () => {
    const d = tmp('fankeel-browser-');
    const a = touch(d, 'a'); const b = touch(d, 'b');
    assert.equal(findBrowser({ env: { CHROME_PATH: a, PUPPETEER_EXECUTABLE_PATH: b }, platform: 'linux', home: d }), a);
    assert.equal(findBrowser({ env: { PUPPETEER_EXECUTABLE_PATH: b }, platform: 'linux', home: d }), b);
    assert.equal(findBrowser({ env: { FANKEEL_BROWSER: b, CHROME_PATH: a }, platform: 'linux', home: d }), b);
});

test('Windows: Chrome under LOCALAPPDATA, then the newest ms-playwright build', () => {
    const d = tmp('fankeel-browser-');
    const pw = touch(d, 'ms-playwright', 'chromium-1100', 'chrome-win', 'chrome.exe');
    const newer = touch(d, 'ms-playwright', 'chromium-1200', 'chrome-win', 'chrome.exe');
    assert.equal(findBrowser({ env: { LOCALAPPDATA: d }, platform: 'win32', home: d }), newer);
    fs.rmSync(path.dirname(path.dirname(newer)), { recursive: true });
    assert.equal(findBrowser({ env: { LOCALAPPDATA: d }, platform: 'win32', home: d }), pw);
    const own = touch(d, 'Google', 'Chrome', 'Application', 'chrome.exe');
    assert.equal(findBrowser({ env: { LOCALAPPDATA: d }, platform: 'win32', home: d }), own);
});

test('Linux: ~/.cache/ms-playwright and ~/.cache/puppeteer', () => {
    const d = tmp('fankeel-browser-');
    const pup = touch(d, '.cache', 'puppeteer', 'chrome', 'linux-131.0.1', 'chrome-linux64', 'chrome');
    assert.equal(findBrowser({ env: { PATH: '' }, platform: 'linux', home: d }), pup);
    const pw = touch(d, '.cache', 'ms-playwright', 'chromium-1100', 'chrome-linux', 'chrome');
    assert.equal(findBrowser({ env: { PATH: '' }, platform: 'linux', home: d }), pw);
});

test('macOS: ~/Library/Caches/ms-playwright and ~/.cache/puppeteer', () => {
    const d = tmp('fankeel-browser-');
    const pw = touch(d, 'Library', 'Caches', 'ms-playwright', 'chromium-1100', 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium');
    assert.equal(findBrowser({ env: {}, platform: 'darwin', home: d }), pw);
});

test('FANKEEL_NO_FALLBACK=1 turns every lookup off but FANKEEL_BROWSER', () => {
    const d = tmp('fankeel-browser-');
    const a = touch(d, 'a');
    assert.equal(findBrowser({ env: { FANKEEL_NO_FALLBACK: '1', CHROME_PATH: a }, platform: 'linux', home: d }), null);
});

test('with none found, the command names npx playwright install chromium and exits non-zero', () => {
    assert.match(NONE_FOUND, /npx playwright install chromium/);
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), 'x.html'], { encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { FANKEEL_NO_FALLBACK: '1', FANKEEL_BROWSER: path.join(tmp('fankeel-browser-'), 'none') }) });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /npx playwright install chromium/);
});
