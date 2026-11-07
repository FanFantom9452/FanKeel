'use strict';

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

for (const flag of ['--root', '--plan']) {
  // The flag stands alone rather than after a verb: flags precede the verb here,
  // so a token after one is the user's words and no longer reaches the parser.
  // The branch is the same one either way — this is where it is still reachable.
  test('scripts/ledger.js refuses ' + flag + ' with no value by name', () => {
    let out = '';
    let code = 0;
    try {
      execFileSync(process.execPath, [SCRIPT, flag], { encoding: 'utf8' });
    } catch (e) {
      out = String(e.stdout || '');
      code = e.status;
    }
    assert.equal(code, 1, flag + ' with no value should exit 1');
    assert.match(out, new RegExp(flag + ' needs a value\\.'));
  });
}

test('a ledger lives beside the plan it belongs to, named for it', () => {
  const p = ledger.ledgerPath('/w', 'docs/plans/2026-08-22-thing.md');
  assert.match(p.replace(/\\/g, '/'), /\.fankeel\/build\/2026-08-22-thing\/progress\.md$/);
});

test('a ledger naming another plan is not yours to resume from', () => {
  const mine = ledger.header('docs/plans/a.md');
  assert.equal(ledger.owns(mine, 'docs/plans/a.md'), true);
  assert.equal(ledger.owns(mine, 'docs/plans/b.md'), false);
  assert.equal(ledger.owns('', 'docs/plans/a.md'), false);
});

test('completed tasks are read back so none is dispatched twice', () => {
  const text = [
    ledger.header('docs/plans/a.md'),
    ledger.completionLine(1, 'lib/map.js, 7 tests'),
    ledger.completionLine(3, 'skills'),
  ].join('\n');
  assert.deepEqual(ledger.completed(text), [1, 3]);
});

test('a task mid-loop is not counted as complete', () => {
  const text = [ledger.header('docs/plans/a.md'), 'Task 2: fix round 1'].join('\n');
  assert.deepEqual(ledger.completed(text), []);
});

test('a ruling records what it costs if it is wrong, or it is not a ruling', () => {
  const line = ledger.rulingLine('use the existing helper', 'two extractors would be two answers', 'a second rewrite');
  assert.match(line, /^Ruling: /);
  assert.match(line, /costs if wrong: a second rewrite/);
});

test('init writes the header once and never truncates an existing ledger', () => {
  const dir = root();
  const p = ledger.init(dir, 'docs/plans/a.md');
  fs.appendFileSync(p, ledger.completionLine(1, 'done') + '\n');
  ledger.init(dir, 'docs/plans/a.md');
  assert.deepEqual(ledger.completed(fs.readFileSync(p, 'utf8')), [1]);
});

test('a ledger left behind by another plan is replaced, not merged', () => {
  const dir = root();
  const p = ledger.ledgerPath(dir, 'docs/plans/a.md');
  fs.mkdirSync(path.dirname(p), { recursive: true });
  // Same basename, different plan — the one case where reusing the file would
  // silently skip tasks that were never run.
  fs.writeFileSync(p, ledger.header('elsewhere/a.md') + '\n' + ledger.completionLine(9, 'not ours') + '\n');
  ledger.init(dir, 'docs/plans/a.md');
  assert.deepEqual(ledger.completed(fs.readFileSync(p, 'utf8')), []);
});

// The two verbs whose positional is the user's own words. A token with a leading
// dash was filed under a flag named for itself, so what reached the ledger was
// the sentence with a piece missing — and with three parts still standing, no
// refusal to say so. `--plan` here is deliberately where every documented call
// puts it: ahead of the verb.
for (const [name, argv, expected] of [
  [
    'complete keeps a dashed word in the middle of its note',
    ['complete', '1', 'fixed', '--force', 'handling'],
    /^Task 1: complete — fixed --force handling$/m,
  ],
  [
    'ruling keeps a dashed word among its three parts',
    ['ruling', 'a', 'b', '--c', 'd'],
    /^Ruling: a — b — costs if wrong: --c d$/m,
  ],
  // The dashed word is now a flag this script's own table knows, which is the
  // case the filter could never reach: `parseArgs` had consumed it first.
  [
    'complete keeps a word that begins with a flag the table knows',
    ['complete', '1', '--plan=elsewhere.md', 'is not the flag it looks like'],
    /^Task 1: complete — --plan=elsewhere\.md is not the flag it looks like$/m,
  ],
  [
    'ruling keeps a part that begins with a flag the table knows',
    ['ruling', 'we ruled', '--plan=x.md', 'because', 'it costs a rewrite'],
    /^Ruling: we ruled — --plan=x\.md — costs if wrong: because it costs a rewrite$/m,
  ],
]) {
  test(name, () => {
    const dir = root();
    execFileSync(process.execPath, [SCRIPT, '--plan', 'plan.md', ...argv], { cwd: dir, encoding: 'utf8' });
    assert.match(fs.readFileSync(ledger.ledgerPath(dir, 'plan.md'), 'utf8'), expected);
  });
}

// Keeping the word and writing to the right ledger are two failures, and the
// second is the silent one: a redirected write reports success, so the build
// loop is told a task is complete that its own ledger will not list.
test('a note beginning --plan= writes no second ledger', () => {
  const dir = root();
  execFileSync(
    process.execPath,
    [SCRIPT, '--plan', 'plan.md', 'complete', '1', '--plan=elsewhere.md', 'is not the flag it looks like'],
    { cwd: dir, encoding: 'utf8' },
  );
  assert.deepEqual(fs.readdirSync(path.join(dir, '.fankeel', 'build')), ['plan']);
});

test('a note beginning --root= does not move the tree', () => {
  const dir = root();
  execFileSync(
    process.execPath,
    [SCRIPT, '--plan', 'plan.md', 'complete', '2', '--root=elsewhere', 'matters too'],
    { cwd: dir, encoding: 'utf8' },
  );
  assert.equal(fs.existsSync(path.join(dir, 'elsewhere')), false, 'the write escaped the root it was given');
  assert.match(
    fs.readFileSync(ledger.ledgerPath(dir, 'plan.md'), 'utf8'),
    /^Task 2: complete — --root=elsewhere matters too$/m,
  );
});

// The same shapelessness one token earlier. `--plan` is required, so `ledger.js
// init` alone is refused -- and the shortest way to answer that refusal is
// `--plan init`, which handed the verb to the flag: a ledger at
// `.fankeel/build/init/`, and `Task 1 complete.` on a ledger the build loop
// would never read again. Both halves are asserted, because the refusal without
// the empty tree would pass on a script that refused after writing.
for (const verb of ['init', 'complete', 'ruling', 'show', 'groups', 'ranges']) {
  test('--plan ' + verb + ' is refused rather than filed as a plan named ' + verb, () => {
    const dir = root();
    let out = '';
    let code = 0;
    try {
      execFileSync(process.execPath, [SCRIPT, '--plan', verb, 'complete', '1', 'note'], { cwd: dir, encoding: 'utf8' });
    } catch (e) {
      out = String(e.stdout || '');
      code = e.status;
    }
    assert.equal(code, 1, '--plan ' + verb + ' should exit 1');
    assert.match(out, /--plan needs a value\./);
    assert.equal(fs.existsSync(path.join(dir, '.fankeel', 'build', verb)), false, 'a ledger was written under the verb');
  });
}

// The escape hatch, and the reason the refusal above can be this blunt: `=`
// spends no token, so there is nothing for the verb set to withhold.
test('--plan=init still means a plan called init', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan=init', 'init'], { cwd: dir, encoding: 'utf8' });
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, 'init')), true, 'the = form no longer reaches the plan');
});

// A plan file may legitimately be named for a verb; only the bare word is one.
test('--plan init.md is a path, not the verb it begins with', () => {
  const dir = root();
  execFileSync(process.execPath, [SCRIPT, '--plan', 'init.md', 'init'], { cwd: dir, encoding: 'utf8' });
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, 'init.md')), true);
});

// The verb exists so the loop does not have to hold the predicates in its head.
// Exercised through the script rather than the library because the printed
// shape is what the loop reads.
test('groups reports the parallelisable sets of a plan', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /1 groups over 2 tasks/);
  assert.match(out, /1: 1, 2/);
  // The control for the two tests below. They assert this sentence is gone when
  // no group holds a pair, which says nothing unless it is still here when one
  // does — a deleted sentence passes those assertions just as well.
  assert.match(out, /files are disjoint/);
  assert.doesNotMatch(out, /builds serially/);
});

// A task with no Files block conflicts with everything, so it lands alone and
// the grouping reads as merely unlucky rather than as a plan that never said
// what the task owns. Naming it is what makes the difference visible before the
// dispatch rather than after it.
test('groups names the tasks that declared no files', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '## Task 2: two', '', '**Files:**', '- Test: `tests/b.test.js`', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /No Files block, so serialised against everything: 2/);
});

test('groups names the tasks that declared no interfaces', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `b.js`', '',
    '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /No Interfaces block, so never a workflow: 2/);
});

const THREE_DISJOINT = [
  '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  '## Task 3: three', '', '**Files:**', '- Modify: `lib/c.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
].join('\n');

test('groups prints workflow for three disjoint tasks when build is not on stage.agents, and agents when it is', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, THREE_DISJOINT);
  const before = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(before, /1: 1, 2, 3 {2}— workflow/);
  assert.match(before, /or one Workflow\./);
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  const after = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(after, /1: 1, 2, 3 {2}— agents/);
  assert.doesNotMatch(after, /workflow/i);
  assert.match(after, /1 groups over 3 tasks/);
});

const TWO_DISJOINT = THREE_DISJOINT.split('## Task 3: three')[0];

test('groups prints agents for two disjoint tasks, whether or not build is on stage.agents', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, TWO_DISJOINT);
  const before = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(before, /1: 1, 2 {2}— agents/);
  assert.doesNotMatch(before, /— workflow/);
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  const after = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(after, /1: 1, 2 {2}— agents/);
});

test('groups under a brain build says nothing of workflow for a task with no Interfaces block', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, ['## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', ''].join('\n'));
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /No Interfaces block, so never grouped as independent: 1/);
  assert.doesNotMatch(out, /workflow/i);
  const plain = root();
  const out2 = execFileSync(process.execPath, [SCRIPT, '--root', plain, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out2, /No Interfaces block, so never a workflow: 1/);
});

test('groups names an unparseable profile.json in the report instead of dropping it silently', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, THREE_DISJOINT);
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  const bad = path.join(dir, '.fankeel', 'profile.json');
  fs.writeFileSync(bad, '{ "stage.agents": [');
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /Profile unreadable, so Workflow may be offered wrongly: .*profile\.json/);
  const good = root();
  const out2 = execFileSync(process.execPath, [SCRIPT, '--root', good, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.doesNotMatch(out2, /Profile unreadable/);
});

// The rows said three singletons, the paragraph under them said the files were
// disjoint and nothing consumed anything, and the paragraph won: a plan whose
// tasks all appended to one index file built serially with nothing saying so.
// The sentence is about a pair, so it goes when there is no pair.
test('groups warns when nothing can run beside anything, and names the shared file', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `TODO.md`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `TODO.md`', '',
    '## Task 3: three', '', '**Files:**', '- Modify: `TODO.md`', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /3 groups over 3 tasks/);
  assert.match(out, /nothing runs beside anything/);
  assert.match(out, /Shared by consecutive tasks: TODO\.md/);
  assert.doesNotMatch(out, /files are disjoint/);
});

// Every `Modify` list here is disjoint and the plan still serialises, so there
// is no shared file to name. This is the row that counting the file the most
// tasks share would get wrong — it would report no cause at all, or send the
// reader to rewrite a `**Files:**` block that was already correct.
test('groups names a Consumes/Produces chain as the cause when no file is shared', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, [
    '## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', '',
    '**Interfaces:**', '- Produces: `parseThing`', '',
    '## Task 2: two', '', '**Files:**', '- Modify: `lib/b.js`', '',
    '**Interfaces:**', '- Consumes: `parseThing`', '',
  ].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /2 groups over 2 tasks/);
  assert.match(out, /Consumes\/Produces edge joins each pair/);
  assert.doesNotMatch(out, /Shared by consecutive tasks/);
});

// One task is one group, which satisfies the condition arithmetically and is
// not the finding — a plan with nothing to parallelise against is not a plan
// that failed to parallelise. Warning here is how the warning becomes noise.
test('groups does not warn about a one-task plan', () => {
  const dir = root();
  const plan = path.join(dir, 'plan.md');
  fs.writeFileSync(plan, ['## Task 1: one', '', '**Files:**', '- Modify: `lib/a.js`', ''].join('\n'));
  const out = execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', plan, 'groups'], { encoding: 'utf8' });
  assert.match(out, /1 groups over 1 tasks/);
  assert.doesNotMatch(out, /builds serially/);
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

