'use strict';
// test-19: bench/drift's check.sh selftest, about 158 s under the whole suite and one
// test that cannot be split, runs in .fankeel/suite.json's nightly tier, out of npm test
// (tests/nightly-tier.test.js). Alone: node --test tests/nightly/drift-check.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const bench = require('../../lib/bench.js');
const tmp = require('../tmp.js');

const ROOT = path.join(__dirname, '..', '..');

test('bench/drift: check.sh passes its pass control and fails each fail control on its own class @slow', () => {
    assert.deepEqual(bench.selftest(path.join(ROOT, 'bench', 'drift'), { ...tmp.selfOpts(bench.posix(ROOT)), classes: true }), []);
});
