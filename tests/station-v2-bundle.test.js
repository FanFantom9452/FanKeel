'use strict';
// station-v2 design §2: `npm --prefix station-ui run build` writes exactly three files into
// assets/station-v2/; index.html loads app.js as a classic script by a relative path, so the same
// file opens from file:// and from `serve`; app.js is an IIFE with no import/export, no
// import.meta and no import(). The file:// tests open the page in a real browser.
// 2026-11-18 station rework: the shell is five rows plus 設定, home/live merged into 現在, and old
// hashes (#/home, #/live, #/list, #/p/<name>, #/weekly[/<date>]) land on the new pages.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const DIR = path.join(__dirname, '..', 'assets', 'station-v2');
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');
const NO_BROWSER = !findBrowser() && 'no Chromium-family browser (set FANKEEL_BROWSER)';

// The DOM a headless Chromium holds after running the page from file:// (plus `hash`) for three virtual seconds.
function domFromFile(hash = '') {
    const browser = findBrowser();
    const profile = tmp('fankeel-v2-chrome-');
    const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + profile,
        '--virtual-time-budget=3000', '--dump-dom', pathToFileURL(path.join(DIR, 'index.html')).href + hash],
    { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.error, undefined, String(r.error));
    return r.stdout;
}

// The distinct hrefs of the links the shell marks aria-current="page" (side nav, tab bar, header 設定).
const markedHrefs = (dom) => [...new Set([...dom.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)]
    .map((m) => (m[0].match(/href="([^"]*)"/) || [])[1]))];

test('assets/station-v2 holds exactly index.html, app.js and app.css', () => {
    assert.deepEqual(fs.readdirSync(DIR).sort(), ['app.css', 'app.js', 'index.html']);
});

test('index.html loads app.css and app.js by relative path, app.js as a classic script', () => {
    const html = read('index.html');
    assert.match(html, /<link rel="stylesheet" href="app\.css">/);
    assert.match(html, /<script src="app\.js"><\/script>/);
    assert.doesNotMatch(html, /type="module"/);
});

test('app.js is a classic script: no import/export, no import.meta, no import(), no process.env', () => {
    const js = read('app.js');
    assert.doesNotThrow(() => new vm.Script(js, { filename: 'app.js' }), 'app.js does not parse as a classic script');
    assert.doesNotMatch(js, /import\.meta/);
    assert.doesNotMatch(js, /\bimport\s*\(/);
    assert.doesNotMatch(js, /process\.env/);
});

test('index.html opened from file:// runs app.js and React draws the page', { skip: NO_BROWSER }, () => {
    assert.match(domFromFile(), /data-v2-ready="1"/);
});

test('app.js carries every data-block and data-action the shell, 現在 and pages draw', () => {
    const js = read('app.js');
    const SHELL = ['shell-header', 'shell-brand', 'hex6', 'side-nav', 'gate-drawer', 'cmdk-palette', 'toast', 'open-gate', 'send', 'undo'];
    const NOW = ['now-page', 'now-kpi', 'now-card-blocked'];
    const FLOWS = ['answer', 'compare', 'clear-stale', 'open-todo', 'open-doc', 'reply', 'pair'];
    for (const b of [...SHELL, ...NOW, ...FLOWS]) {
        assert.match(js, new RegExp('["\'`]' + b + '["\'`]'), b);
    }
    // Home and List are gone: their blocks must not ship any more.
    for (const b of ['home', 'home-waiting']) {
        assert.doesNotMatch(js, new RegExp('data-block["\'`]?\\s*[:=]\\s*["\'`]' + b + '["\'`]'), b + ' still ships');
    }
});

test('NOTICE.md names the v2 bundle and every package built into it', () => {
    const notice = fs.readFileSync(path.join(__dirname, '..', 'NOTICE.md'), 'utf8');
    assert.match(notice, /## Station v2 bundle/);
    assert.ok(notice.includes('`assets/station-v2/app.js`'));
    const dev = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'station-ui', 'package.json'), 'utf8')).devDependencies;
    const BUILD_ONLY = new Set(['vite', '@vitejs/plugin-react', '@tailwindcss/vite', 'typescript', 'vitest', 'jsdom', 'shadcn']);
    const shipped = Object.keys(dev).filter((n) => !BUILD_ONLY.has(n) && !n.startsWith('@types/') && !n.startsWith('@testing-library/'));
    for (const n of shipped) assert.ok(notice.includes('`' + n + '`'), n + ' is bundled but not in NOTICE.md');
});

test('index.html opened from file:// draws the shell with the hexagon brand and says the station cannot be read', { skip: NO_BROWSER }, () => {
    const dom = domFromFile();
    assert.match(dom, /data-block="shell-header"/);
    assert.match(dom, /data-block="shell-brand"[\s\S]*?data-glyph="hex6"/);
    assert.match(dom, /data-block="now-card-blocked"[\s\S]*data-state="error"/);
});

// [hash opened, href of the one page the shell marks]
const HOPS = [
    ['', '#/'], ['#/home', '#/'], ['#/live', '#/'],
    ['#/list', '#/sessions'], ['#/p/fankeel', '#/projects'],
    ['#/weekly', '#/docs'], ['#/weekly/2026-11-14', '#/docs'],
    ['#/settings', '#/settings'],
];

test('old hashes land on the new pages: the built shell marks exactly that page', { skip: NO_BROWSER }, () => {
    for (const [hash, want] of HOPS) {
        const marked = markedHrefs(domFromFile(hash));
        assert.deepEqual(marked, [want], (hash || '(none)') + ' marks ' + JSON.stringify(marked));
    }
});

module.exports = { domFromFile };
