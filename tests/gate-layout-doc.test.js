'use strict';

// gate-25: one written hierarchy for the station gate page and the
// AskUserQuestion shape. The page (Task 2) is pinned to the numbers in this
// table; the AskUserQuestion column only restates what gate-check already
// refuses, so the doc may not claim a limit gate-check does not hold.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gateProblems, gateHeader } = require('../lib/handoff.js');

const ROOT = path.join(__dirname, '..');
const doc = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'gate-layout.md'), 'utf8');
const ROUTE = ['survey', 'design', 'plan', 'build', 'land'];

const gate = (n, header) => ({
    questions: [{ header: header || gateHeader('Plan', 'Build'), question: 'Plan -> Build | fankeel : t 要進 build 嗎？', multiSelect: false,
        options: [{ label: 'Go to Build', description: 'a' }, { label: 'Stay in Plan', description: 'b' }, { label: '暫停', description: 'c' }, { label: '其他', description: 'd' }, { label: '再多', description: 'e' }].slice(0, n) }],
    next: 'pause here',
});

test('the doc is a current reference page with the four-level table', () => {
    assert.match(doc, /^---\nstatus: current\n/);
    assert.match(doc, /source_of_truth: assets\/station\/gate-frame\.css/);
    const rows = [...doc.matchAll(/^\| L(\d) \| [^|]+ \| `([^`]+)` \| (\d+)px \|/gm)].map((m) => [Number(m[1]), m[2], Number(m[3])]);
    assert.deepEqual(rows.map((r) => r[0]), [1, 2, 3, 4]);
    assert.deepEqual(rows.map((r) => r[1]), ['.gt-q', '.gt-l', '.gt-d', '.gq-cd']);
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i][2] < rows[i - 1][2], 'L' + rows[i][0] + ' is smaller than L' + rows[i - 1][0]);
});

test('the AskUserQuestion limits the doc states are the ones gate-check holds', () => {
    assert.match(doc, /2 到 4 個選項/);
    assert.match(doc, /12 欄/);
    assert.deepEqual(gateProblems(gate(3), 'build', ROUTE), []);
    assert.deepEqual(gateProblems(gate(2), 'build', ROUTE), []);
    assert.deepEqual(gateProblems(gate(4), 'build', ROUTE), []);
    assert.equal(gateProblems(gate(1), 'build', ROUTE)[0].at, 'questions[0].options');
    assert.equal(gateProblems(gate(5), 'build', ROUTE)[0].at, 'questions[0].options');
    assert.equal(gateProblems(gate(3, 'abcdefghijklm'), 'build', ROUTE)[0].at, 'questions[0].header');
});

test('the index row exists', () => {
    const index = fs.readFileSync(path.join(ROOT, 'docs', 'README.md'), 'utf8');
    assert.ok(index.includes('(90-agent/reference/gate-layout.md)'));
});
