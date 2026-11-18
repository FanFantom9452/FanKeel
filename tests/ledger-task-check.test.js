'use strict';
// docs/99-archive/2026-11-16-task-check-design.md 做法 8 and 11: where the
// project — the git top of the plan's directory — declares a non-empty `task`
// tier in .fankeel/suite.json, `ledger.js complete` wants --range and a run at
// the range's head sha whose `ok` is true. A project with no task tier
// completes exactly as before. Modelled on tests/ledger-render.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ledger = require('../lib/ledger.js');
const tmp = require('./tmp.js');

// rootFor and the profile read the config directory and CLAUDE_PROJECT_DIR.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ledger-task-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js');
const PLUGIN = path.resolve(__dirname, '..').replace(/\\/g, '/');
const RED = 'node -e "process.exit(1)"';
const GREEN = 'node -e "process.exit(0)"';

const PLAN = [
  '# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
  '## Task 1: one', '', '**Files:**', '- Modify: `src/a.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

function git(dir, args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

function writeSuite(dir, conf) {
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify(conf));
}

// A repository whose first commit holds p.md and, when given, the suite.json;
// its second commit changes src/a.js and is the task's range.
function repo(conf) {
  const dir = tmp('fankeel-ledger-task-');
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  fs.writeFileSync(path.join(dir, 'p.md'), PLAN);
  if (conf) writeSuite(dir, conf);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'base']);
  const base = git(dir, ['rev-parse', 'HEAD']);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'module.exports = 1;\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'task']);
  const head = git(dir, ['rev-parse', 'HEAD']);
  return { dir, base, head, range: base + '..' + head };
}

const run = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

const recorded = (dir) => {
  const file = ledger.ledgerPath(dir, 'p.md');
  return fs.existsSync(file) && /^Task 1: complete/m.test(fs.readFileSync(file, 'utf8'));
};

// task-check.json written directly, in readTaskCheck's shape (index 共用介面).
function writeCheck(dir, runs) {
  const file = ledger.taskCheckPath(dir, 'p.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ baseline: null, runs }));
}

const entry = (verdict, cmd, extra) => Object.assign({
  dir: '.', run: cmd, code: verdict === 'green' ? 0 : 1, lines: 1, ms: 5, timeout: false, verdict, baseLines: null,
}, extra);

const runAt = (range, ok, entries, block) => ({
  range, n: 1, at: '2026-11-16T00:00:00.000Z', ok, entries, suppressions: { block: block || [], list: [] }, tail: '',
});

const RUN_LINE = (range) => 'Run: node ' + PLUGIN + '/scripts/suite.js --task ' + range + ' --plan p.md --n 1';

test('a project with no suite.json, no task tier or an empty one completes with or without --range, as before', () => {
  for (const conf of [null, { daily: [{ dir: '.', run: RED }] }, { task: [] }]) {
    const { dir, range } = repo(conf);
    const bare = run(dir, 'complete', '1', 'no range');
    assert.equal(bare.code, 0, bare.out);
    const ranged = run(dir, '--range', range, 'complete', '2', 'a range');
    assert.equal(ranged.code, 0, ranged.out);
    assert.equal(fs.existsSync(ledger.taskCheckPath(dir, 'p.md')), false, 'nothing reads or writes a task check');
  }
});

// 做法 10: a bounded or spike route reaches build with no plan file
// (scripts/ledger.js:785-792); v1 does not hold that small task to the tier.
test('a declared task tier does not refuse complete when the plan file is not on disk, with or without --range', () => {
  const { dir, range } = repo({ task: [{ dir: '.', run: RED }] });
  const missing = (...args) => {
    try {
      return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'missing.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
    } catch (e) {
      return { out: String(e.stdout || ''), code: e.status };
    }
  };
  assert.equal(fs.existsSync(path.join(dir, 'missing.md')), false);
  const bare = missing('complete', '1', 'no plan, no range');
  assert.equal(bare.code, 0, bare.out);
  const ranged = missing('--range', range, 'complete', '1', 'no plan, a range');
  assert.equal(ranged.code, 0, ranged.out);
  assert.match(fs.readFileSync(ledger.ledgerPath(dir, 'missing.md'), 'utf8'), /^Task 1: complete — no plan, no range$/m);
});

test('a declared task tier refuses complete with no --range, in one line, and records nothing', () => {
  const { dir } = repo({ task: [{ dir: '.', run: RED }] });
  const { out, code } = run(dir, 'complete', '1', 'no range');
  assert.equal(code, 1, out);
  assert.equal(out.trim(), 'fankeel ledger — this project declares a task tier in .fankeel/suite.json, and --range <base>..<head> is what the task check is recorded under.');
  assert.equal(recorded(dir), false);
});

test('no run at the head sha is refused naming the sha and the command to run; a run at another sha does not count', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const none = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(none.code, 1, none.out);
  assert.deepEqual(none.out.trim().split(/\r?\n/), ['fankeel ledger — task check: no run at ' + head.slice(0, 8), RUN_LINE(range)]);
  assert.equal(recorded(dir), false);
  writeCheck(dir, { [base]: runAt('x..y', true, [entry('green', GREEN)]) });
  const elsewhere = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(elsewhere.code, 1, elsewhere.out);
  assert.equal(elsewhere.out.split(/\r?\n/)[0], 'fankeel ledger — task check: no run at ' + head.slice(0, 8));
});

test('a task-check.json that does not parse reads as no run', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const file = ledger.taskCheckPath(dir, 'p.md');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '{');
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.equal(out.split(/\r?\n/)[0], 'fankeel ledger — task check: no run at ' + head.slice(0, 8));
});

test('a run that is not ok is refused listing its red and grew entries and its block hits, and only those', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, {
    [head]: runAt(range, false, [
      entry('red', RED),
      entry('grew', 'npm run lint', { lines: 4, baseLines: 3 }),
      entry('held', 'npm run typecheck', { lines: 3, baseLines: 3 }),
      entry('green', GREEN),
      entry('timeout', 'npm run slow', { code: null, timeout: true }),
      entry('skipped', 'npm run web'),
    ], [{ file: 'src/a.js', line: 3, kind: 'whole', rule: null, reason: null }]),
  });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), [
    'fankeel ledger — task check: red at ' + head.slice(0, 8),
    '  red .: ' + RED,
    '  grew .: npm run lint',
    '  block src/a.js:3 whole',
    RUN_LINE(range),
  ]);
  assert.equal(recorded(dir), false);
});

test('a run whose ok is not exactly true is refused as red', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: runAt(range, 'true', [entry('green', GREEN)]) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.equal(out.split(/\r?\n/)[0], 'fankeel ledger — task check: red at ' + head.slice(0, 8));
});

test('an ok run at the head sha completes, found from a short-sha range too', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: runAt(range, true, [entry('held', RED, { lines: 3, baseLines: 3 })]) });
  const short = base.slice(0, 8) + '..' + head.slice(0, 8);
  const { out, code } = run(dir, '--range', short, 'complete', '1', 'checked');
  assert.equal(code, 0, out);
  assert.match(fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8'), /^Task 1: complete \[[0-9a-f]+\.\.[0-9a-f]+\] — checked$/m);
});

test('a short head matching two stored runs is no run; the full sha of the ok one completes', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const okKey = head;
  const redKey = head.slice(0, 7) + (head[7] === '0' ? '1' : '0') + head.slice(8);
  writeCheck(dir, {
    [redKey]: runAt('x..y', false, [entry('red', RED)]),
    [okKey]: runAt(range, true, [entry('green', GREEN)]),
  });
  const shortRange = range.split('..')[0] + '..' + head.slice(0, 7);
  const ambiguous = run(dir, '--range', shortRange, 'complete', '1', 'x');
  assert.equal(ambiguous.code, 1, ambiguous.out);
  assert.equal(ambiguous.out.split(/\r?\n/)[0], 'fankeel ledger — task check: no run at ' + head.slice(0, 7));
  assert.equal(recorded(dir), false);
  const exact = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(exact.code, 0, exact.out);
  assert.equal(recorded(dir), true);
});

// Green when src/a.js exports 2: the range's commit exports 1, so the check
// goes red there and green only on a later commit of the code.
const TWO = 'node -e "process.exit(require(\'./src/a.js\') === 2 ? 0 : 1)"';

// Spec 成功條件 1, end to end through `suite.js --task`. The check turns green
// through the code, in a commit of its own: entry-6 (5) refuses a run over an
// uncommitted .fankeel/suite.json, and entry-6 (4) a range that changes the tier.
test('a red check recorded by suite.js --task refuses complete; after the code goes green in a new commit and is rerun, complete succeeds', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: TWO }] });
  const check = (r) => {
    try {
      execFileSync(process.execPath, [SUITE, '--task', r, '--plan', 'p.md', '--n', '1', '--root', dir], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return 0;
    } catch (e) {
      return e.status;
    }
  };
  assert.equal(check(range), 1);
  const refused = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(refused.code, 1, refused.out);
  assert.equal(refused.out.split(/\r?\n/)[0], 'fankeel ledger — task check: red at ' + head.slice(0, 8));
  assert.ok(refused.out.includes('\n  red .: ' + TWO + '\n'), refused.out);
  assert.ok(refused.out.includes(RUN_LINE(range)), refused.out);
  assert.equal(recorded(dir), false);
  // Only src/a.js: the record under the root, inside this tree, stays untracked.
  fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'module.exports = 2;\n');
  git(dir, ['add', '--', 'src/a.js']);
  git(dir, ['commit', '-qm', 'green']);
  const head2 = git(dir, ['rev-parse', 'HEAD']);
  const range2 = base + '..' + head2;
  assert.equal(check(range2), 0);
  const done = run(dir, '--range', range2, 'complete', '1', 'green now');
  assert.equal(done.code, 0, done.out);
  assert.equal(recorded(dir), true);
});

// entry-6 (2): an ok run is this task's only when it was kept for Task n over
// a range starting where this one does.
test('entry-6 (2): an ok run kept for another task at the head sha is refused, naming both', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: Object.assign(runAt(range, true, [entry('green', GREEN)]), { n: 2 }) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), [
    'fankeel ledger — task check: the run at ' + head.slice(0, 8) + ' is for Task 2 over ' + range + ', not Task 1 over ' + range,
    RUN_LINE(range),
  ]);
  assert.equal(recorded(dir), false);
});

test('entry-6 (2): an ok run at the head sha over another base is refused, naming both ranges', () => {
  const { dir, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  const other = '0'.repeat(40) + '..' + head;
  writeCheck(dir, { [head]: runAt(other, true, [entry('green', GREEN)]) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), [
    'fankeel ledger — task check: the run at ' + head.slice(0, 8) + ' is for Task 1 over ' + other + ', not Task 1 over ' + range,
    RUN_LINE(range),
  ]);
  assert.equal(recorded(dir), false);
});

test('entry-6 (2): a run kept over a short-sha range completes a full-sha range of the same start', () => {
  const { dir, base, head, range } = repo({ task: [{ dir: '.', run: RED }] });
  writeCheck(dir, { [head]: runAt(base.slice(0, 8).toUpperCase() + '..' + head.slice(0, 8), true, [entry('green', GREEN)]) });
  const { out, code } = run(dir, '--range', range, 'complete', '1', 'x');
  assert.equal(code, 0, out);
  assert.equal(recorded(dir), true);
});

// entry-6 (4), the ledger.js half: complete judges the tier as it stood at the
// range's start as well as now, and refuses a suite.json that does not parse,
// as scripts/suite.js does (exit 2), rather than read it as no tier.
const commitAll = (dir, files, msg) => {
  git(dir, ['add', '--', ...files]);
  git(dir, ['commit', '-qm', msg]);
  return git(dir, ['rev-parse', 'HEAD']);
};

test('entry-6 (4): a suite.json that does not parse refuses complete, with or without --range', () => {
  const { dir, range } = repo({ task: [{ dir: '.', run: RED }] });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), '{');
  for (const args of [['complete', '1', 'x'], ['--range', range, 'complete', '1', 'x']]) {
    const { out, code } = run(dir, ...args);
    assert.equal(code, 1, out);
    assert.equal(out.trim(), 'fankeel ledger — .fankeel/suite.json does not parse; the task check cannot be judged');
  }
  assert.equal(recorded(dir), false);
});

test('entry-6 (4): a range whose commit drops the task tier is still held to the tier at its start', () => {
  const { dir, base } = repo({ task: [{ dir: '.', run: RED }] });
  writeSuite(dir, {});
  const head2 = commitAll(dir, ['.fankeel/suite.json'], 'drop');
  const range2 = base + '..' + head2;
  const { out, code } = run(dir, '--range', range2, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.deepEqual(out.trim().split(/\r?\n/), ['fankeel ledger — task check: no run at ' + head2.slice(0, 8), RUN_LINE(range2)]);
  assert.equal(recorded(dir), false);
});

test('entry-6 (4): a suite.json that did not parse at the range\'s start is refused, naming that commit', () => {
  const { dir } = repo(null);
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), '{');
  const broken = commitAll(dir, ['.fankeel/suite.json'], 'broken');
  writeSuite(dir, {});
  const fixed = commitAll(dir, ['.fankeel/suite.json'], 'fixed');
  const { out, code } = run(dir, '--range', broken + '..' + fixed, 'complete', '1', 'x');
  assert.equal(code, 1, out);
  assert.equal(out.trim(), 'fankeel ledger — .fankeel/suite.json does not parse at ' + broken.slice(0, 8) + '; the task check cannot be judged');
});

test('entry-6 (4): a start whose suite.json is not an object, or whose task is not an array, is refused as the working tree\'s is', () => {
  for (const [text, what] of [['[]', 'is not an object'], ['{"task":"x"}', 'task is not an array']]) {
    const { dir } = repo(null);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), text);
    const odd = commitAll(dir, ['.fankeel/suite.json'], 'odd');
    writeSuite(dir, {});
    const fixed = commitAll(dir, ['.fankeel/suite.json'], 'fixed');
    const { out, code } = run(dir, '--range', odd + '..' + fixed, 'complete', '1', 'x');
    assert.equal(code, 1, out);
    assert.ok(out.includes(what) && out.includes('at ' + odd.slice(0, 8)), out);
    assert.equal(recorded(dir), false);
  }
});

test('entry-6 (4): a git that cannot run is an error at the start, not no tier; a git exit is no tier', () => {
  const { tierAtStart } = require('../scripts/ledger.js');
  const spawn = () => { throw Object.assign(new Error('spawn git ENOENT'), { code: 'ENOENT', status: null }); };
  assert.match(tierAtStart(spawn, 'abcdef123').error, /git/);
  const exit = () => { throw Object.assign(new Error('exit 128'), { status: 128 }); };
  assert.deepEqual(tierAtStart(exit, 'abcdef123'), { declared: false });
});

test('entry-6 (4): a start git cannot read leaves the working tree\'s tier, and no tier there completes', () => {
  const { dir, head } = repo(null);
  const { out, code } = run(dir, '--range', 'abcdef1..' + head, 'complete', '1', 'x');
  assert.equal(code, 0, out);
  assert.equal(recorded(dir), true);
});
