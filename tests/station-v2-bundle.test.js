'use strict';
// station-v2 design §2: `npm --prefix station-ui run build` writes the bundle into assets/station-v2/;
// index.html loads app.js as a classic script by a relative path, so the same file opens from file://
// and from `serve`. 2026-11-19 station redesign (docs/90-agent/plans/2026-11-19-station-redesign-design.md
// §1, §8): the folder also holds editor.js and review.js, loaded only by 檔案 and 回顧, plus
// editor.css / review.css when those carry CSS — five to seven files; all three scripts are IIFEs with
// no import/export, no import.meta and no import(). The shell is a top bar of four tabs (現在、工作、
// 檔案、回顧) and a gear for 偏好, and every old hash lands on one of them.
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
const CORE = ['app.css', 'app.js', 'editor.js', 'index.html', 'review.js'];
const LAZY_CSS = ['editor.css', 'review.css'];
const SCRIPTS = ['app.js', 'editor.js', 'review.js'];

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

// The distinct hrefs of the top-bar links (data-action="nav-<key>": the four tabs and the 偏好 gear)
// marked aria-current="page". 回顧's own sub-tab links carry aria-current too and are not counted.
const markedHrefs = (dom) => [...new Set([...dom.matchAll(/<a\b[^>]*>/g)].map((m) => m[0])
    .filter((a) => a.includes('aria-current="page"') && a.includes('data-action="nav-'))
    .map((a) => (a.match(/href="([^"]*)"/) || [])[1]))];

test('assets/station-v2 holds the five bundle files, plus editor.css and review.css only', () => {
    const got = fs.readdirSync(DIR).sort();
    for (const n of CORE) assert.ok(got.includes(n), n + ' is not built');
    assert.deepEqual(got.filter((n) => !CORE.includes(n) && !LAZY_CSS.includes(n)), [], 'the build wrote files the station does not serve');
    assert.ok(got.length >= 5 && got.length <= 7, got.join(', '));
});

test('index.html loads app.css and app.js by relative path, app.js as a classic script, and nothing else', () => {
    const html = read('index.html');
    assert.match(html, /<link rel="stylesheet" href="app\.css">/);
    assert.match(html, /<script src="app\.js"><\/script>/);
    assert.doesNotMatch(html, /type="module"/);
    assert.deepEqual([...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]).sort(), ['app.css', 'app.js'], 'editor and review load on demand, not from index.html');
});

for (const name of SCRIPTS) {
    test(name + ' is a classic script: no import/export, no import.meta, no import(), no process.env', () => {
        const js = read(name);
        assert.doesNotThrow(() => new vm.Script(js, { filename: name }), name + ' does not parse as a classic script');
        assert.doesNotMatch(js, /import\.meta/);
        assert.doesNotMatch(js, /\bimport\s*\(/);
        assert.doesNotMatch(js, /process\.env/);
    });
}

test('editor.js and review.js take React from app.js and register themselves on window.__fkLazy', () => {
    for (const name of ['editor.js', 'review.js']) {
        const js = read(name);
        assert.match(js, /__fkShared/, name + ' does not read React from window.__fkShared');
        assert.match(js, /__fkLazy/, name + ' does not register on window.__fkLazy');
    }
    assert.match(read('app.js'), /__fkShared/, 'app.js does not hand React to the lazy bundles');
});

test('a lazy stylesheet, when built, is plain CSS with no Tailwind directive left in it', () => {
    for (const name of LAZY_CSS) {
        if (!fs.existsSync(path.join(DIR, name))) continue;
        assert.doesNotMatch(read(name), /@apply|@tailwind/, name);
    }
});

test('index.html opened from file:// runs app.js and React draws the page', { skip: NO_BROWSER }, () => {
    assert.match(domFromFile(), /data-v2-ready="1"/);
});

test('app.js carries every data-block and data-action the top bar, 現在 and the shared flows draw', () => {
    const js = read('app.js');
    const SHELL = ['shell-header', 'project-switch', 'switch-project', 'top-tabs', 'nav-prefs', 'open-gate', 'open-palette', 'gate-drawer', 'cmdk-palette', 'send', 'undo', 'page-pending', 'lazy-loading', 'prefs-nav', 'theme', 'about', 'hex6'];
    const NOW = ['now-page', 'now-gates', 'list-gates', 'now-runs', 'now-quota', 'now-landed', 'open-review'];
    const FLOWS = ['answer', 'clear-stale', 'pair'];
    for (const b of [...SHELL, ...NOW, ...FLOWS]) {
        assert.match(js, new RegExp('["\'`]' + b + '["\'`]'), b);
    }
    // The side rail, the footer and the old home went with the redesign: their blocks must not ship any more.
    for (const b of ['home', 'home-waiting', 'side-nav', 'shell-footer']) {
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

test('index.html opened from file:// draws the four-tab top bar and says the station cannot be read', { skip: NO_BROWSER }, () => {
    const dom = domFromFile();
    assert.match(dom, /data-block="shell-header"/);
    const tabs = [...dom.matchAll(/<a\b[^>]*data-action="nav-(now|work|files|review)"[^>]*>/g)].map((m) => m[1]);
    assert.deepEqual(tabs, ['now', 'work', 'files', 'review']);
    assert.match(dom, /data-block="shell-header"[\s\S]*?role="alert"/);
});

// [hash opened, href of the one top-bar link the shell marks] — spec §1 and D's parseRoute.
const HOPS = [
    ['', '#/'], ['#/live', '#/'],
    ['#/work', '#/work'], ['#/s/1f5af144', '#/work'], ['#/sessions', '#/work'], ['#/projects', '#/work'],
    ['#/files', '#/files'], ['#/docs', '#/files'],
    ['#/review', '#/review'], ['#/spend', '#/review'], ['#/weekly/2026-11-14', '#/review'],
    ['#/settings', '#/prefs'],
];

test('old and new hashes land on the four-page shell: the built top bar marks exactly that page', { skip: NO_BROWSER, timeout: 600000 }, () => {
    for (const [hash, want] of HOPS) {
        const marked = markedHrefs(domFromFile(hash));
        assert.deepEqual(marked, [want], (hash || '(none)') + ' marks ' + JSON.stringify(marked));
    }
});

module.exports = { domFromFile };
