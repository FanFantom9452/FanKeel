'use strict';
// test-19: the two long @slow runs left the whole suite for .fankeel/suite.json's
// nightly tier. node --test's default patterns do not match tests/nightly/*.js, so
// npm test skips them; suite.js --nightly runs them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const suite = require('../lib/suite.js');

const ROOT = path.join(__dirname, '..');
const MOVED = [
    ['tests/nightly/drift-check.js', 'tests/drift.test.js', 'bench/drift: check.sh passes its pass control and fails each fail control on its own class @slow'],
    ['tests/nightly/ab-build-verify-run.js', 'tests/ab-build-verify.test.js', 'a non-DRY run under a stub claude pins both arms and reaches every stage @slow'],
];

test('the nightly tier runs both moved files and the daily tier stays empty, so npm test still runs the whole suite', () => {
    const decl = suite.declared(ROOT);
    assert.deepEqual(decl.daily, []);
    assert.equal(decl.nightly.length, 1);
    for (const [file] of MOVED) assert.ok(decl.nightly[0].run.includes(file), decl.nightly[0].run);
});

test('each moved test lives only in its nightly file, under a name node --test does not pick up by default', () => {
    for (const [file, from, name] of MOVED) {
        assert.ok(fs.readFileSync(path.join(ROOT, file), 'utf8').includes(name), file);
        assert.ok(!fs.readFileSync(path.join(ROOT, from), 'utf8').includes(name), from + ' still holds ' + name);
        assert.doesNotMatch(path.basename(file), /\.test\.|-test\.|_test\.|^test[-.]/);
    }
});
