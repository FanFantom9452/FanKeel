'use strict';
// flaky-8: a red run that is mostly subprocess ETIMEDOUT says machine stall
// and names the three busiest processes at that moment.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stallOf, stallLine, busiestNow } = require('../scripts/suite.js');
const tmp = require('./tmp.js');

const T = 'spawnSync git ETIMEDOUT';
const A = 'Expected values to be strictly equal';

// One failing leaf per error as node --test's tap reporter prints it, then
// their parent, which is not a leaf and must not count.
function leaf(i, error) {
  return '    not ok ' + i + ' - t' + i + '\n      ---\n      duration_ms: 120001\n      type: \'test\'\n'
    + '      location: \'x.test.js:3:1\'\n      failureType: \'testCodeFailure\'\n'
    + '      error: \'' + error + '\'\n      code: \'' + (error === T ? 'ETIMEDOUT' : 'ERR_ASSERTION') + '\'\n      ...';
}
function red(errors) {
  const stdout = '# Subtest: g\n' + errors.map((e, i) => leaf(i + 1, e)).join('\n')
    + '\nnot ok 1 - g\n  ---\n  type: \'suite\'\n  ...\n# pass 10\n# fail ' + errors.length + '\n';
  return { ok: false, pass: 10, fail: errors.length, failed: errors.map((e, i) => 't' + (i + 1)), stdout };
}

test('stallOf: ETIMEDOUT in more than half the red leaves, at least three, is a stall', () => {
  assert.deepEqual(stallOf(red([T, T, T, A])), { timedOut: 3, red: 4 });
  assert.deepEqual(stallOf(red([T, T, T])), { timedOut: 3, red: 3 });
});

test('stallOf: half or fewer, fewer than three, a green run or no TAP is not a stall', () => {
  assert.equal(stallOf(red([T, T, T, A, A, A])), null, 'exactly half is not a majority');
  assert.equal(stallOf(red([T, T])), null, 'two slow children are not a machine stall');
  assert.equal(stallOf(red([A, A, A])), null);
  assert.equal(stallOf({ ...red([T, T, T]), ok: true }), null);
  assert.equal(stallOf({ ok: false, stdout: '' }), null);
  assert.equal(stallOf({ ok: false }), null);
  assert.equal(stallOf(null), null);
});

test('stallLine names the counts and the busiest three, or why they are unknown', () => {
  const top = [{ name: 'cloud-drive-daemon.exe', pid: 4410, cpu: 41.2, mem: 1 }, { name: 'dllhost.exe', pid: 88, cpu: 12, mem: 1 }, { name: 'node.exe', pid: 9, cpu: 3.5, mem: 1 }];
  assert.equal(stallLine({ timedOut: 64, red: 70 }, { top }),
    ' — machine stall: 64 of 70 red tests hit a subprocess ETIMEDOUT; busiest now: cloud-drive-daemon.exe (pid 4410) 41.2% cpu, dllhost.exe (pid 88) 12% cpu, node.exe (pid 9) 3.5% cpu');
  assert.equal(stallLine({ timedOut: 3, red: 4 }, { top: [], error: 'stall.js snap exited 1' }),
    ' — machine stall: 3 of 4 red tests hit a subprocess ETIMEDOUT; busiest now: unknown — stall.js snap exited 1');
  // A recorded stall carries its own top, so --wait prints it from suite.json alone.
  const rec = { timedOut: 3, red: 4, top: top.slice(0, 1) };
  assert.match(stallLine(rec, rec), /busiest now: cloud-drive-daemon\.exe \(pid 4410\) 41\.2% cpu$/);
  assert.equal(stallLine(null, null), '');
});

test('busiestNow runs stall.js snap on the tree and reads the first three of the record it names', () => {
  const dir = tmp('fankeel-stall-');
  const file = path.join(dir, '2026-11-15.jsonl');
  const older = JSON.stringify({ at: 1, top: [{ pid: 1, name: 'old.exe', cpu: 99, mem: 1 }] });
  const rows = ['a', 'b', 'c', 'd', 'e'].map((n, i) => ({ pid: 10 + i, ppid: 1, name: n + '.exe', cpu: 50 - i * 10, mem: 1024 * (i + 1), started: null, cmd: n }));
  fs.writeFileSync(file, older + '\n' + JSON.stringify({ at: 2, top: rows }) + '\n');
  const calls = [];
  const run = (cmd, args, opts) => {
    calls.push({ cmd, args, opts });
    return { status: 0, stdout: 'snap 2026-11-15T06:00:00.000Z cpu 97% alert — ' + file + '\n' };
  };
  const got = busiestNow('F:/tree', run);
  assert.deepEqual(got.top, [
    { name: 'a.exe', pid: 10, cpu: 50, mem: 1024 },
    { name: 'b.exe', pid: 11, cpu: 40, mem: 2048 },
    { name: 'c.exe', pid: 12, cpu: 30, mem: 3072 },
  ]);
  assert.equal(got.file, file);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cmd, process.execPath);
  assert.equal(path.basename(calls[0].args[0]), 'stall.js');
  assert.deepEqual(calls[0].args.slice(1), ['snap', '--repo', 'F:/tree']);
  assert.equal(calls[0].opts.timeout, 60000);
});

test('busiestNow: a snap that fails or names no readable file gives no processes and why', () => {
  assert.deepEqual(busiestNow('t', () => ({ status: 1, stdout: '' })), { top: [], error: 'stall.js snap exited 1' });
  assert.deepEqual(busiestNow('t', () => ({ status: null, error: { code: 'ETIMEDOUT' } })), { top: [], error: 'stall.js snap ETIMEDOUT' });
  const gone = path.join(tmp('fankeel-stall-'), 'none.jsonl');
  assert.deepEqual(busiestNow('t', () => ({ status: 0, stdout: 'snap x cpu 1% ok — ' + gone + '\n' })), { top: [], error: 'no snapshot readable at ' + gone });
});

// main() and --wait through the real entry: the stall line must reach the text the agent reads.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const suiteLib = require('../lib/suite.js');
const { main } = require('../scripts/suite.js');
const DATA = { task: 't', stage: 'build', active: true, started: '2026-11-15T04:21:57.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
function repo(session, tests) {
  const dir = tmp('fankeel-suite-stall-');
  git(dir, ['init', '-q']);
  fs.mkdirSync(path.join(dir, '.fankeel'));
  fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
  if (tests) fs.writeFileSync(path.join(dir, 'a.test.js'), tests);
  git(dir, ['add', '.']);
  git(dir, ['commit', '-qm', 'a']);
  registry.writeSession(dir, session, { ...DATA });
  return { dir, sha: git(dir, ['rev-parse', 'HEAD']) };
}

test('main: a red run of three ETIMEDOUT leaves ends its text with the machine stall line @slow', () => {
  const body = "const t = require('node:test');\n" + [1, 2, 3].map((i) => "t('t" + i + "', () => { throw new Error('spawnSync git ETIMEDOUT'); });").join('\n') + '\n';
  const { dir } = repo('abcdef0150', body);
  const r = main(['--session', 'abcdef0150', '--root', dir]);
  assert.equal(r.ok, false);
  assert.match(r.text, / — machine stall: 3 of 3 red tests hit a subprocess ETIMEDOUT; busiest now: /);
});

test('--wait on a record carrying a stall prints the stall line from suite.json', () => {
  const { dir, sha } = repo('abcdef0151');
  const top = [{ name: 'hog.exe', pid: 7, cpu: 40, mem: 1 }];
  suiteLib.record(dir, DATA, { sha, ok: false, pass: 5, fail: 3, failed: ['a'], stall: { timedOut: 3, red: 3, top } });
  const r = main(['--session', 'abcdef0151', '--root', dir, '--wait', sha]);
  assert.match(r.text, / — machine stall: 3 of 3 red tests hit a subprocess ETIMEDOUT; busiest now: hog\.exe \(pid 7\) 40% cpu — failed: a$/);
  assert.equal(r.ok, false);
});
