'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { kindOf } = require('../lib/uidetect.js');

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
