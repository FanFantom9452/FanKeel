'use strict';
// test-19: one bench project's check.sh selftest, in a file of its own
// (tests/bench-projects.test.js checks every project has one).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const bench = require('../lib/bench.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');

test('review-planted: check.sh passes every pass control and fails every fail control @slow', () => {
    assert.deepEqual(bench.selftest(path.join(ROOT, 'bench', 'review-planted'), tmp.selfOpts(bench.posix(ROOT))), []);
});
