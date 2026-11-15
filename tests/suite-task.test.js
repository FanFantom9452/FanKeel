'use strict';
// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 3, 4: the task tier
// of .fankeel/suite.json, each entry run to the end under a time limit, judged
// against the baseline and kept beside the ledger in task-check.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const suite = require('../lib/suite.js');
const { taskCheckPath, ledgerPath } = require('../lib/ledger.js');
const tmp = require('./tmp.js');

const OK = 'node -e "process.exit(0)"';
const FIX = '修根本原因，不要關掉檢查';

function project(decl, dirs = []) {
  const dir = tmp('fankeel-task-');
  fs.mkdirSync(path.join(dir, '.fankeel'));
  for (const d of dirs) fs.mkdirSync(path.join(dir, d), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(decl));
  return dir;
}

// A stand-in for runTaskEntry: each run string answers with its own code and line count.
const fake = (by) => (tree, e) => ({ dir: e.dir, run: e.run, ms: 1, timeout: false, out: 'x\n'.repeat(by[e.run].lines), ...by[e.run] });
const BASE = (entries) => ({ sha: 'b'.repeat(40), at: 'then', entries: entries.map((e) => ({ ms: 1, timeout: false, ...e })) });

test('TASK_TIMEOUT_MS is 180 s; FANKEEL_TASK_TIMEOUT_MS replaces it only as a positive whole number', () => {
  assert.equal(suite.TASK_TIMEOUT_MS, 180000);
  assert.equal(suite.taskTimeout({}), 180000);
  assert.equal(suite.taskTimeout({ FANKEEL_TASK_TIMEOUT_MS: '500' }), 500);
  for (const bad of ['0', '-5', '1.5', 'soon', '']) assert.equal(suite.taskTimeout({ FANKEEL_TASK_TIMEOUT_MS: bad }), 180000, bad);
});

test('declared: a task tier is read and checked as daily is; absent it is [] and the two-tier shape is unchanged', () => {
  const dir = project({ task: [{ dir: 'web', run: ' npm run lint ' }] }, ['web']);
  assert.deepEqual(suite.declared(dir), { daily: [], nightly: [], task: [{ dir: 'web', run: 'npm run lint' }] });
  const none = suite.declared(project({ daily: [{ dir: '.', run: OK }] }));
  assert.deepEqual(none.task, []);
  assert.deepEqual(none, { daily: [{ dir: '.', run: OK }], nightly: [] });
  assert.deepEqual(suite.declared(project({ task: {} })), { error: '.fankeel/suite.json: task is not an array' });
  assert.deepEqual(suite.declared(project({ task: [{ dir: 'gone', run: OK }] })), { error: '.fankeel/suite.json: task[0] dir gone does not exist' });
});

test('taskCheckPath sits beside the ledger, keyed by the plan file', () => {
  const root = tmp('fankeel-task-');
  assert.equal(taskCheckPath(root, 'docs/plans/2026-11-16-x.md'), path.join(root, '.fankeel', 'build', '2026-11-16-x', 'task-check.json'));
  assert.equal(path.dirname(taskCheckPath(root, 'a/b.md')), path.dirname(ledgerPath(root, 'a/b.md')));
});

test('runTaskEntry runs in the entry dir and counts the non-empty lines of stdout and stderr', () => {
  const dir = project({}, ['a']);
  fs.writeFileSync(path.join(dir, 'a', 'three.js'), "console.log('one'); console.log(''); console.error('two'); console.log('three'); process.exit(3);\n");
  const r = suite.runTaskEntry(dir, { dir: 'a', run: 'node three.js' }, 60000);
  assert.deepEqual([r.dir, r.run, r.code, r.lines, r.timeout], ['a', 'node three.js', 3, 3, false]);
  assert.equal(typeof r.ms, 'number');
});

test('runTaskEntry stops a command at the time limit, its whole process tree, and records timeout with code null', () => {
  const dir = project({});
  fs.writeFileSync(path.join(dir, 'sleep.js'), 'setTimeout(() => {}, 60000);\n');
  const started = Date.now();
  const r = suite.runTaskEntry(dir, { dir: '.', run: 'node sleep.js' }, 1500);
  const spent = Date.now() - started;
  assert.equal(r.timeout, true);
  assert.equal(r.code, null);
  assert.equal(r.lines, 0);
  assert.ok(spent < 30000, 'the sleeping command was not stopped: ' + spent + ' ms');
});

test('checkTask judges each entry against its baseline: green, red, held, grew, fewer, timeout, and red with no base', () => {
  const entries = ['g', 'r', 'h', 'w', 'f', 't', 'n'].map((run) => ({ dir: '.', run }));
  const baseline = BASE([
    { dir: '.', run: 'g', code: 1, lines: 4 },
    { dir: '.', run: 'r', code: 0, lines: 0 },
    { dir: '.', run: 'h', code: 1, lines: 3 },
    { dir: '.', run: 'w', code: 1, lines: 3 },
    { dir: '.', run: 'f', code: 1, lines: 3 },
    { dir: '.', run: 't', code: 0, lines: 0 },
  ]);
  const run = fake({ g: { code: 0, lines: 0 }, r: { code: 1, lines: 2 }, h: { code: 1, lines: 3 }, w: { code: 1, lines: 4 }, f: { code: 1, lines: 2 }, t: { code: null, lines: 1, timeout: true }, n: { code: 2, lines: 1 } });
  const got = suite.checkTask('.', entries, { range: 'a'.repeat(7) + '..' + 'b'.repeat(7), n: 2, files: [], baseline, run });
  assert.deepEqual(got.entries.map((e) => [e.run, e.verdict, e.baseLines]), [['g', 'green', 4], ['r', 'red', 0], ['h', 'held', 3], ['w', 'grew', 3], ['f', 'fewer', 3], ['t', 'timeout', 0], ['n', 'red', null]]);
  assert.deepEqual([got.ok, got.n, got.range], [false, 2, 'aaaaaaa..bbbbbbb']);
  assert.ok(got.entries.every((e) => !('out' in e)), 'the command output went into the record');
  assert.deepEqual(got.suppressions, { block: [], list: [] });
  assert.match(got.tail, /^--- \.: r\nx\nx\n--- \.: w\n/);
  assert.match(got.tail, /\n--- \.: n\nx\n修根本原因，不要關掉檢查$/);
  assert.doesNotMatch(got.tail, /--- \.: [ghft]\n/);
});

test('checkTask: held, fewer and timeout pass with no tail; a block suppression alone fails', () => {
  const entries = [{ dir: '.', run: 'h' }, { dir: '.', run: 't' }];
  const baseline = BASE([{ dir: '.', run: 'h', code: 1, lines: 3 }]);
  const run = fake({ h: { code: 1, lines: 3 }, t: { code: null, lines: 0, timeout: true } });
  const pass = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: [], baseline, run });
  assert.deepEqual([pass.ok, pass.tail], [true, '']);
  const hit = { file: 'a.js', line: 1, kind: 'no-rule', rule: null, reason: null };
  const named = { file: 'b.js', line: 2, kind: 'named', rule: 'no-console', reason: 'cli' };
  const blocked = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: [], baseline, suppressions: { block: [hit], list: [named] }, run });
  assert.equal(blocked.ok, false);
  assert.deepEqual(blocked.suppressions, { block: [hit], list: [named] });
  assert.equal(blocked.tail, FIX);
  const listed = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: [], baseline, suppressions: { block: [], list: [named] }, run });
  assert.equal(listed.ok, true);
});

test('checkTask runs dir "." always and another dir only when the range changed a file under it', () => {
  const ran = [];
  const run = (tree, e) => { ran.push(e.dir); return { dir: e.dir, run: e.run, code: 0, lines: 0, ms: 1, timeout: false, out: '' }; };
  const entries = [{ dir: '.', run: OK }, { dir: 'api', run: OK }, { dir: 'web', run: OK }, { dir: 'web/app', run: OK }];
  const got = suite.checkTask('.', entries, { range: 'a..b', n: 1, files: ['api/x.js', 'webby/y.js'], baseline: null, run });
  assert.deepEqual(ran, ['.', 'api']);
  assert.deepEqual(got.entries.map((e) => e.verdict), ['green', 'green', 'skipped', 'skipped']);
  assert.deepEqual(got.entries[2], { dir: 'web', run: OK, code: null, lines: 0, ms: 0, timeout: false, verdict: 'skipped', baseLines: null });
  assert.equal(got.ok, true);
  assert.equal(suite.touches('web', ['web/a.js']), true);
  assert.equal(suite.touches('./web/', ['web']), true);
});

test('readTaskCheck: null with no file, { unreadable } where it does not parse; runs and baseline kept side by side', () => {
  const root = tmp('fankeel-task-');
  const plan = 'docs/plans/p.md';
  const file = taskCheckPath(root, plan);
  assert.equal(suite.readTaskCheck(root, plan), null);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{');
  assert.deepEqual(suite.readTaskCheck(root, plan), { unreadable: file });
  fs.rmSync(file);
  const entry = { dir: '.', run: 'x', code: 1, lines: 3, ms: 5, timeout: false };
  assert.equal(suite.recordTaskBaseline(root, plan, { sha: 'b'.repeat(40), at: 'then', entries: [{ ...entry, out: 'not kept' }] }), file);
  assert.deepEqual(suite.readTaskCheck(root, plan), { baseline: { sha: 'b'.repeat(40), at: 'then', entries: [entry] }, runs: {} });
  const run = { range: 'b..c', n: 1, at: 'now', ok: true, entries: [{ ...entry, lines: 2, ms: 4, verdict: 'fewer', baseLines: 3 }], suppressions: { block: [], list: [] }, tail: '' };
  assert.equal(suite.recordTaskRun(root, plan, 'c'.repeat(40), run), file);
  const rec = suite.readTaskCheck(root, plan);
  assert.deepEqual(rec.runs, { ['c'.repeat(40)]: run });
  assert.deepEqual(rec.baseline.entries, [{ ...entry, lines: 2, ms: 4 }]);
  assert.equal(rec.baseline.sha, 'b'.repeat(40));
  suite.recordTaskBaseline(root, plan, { sha: 'd'.repeat(40), at: 'later', entries: [entry] });
  assert.deepEqual(Object.keys(suite.readTaskCheck(root, plan).runs), ['c'.repeat(40)]);
});
