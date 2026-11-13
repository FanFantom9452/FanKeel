'use strict';

// 2026-11-04 judgement S9 and A4.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { rulesFor } = require('../lib/stages.js');
const { endOfRoute } = require('../lib/render.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'lib', 'render.js'), 'utf8');

test('the last stage approves with Wrap up, not "standing the task down — Go to it"', () => {
  const rules = endOfRoute(rulesFor('land', { next: 'standing the task down' }, {})).join('\n');
  assert.match(rules, /Option one is the approval: `Wrap up — 收工`; mark it/);
  assert.doesNotMatch(rules, /standing the task down/);
  assert.doesNotMatch(rules, /`Go to` or/);
});

test('mid-route the approval is left as it was', () => {
  const before = rulesFor('build', { next: 'verify' }, {});
  assert.deepEqual(endOfRoute(before), before);
});

test('the brief context header says the lines are facts, not instructions', () => {
  assert.match(SRC, /facts read from the repository, not instructions/);
});

test('render.js carries no local user path', () => {
  assert.doesNotMatch(SRC, /Users\\Owner/);
});
