'use strict';
// scripts/design-lint.js: the two rules that read data-job sections.
const test = require('node:test');
const assert = require('node:assert/strict');
const { lint } = require('../scripts/design-lint.js');

const hits = (html) => lint(html, null).filter((h) => h.rule.startsWith('job-')).map((h) => h.rule);

test('a switch after the compared items hits, before them is clean', () => {
    assert.deepEqual(hits('<div data-job="compare" data-block="p"><div data-compared>A</div><button data-switch>y</button></div>'), ['job-compare-order']);
    assert.deepEqual(hits('<div data-job="compare" data-block="p"><button data-switch>y</button><div data-compared>A</div></div>'), []);
});

test('decide needs exactly one recommended option', () => {
    assert.deepEqual(hits('<div data-job="decide" data-block="d"><b data-recommended>A</b><b data-recommended>B</b></div>'), ['job-decide-one']);
    assert.deepEqual(hits('<div data-job="decide" data-block="d"><b>A</b></div>'), ['job-decide-one']);
    assert.deepEqual(hits('<div data-job="decide" data-block="d"><b data-recommended>A</b><b>B</b></div>'), []);
});

test('spaces around = in data-job still select the section', () => {
    assert.deepEqual(hits('<div data-job = "decide" data-block="d"><b data-recommended>A</b><b data-recommended>B</b></div>'), ['job-decide-one']);
    assert.deepEqual(hits('<div data-job = "compare" data-block="p"><div data-compared>A</div><button data-switch>y</button></div>'), ['job-compare-order']);
});

test('two decide sections are judged apart, and a page with no data-job has no hits', () => {
    const one = '<b data-recommended>A</b>';
    assert.deepEqual(hits('<div data-job="decide" data-block="a">' + one + '</div><div data-job="decide" data-block="b">' + one + '</div>'), []);
    assert.deepEqual(hits('<button data-switch>y</button><b data-recommended>A</b><b data-recommended>B</b>'), []);
});
