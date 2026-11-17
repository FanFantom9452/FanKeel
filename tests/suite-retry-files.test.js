'use strict';
// suite-6 + suite-7 (2026-11-18): a red run is rerun file by file — every red
// file alone at the same sha. Files that pass alone are flaky and the run is
// green when all do; a base comparison runs only the files still red.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

// main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const DATA = { task: 't', stage: 'verify', active: true, started: '2026-11-18T01:00:00.000Z' };
const GREEN = "const test = require('node:test'); test('green', () => {});\n";
const RED = (name) => "const test = require('node:test'); test('" + name + "', () => { throw new Error('no'); });\n";
// Red on the first run in a tree, green after: the marker file is left beside it.
const FLIP = (name) => "const fs = require('node:fs'); const path = require('node:path'); const test = require('node:test');\n"
  + "test('" + name + " flips', () => { const m = path.join(__dirname, '" + name + ".seen'); if (!fs.existsSync(m)) { fs.writeFileSync(m, ''); throw new Error('first run'); } });\n";

// Failing leaves as node --test's tap reporter prints them, then their parent, which is not a leaf.
function tap(points) {
  const leaves = points.map((p, i) => '    not ok ' + (i + 1) + ' - ' + p.name + '\n      ---\n      duration_ms: 1\n      type: \'test\'\n'
    + "      location: '" + p.file.replace(/\\/g, '\\\\') + ":3:1'\n      ...").join('\n');
  return '# Subtest: g\n' + leaves + '\nnot ok 1 - g\n  ---\n  type: \'suite\'\n  location: \'x.js:1:1\'\n  ...\n# pass 5\n# fail ' + points.length + '\n';
}

function red(points) {
  return { sha: 'a'.repeat(40), at: 'now', command: 'node --test --test-timeout=300000', pass: 5, fail: points.length, failed: points.map((p) => p.name), ok: false, ms: 100, stdout: tap(points) };
}

const ok = { sha: 's', ok: true, ms: 10, pass: 1, fail: 0, failed: [], stdout: '' };

function repo(files) {
  const dir = tmp('fankeel-retry-files-');
  git(dir, ['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, '.gitignore'), '*.seen\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test "tests/*.test.js"' } }));
  fs.mkdirSync(path.join(dir, 'tests'));
  for (const [f, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, 'tests', f), body);
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'base']);
  return dir;
}

test('two red files that each pass alone: the run is green, both names flaky, and only those two files ran, one at a time', () => {
  const tree = tmp('fankeel-retry-files-');
  const a = path.join(tree, 'tests', 'a.test.js');
  const b = path.join(tree, 'tests', 'b.test.js');
  const calls = [];
  const got = suite.retryOnce(tree, red([{ name: 'x', file: a }, { name: 'y', file: b }]), {}, {}, (t, cmd) => { calls.push(cmd); return ok; });
  assert.equal(got.ok, true);
  assert.deepEqual(got.flaky, ['x', 'y']);
  assert.deepEqual(got.retried, ['x', 'y']);
  assert.deepEqual(got.retriedFiles, ['tests/a.test.js', 'tests/b.test.js']);
  assert.equal(got.retriedFile, 'tests/a.test.js');
  assert.equal(got.redFiles, undefined);
  assert.equal(got.ms, 120);
  assert.equal(got.stdout, '');
  assert.deepEqual(calls, [
    'node --test --test-timeout=300000 "' + path.join('tests', 'a.test.js') + '"',
    'node --test --test-timeout=300000 "' + path.join('tests', 'b.test.js') + '"',
  ]);
});

test('one of two red files still red alone: the run stays red with only its names, the other file is flaky', () => {
  const tree = tmp('fankeel-retry-files-');
  const a = path.join(tree, 'tests', 'a.test.js');
  const b = path.join(tree, 'tests', 'b.test.js');
  const run = (t, cmd) => (cmd.includes('b.test.js') ? { sha: 's', ok: false, ms: 1, pass: 0, fail: 2, failed: ['y', 'z'], stdout: 'not ok 1 - y\n' } : ok);
  const got = suite.retryOnce(tree, red([{ name: 'x', file: a }, { name: 'y', file: b }, { name: 'z', file: b }]), {}, {}, run);
  assert.equal(got.ok, false);
  assert.deepEqual(got.failed, ['y', 'z']);
  assert.equal(got.fail, 2);
  assert.deepEqual(got.flaky, ['x']);
  assert.deepEqual(got.redFiles, ['tests/b.test.js']);
  assert.deepEqual(got.retriedFiles, ['tests/a.test.js', 'tests/b.test.js']);
  assert.equal(got.retried, undefined);
});

test('more than RETRY_FILES red files are not rerun; retryTarget still answers only for one file', () => {
  const tree = tmp('fankeel-retry-files-');
  const points = Array.from({ length: suite.RETRY_FILES + 1 }, (_, i) => ({ name: 'n' + i, file: path.join(tree, 'tests', i + '.test.js') }));
  let ran = 0;
  const got = suite.retryOnce(tree, red(points), {}, {}, () => { ran++; return ok; });
  assert.equal(got.ok, false);
  assert.equal(ran, 0);
  assert.equal(suite.retryTargets(red(points), tree), null);
  assert.equal(suite.retryTargets(red(points.slice(0, 2)), tree).length, 2);
  assert.equal(suite.retryTarget(red(points.slice(0, 2)), tree), null);
});

test('runFiles runs each file alone and sums them; fileCommand drops trailing quoted globs', () => {
  const calls = [];
  const got = suite.runFiles('T', 'node --test "tests/*.test.js"', ['tests/a.test.js', 'tests/b.test.js'], {}, {}, (t, cmd) => {
    calls.push(cmd);
    return cmd.includes('b.test.js') ? { sha: 's', ok: false, ms: 2, pass: 0, fail: 1, failed: ['b1'], stdout: 'B' } : { ...ok, ms: 3 };
  });
  assert.deepEqual(calls, ['node --test "tests/a.test.js"', 'node --test "tests/b.test.js"']);
  assert.deepEqual({ ok: got.ok, pass: got.pass, fail: got.fail, failed: got.failed, ms: got.ms, each: got.each, files: got.files, command: got.command, stdout: got.stdout },
    { ok: false, pass: 1, fail: 1, failed: ['b1'], ms: 5, each: [true, false], files: ['tests/a.test.js', 'tests/b.test.js'], command: 'node --test "tests/*.test.js"', stdout: 'B' });
  assert.equal(suite.fileCommand('node --test --x "tests/*.test.js" "lib/*.test.js"', ['a', 'b']), 'node --test --x "a" "b"');
});

test('a real run red in two files that pass alone is recorded green with both flaky, and --check lets it through @slow', () => {
  const dir = repo({ 'a.test.js': FLIP('a'), 'b.test.js': FLIP('b'), 'c.test.js': GREEN });
  const got = suite.retryOnce(dir, suite.runSuite(dir, suite.testCommand(dir)), {}, {});
  assert.equal(got.ok, true, JSON.stringify(got.failed));
  assert.deepEqual([...got.flaky].sort(), ['a flips', 'b flips']);
  assert.deepEqual([...got.retriedFiles].sort(), ['tests/a.test.js', 'tests/b.test.js']);
  suite.record(dir, DATA, got);
  const rec = suite.readRecord(dir, DATA);
  assert.equal(rec.ok, true);
  assert.deepEqual([...rec.flaky].sort(), ['a flips', 'b flips']);
  assert.equal(suite.blocker(dir, DATA, dir), null);
});

test('--baseline after a run still red in one file runs only that file at the base, so a red elsewhere there is not inherited @slow', () => {
  const dir = repo({ 'a.test.js': RED('a red'), 'c.test.js': RED('c red') });
  const base = git(dir, ['rev-parse', 'HEAD']);
  fs.writeFileSync(path.join(dir, 'tests', 'c.test.js'), GREEN);
  git(dir, ['commit', '-qam', 'fix c']);
  registry.writeSession(dir, 'abcdef0201', { ...DATA });
  const cmd = suite.testCommand(dir);
  const now = suite.retryOnce(dir, suite.runSuite(dir, cmd), {}, {});
  assert.deepEqual(now.redFiles, ['tests/a.test.js']);
  suite.record(dir, DATA, now);
  const r = main(['--session', 'abcdef0201', '--root', dir, '--baseline', base]);
  assert.equal(r.ok, true, r.text);
  assert.match(r.text, / — only tests\/a\.test\.js/);
  const b = suite.readRecord(dir, DATA).baseline;
  assert.deepEqual(b.files, ['tests/a.test.js']);
  assert.deepEqual(b.failed, ['a red']);
  assert.equal(b.command, cmd);
  assert.deepEqual(suite.againstBase(suite.readRecord(dir, DATA), dir).fresh, []);
});
