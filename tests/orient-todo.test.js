'use strict';
// test-19: the todo: block's sections and timings, split out of tests/orient.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const orient = require('../scripts/orient.js');
const tmp = require('./tmp.js');
const { human } = require('../lib/report.js');
const { OVERLAPS } = require('../scripts/orient.js');
const SCRIPT = path.join(__dirname, '..', 'scripts', 'orient.js');

// A workspace is built rather than pointed at, because the interesting cases are
// the ones a real directory does not happen to have: a project that is not a
// repository next to one that is, and a root that is neither.
function workspace(tree) {
  const root = tmp('fankeel-orient-');
  for (const [rel, body] of Object.entries(tree)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return root;
}

const run = (args, cwd) =>
  execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: cwd || process.cwd() });

// The cap sat in front of `existsSync`, so a target past the fortieth was
// neither listed nor found: it went into a count and nothing else. The test
// above makes its claim inside the cap only, which is where a silent loss goes
// unnoticed for as long as nobody names forty-one things.
const many = (n) => {
  const tree = {};
  for (let i = 0; i < n; i++) tree['p' + String(i).padStart(2, '0') + '/a.js'] = 'x';
  return tree;
};

// A glob that misses is one mistake, not two hundred of them: past a point the
// count is the answer and the names are noise. Cut with the table's own
// MAX_ROWS rather than a second number, and said in the sentence every other
// capped list here uses. Safe to cut where the table is not, because the caller
// typed these and still has them.
const ghosts = (n) => Array.from({ length: n }, (_, i) => 'ghost' + String(i).padStart(2, '0'));

// `/fankeel init` offers TODO.md entries as menu options, and AskUserQuestion
// holds at most 4. This is the block that says which ones — ordered by
// git-blame time, an entry per line rewritten and re-committed so the order is
// not a coincidence of file position.
function initGit(dir) {
  const opts = { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] };
  execFileSync('git', ['init', '-q'], opts);
  execFileSync('git', ['config', 'user.email', 't@example.com'], opts);
  execFileSync('git', ['config', 'user.name', 'test'], opts);
  return opts;
}

function commitTodo(dir, opts, body, when) {
  fs.writeFileSync(path.join(dir, 'TODO.md'), body);
  const env = Object.assign({}, process.env, { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when });
  execFileSync('git', ['add', '-A'], Object.assign({}, opts, { env }));
  execFileSync('git', ['commit', '-qm', 'todo'], Object.assign({}, opts, { env }));
}

test('the todo: block offers the newest edits under Needs a decision, oldest edit last', () => {
  const root = workspace({});
  const opts = initGit(root);

  const bodyV1 = [
    '## Ready',
    '',
    '## Needs a decision',
    '- Entry A original text',
    '- Entry B',
    '- Entry C',
    '- Entry D',
    '- Entry E',
    '',
    '## Blocked',
  ].join('\n') + '\n';
  commitTodo(root, opts, bodyV1, '2026-01-01T00:00:00Z');

  // Only the first entry's line changes. Its git-blame time moves to the
  // second commit while the other four keep the first commit's time, so a
  // reader who sorted by file position instead of by edit time would put it
  // last, not first.
  const bodyV2 = bodyV1.replace('- Entry A original text', '- Entry A rewritten text');
  commitTodo(root, opts, bodyV2, '2026-01-02T00:00:00Z');

  const out = run(['--root', root]);
  assert.match(out, /^todo: TODO\.md$/m);
  assert.match(out, /Needs a decision 5 — newest 3 by last edit, offer these:/);
  const lines = out.split(/\r?\n/);
  const headingIdx = lines.findIndex((l) => /Needs a decision 5/.test(l));
  assert.match(lines[headingIdx + 1], /Entry A rewritten text/);
  assert.match(out, /and 2 more, not listed — Other takes one by name/);
  assert.match(out, /Blocked 0 timings, 0 entries — 0 due/);
  assert.match(out, /Watch 0 timings, 0 entries — 0 stale/);
  assert.match(out, /patrol: always offered last as "TODO 全表盤點", builds Ready — 0 due \+ 0 stale/);
});

test('a Blocked timing that is not due takes no slot from Needs a decision', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '- Entry one',
    '- Entry two',
    '- Entry three',
    '- Entry four',
    '- Entry five',
    '',
    '## Blocked',
    '',
    '### gates a week old',
    'on: 09-25 onward, a week of gates. 09-18.',
    '',
    '- a',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-09-18T00:00:00Z');

  const out = reportAt(root, 2026, 9, 20);
  assert.match(out, /Needs a decision 5 — newest 3 by last edit, offer these:/);
  assert.match(out, /Blocked 1 timing, 1 entry — 0 due/);
  assert.match(out, /patrol: always offered last as "TODO 全表盤點", builds Ready — 0 due \+ 0 stale/);
});

test('a Ready entry takes no slot from Needs a decision: the patrol builds it', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '- Do the thing',
    '',
    '## Needs a decision',
    '- Entry one',
    '- Entry two',
    '- Entry three',
    '- Entry four',
    '',
    '## Blocked',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-01-01T00:00:00Z');

  const out = run(['--root', root]);
  assert.match(out, /Needs a decision 4 — newest 3 by last edit, offer these:/);
  assert.match(out, /and 1 more, not listed — Other takes one by name/);
  assert.match(out, /patrol: always offered last as "TODO 全表盤點", builds Ready — 0 due \+ 0 stale/);
});

// What `now` a reading of the todo: block is taken at. `scan` stamps
// `Date.now()`; these fix it so a stamp and a date land on known days.
const reportAt = (root, y, m, d) => {
  const r = orient.scan(root, []);
  r.now = new Date(y, m - 1, d, 12, 0, 0).getTime();
  return orient.report(r);
};

test('the todo: block lists every Blocked timing and marks the due ones', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '',
    '## Blocked',
    '',
    '### gates a week old',
    'on: 09-25 onward, a week of gates. 09-18.',
    '',
    '- a',
    '',
    '### an overflow seen',
    'after: an overflow is observed. 09-01.',
    '',
    '- b',
    '- c',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-09-18T00:00:00Z');

  const early = reportAt(root, 2026, 9, 20);
  assert.match(early, /Blocked 2 timings, 3 entries — 1 due/);
  const lines = early.split(/\r?\n/);
  const head = lines.findIndex((l) => /Blocked 2 timings/.test(l));
  assert.match(lines[head + 1], /^\s+due\s+an overflow seen \(2\)$/, 'the due timing comes first');
  assert.match(lines[head + 2], /^\s+09-25\s+gates a week old \(1\)$/, 'a date not yet reached shows the date');
  assert.match(early, /patrol: always offered last as "TODO 全表盤點", builds Ready — 1 due \+ 0 stale/);

  const late = reportAt(root, 2026, 9, 26);
  assert.match(late, /Blocked 2 timings, 3 entries — 2 due/);
});

test('the todo: block lists every Watch timing, stale ones first, and never marks one due', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '',
    '## Watch',
    '',
    '### a demand appears',
    'if: someone asks for it. 09-01.',
    '',
    '- a',
    '',
    '### an incident again',
    'if: it breaks again. 07-01.',
    '',
    '- b',
    '- c',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-09-01T00:00:00Z');

  const out = reportAt(root, 2026, 9, 3);
  assert.match(out, /Blocked 0 timings, 0 entries — 0 due/);
  assert.match(out, /Watch 2 timings, 3 entries — 1 stale/);
  const lines = out.split(/\r?\n/);
  const head = lines.findIndex((l) => /Watch 2 timings/.test(l));
  assert.match(lines[head + 1], /^\s+stale\s+an incident again \(2\)$/, 'the stale timing comes first');
  assert.match(lines[head + 2], /^\s+a demand appears \(1\)$/);
  assert.match(out, /patrol: always offered last as "TODO 全表盤點", builds Ready — 0 due \+ 1 stale/);
});

// `## Waiting` was split on 2026-09-27. An entry still under it is counted by
// none of the lines above and offered by nothing, so the block says so once,
// right after the Watch timings, with the command that moves it.
test('the todo: block warns once about entries left under ## Waiting, after the Watch timings', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '',
    '## Watch',
    '',
    '### a demand appears',
    'if: someone asks for it. 09-01.',
    '',
    '- a',
    '',
    '## Waiting',
    '',
    '### an old timing',
    'lifts when: x. 09-01.',
    '',
    '- b',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-09-01T00:00:00Z');

  const lines = reportAt(root, 2026, 9, 3).split(/\r?\n/);
  const warn = lines.findIndex((l) => l === '  Waiting 1 entry — retired heading, not offered; run todo-check --migrate');
  assert.notEqual(warn, -1, lines.join('\n'));
  assert.match(lines[warn - 1], /^\s+a demand appears \(1\)$/, 'right after the Watch timings');
  assert.match(lines[warn + 1], /^  patrol: /);
});

// The control: with nothing under `## Waiting` the block is what it was.
test('the todo: block says nothing about ## Waiting when nothing is under it', () => {
  const root = workspace({});
  const opts = initGit(root);
  commitTodo(root, opts, '## Ready\n\n## Needs a decision\n\n## Watch\n', '2026-09-01T00:00:00Z');
  assert.doesNotMatch(reportAt(root, 2026, 9, 3), /^  Waiting /m);
});

// The control: the patrol takes the last of AskUserQuestion's four slots
// whenever TODO.md has an entry, due or stale or neither.
test('the patrol takes one option from Needs a decision whenever TODO.md has entries', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '- Entry one',
    '- Entry two',
    '- Entry three',
    '- Entry four',
    '- Entry five',
    '',
    '## Blocked',
    '',
    '### an overflow seen',
    'after: an overflow is observed. 09-01.',
    '',
    '- b',
    '',
    '## Watch',
    '',
    '### a demand appears',
    'if: someone asks for it. 09-01.',
    '',
    '- w',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-09-01T00:00:00Z');
  assert.match(reportAt(root, 2026, 9, 3), /Needs a decision 5 — newest 3 by last edit, offer these:/, 'nothing due or stale: no slot');
  assert.match(reportAt(root, 2026, 9, 20), /Needs a decision 5 — newest 3 by last edit, offer these:/, 'a due Blocked timing: one slot');
  assert.match(reportAt(root, 2026, 11, 5), /Needs a decision 5 — newest 3 by last edit, offer these:/, 'due and stale together: still one slot');
});

test('a TODO.md with no entries offers no patrol', () => {
    const root = workspace({});
    const opts = initGit(root);
    commitTodo(root, opts, '# TODO\n\n## Ready\n\n## Needs a decision\n', '2026-09-01T00:00:00Z');
    const out = reportAt(root, 2026, 9, 28);
    assert.match(out, /patrol: TODO\.md has no entries, not offered/);
});

test('what is offered plus "and N more" equals todo-check\'s own count', () => {
  const root = workspace({});
  const opts = initGit(root);
  const body = [
    '## Ready',
    '',
    '## Needs a decision',
    '- One', '- Two', '- Three', '- Four', '- Five', '- Six',
    '',
    '## Blocked',
  ].join('\n') + '\n';
  commitTodo(root, opts, body, '2026-01-01T00:00:00Z');

  const todoCheck = require('../scripts/todo-check.js');
  const expected = todoCheck.check(path.join(root, 'TODO.md')).counts['Needs a decision'];

  const out = run(['--root', root]);
  const start = out.indexOf('todo: TODO.md');
  const waitingIdx = out.indexOf('\n  Blocked ', start);
  const block = out.slice(start, waitingIdx);
  const offered = block.split(/\r?\n/).filter((l) => /^    \S/.test(l) && !/^    and \d+ more/.test(l)).length;
  const more = /and (\d+) more, not listed/.exec(block);
  assert.equal(offered + (more ? Number(more[1]) : 0), expected);
});

test('no TODO.md means no todo: block at all', () => {
  const root = workspace({ 'a.js': 'x' });
  fs.mkdirSync(path.join(root, '.git'), { recursive: true });
  const out = run(['--root', root]);
  assert.doesNotMatch(out, /todo: TODO\.md/);
});

