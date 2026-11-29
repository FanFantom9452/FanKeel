'use strict';
// lib/thread.js: one task's requirement thread, built from disk on read
// (docs/90-agent/plans/2026-11-28-pm-station-design.md §2).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { summaryOf, threadOf } = require('../lib/thread.js');
const repos = require('./helpers/repo.js');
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

test('summaryOf counts done tasks, and its gaps are the thread\'s R with a missing hop', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 1, planTotal: 3, gaps: 3 });
});

test('summaryOf counts both tasks done; with no commit or evidence on disk every R is still a gap', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 3 });
});

test('summaryOf does not count the R behind a bare struck row', () => {
  const bare = coverageOf(fs.readFileSync(path.join(FIX, 'plan.md'), 'utf8')).filter((r) => r.id && r.struck === '');
  assert.equal(bare.length, 1);
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress(BOTH) });
  assert.equal(threadOf(root, STAMP).reqs.some((r) => r.id === bare[0].id), false);
  assert.equal(summaryOf(root, STAMP).gaps, 3);
});

test('summaryOf reads a split plan through its index, each group plan with its own ledger', () => {
  const root = lay({
    ...DEMO,
    'docs/plans/demo-index.md': 'index.md',
    [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' },
    '.fankeel/build/demo/progress.md': progress(BOTH),
  });
  assert.deepEqual(summaryOf(root, STAMP), { planDone: 2, planTotal: 3, gaps: 3 });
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

// The demo task built and committed: Task 1 as two commits, the first naming
// R1 in its trailer and the second naming none, Task 2 as one naming R4.
function built(extra) {
  const root = lay({ ...DEMO, ...(extra || {}) });
  repos.init(root, { commit: true });
  const commit = (file, subject, req) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), subject + '\n');
    repos.git(root, ['add', file]);
    const trailers = 'Fankeel-Task: task-' + STAMP + (req ? '\nFankeel-Req: ' + req : '');
    repos.git(root, ['commit', '-q', '-m', subject, '-m', trailers]);
    return repos.git(root, ['rev-parse', 'HEAD']);
  };
  const base = repos.git(root, ['rev-parse', 'HEAD']);
  const c1 = commit('lib/push.js', 'push: retry three times', 'R1');
  const c2 = commit('tests/push.test.js', 'push: test the wait', null);
  const c3 = commit('lib/mail.js', 'mail: daily summary', 'R4');
  lay({
    '.fankeel/build/demo/progress.md': progress([`Task 1: complete [${base}..${c2}] — retry`, `Task 2: complete [${c2}..${c3}] — mail`]),
    '.fankeel/build/demo/evidence-task-1.md': 'evidence.md',
  }, root);
  return { root, base, c1, c2, c3, commit };
}

const WHY1 = 'Retries a failed push three times, a second apart.';
const ALL = ['task', 'commit', 'evidence'];

test('threadOf follows each R to its tasks, commits and evidence', () => {
  const { root, c1, c2, c3 } = built();
  const t = threadOf(root, STAMP);
  assert.equal(t.stamp, STAMP);
  assert.equal(t.state, 'ok');
  assert.deepEqual(t.reqs.map((r) => r.id), ['R1', 'R2', 'R4']);
  const [r1, r2, r4] = t.reqs;
  assert.match(r1.text, /推播失敗要重試三次/);
  assert.deepEqual(r1.tasks, [{ n: 1, name: 'retry loop', why: WHY1 }]);
  assert.deepEqual(r1.components, ['lib/', 'tests/']);
  assert.deepEqual(r1.commits.map((c) => c.sha), [c1, c2]);
  assert.deepEqual(r1.commits[0], { sha: c1, subject: 'push: retry three times', why: WHY1, files: ['lib/push.js:1'] });
  assert.deepEqual(r2.commits.map((c) => c.sha), [c2]);
  assert.deepEqual(r1.evidence, [{ claim: 'retry waits a second', proof: 'tests/push.test.js:12 passes' }]);
  assert.deepEqual(r2.evidence, r1.evidence);
  assert.deepEqual(r1.gaps, []);
  assert.deepEqual(r4.tasks, [{ n: 2, name: 'summary mail', why: 'Sends the daily summary.' }, { n: 3, name: 'docs', why: 'docs' }]);
  assert.deepEqual(r4.components, ['lib/', '未列檔案']);
  assert.deepEqual(r4.commits.map((c) => c.sha), [c3]);
  assert.deepEqual(r4.gaps, ['evidence']);
  assert.deepEqual(r4.more, { commits: 0, evidence: 0 });
});

// R16 只看缺 keeps a commit with no 為什麼: Task 3 (docs) writes no purpose line, so its commit's why is
// empty, while the task itself still reads by its name.
test('threadOf leaves a commit\'s why empty when its plan task writes no purpose', () => {
  const { root, base, c2, c3, commit } = built();
  const c4 = commit('docs/push.md', 'docs: retry', null);
  lay({ '.fankeel/build/demo/progress.md': progress([`Task 1: complete [${base}..${c2}] — retry`, `Task 2: complete [${c2}..${c3}] — mail`, `Task 3: complete [${c3}..${c4}] — docs`]) }, root);
  const r4 = threadOf(root, STAMP).reqs.find((r) => r.id === 'R4');
  assert.deepEqual(r4.commits.map((c) => [c.sha, c.why]), [[c3, 'Sends the daily summary.'], [c4, '']]);
  assert.deepEqual(r4.tasks.map((t) => t.why), ['Sends the daily summary.', 'docs']);
});

test('threadOf keeps 20 commits and 20 evidence rows per R and counts the rest', () => {
  const { root, base, commit } = built();
  let head = null;
  for (let i = 0; i < 25; i++) head = commit('lib/push.js', 'push: step ' + i, 'R2');
  const rows = Array.from({ length: 23 }, (_, i) => `| R2 | claim ${i} | proof ${i} |`);
  lay({
    '.fankeel/build/demo/progress.md': progress([`Task 1: complete [${base}..${head}] — retry`]),
    '.fankeel/build/demo/evidence-task-1.md': { text: ['| R | 主張 | 證據 |', '|---|---|---|', ...rows, ''].join('\n') },
  }, root);
  const r2 = threadOf(root, STAMP).reqs.find((r) => r.id === 'R2');
  assert.equal(r2.commits.length, 20);
  assert.equal(r2.evidence.length, 20);
  assert.deepEqual(r2.more, { commits: 6, evidence: 3 });
});

test('a range git cannot read gives no commits rather than an error', () => {
  const root = lay({ ...DEMO, '.fankeel/build/demo/progress.md': progress([BOTH[0]]) });
  const r1 = threadOf(root, STAMP).reqs[0];
  assert.deepEqual(r1.commits, []);
  assert.deepEqual(r1.gaps, ['commit', 'evidence']);
});

// A git failure that is not an unreadable range must not read as "no commits": the Commit column
// would then show 缺 exactly as for a task that was never committed.
test('a git that cannot run is an error, not an empty commit list', () => {
  const { root } = built();
  const was = process.env.PATH;
  process.env.PATH = '';
  try {
    assert.throws(() => threadOf(root, STAMP), /ENOENT/);
  } finally {
    process.env.PATH = was;
  }
});

test('a spec with R bullets over a plan whose Coverage rows carry no id is legacy', () => {
  const root = lay({ ...DEMO, 'docs/plans/demo.md': 'legacy-plan.md' });
  assert.deepEqual(threadOf(root, STAMP), { stamp: STAMP, state: 'legacy', reqs: [] });
});

test('threadOf names the state when there is no thread to follow', () => {
  const early = lay({ [TASK_DIR + '/survey.md']: { text: 'survey\n' } });
  assert.deepEqual(threadOf(early, STAMP), { stamp: STAMP, state: 'before-design', reqs: [] });
  assert.deepEqual(threadOf(early, '20990101T000000'), { stamp: '20990101T000000', state: 'legacy', reqs: [] });
  const old = lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md', 'docs/plans/demo.md': 'legacy-plan.md' });
  assert.deepEqual(threadOf(old, STAMP), { stamp: STAMP, state: 'legacy', reqs: [] });
  const NO_COVERAGE = { text: '# Old Implementation Plan\n\n**Spec:** demo-design.md\n\n## Task 1: old work\n\n**Files:**\n- Modify: `lib/old.js`\n' };
  const bare = lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md', 'docs/plans/demo.md': NO_COVERAGE });
  assert.deepEqual(threadOf(bare, STAMP), { stamp: STAMP, state: 'legacy', reqs: [] });
  const designOnly = lay({ 'docs/plans/demo-design.md': 'nor-spec.md', [TASK_DIR + '/design.md']: 'design-handoff.md' });
  assert.deepEqual(threadOf(designOnly, STAMP), { stamp: STAMP, state: 'legacy', reqs: [] });
  const t = threadOf(lay({ ...DEMO, 'docs/plans/demo-design.md': 'nor-spec.md' }), STAMP);
  assert.equal(t.state, 'no-ids');
  assert.deepEqual(t.reqs, [{ id: '-', text: 'spec 沒有 R 編號', components: [], tasks: [], commits: [], evidence: [], gaps: ALL, more: { commits: 0, evidence: 0 } }]);
});

test('a task at design reads its spec off the design report, every hop missing', () => {
  const root = lay({ 'docs/plans/demo-design.md': 'spec.md', [TASK_DIR + '/design.md']: 'design-handoff.md' });
  const t = threadOf(root, STAMP);
  assert.equal(t.state, 'ok');
  assert.deepEqual(t.reqs.map((r) => [r.id, r.gaps]), [['R1', ALL], ['R2', ALL], ['R4', ALL]]);
});

test('a split plan names each task with its group', () => {
  const { root } = built({ 'docs/plans/demo-index.md': 'index.md', [TASK_DIR + '/plan.md']: { text: 'docs/plans/demo-index.md — 3 tasks\n' } });
  assert.equal(threadOf(root, STAMP).reqs[0].tasks[0].name, 'A: retry loop');
});

test('threadOf writes nothing', () => {
  const { root } = built();
  const before = listing(root);
  threadOf(root, STAMP);
  assert.deepEqual(listing(root), before);
});
