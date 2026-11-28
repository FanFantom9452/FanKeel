'use strict';
// lib/thread.js: one task's requirement thread, built from disk on read
// (docs/90-agent/plans/2026-11-28-pm-station-design.md §2).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { summaryOf } = require('../lib/thread.js');
const { coverageOf } = require('../lib/plantasks.js');
const tmp = require('./tmp.js');

const FIX = path.join(__dirname, 'fixtures', 'thread');
const STAMP = '20260101T000000';
const TASK_DIR = '.fankeel/build/task-' + STAMP;

// Copies fixtures into place under a root: `{ to: from }`, `from` a fixture
// name or `{ text }` written as given. A fresh root unless one is passed.
function lay(map, dir) {
  const root = dir || tmp('fankeel-thread-');
  for (const [to, from] of Object.entries(map)) {
    const file = path.join(root, to);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof from === 'string' ? fs.readFileSync(path.join(FIX, from), 'utf8') : from.text);
  }
  return root;
}

// The demo task at plan: spec, plan, and both stage reports.
const DEMO = {
  'docs/plans/demo-design.md': 'spec.md',
  'docs/plans/demo.md': 'plan.md',
  [TASK_DIR + '/design.md']: 'design-handoff.md',
  [TASK_DIR + '/plan.md']: 'plan-handoff.md',
};

const progress = (lines) => ({ text: ['# fankeel build ledger — plan: docs/plans/demo.md', ...lines, ''].join('\n') });
const BOTH = ['Task 1: complete [aaaaaaa..bbbbbbb] — retry', 'Task 2: complete [bbbbbbb..ccccccc] — mail'];

const listing = (root) => fs.readdirSync(root, { recursive: true }).map(String).sort();

test('summaryOf counts done tasks and the Coverage rows whose task is not complete', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 1, planTotal: 3, gaps: 1 });
});

test('summaryOf has no gap once every covered task is complete, and skips a struck row', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 0 });
});

test('summaryOf skips a bare struck row, whose reason reads empty', () => {
  const bare = coverageOf(fs.readFileSync(path.join(FIX, 'plan.md'), 'utf8')).filter((r) => r.id && r.struck === '');
  assert.equal(bare.length, 1);
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
  assert.equal(summaryOf(root, STAMP).gaps, 0);
});

test('summaryOf reads a split plan through its index, each group plan with its own ledger', () => {
  const root = lay({
    ...DEMO,
    'docs/plans/demo-index.md': 'index.md',
    [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' },
    '.fankeel/build/demo/progress.md': progress(BOTH),
  });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 0 });
});

test('summaryOf on an old two-column Coverage counts tasks and no gaps', () => {
  const root = lay({
    ...DEMO,
    'docs/plans/demo-design.md': 'nor-spec.md',
    'docs/plans/demo.md': 'legacy-plan.md',
    '.fankeel/build/demo/progress.md': progress(['Task 1: complete — landed before ranges']),
  });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 1, planTotal: 1, gaps: 0 });
});

test('summaryOf is null before a plan, for an unknown stamp and for a stamp that is not one', () => {
  const root = lay({ [TASK_DIR + '/survey.md']: { text: 'survey\n' } });
  assert.equal(summaryOf(root, STAMP), null);
  assert.equal(summaryOf(root, '20990101T000000'), null);
  assert.equal(summaryOf(root, '../../etc'), null);
});

test('summaryOf writes nothing', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
  const before = listing(root);
  summaryOf(root, STAMP);
  assert.deepEqual(listing(root), before);
});
