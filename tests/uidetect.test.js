'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { kindOf, readText, scriptRefs } = require('../lib/uidetect.js');
const tmp = require('./tmp.js');

test('explicit UI files are always reviewed', () => {
    for (const f of ['site/a.html', 'site/a.css', 'app/x.tsx', 'app/x.vue', 'img/logo.png', 'fonts/a.woff2']) assert.equal(kindOf(f, ''), 'ui', f);
});

test('declared non-UI is skipped: docs, tests, CI, untraced globs', () => {
    for (const f of ['docs/a.html', 'tests/x.test.js', '.github/workflows/a.yml', 'README.md', 'package.json']) assert.equal(kindOf(f, ''), 'skip', f);
    assert.equal(kindOf('scripts/a.js', 'document.title', { untraced: ['scripts/**'] }), 'skip');
});

test('an ambiguous .js/.ts is ui on evidence and maybe otherwise; both are reviewed', () => {
    assert.equal(kindOf('x/a.js', 'el.innerHTML = 1'), 'ui');
    assert.equal(kindOf('x/a.ts', 'import React from "react"'), 'ui');
    assert.equal(kindOf('x/a.js', 'x', { scriptRefs: new Set(['a.js']) }), 'ui');
    assert.equal(kindOf('x/a.js', 'module.exports = 1'), 'maybe');
});

// Near misses: what the code decides, pinned so a looser regex shows up red.
test('NON_UI is anchored to a whole directory name: mydocs/ and contests/ are not docs/ or tests/', () => {
    assert.equal(kindOf('mydocs/a.html', ''), 'ui');
    assert.equal(kindOf('src/contests/x.js', ''), 'maybe');
    assert.equal(kindOf('docs/a.html', ''), 'skip');
});

test('evidence needs the whole token: documentation, a bare window, and import from "reactive" are not DOM evidence', () => {
    assert.equal(kindOf('x/a.js', 'const documentation = 1'), 'maybe');
    assert.equal(kindOf('x/a.js', 'const window = 5'), 'maybe');
    assert.equal(kindOf('x/a.js', 'import x from "reactive"'), 'maybe');
    assert.equal(kindOf('x/a.js', 'window.scrollTo(0, 0)'), 'ui');
});

test('an untraced glob matches by path segment: scripts/** does not cover scripts-x/', () => {
    const o = { untraced: ['scripts/**'] };
    assert.equal(kindOf('scripts/a.js', 'document.title', o), 'skip');
    assert.equal(kindOf('scripts-x/a.js', 'document.title', o), 'ui');
});

test('a backslash path is read as a posix one', () => {
    assert.equal(kindOf('docs\\a.html', ''), 'skip');
    assert.equal(kindOf('site\\a.css', ''), 'ui');
    assert.equal(kindOf('x\\a.js', 'el.innerHTML = 1'), 'ui');
});

test('script extensions: .mjs/.cjs/.mts/.cts are scripts (maybe without evidence), .svg is an image (ui), .json and .md are skipped', () => {
    for (const f of ['x/a.mjs', 'x/a.cjs', 'x/a.mts', 'x/a.cts']) {
        assert.equal(kindOf(f, 'module.exports = 1'), 'maybe', f);
        assert.equal(kindOf(f, 'document.title'), 'ui', f);
    }
    assert.equal(kindOf('img/a.svg', ''), 'ui');
    assert.equal(kindOf('x/a.json', 'document.title'), 'skip');
});

test('scriptRefs reaches the html files in the directory and its parent only: a same-named script elsewhere is not referenced', () => {
    const dir = tmp('fankeel-scriptrefs-');
    fs.mkdirSync(path.join(dir, 'other', 'deep'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'page.html'), '<script src="js/a.js?v=2"></script>');
    assert.ok(scriptRefs(dir).has('a.js'));
    assert.ok(scriptRefs(path.join(dir, 'other')).has('a.js'), 'the parent directory is read, by basename');
    assert.equal(scriptRefs(path.join(dir, 'other', 'deep')).has('a.js'), false);
    assert.equal(scriptRefs(path.join(dir, 'other', 'x', 'y')).size, 0);
    assert.equal(readText(path.join(dir, 'other')), '', 'a directory reads as no text');
});
