'use strict';
// lib/handoff.js: a group's commit file carries the plan's stem, so two plans' group 1 do not share one.
const test = require('node:test');
const assert = require('node:assert/strict');
const { commitPath, handoffPath, markFiles } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const DATA = { stage: 'build', started: '2026-11-10T05:04:24.000Z' };
const DIR = '/r/.fankeel/build/task-20261110T050424/';
const A = '/p/docs/plans/2026-11-10-patrol-a-guard.md';
const B = '/p/docs/plans/2026-11-10-patrol-b-render.md';

test('two plans\' group 1 get two commit files', () => {
  const a = commitPath('/r', DATA, 'build', undefined, 1, A);
  const b = commitPath('/r', DATA, 'build', undefined, 1, B);
  assert.equal(a, DIR + 'build-g1-2026-11-10-patrol-a-guard-commit.md');
  assert.equal(b, DIR + 'build-g1-2026-11-10-patrol-b-render-commit.md');
  assert.notEqual(a, b);
});

test('without a plan, or without a group, the name is what it was', () => {
  assert.equal(commitPath('/r', DATA, 'build', undefined, 1, null), DIR + 'build-g1-commit.md');
  assert.equal(commitPath('/r', DATA, 'build', undefined, undefined, A), DIR + 'build-commit.md');
  assert.equal(commitPath('/r', DATA, 'build', 2, 3, A), DIR + 'build-2-g3-2026-11-10-patrol-a-guard-commit.md');
});

test('the report file does not take the stem', () => {
  assert.equal(handoffPath('/r', DATA, 'build', undefined, 1), DIR + 'build-g1.md');
});

test('await watches the stem-bearing file for a group mark', () => {
  const root = tmp('fankeel-commit-stem-');
  const got = markFiles(root, DATA, { kind: 'group', group: 1 }, null, A);
  assert.ok(got.commit.some((f) => f.endsWith('/build-g1-2026-11-10-patrol-a-guard-commit.md')), got.commit.join(','));
});
