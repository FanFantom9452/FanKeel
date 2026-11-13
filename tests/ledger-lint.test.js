'use strict';
// test-19: init, lint, brief, fix and ready, split out of tests/ledger.test.js.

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

function git(dir, args) {
  execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
}

function commit(dir, name) {
  fs.writeFileSync(path.join(dir, name), name + '\n');
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', name]);
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
}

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

// `lib/ledger.js`'s own `init()` only opens the file; it never looks at the
// plan, so a ledger could look perfectly healthy while holding a plan nobody
// could build from. `init` now opens the plan the same way `groups` does, so
// the count is known before the build loop ever gets to `groups`.
test('init reports how many tasks the plan holds', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
    '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js`', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'init'], { encoding: 'utf8' });
  assert.match(out, /3 tasks in/);
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, plan)), true);
});

// `## Task 1 — dash instead of colon` matches nothing in `parseTasks`,
// silently: before this, `init` printed only the ledger path, and a plan with
// six visible tasks looked exactly like an empty one until someone happened to
// run `groups`.
test('init names a heading it could not match, and shows a conforming one', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, ['## Task 1 — dash instead of colon', '', '**Files:**', '- Modify: `lib/a.js`', ''].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'init'], { encoding: 'utf8' });
  assert.match(out, /No task headings found in/);
  assert.match(out, /## Task 1: name/);
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, plan)), true);
});

// The same failure, met from `groups` instead: "no tasks in <file>" alone
// reads as "this plan is empty," and the far more likely cause is the heading
// above. The two verbs show the identical sentence so the two readings
// collapse into one.
test('groups names the same cause when a heading does not match', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, ['## Task 1 — dash instead of colon', '', '**Files:**', '- Modify: `lib/a.js`', ''].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /no tasks in/);
  assert.match(out, /more likely a heading did not match than an empty plan/);
  assert.match(out, /## Task 1: name/);
});

// Row 1's `consumesText` exists for exactly this case: a dependency written as
// prose names no identifier `conflict()` can match against a `Produces`, so
// the pair is grouped as parallel while the task's own words say one waits on
// the other. The disjointness sentence is asserted absent, not merely
// unchecked: printed three lines under "worth a look" it reads as the answer
// to that finding, which is the failure round 1 fixed. The positive control --
// a report with no finding still carrying the sentence -- is
// 'groups reports the parallelisable sets of a plan' above, so this fix is not
// a silent deletion of the sentence for every report.
test('groups flags a Consumes text naming a task in its own group or a later one', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
    '**Interfaces:**', "- Consumes: Task 1's export name", '- Produces: nothing.', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /1 groups over 2 tasks/);
  assert.match(out, /1: 1, 2/);
  assert.match(out, /Task 2 names Task 1 in its Consumes text/);
  assert.doesNotMatch(out, /files are disjoint/);
});

// `scan` exists so a session never again pastes `groups`' output into the
// ledger by hand, and the two sessions on 2026-09-05 that did are the reason
// idempotence is what this test bears down on: a second run on an unchanged
// plan must find its own table by heading and replace it, not sit a second
// copy underneath.
test('scan writes the groups report into progress.md, and a second run on an unchanged plan leaves the file unchanged', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
  ].join('\n'));
  const ledgerFile = ledger.ledgerPath(dir, plan);
  execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'scan'], { encoding: 'utf8' });
  const first = fs.readFileSync(ledgerFile, 'utf8');
  assert.match(first, /^## groups$/m);
  assert.match(first, /1 groups over 2 tasks/);
  execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'scan'], { encoding: 'utf8' });
  const second = fs.readFileSync(ledgerFile, 'utf8');
  assert.equal(second, first, 'a second scan on an unchanged plan appended a second copy of the table');
  assert.equal((second.match(/^## groups$/gm) || []).length, 1, 'the heading should appear exactly once');
});

// A fixture plan with a header, a constraints block, two tasks and a coverage
// table, beside the design it argues from. `lint` reads the design from the
// plan's own Spec line, so the two are written into one directory.
const PLAN_HEAD = [
  '# A plan', '',
  '**Goal:** one line, and a', 'second line of it.', '',
  '**Spec:** [design.md](design.md)', '',
  '**Planned at:** 0123abc', '',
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

test('lint reads the design from the Spec line and exits non-zero naming the promise with no task', () => {
  const dir = root();
  const plan = writePair(dir);
  const { out, code } = run(dir, plan, 'lint');
  assert.equal(code, 1);
  assert.match(out, /lint: 2 findings/);
  assert.match(out, /promise with no task: the page gains a `waited` column/);
  assert.match(out, /promise with no task: `tests\/a\.test\.js` — makeA returns the thing/);
});

test('lint is clean when the Coverage table quotes every promise', () => {
  const dir = root();
  const plan = writePair(dir, [
    '## Coverage', '', '| promise | task |', '|---|---|',
    '| the page gains a `waited` column beside the burn column | Task 1 |',
    '| `tests/a.test.js` — makeA returns the thing | Task 1 |', '',
  ].join('\n'));
  const { out, code } = run(dir, plan, 'lint');
  assert.equal(code, 0, out);
  assert.match(out, /lint: clean/);
});

test('lint refuses a plan whose header names no Spec', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, '# A plan\n\n' + PLAN_TASKS);
  const { out, code } = run(dir, plan, 'lint');
  assert.equal(code, 1);
  assert.match(out, /Spec:/);
});

test('lint names a plan whose header has no Risks section, and is clean once it says none found', () => {
  const dir = root();
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const coverage = [
    '## Coverage', '', '| promise | task |', '|---|---|',
    '| the page gains a `waited` column beside the burn column | Task 1 |',
    '| `tests/a.test.js` — makeA returns the thing | Task 1 |', '',
  ].join('\n');
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, PLAN_HEAD.replace('## Risks\n\n- none found\n\n', '') + PLAN_TASKS + coverage);
  const missing = run(dir, plan, 'lint');
  assert.equal(missing.code, 1);
  assert.match(missing.out, /lint: 1 findings/);
  assert.match(missing.out, /no `## Risks` section/);
  fs.writeFileSync(plan, PLAN_HEAD + PLAN_TASKS + coverage);
  const present = run(dir, plan, 'lint');
  assert.equal(present.code, 0, present.out);
  assert.match(present.out, /lint: clean/);
});

test('brief writes the task section, the constraints, the producer entry and the footer, and prints the path', () => {
  const dir = root();
  const plan = writePair(dir);
  const { out, code } = run(dir, plan, 'brief', '2');
  assert.equal(code, 0, out);
  const file = out.trim().replace(/^fankeel ledger — /, '');
  assert.match(file.replace(/\\/g, '/'), /\.fankeel\/build\/plan\/task-2-brief\.md$/);
  const brief = fs.readFileSync(file, 'utf8');
  assert.match(brief, /^# Task 2 — the second/m);
  assert.match(brief, /\*\*Goal:\*\* one line, and a\nsecond line of it\./);
  assert.match(brief, /\*\*Spec:\*\* \[design\.md\]/);
  assert.match(brief, /## Global Constraints\n\n- \*\*No dependency may be added\.\*\*\n- four-space indent/);
  assert.doesNotMatch(brief, /## File structure/);
  assert.match(brief, /## Task 2: the second[\s\S]*- Read: `lib\/z\.js`[\s\S]*node --test/);
  assert.doesNotMatch(brief, /## Task 1: the first/);
  assert.match(brief, /## From the tasks this consumes\n\n- Task 1 produces: `makeA` — `makeA\(x\)` → `\{ a \}`, the thing Task 2 reads/);
  assert.match(brief, /## Rules you cannot infer/);
  assert.match(brief, /Never walk `\/`, a home directory or a Temp directory/);
  assert.match(brief, /blocked: <the file>/);
  assert.match(brief, /red when: <the mutation>/);
});

test('brief refuses a task number the plan does not carry', () => {
  const dir = root();
  const plan = writePair(dir);
  const { out, code } = run(dir, plan, 'brief', '7');
  assert.equal(code, 1);
  assert.match(out, /no Task 7/);
});

test('fix records a Fix line with its range, ranges lists it beside the tasks, and a fix with no range is refused', () => {
  const dir = root();
  const plan = writePair(dir);
  run(dir, plan, 'init');
  run(dir, plan, '--range', 'aaaaaaa..bbbbbbb', 'complete', '1', 'landed');
  const ok = run(dir, plan, '--range', 'bbbbbbb..ccccccc', 'fix', 'the guard counted an empty object');
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, /fix recorded/);
  const text = fs.readFileSync(ledger.ledgerPath(dir, plan), 'utf8');
  assert.match(text, /^Fix: \[bbbbbbb\.\.ccccccc\] — the guard counted an empty object$/m);
  assert.deepEqual(ledger.fixes(text), [{ what: 'the guard counted an empty object', range: 'bbbbbbb..ccccccc', task: null }]);
  const { out } = run(dir, plan, 'ranges');
  assert.match(out, /  1 aaaaaaa\.\.bbbbbbb\n  fix bbbbbbb\.\.ccccccc — the guard counted an empty object/);
  const bad = run(dir, plan, 'fix', 'no range');
  assert.equal(bad.code, 1);
  assert.match(bad.out, /a fix with no range is a commit nobody reviewed/);
  const badRange = run(dir, plan, '--range', 'notasha', 'fix', 'x');
  assert.equal(badRange.code, 1);
  assert.match(badRange.out, /two commit shas/);
});

test('fix --task names the task a fix belongs to, ranges shows it, and a task the plan lacks is refused', () => {
  const dir = root();
  const plan = writePair(dir);
  run(dir, plan, 'init');
  const ok = run(dir, plan, '--range', 'bbbbbbb..ccccccc', '--task', '2', 'fix', 'the bound was off by one');
  assert.equal(ok.code, 0, ok.out);
  const text = fs.readFileSync(ledger.ledgerPath(dir, plan), 'utf8');
  assert.match(text, /^Fix: \[bbbbbbb\.\.ccccccc\] task 2 — the bound was off by one$/m);
  assert.deepEqual(ledger.fixes(text), [{ what: 'the bound was off by one', range: 'bbbbbbb..ccccccc', task: 2 }]);
  assert.match(run(dir, plan, 'ranges').out, / {2}fix task 2 bbbbbbb\.\.ccccccc — the bound was off by one/);
  const missing = run(dir, plan, '--range', 'ccccccc..ddddddd', '--task', '9', 'fix', 'x');
  assert.equal(missing.code, 1);
  assert.match(missing.out, /no Task 9/);
  const word = run(dir, plan, '--range', 'ccccccc..ddddddd', '--task', 'two', 'fix', 'x');
  assert.equal(word.code, 1);
  assert.match(word.out, /--task wants/);
  assert.equal(ledger.fixes(fs.readFileSync(ledger.ledgerPath(dir, plan), 'utf8')).length, 1);
  assert.equal(ledger.fixLine('legacy', 'aaaaaaa..bbbbbbb'), 'Fix: [aaaaaaa..bbbbbbb] — legacy');
  assert.deepEqual(ledger.fixes('Fix: [aaaaaaa..bbbbbbb] — task 3: an old line'), [{ what: 'task 3: an old line', range: 'aaaaaaa..bbbbbbb', task: null }]);
});

// `serialCause`'s `reason === 'read'` branch had no test naming it: a Read of
// a neighbour's Modify serialises the pair, and the cause line should name
// the shared file the same way a `files` conflict does.
test("groups names the file a Read shares with a neighbour's Modify when the plan builds serially", () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '- Read: `lib/a.js` — why', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /2 groups over 2 tasks/);
  assert.match(out, /builds serially/);
  assert.match(out, /Shared by consecutive tasks: lib\/a\.js/);
});

// `specPath`'s bare-path branch — a Spec line with no markdown link — had no
// test of its own; every other lint test uses `[design.md](design.md)`.
test('lint reads a bare Spec path as well as a markdown link', () => {
  const dir = root();
  fs.writeFileSync(path.join(dir, 'design.md'), DESIGN);
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '# A plan', '',
    '**Spec:** design.md', '',
    '## Global Constraints', '', '- four-space indent', '',
  ].join('\n') + PLAN_TASKS);
  const { out, code } = run(dir, plan, 'lint');
  assert.equal(code, 1);
  assert.match(out, /promise with no task/);
});

// The incident this verb exists for. The plan and design are copied, not
// pointed at, because the Spec link between them is relative and the pair may
// move to docs/archive together once the audit stage retires them.
test('lint on the 2026-09-06 station plan names the promises it dropped and the fence that named no file', () => {
  const dir = root();
  const repo = path.join(__dirname, '..');
  const find = (name) => ['docs/90-agent/plans', 'docs/99-archive'].map((d) => path.join(repo, d, name)).find((p) => fs.existsSync(p));
  fs.copyFileSync(find('2026-09-06-station-reads-back.md'), path.join(dir, 'plan.md'));
  fs.copyFileSync(find('2026-09-06-station-reads-back-design.md'), path.join(dir, '2026-09-06-station-reads-back-design.md'));
  const { out, code } = run(dir, path.join(dir, 'plan.md'), 'lint');
  assert.equal(code, 1);
  // Four of the six promises verify found dropped on 09-06, by the design's
  // own wording. The x axis and the maximum's position were corrected in the
  // design after the build; `data-state` and the cleared count never shipped.
  assert.match(out, /promise with no task: \*\*x\*\* is milliseconds since `started`/);
  assert.match(out, /promise with no task: \*\*Two units in one box/);
  assert.match(out, /promise with no task: Each `<details>` carries `data-updated`/);
  assert.match(out, /promise with no task: [^\n]*`POST \/clear-stale` clears every stale row/);
  assert.match(out, /Task 7 line \d+: a `js` fence names no file from its Files block/);
  // And the one it cannot see: `waited` was a paragraph in that design, not a
  // bullet. The design skill now says to write promises as bullets for this
  // reason, and this assertion pins the limit rather than hiding it.
  assert.doesNotMatch(out, /`waited`/);
});

test('a groups table under another heading survives a scan write', () => {
  const body = [
    '# Ledger',
    '',
    '## notes',
    '',
    SCAN_HEADING,
    'stale content that should be replaced',
    '',
    '## archive',
    '',
    SCAN_HEADING,
    'a copy pasted under a heading of its own — not the one scan owns',
    '',
  ].join('\n');

  const written = withScan(body, 'fresh block');

  assert.ok(written.includes('a copy pasted under a heading of its own'),
    'the second block is below ## archive and must not be touched');
  assert.ok(!written.includes('stale content that should be replaced'),
    'the first ## groups block is the one scan owns');
});

// `ranges` and `show` share one opening: no ledger yet, or one written for
// another plan. Pinned before the two became one function, and after.
for (const verb of ['ranges', 'show']) {
  test(verb + ' names a missing ledger and refuses one written for another plan', () => {
    const dir = root();
    const none = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', verb], { cwd: dir, encoding: 'utf8' });
    assert.match(none, /^fankeel ledger — none yet at .*progress\.md\nRun `init` before the first task\.\n$/);
    const file = ledger.ledgerPath(dir, 'p.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, ledger.header('other.md') + '\n');
    const foreign = execFileSync(process.execPath, [SCRIPT, '--plan', 'p.md', verb], { cwd: dir, encoding: 'utf8' });
    assert.match(foreign, /^fankeel ledger — .*progress\.md belongs to another plan\. Leave it; `init` starts your own\.\n$/);
  });
}

// The loop asks this every time a task lands, so it prints nothing but the
// numbers: one a line, in plan order, or `none`.
test('ready prints the tasks that may go out now, one number a line, and none when nothing may', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '- Modify: `TODO.md`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js`', '- Modify: `TODO.md`', '',
  ].join('\n'));
  const cli = (...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, ...args], { encoding: 'utf8' });
  cli('init');
  assert.equal(cli('ready'), '1\n3\n');
  cli('complete', '1', 'a.js');
  assert.equal(cli('ready'), '2\n3\n');
  cli('complete', '2', 'a.js again');
  cli('complete', '3', 'c.js');
  assert.equal(cli('ready'), 'none\n');
});

test('ready with no ledger yet says so, the way show does', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, ['## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', ''].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'ready'], { encoding: 'utf8' });
  assert.match(out, /none yet at .*Run `init` before the first task\./s);
});

test('ready --worktree sends two tasks that share a Modify file together; ready alone does not', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/a.js`', '',
  ].join('\n'));
  const cli = (...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, ...args], { encoding: 'utf8' });
  cli('init');
  assert.equal(cli('ready'), '1\n');
  assert.equal(cli('ready', '--worktree'), '1\n2\n');
});

// design §4: a require edge inside a group with no declared Consumes is
// reported, and the group stays `workflow` even though its files and
// its Interfaces blocks alone would have grouped it as one.
test('groups names a require edge inside its own group and still prints it workflow', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), "'use strict';\nconst b = require('./b.js');\nmodule.exports = { b };\n");
  fs.writeFileSync(path.join(dir, 'lib', 'b.js'), "'use strict';\nmodule.exports = {};\n");
  fs.writeFileSync(path.join(dir, 'lib', 'c.js'), "'use strict';\nmodule.exports = {};\n");
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
    '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /1 groups over 3 tasks/);
  assert.match(out, /1: 1, 2, 3  — workflow/);
  assert.match(out, /Task 1 `lib\/a\.js` requires Task 2 `lib\/b\.js` at line 2/);
});

// build-9: run from a worktree under the registry root, the ledger lands
// beside the registry, not in the worktree that land will remove.
test('ledger.js run from a worktree under the registry root writes the ledger beside the registry', () => {
  const main = root();
  fs.mkdirSync(path.join(main, '.fankeel', 'sessions'), { recursive: true });
  const wt = path.join(main, '.fankeel', 'worktrees', 'abcd1234');
  fs.mkdirSync(wt, { recursive: true });
  execFileSync(process.execPath, [SCRIPT, '--plan', 'docs/p.md', 'ruling', 'use the helper', 'one extractor', 'a rewrite'], { cwd: wt, encoding: 'utf8' });
  assert.ok(fs.existsSync(path.join(main, '.fankeel', 'build', 'p', 'progress.md')), 'the ledger is beside the registry');
  assert.equal(fs.existsSync(path.join(wt, '.fankeel', 'build', 'p', 'progress.md')), false, 'no second ledger in the worktree');
});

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

