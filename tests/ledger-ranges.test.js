'use strict';
// test-19: completion lines, review ranges and init --range, split out of tests/ledger.test.js.

// Conversation memory does not survive compaction and a controller that lost its
// place re-dispatches work that is already committed. The ledger is the recovery
// map: its first line names its own plan, so a ledger belonging to a different
// plan is left alone rather than resumed from.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ledger = require('../lib/ledger.js');
const { withScan, SCAN_HEADING } = require('../scripts/ledger.js');
const tmp = require('./tmp.js');

const root = () => tmp('fankeel-ledger-');
// `groups` now reads the profile, and the machine profile lives under the
// config directory: pinned to an empty one so no test reads the real machine's.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-ledger-cfg-');
// rootFor reads it before cwd (lib/registry.js:68-70).
delete process.env.CLAUDE_PROJECT_DIR;

// `scripts/ledger.js` carries the same refusal as `scripts/task.js` -- a flag
// declared to take a value, given none, is named rather than defaulted. Only
// task.js's copy was ever exercised, so the mechanism was covered in one of the
// two files that rely on it and this is the other.
const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');

const THREE_DISJOINT = [
  '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
].join('\n');

const TWO_DISJOINT = THREE_DISJOINT.split('## Task 3: three')[0];

// The range is what lets `verify` send one verifier per row, task or fix, each pinned at
// both ends. It sits between `complete` and the em dash because the note is
// free text and may hold an em dash of its own -- a suffix would need the last
// occurrence of a delimiter the note can also produce.
test('a completion line carries its review range and parses back', () => {
  const line = ledger.completionLine(3, 'the verb landed', 'a1b2c3d..e4f5a6b');
  assert.equal(line, 'Task 3: complete [a1b2c3d..e4f5a6b] — the verb landed');
  assert.deepEqual(ledger.completions(line), [{ n: 3, range: 'a1b2c3d..e4f5a6b' }]);
});

// The control, and it sits inside the change rather than beside it: eleven
// ledgers under .fankeel/build/ were written before this field existed, and a
// parser that only reads the new shape silently loses every one of them.
test('a completion line written before ranges existed still parses', () => {
  const old = 'Task 2: complete — landed before this field existed';
  assert.deepEqual(ledger.completions(old), [{ n: 2, range: null }]);
  assert.deepEqual(ledger.completed(old), [2]);
});

test('the range is absent from the line when none is given', () => {
  assert.equal(ledger.completionLine(1, 'no range'), 'Task 1: complete — no range');
});

// One verifier per row, each pinned at both ends. The rows do not overlap, so
// they may go out in one response -- which is the whole reason the range is
// recorded rather than re-derived from git at verify time.
test('ranges prints one pinned range per completed task @slow', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', 'aaaaaaa..bbbbbbb', 'complete', '1', 'first'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', 'bbbbbbb..ccccccc', 'complete', '2', 'second'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /1 aaaaaaa\.\.bbbbbbb/);
  assert.match(out, /2 bbbbbbb\.\.ccccccc/);
});

// A task completed without one is named rather than skipped: a silent omission
// here is a verifier that never went out for work that did land.
test('ranges names a completed task that recorded no range', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'complete', '1', 'no range given'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /no range recorded/);
});

// docs/plans/2026-09-26-station-redesign.md Task 4. `strict: false` kept every
// flag a verb does not read silent, so `--range x ranges` exited 0 having read
// nothing of it. Each verb now has the flags it takes; any other is refused.
test('a flag its verb does not take is refused, not ignored', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  for (const argv of [['--range', 'x', 'ranges'], ['--range', 'aaaaaaa..bbbbbbb', 'show'], ['--bogus=y', 'groups']]) {
    let out = '';
    let code = 0;
    try {
      execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', ...argv], { cwd: dir, encoding: 'utf8' });
    } catch (e) {
      out = String(e.stdout || '');
      code = e.status;
    }
    assert.equal(code, 1, argv.join(' ') + ' should exit 1');
    assert.match(out, /refused: --(range|bogus)/, argv.join(' '));
  }
  const ok = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', 'aaaaaaa..bbbbbbb', 'complete', '1', 'first'], { cwd: dir, encoding: 'utf8' });
  assert.match(ok, /Task 1 complete/, 'complete still takes --range');
});

// The write side took any string and the read side reads one shape, so
// `--range HEAD~1..HEAD` landed on disk and came back from `ranges` as
// `(no range recorded)` -- above a message naming two causes, neither of which
// had happened. Both halves are asserted, because a refusal raised after
// `append` would pass on the exit code alone.
test('a --range the parser cannot read back is refused', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  let out = '';
  let code = 0;
  try {
    execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', 'HEAD~1..HEAD', 'complete', '1', 'note'], { cwd: dir, encoding: 'utf8' });
  } catch (e) {
    out = String(e.stdout || '');
    code = e.status;
  }
  assert.equal(code, 1, 'a range ranges cannot read back should exit 1');
  assert.match(out, /--range wants two commit shas/);
  const contents = fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8');
  assert.equal(contents.includes('Task 1'), false, 'the completion was written anyway');
});

// The refusal is the parser's own shape and not a second spelling of it, so the
// short shas the build loop actually records still go through untouched.
test('the short shas the build loop records are accepted', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', '4aacd71..94ec4b3', 'complete', '1', 'first'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /1 4aacd71\.\.94ec4b3/);
});

test('a plan line carries its range and parses back', () => {
  const line = ledger.planLine('a1b2c3d..e4f5a6b');
  assert.equal(line, 'Plan: [a1b2c3d..e4f5a6b]');
  assert.equal(ledger.planRange(line), 'a1b2c3d..e4f5a6b');
  assert.equal(ledger.planRange('no plan line here'), null);
});

test('planRange reads the first plan line when a ledger holds two', () => {
  const text = [ledger.planLine('aaaaaaa..bbbbbbb'), ledger.planLine('ccccccc..ddddddd')].join('\n');
  assert.equal(ledger.planRange(text), 'aaaaaaa..bbbbbbb');
});

test('init --range records the plan stage\'s own range, and ranges lists it before any task completes', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', 'aaaaaaa..bbbbbbb', 'init'], { cwd: dir, encoding: 'utf8' });
  const contents = fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8');
  assert.equal(ledger.planRange(contents), 'aaaaaaa..bbbbbbb');
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /plan aaaaaaa\.\.bbbbbbb/);
  assert.equal(/nothing complete yet/.test(out), false);
});

test('init --range with the same range is a resume: the plan row is not duplicated and completions stay', () => {
  const dir = root();
  const run = (...args) => execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' });
  run('--range', 'aaaaaaa..bbbbbbb', 'init');
  run('complete', '1', 'landed');
  const again = run('--range', 'aaaaaaa..bbbbbbb', 'init');
  const contents = fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8');
  assert.equal((contents.match(/^Plan: /gm) || []).length, 1);
  assert.match(contents, /^Task 1: complete/m, 'a resume keeps what was done');
  assert.match(again, /Plan range already recorded: aaaaaaa\.\.bbbbbbb/);
  assert.equal(/earlier plan replaced/.test(again), false);
  run('init');
  assert.match(fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8'), /^Task 1: complete/m, 'init with no range is a resume too');
});

test('init --range with a different range than the recorded Plan line replaces the ledger', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, ['## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', ''].join('\n'));
  const cli = (...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, ...args], { encoding: 'utf8' });
  cli('--range', 'aaaaaaa..bbbbbbb', 'init');
  cli('complete', '1', 'landed under the old plan');
  assert.equal(cli('ready'), 'none\n', 'the earlier plan left task 1 complete');
  const out = cli('--range', 'ccccccc..ddddddd', 'init');
  assert.match(out, /ledger of an earlier plan replaced/);
  const contents = fs.readFileSync(ledger.ledgerPath(dir, plan), 'utf8');
  assert.equal(contents, ledger.header(plan) + '\nPlan: [ccccccc..ddddddd]\n');
  assert.equal(cli('ready'), '1\n', 'the new plan starts with nothing complete');
});

test('init --range is refused the same way complete and fix refuse an unreadable range', () => {
  const dir = root();
  let out = '';
  let code = 0;
  try {
    execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', 'HEAD~1..HEAD', 'init'], { cwd: dir, encoding: 'utf8' });
  } catch (e) {
    out = String(e.stdout || '');
    code = e.status;
  }
  assert.equal(code, 1);
  assert.match(out, /--range wants two commit shas/);
});

function git(dir, args) {
  execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
}

function commit(dir, name) {
  fs.writeFileSync(path.join(dir, name), name + '\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', name]);
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
}

// The incident this test is filed for: a task's range covers every commit
// between its two ends, and a fix that landed inside that span gets its own
// row for the same commits. On station-shell three of fourteen rows did this
// and the sentence below still claimed all fourteen were independent and
// could go out in one response. Three real commits stand in for that shape
// here -- c0..c2 is the task, c1..c2 is the fix, and c1..c2's one commit is a
// strict subset of c0..c2's two -- so the overlap is read back from git
// rather than asserted.
test('ranges names a task row that fully contains a fix row, and drops the disjoint claim for it @slow', () => {
  const dir = root();
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  const c0 = commit(dir, 'c0.txt');
  const c1 = commit(dir, 'c1.txt');
  const c2 = commit(dir, 'c2.txt');
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c0 + '..' + c2, 'complete', '1', 'the task'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c1 + '..' + c2, 'fix', 'landed inside the task'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /not independent/);
  assert.match(out, new RegExp('Task 1 \\(' + c0 + '\\.\\.' + c2 + '\\) fully contains the fix \\(' + c1 + '\\.\\.' + c2 + '\\)'));
  assert.doesNotMatch(out, /The rows do not overlap/);
});

// A ledger-test-only helper: a bare repository with an identity, so a test
// only has to say which commits it wants. The pre-existing test above inlines
// this itself; kept there unchanged, used here so the next three tests do not
// triple it.
function freshRepo(dir) {
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
}

// Fix-round finding 1, first half: two ranges over a linear history can cross
// — share commits without either covering the other — and the old trailer's
// single remedy sentence told the reader to "send the containing row's
// verifier" over a pair it had just said has no container. c0..c2 and
// c1..c3 over four linear commits share {c2} while c1 sits outside the first
// range and c3 outside the second, so neither is a subset of the other.
test('ranges names a pair that crosses without containment, and does not send the reader after a container that is not there @slow', () => {
  const dir = root();
  freshRepo(dir);
  const c0 = commit(dir, 'c0.txt');
  const c1 = commit(dir, 'c1.txt');
  const c2 = commit(dir, 'c2.txt');
  const c3 = commit(dir, 'c3.txt');
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c0 + '..' + c2, 'complete', '1', 'first'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c1 + '..' + c3, 'complete', '2', 'second'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /cross without either containing the other/);
  assert.match(out, /send both/);
  assert.doesNotMatch(out, /fully contains/);
  assert.doesNotMatch(out, /send the containing row/);
});

// Fix-round finding 1, second half: two rows recording the exact same range
// are one range wearing two labels, not a container and a containee, and
// "fully contains" is the wrong word for it — the old flat remedy used it
// regardless of which of the three shapes was actually found.
test('ranges names two rows over the exact same range as one range recorded twice, not a container and a containee @slow', () => {
  const dir = root();
  freshRepo(dir);
  const c0 = commit(dir, 'c0.txt');
  const c1 = commit(dir, 'c1.txt');
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c0 + '..' + c1, 'complete', '1', 'first'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c0 + '..' + c1, 'fix', 'over the exact same span'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /record the same commits/);
  assert.match(out, /send one, not both/);
  assert.doesNotMatch(out, /fully contains/);
});

// Fix-round finding 2: the unresolved path fires correctly but nothing
// asserted on it before this. A real repository, one real range and one sha
// git has never seen, so the trailer has to name the unreadable range as
// unverified rather than folding it into the disjoint claim — which is what
// "the rows do not overlap" would say here, wrongly, since nothing checked
// that range at all.
test('ranges names a range git cannot read back as unverified rather than assuming it is disjoint @slow', () => {
  const dir = root();
  freshRepo(dir);
  const c0 = commit(dir, 'c0.txt');
  const c1 = commit(dir, 'c1.txt');
  const fake = 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef';
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c0 + '..' + c1, 'complete', '1', 'a real range'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c1 + '..' + fake, 'complete', '2', 'a sha git never saw'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, /could not be checked/);
  assert.match(out, new RegExp('Task 2 \\(' + c1 + '\\.\\.' + fake + '\\)'));
  assert.match(out, /unverified/);
  assert.doesNotMatch(out, /The rows do not overlap/);
});

// Round-3 finding: the overlap branch returned as soon as any pair overlapped,
// so the unresolved check right below it never ran — a ledger holding both an
// overlapping pair and an unrelated unresolvable row reported only the
// overlap, and the row git never resolved went unnamed. `known.length` has to
// be 2 or more for the early return to even be reachable, which is exactly
// what the single-row test above cannot exercise: Task 1 `c0..c3` contains
// Task 2 `c1..c2`, and Task 3 records a range that was never committed here,
// all three in one real repository.
test('ranges names both an overlapping pair and a separate unresolvable row in the same report', () => {
  const dir = root();
  freshRepo(dir);
  const c0 = commit(dir, 'c0.txt');
  const c1 = commit(dir, 'c1.txt');
  const c2 = commit(dir, 'c2.txt');
  const c3 = commit(dir, 'c3.txt');
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'init'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c0 + '..' + c3, 'complete', '1', 'container'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', c1 + '..' + c2, 'complete', '2', 'contained'], { cwd: dir, encoding: 'utf8' });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', '--range', 'aaaaaaa..bbbbbbb', 'complete', '3', 'never committed here'], { cwd: dir, encoding: 'utf8' });
  const out = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', 'ranges'], { cwd: dir, encoding: 'utf8' });
  assert.match(out, new RegExp('Task 1 \\(' + c0 + '\\.\\.' + c3 + '\\) fully contains Task 2 \\(' + c1 + '\\.\\.' + c2 + '\\)'));
  assert.match(out, /could not be checked/);
  assert.match(out, /Task 3 \(aaaaaaa\.\.bbbbbbb\)/);
  assert.match(out, /unverified/);
});

// A fixture plan with a header, a constraints block, two tasks and a coverage
// table, beside the design it argues from. `lint` reads the design from the
// plan's own Spec line, so the two are written into one directory.
const PLAN_HEAD = [
  '# A plan', '',
  '**Goal:** one line, and a', 'second line of it.', '',
  '**Spec:** [design.md](design.md)', '',
  '## Global Constraints', '', '- **No dependency may be added.**', '- four-space indent', '',
  '## Risks', '', '- none found', '',
  '## File structure', '', '| file | responsibility |', '|---|---|', '| `lib/a.js` | a |', '',
].join('\n');

const PLAN_TASKS = [
  '## Task 1: the first', '',
  '**Files:**', '- Modify: `lib/a.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: `makeA` — `makeA(x)` → `{ a }`, the thing Task 2 reads', '',
  'In `lib/a.js`, add:', '', '```js', 'x', '```', '',
  '## Task 2: the second', '',
  '**Files:**', '- Modify: `lib/b.js`', '- Read: `lib/z.js` — for makeA', '',
  '**Interfaces:**', '- Consumes: `makeA` from Task 1.', '- Produces: nothing.', '',
  'Then run:', '', '```', 'node --test', '```', '',
].join('\n');

const DESIGN = [
  '# A design', '',
  '## 1. The area', '',
  '- the page gains a `waited` column beside the burn column', '',
  '## What proves it done', '',
  '| test | fails now because |', '|---|---|',
  '| `tests/a.test.js` — makeA returns the thing | no makeA |', '',
].join('\n');

const writePair = (dir, coverage) => {
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, PLAN_HEAD + PLAN_TASKS + (coverage || ''));
  return plan;
};

const run = (dir, plan, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, ...args], { encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

// docs/90-agent/plans/2026-10-15-render-gate-design.md §1: a range that
// changed a file a render.json page names in `src` completes only with a
// render verdict, and no ruling stands in for it.
const RENDER_JSON = JSON.stringify({
  pages: [{ name: 'home', url: 'site/index.html', src: ['site/**'] }, { name: 'admin', url: 'http://127.0.0.1:9/admin' }],
  roles: [{ name: 'guest' }],
  untraced: ['lib/**'],
});

function pageRepo(withConf) {
  const dir = root();
  freshRepo(dir);
  if (withConf !== false) {
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), RENDER_JSON);
  }
  return { dir, base: commit(dir, 'base.txt') };
}

function commitAt(dir, rel) {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), rel + '\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', rel]);
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
}

const inRepo = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};
const progress = (dir) => fs.readFileSync(ledger.ledgerPath(dir, 'p.md'), 'utf8');

// Fix round (verify): `src` is relative to the render.json that holds it, and
// the nearest one above each changed file is read, so a page in a project
// under the repository, or under a registry root below the toplevel, is seen.
const ledgerIn = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};

