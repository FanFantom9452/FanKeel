'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ledger = require('../lib/ledger.js');

const root = path.join(__dirname, '..');

test('the ledger library has no render-skip reader left', () => {
    assert.equal(ledger.renderSkipped, undefined);
});

// render-gate §1: no ruling lets a page change past the render check.
test('nothing under lib, scripts, agents or skills names a render-skip ruling', () => {
    const hits = [];
    const walk = (dir) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) walk(p);
            else if (/\.(js|md|json|ts)$/.test(e.name) && fs.readFileSync(p, 'utf8').includes('render skipped')) hits.push(path.relative(root, p));
        }
    };
    for (const d of ['lib', 'scripts', 'agents', 'skills']) walk(path.join(root, d));
    assert.deepEqual(hits, []);
});
