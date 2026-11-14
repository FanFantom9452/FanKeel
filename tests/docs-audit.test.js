'use strict';

// The fortnightly sweep. `docs-check` asks whether a reference resolves; this
// asks whether a document that resolves perfectly has quietly stopped being
// true, which is a question with no yes or no — so what is tested here is that
// the shortlist it hands over is short, and that everything on it is on it for a
// reason somebody would accept.
//
// Dates come from mtime in these tests rather than from git. The sweep prefers
// the commit log and falls back to mtime for a working tree with no history,
// and the fallback is the one a test can set to the hour without building a
// repository with back-dated commits.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const docs = require('../lib/docs.js');
const audit = require('../scripts/docs-audit.js');
const tmp = require('./tmp.js');

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 7, 21, 12, 0, 0);
const daysAgo = (n) => NOW - n * DAY;

// Every file is written with an explicit age, because age is the whole subject.
function tree(files) {
  const root = tmp('fankeel-audit-');
  for (const [rel, spec] of Object.entries(files)) {
    const body = typeof spec === 'string' ? spec : spec.body;
    const age = typeof spec === 'string' ? 100 : spec.age;
    const full = path.join(root, rel.split('/').join(path.sep));
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
    const at = daysAgo(age) / 1000;
    fs.utimesSync(full, at, at);
  }
  return root;
}

const withTree = (root, preset) => {
  docs.write(root, docs.PRESETS[preset]);
  return root;
};

const sweep = (root, since) => audit.sweep(root, since === undefined ? 14 : since, NOW);

// The reading half of /fankeel-audit: one batch per bucket, at most 40 pages,
// so a 319-page repository is split rather than cut off at whatever one
// reader could hold.
test('the reading half is batched: one batch per bucket, at most 40 pages, archive left out', () => {
  const files = { 'README.md': '# r\n' };
  for (let i = 0; i < 90; i++) files['docs/p' + String(i).padStart(2, '0') + '.md'] = '# p\n';
  for (let i = 1; i <= 3; i++) files['docs/plans/2026-01-0' + i + '-x.md'] = '# plan\n';
  files['docs/archive/old.md'] = '# old\n';
  const root = withTree(tree(files), 'flat');
  const b = audit.batches(root);
  assert.deepEqual(b.map((x) => [x.bucket, x.part, x.of, x.pages.length]), [
    ['.', 1, 1, 1], ['docs', 1, 3, 40], ['docs', 2, 3, 40], ['docs', 3, 3, 10], ['docs/plans', 1, 1, 3],
  ]);
  assert.ok(!b.some((x) => x.pages.includes('docs/archive/old.md')), 'an archive page was sent to a reader');
  assert.equal(b.reduce((n, x) => n + x.pages.length, 0), 94);
});

test('--batches lists the batches, --batch <n> prints one batch\'s pages, --record stamps .fankeel/audit.json', () => {
  const files = {};
  for (let i = 0; i < 45; i++) files['docs/p' + String(i).padStart(2, '0') + '.md'] = '# p\n';
  const root = withTree(tree(files), 'flat');
  const listed = audit.main(['--root', root, '--batches'], NOW);
  assert.equal(listed.code, 0);
  assert.match(listed.text, /^1\. docs 1\/2 — 40 pages$/m);
  assert.match(listed.text, /^2\. docs 2\/2 — 5 pages$/m);
  const one = audit.main(['--root', root, '--batch', '2'], NOW);
  assert.deepEqual(one.text.split('\n'), ['docs/p40.md', 'docs/p41.md', 'docs/p42.md', 'docs/p43.md', 'docs/p44.md']);
  assert.equal(audit.main(['--root', root, '--batch', '9'], NOW).code, 2);
  assert.equal(fs.existsSync(path.join(root, '.fankeel', 'audit.json')), false, 'listing batches is not a run');
  assert.equal(audit.BATCH_PAGES, 40);
  const written = audit.recordRun(root, NOW);
  assert.equal(written, path.join(root, '.fankeel', 'audit.json'));
  audit.main(['--root', root, '--record'], NOW);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'audit.json'), 'utf8')), { last: '2026-08-21' });
});

// TODO audit-13: a proposal the user turned down at one audit's gate is
// written to .fankeel/audit.json and not offered at the next.
test('--reject records a turned-down proposal once, and --record keeps it', () => {
  const root = withTree(tree({ 'docs/01-a.md': '# a\n' }), 'flat');
  const file = path.join(root, '.fankeel', 'audit.json');
  const first = audit.main(['--root', root, '--reject', 'docs/02-b.md', '--kind', 'cut', '--why', 'kept on purpose'], NOW);
  assert.equal(first.code, 0);
  assert.equal(first.text, 'rejected: cut docs/02-b.md');
  const again = audit.main(['--root', root, '--reject', 'docs/02-b.md', '--kind', 'cut'], NOW);
  assert.equal(again.text, 'already rejected: cut docs/02-b.md');
  audit.main(['--root', root, '--record'], NOW);
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), {
    rejected: [{ target: 'docs/02-b.md', kind: 'cut', date: '2026-08-21', why: 'kept on purpose' }],
    last: '2026-08-21',
  });
  const moved = audit.rejectRun(root, { target: 'docs/plans/x.md', kind: 'move' }, NOW);
  assert.equal(moved.added, true);
  assert.equal(audit.readAudit(root).last, '2026-08-21', '--reject dropped the last-run date');
  assert.equal(audit.readAudit(root).rejected.length, 2);
  assert.equal(audit.rejectRun(root, { target: 'docs/02-b.md', kind: 'merge' }, NOW).added, true,
    'the same target under another kind is another proposal');
  assert.equal(audit.main(['--root', root, '--reject', 'docs/x.md', '--kind', 'delete'], NOW).code, 2);
  assert.equal(audit.main(['--root', root, '--reject', 'docs/x.md'], NOW).code, 2);
  assert.equal(audit.readAudit(root).rejected.length, 3, 'a refused --reject wrote anyway');
});

test('a rejected candidate is left out of the sweep and counted as rejected earlier', () => {
  const orphan = withTree(tree({
    'docs/01-a.md': '# a\n',
    'docs/02-b.md': '[a](01-a.md)\n',
  }), 'flat');
  assert.deepEqual(sweep(orphan).orphans, ['docs/02-b.md']);
  audit.main(['--root', orphan, '--reject', 'docs/02-b.md', '--kind', 'cut'], NOW);
  const r = sweep(orphan);
  assert.deepEqual(r.orphans, []);
  assert.equal(r.rejectedEarlier, 1);
  assert.match(audit.report(r), /^rejected earlier: 1$/m);

  // A merge names two pages; the order they were written in is not the proposal.
  const pair = withTree(tree({
    'docs/01-a.md': 'the badge lives in `lib/badge.js`\n',
    'docs/02-b.md': 'badges are written by `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.equal(sweep(pair).overlaps.length, 1);
  audit.main(['--root', pair, '--reject', 'docs/02-b.md,docs/01-a.md', '--kind', 'merge'], NOW);
  assert.equal(sweep(pair).overlaps.length, 0);
  assert.equal(sweep(pair).rejectedEarlier, 1);

  // A landed plan the user would not archive; a rejection of another plan is not that.
  const plan = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js` and `lib/docs.js`\n', age: 60 },
    'lib/badge.js': 'x\n',
    'lib/docs.js': 'x\n',
  }), 'flat');
  audit.rejectRun(plan, { target: 'docs/plans/2026-01-01-y.md', kind: 'move' }, NOW);
  assert.equal(sweep(plan).landed.length, 1);
  audit.rejectRun(plan, { target: 'docs/plans/2026-01-01-x.md', kind: 'move' }, NOW);
  assert.deepEqual(sweep(plan).landed, []);
  assert.equal(sweep(plan).rejectedEarlier, 1);

  // Nothing rejected: no line at all.
  const clean = withTree(tree({ 'docs/01-a.md': '# a\n' }), 'flat');
  assert.equal(sweep(clean).rejectedEarlier, 0);
  assert.doesNotMatch(audit.report(sweep(clean)), /rejected earlier/);
});

// TODO audit-13, the skill's half: the gate writes what was turned down, and
// the code-cut reviewers are briefed with it — docs-audit.js cannot skip a
// proposal a reviewer makes.
test('the audit skill writes turned-down proposals and briefs reviewers with them', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-audit', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(text, /node <plugin>\/scripts\/docs-audit\.js --reject <target> --kind <cut\|merge\|move\|rule>/);
  assert.match(text, /read `rejected` in `\.fankeel\/audit\.json`/);
  assert.match(text, /`rejected earlier: <n>`/);
  assert.match(text, /for a merge the two pages as `<a>,<b>`/);
});

// --- drift ------------------------------------------------------------------

test('a reference document older than the code it names is drift', () => {
  const root = withTree(tree({
    'docs/01-architecture.md': { body: 'the badge is written by `lib/badge.js`\n', age: 60 },
    'lib/badge.js': { body: 'x\n', age: 3 },
  }), 'flat');
  const r = sweep(root);
  assert.equal(r.drift.length, 1);
  assert.equal(r.drift[0].file, 'docs/01-architecture.md');
  assert.equal(r.drift[0].target, 'lib/badge.js');
  assert.equal(r.drift[0].gap, 57);
});

test('code changed inside the window is not drift — one commit often sweeps both', () => {
  const root = withTree(tree({
    'docs/01-architecture.md': { body: 'see `lib/badge.js`\n', age: 10 },
    'lib/badge.js': { body: 'x\n', age: 3 },
  }), 'flat');
  assert.equal(sweep(root).drift.length, 0);
  // The window is the knob, and widening it is what makes this a fortnightly
  // command rather than a nightly one.
  assert.equal(sweep(root, 5).drift.length, 1);
});

test('a document newer than its subject is not drift', () => {
  const root = withTree(tree({
    'docs/01-architecture.md': { body: 'see `lib/badge.js`\n', age: 1 },
    'lib/badge.js': { body: 'x\n', age: 90 },
  }), 'flat');
  assert.equal(sweep(root).drift.length, 0);
});

// A date gap alone cannot say which side is wrong, so the row hands over what
// actually happened to the target after the page's date — the commit subjects
// a person needs to route the finding, rather than a default blame on the page.
test('a drift row carries the commit subjects that touched its target after the page @slow', () => {
  const root = withTree(tree({
    'docs/01-architecture.md': { body: 'the badge is written by `lib/badge.js`\n', age: 60 },
    'lib/badge.js': { body: 'x\n', age: 60 },
  }), 'flat');
  const envAt = (at) => Object.assign({}, process.env, { GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at });
  const git = (args, env) => execFileSync('git', args, { cwd: root, env, stdio: 'ignore' });
  const first = new Date(daysAgo(60)).toISOString();
  git(['init', '-q']);
  git(['config', 'user.email', 'test@example.invalid']);
  git(['config', 'user.name', 'test']);
  git(['config', 'commit.gpgsign', 'false']);
  git(['add', '-A'], envAt(first));
  git(['commit', '-q', '-m', 'one'], envAt(first));

  fs.writeFileSync(path.join(root, 'lib', 'badge.js'), 'y\n');
  const second = new Date(daysAgo(3)).toISOString();
  git(['add', '-A'], envAt(second));
  git(['commit', '-q', '-m', 'rewrite the badge writer'], envAt(second));

  const r = sweep(root);
  assert.equal(r.drift.length, 1);
  assert.deepEqual(r.drift[0].subjects, ['rewrite the badge writer']);
});

// The role logic that `docs-check` needed, needed again for the same reason. A
// plan is *supposed* to be older than the code it describes — that is what
// happens when the plan succeeds.
test('only reference documents drift', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'build `lib/badge.js`\n', age: 60 },
    'docs/decisions/why.md': { body: 'we chose `lib/badge.js`\n', age: 60 },
    'docs/archive/old.md': { body: 'it was `lib/badge.js`\n', age: 60 },
    'lib/badge.js': { body: 'x\n', age: 3 },
  }), 'flat');
  assert.deepEqual(sweep(root).drift, []);
});

// --- pairs ------------------------------------------------------------------

test('two reference documents describing one file are a pair worth reading', () => {
  const root = withTree(tree({
    'docs/01-a.md': 'the badge lives in `lib/badge.js`\n',
    'docs/02-b.md': 'badges are written by `lib/badge.js`\n',
    'docs/03-c.md': 'nothing to do with it\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  assert.equal(r.overlaps.length, 1);
  assert.deepEqual(r.overlaps[0].shared, ['lib/badge.js']);
});

// Measured on this repository on 2026-08-29: eleven of the twenty-one pages
// claiming to be current named no code anywhere a regex could reach it, because
// a skill page writes every script reference inside a fenced block. What they do
// have is a frontmatter line saying what they are about.
test('a page naming its subject only in frontmatter still forms a pair', () => {
  const root = withTree(tree({
    'docs/01-a.md': '---\nsource_of_truth: lib/badge.js\n---\n\nthe badge, in prose that names no path.\n',
    'docs/02-b.md': '---\nsource_of_truth: lib/badge.js\n---\n\nthe badge again, and no path here either.\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  assert.equal(r.overlaps.length, 1);
  assert.deepEqual(r.overlaps[0].shared, ['lib/badge.js']);
});

// One field, two senses, told apart by what the entry names. Nothing collides:
// a page cannot defer to a `.js`, and cannot take a `.md` as a code subject.
//
// The control is the first half: same subject, same frontmatter, and the only
// difference is the document entry. It is written relative, the way every link
// in this repository's own docs is written, which is also why the deferral is
// resolved rather than matched as a substring — `01-a.md` is not a substring of
// `docs/01-a.md`.
test('source_of_truth naming a document is a deferral, not a subject', () => {
  const both = '---\nsource_of_truth: lib/badge.js\n---\n\nthe badge.\n';
  const paired = withTree(tree({
    'docs/01-a.md': both,
    'docs/02-b.md': both,
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.equal(sweep(paired).overlaps.length, 1);

  const deferred = withTree(tree({
    'docs/01-a.md': both,
    'docs/02-b.md': '---\nsource_of_truth: lib/badge.js, 01-a.md\n---\n\nthe badge, but a says it.\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.deepEqual(sweep(deferred).overlaps, []);
});

test('a code span behind an installation placeholder is still a path', () => {
  const root = withTree(tree({
    'docs/01-a.md': 'run `<plugin>/scripts/task.js` to write the entry\n',
    'docs/02-b.md': 'the entry is written by `scripts/task.js`\n',
    'scripts/task.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  assert.equal(r.overlaps.length, 1);
  assert.deepEqual(r.overlaps[0].shared, ['scripts/task.js']);
});

test('pairs are ordered by how much they share', () => {
  const root = withTree(tree({
    'docs/01-a.md': 'see `lib/badge.js` and `lib/docs.js`\n',
    'docs/02-b.md': 'see `lib/badge.js` and `lib/docs.js`\n',
    'docs/03-c.md': 'see `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
    'lib/docs.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  assert.equal(r.overlaps[0].shared.length, 2);
  assert.deepEqual([r.overlaps[0].a, r.overlaps[0].b], ['docs/01-a.md', 'docs/02-b.md']);
});

// The first real run: `api/entrypoint.sh` was named by five pages, which by
// itself produced ten pairs — and pushed the pair sharing four files off the
// end of the list.
test('a file half the documents mention is common ground, not a subject', () => {
  const files = { 'api/entrypoint.sh': 'x\n' };
  for (let i = 1; i <= 5; i++) files['docs/0' + i + '-x.md'] = 'run `api/entrypoint.sh`\n';
  const r = sweep(withTree(tree(files), 'flat'));
  assert.deepEqual(r.overlaps, []);
});

// The cap is the point of the list — a reading list of twenty-five is not read.
// What is not the point is dropping the tail in silence: `lib/map.js:23` states
// the rule this section broke, that a silent cap reads as "that is all there
// is". The header counted fifteen and the list showed twelve.
test('a pairs list cut to its cap says how many it dropped', () => {
  const files = {};
  for (let g = 1; g <= 5; g++) {
    files['lib/f' + g + '.js'] = 'x\n';
    // Three documents per file, never four: at four a file becomes common
    // ground and drops out of the pairs entirely.
    for (let d = 1; d <= 3; d++) {
      files['docs/' + g + d + '-p.md'] = 'see `lib/f' + g + '.js`\n';
    }
  }
  const r = sweep(withTree(tree(files), 'flat'));
  assert.equal(r.overlaps.length, 15);

  const text = audit.report(r);
  assert.match(text, /15 pairs describe the same code/);
  // The words `scripts/residue.js` and `scripts/survey.js` already used. This
  // section said `(3 more)`, which was the third spelling of one sentence.
  assert.match(text, /\.\.\. and 3 more, not listed/);
});

// `README.md` and `TODO.md` point at half the repository by construction — a
// bullet deferring work links to the file it is short of, which is not the same
// as describing it. They stay `reference`, because a signpost that has gone
// stale is exactly what drift is for; what they are not is half of a reading
// pair. Measured on this repository on 2026-08-30: five of the twenty-one
// single-file pairs were `TODO.md` against something, and none of the five was
// a page anyone would read against another.
test('a signpost at the repository root is not half of a pair', () => {
  const root = withTree(tree({
    'TODO.md': '- the ramp in `lib/badge.js` is still wrong\n',
    'docs/01-a.md': 'the badge lives in `lib/badge.js`\n',
    'docs/02-b.md': 'badges are written by `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  // The pair between the two documents survives; the two the signpost would
  // have formed do not. Asserting only the count would pass if all three went.
  assert.equal(r.overlaps.length, 1);
  assert.deepEqual([r.overlaps[0].a, r.overlaps[0].b], ['docs/01-a.md', 'docs/02-b.md']);
});

// Frontmatter is how a skill page names the subject its fenced blocks hide from
// the regex, and it stays a source — the test above this one is that case and
// still passes. What it is not is equal evidence: two pages that only tag a
// file have written nothing about it to read against anything. Ordering rather
// than filtering, because the cap is what this is really about — 28 pairs, 12
// shown, and the question is which 12.
test('at one shared file, both bodies naming it outranks two frontmatter tags', () => {
  const root = withTree(tree({
    'docs/01-a.md': '---\nsource_of_truth: lib/badge.js\n---\n\nthe badge, in prose naming no path.\n',
    'docs/02-b.md': '---\nsource_of_truth: lib/badge.js\n---\n\nthe badge again, and no path here.\n',
    'docs/03-c.md': 'the badge is written by `lib/badge.js`\n',
    'docs/04-d.md': 'and read back out of `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  assert.deepEqual([r.overlaps[0].a, r.overlaps[0].b], ['docs/03-c.md', 'docs/04-d.md']);
});

// A skill page writes every script it names inside a fenced block, and neither
// regex reached one — so `source_of_truth` was carrying the whole subject, and
// only where somebody had remembered to write the tag. Measured on this
// repository on 2026-08-31: twenty pages named a path nowhere else, and
// twenty-one of those mentions had no frontmatter tag putting them back.
test('a path named only inside a fenced block is still a subject', () => {
  const root = withTree(tree({
    'docs/01-a.md': 'run it:\n\n```\nnode lib/badge.js\n```\n',
    'docs/02-b.md': 'or with a flag:\n\n```sh\nnode lib/badge.js --check\n```\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  assert.equal(r.overlaps.length, 1);
  assert.deepEqual([r.overlaps[0].a, r.overlaps[0].b], ['docs/01-a.md', 'docs/02-b.md']);
});

// A mermaid block is an inventory somebody typed, and `diagramsIn` already reads
// it as one. Read a second time here, every file a graph draws would become a
// subject of the page drawing it — and a graph naming thirteen modules would
// pair that page against every other page naming any of the thirteen.
test('a file named only inside a mermaid block is not a subject', () => {
  const root = withTree(tree({
    'docs/01-a.md': '```mermaid\ngraph TD\n  A --> lib/badge.js\n```\n',
    'docs/02-b.md': 'the badge is written by `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.deepEqual(sweep(root).overlaps, []);
});

// A fence closes on a run of the same character at least as long as the one that
// opened it — which is the only reason a block can quote another block. Toggling
// on any fence-looking line reads the inner opener as the outer closer, and then
// everything the inner block holds counts as outside every fence.
// `docs/plans/2026-08-26-dispatch.md` is exactly this shape: a ````markdown block
// opened at 398 and closed at 435, quoting a ``` one, with `scripts/survey.js`
// named nowhere in it but between them.
test('a fence nested inside a longer one is still inside it', () => {
  const root = withTree(tree({
    'docs/01-a.md': '````markdown\nquoting a block:\n\n```\nnode lib/badge.js\n```\n````\n',
    'docs/02-b.md': 'the badge is written by `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.equal(sweep(root).overlaps.length, 1);
});

// A fence holds commands, but it holds comments too, and a comment ends in a
// full stop. `PATHISH` swallows the stop into the capture, so the path resolves
// to nothing and is dropped — the trim has to take it off first.
test('a path ending a sentence inside a fence keeps its extension', () => {
  const root = withTree(tree({
    'docs/01-a.md': '```sh\n# it all runs through lib/badge.js.\n```\n',
    'docs/02-b.md': 'the badge is written by `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.equal(sweep(root).overlaps.length, 1);
});

// --- landed plans -----------------------------------------------------------

test('a plan whose named files all exist, and which nobody has touched, looks landed', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js` and `lib/docs.js`\n', age: 60 },
    'lib/badge.js': 'x\n',
    'lib/docs.js': 'x\n',
  }), 'flat');
  const r = sweep(root);
  assert.equal(r.landed.length, 1);
  assert.equal(r.landed[0].named, 2);
});

test('a plan still naming something unbuilt has not landed', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js` and `lib/future.js`\n', age: 60 },
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.deepEqual(sweep(root).landed, []);
});

// A fence is where the examples live: somebody else's tree, a shell line, a path
// that is about to exist. Feeding those to `unbuilt` would hold every plan open
// forever, so the fence pass adds a path only where it resolves and never adds
// one that does not.
test('a plan naming something unbuilt only inside a fence has still landed', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js`\n\n```\nnode lib/future.js\n```\n', age: 60 },
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.equal(sweep(root).landed.length, 1);
});

test('a plan still inside the settle period is not judged at all', () => {
  const root = withTree(tree({
    'docs/plans/2026-08-20-x.md': { body: 'add `lib/badge.js`\n', age: 1 },
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.deepEqual(sweep(root).landed, []);
});

// The settle period is landed's own number, and these two go through `sweep`'s
// default rather than the helper above, which pins 14 so the drift fixtures can
// state their ages. What this check asks is whether anyone has come back to the
// plan — not how long a document has been wrong, which is what the drift window
// measures. Four days is quiet; today is somebody still working.
test('a landed plan quiet for four days is reported under the default settle period', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js`\n', age: 4 },
    'lib/badge.js': 'x\n',
  }), 'flat');
  const r = audit.sweep(root, audit.DEFAULT_SINCE, NOW);
  assert.equal(r.landed.length, 1);
  assert.equal(r.landed[0].age, 4);
});

test('a landed plan touched today is held back by the settle period', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js`\n', age: 0 },
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.deepEqual(audit.sweep(root, audit.DEFAULT_SINCE, NOW).landed, []);
});

// A plan whose work was a deletion names a path that is gone, and `pointsAt()`
// files a gone path as unbuilt — so the plans that retired the station skill
// stayed open for good. A path git has seen deleted is the plan's work done;
// one that never existed still holds its plan open. The commits are back-dated
// because with a repository the dates come from the log, not from mtime.
test('a plan naming a file git has seen deleted can land; one never built still cannot @slow', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: 'keep `lib/badge.js`, delete `lib/old.js`\n', age: 60 },
    'docs/plans/2026-01-02-y.md': { body: 'keep `lib/badge.js`, add `lib/future.js`\n', age: 60 },
    'lib/badge.js': 'x\n',
    'lib/old.js': 'x\n',
  }), 'flat');
  const at = new Date(daysAgo(60)).toISOString();
  const env = Object.assign({}, process.env, { GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at });
  const git = (args) => execFileSync('git', args, { cwd: root, env, stdio: 'ignore' });
  git(['init', '-q']);
  git(['config', 'user.email', 'test@example.invalid']);
  git(['config', 'user.name', 'test']);
  git(['config', 'commit.gpgsign', 'false']);
  git(['add', '-A']);
  git(['commit', '-q', '-m', 'one']);
  git(['rm', '-q', 'lib/old.js']);
  git(['commit', '-q', '-m', 'two']);
  assert.deepEqual(sweep(root).landed.map((l) => l.file), ['docs/plans/2026-01-01-x.md']);
});

// A plan that declares itself `design-intent` is a prompt for work not yet
// done, and the files it names are what it tells the reader to go read —
// existing on day one, not because the plan succeeded. This is the same
// contract that already excuses such a page from drift, read here instead of
// `roleOf`.
test('a plan declaring itself design-intent is not reported as landed even when its named files exist', () => {
  const root = withTree(tree({
    'docs/plans/2026-01-01-x.md': { body: '---\nstatus: design-intent\n---\n\nadd `lib/badge.js`\n', age: 60 },
    'lib/badge.js': 'x\n',
  }), 'flat');
  assert.deepEqual(sweep(root).landed, []);
});

// --- the index --------------------------------------------------------------

test('the index is checked in both directions', () => {
  const root = withTree(tree({
    'docs/README.md': '- [Architecture](01-architecture.md)\n- [Gone](99-gone.md)\n',
    'docs/01-architecture.md': '# a\n',
    'docs/02-config.md': '# b\n',
  }), 'flat');
  const r = sweep(root);
  assert.deepEqual(r.index.dead, ['99-gone.md']);
  assert.deepEqual(r.index.missing, ['docs/02-config.md']);
});

test('the archive is not expected in an index of current material', () => {
  const root = withTree(tree({
    'docs/README.md': '- [Architecture](01-architecture.md)\n',
    'docs/01-architecture.md': '# a\n',
    'docs/archive/2026-01-01-old.md': '# old\n',
  }), 'flat');
  assert.deepEqual(sweep(root).index.missing, []);
});

// A fixture is a test's own input rather than a page about the system: the raw
// evidence a report cites, most of a directory of which is not markdown at all.
// An index that lists every handoff dump beside the documents has stopped
// telling the two apart, which is the argument the archive above already makes.
test('a fixture is not expected in an index of current material', () => {
  const root = tree({
    '.fankeel/docs.json': { age: 1, body: JSON.stringify({
      index: 'docs/README.md',
      buckets: [
        { path: 'docs', role: 'reference', depth: 1 },
        { path: 'docs/reports/evidence', role: 'fixture' },
      ],
    }) },
    'docs/README.md': { age: 1, body: '- [Architecture](01-architecture.md)\n' },
    'docs/01-architecture.md': { age: 1, body: '# a\n' },
    'docs/reports/evidence/2026-01-01-run/handoff.md': { age: 1, body: '# raw\n' },
  });
  assert.deepEqual(sweep(root).index.missing, []);
});

test('a declared index that was never written is a finding', () => {
  const root = withTree(tree({ 'docs/01-x.md': '# a\n' }), 'flat');
  const r = sweep(root);
  assert.equal(r.index.exists, false);
  assert.match(audit.report(r), /index is declared but not written/);
});

// A project with no `docs/` has not forgotten the index; it has not started.
test('no documentation directory means no complaint about the index', () => {
  const root = withTree(tree({ 'README.md': '# a\n', 'lib/a.js': 'x\n' }), 'flat');
  const r = sweep(root);
  assert.equal(r.index.path, null);
  assert.equal(audit.defects(r), 0);
});

// --- orphans and coverage ---------------------------------------------------

test('with no index, a document nothing links to is named', () => {
  const root = withTree(tree({
    'docs/01-a.md': '# a\n',
    'docs/02-b.md': '[a](01-a.md)\n',
  }), 'flat');
  assert.deepEqual(sweep(root).orphans, ['docs/02-b.md']);
});

// The same exemption as the index check above, on the branch that runs when no
// index has been written. A fixture linked from nowhere is a test's own input
// sitting where it belongs, not a page the tree has lost track of, and a
// project with fixtures and no index yet would otherwise be told it has.
test('with no index written, a fixture is not an orphan either', () => {
  const root = tree({
    '.fankeel/docs.json': { age: 1, body: JSON.stringify({
      buckets: [
        { path: 'docs', role: 'reference', depth: 1 },
        { path: 'docs/reports/evidence', role: 'fixture' },
      ],
    }) },
    'docs/01-a.md': { age: 1, body: '# a\n' },
    'docs/02-b.md': { age: 1, body: '[a](01-a.md)\n' },
    'docs/reports/evidence/2026-01-01-run/handoff.md': { age: 1, body: '# raw\n' },
  });
  const r = sweep(root);
  assert.equal(r.index.exists, false, 'the branch under test only runs with no index written');
  assert.deepEqual(r.orphans, ['docs/02-b.md']);
});

// The other half of the same predicate, and it had no test before the fixture
// clause arrived beside it: every archive fixture in this file sits under a
// preset that writes `docs/README.md`, so `index.exists` is true and this
// branch never runs for them.
test('with no index written, an archive is not an orphan either', () => {
  const root = tree({
    '.fankeel/docs.json': { age: 1, body: JSON.stringify({
      buckets: [
        { path: 'docs', role: 'reference', depth: 1 },
        { path: 'docs/archive', role: 'archive' },
      ],
    }) },
    'docs/01-a.md': { age: 1, body: '# a\n' },
    'docs/02-b.md': { age: 1, body: '[a](01-a.md)\n' },
    'docs/archive/2026-01-01-old.md': { age: 1, body: '# old\n' },
  });
  const r = sweep(root);
  assert.equal(r.index.exists, false, 'the branch under test only runs with no index written');
  assert.deepEqual(r.orphans, ['docs/02-b.md']);
});

// Where an index exists it is a markdown file like any other, so a document it
// does not list is unreachable by definition — and "missing from the index" is
// the same finding said better.
test('with an index, unreachable is reported once, not twice', () => {
  const root = withTree(tree({
    'docs/README.md': '- [A](01-a.md)\n',
    'docs/01-a.md': '# a\n',
    'docs/02-b.md': '# b\n',
  }), 'flat');
  const r = sweep(root);
  assert.deepEqual(r.index.missing, ['docs/02-b.md']);
  assert.deepEqual(r.orphans, []);
});

test('a top-level directory no reference document names is named', () => {
  const root = withTree(tree({
    'docs/01-a.md': 'see `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
    'hooks/inject.js': 'x\n',
  }), 'flat');
  assert.deepEqual(sweep(root).uncovered, ['hooks']);
});

// --- the tree, exit code, arguments ----------------------------------------

test('a repository that declared no tree still gets one from its directories', () => {
  const root = tree({
    'docs/00-overview.md': '# a\n',
    'docs/plans/2026-01-01-x.md': { body: 'add `lib/badge.js`\n', age: 60 },
    'lib/badge.js': { body: 'x\n', age: 3 },
  });
  const r = sweep(root);
  assert.equal(r.implied, 'flat');
  // The point of implying it: without a tree the plan would be read as
  // reference and reported as having fallen behind its own successful outcome.
  assert.deepEqual(r.drift, []);
  assert.match(audit.report(r), /implied by the directories, not declared/);
});

test('pairs and uncovered directories are context, not defects', () => {
  const clean = withTree(tree({
    'docs/README.md': '- [A](01-a.md)\n- [B](02-b.md)\n',
    'docs/01-a.md': 'see `lib/badge.js`\n',
    'docs/02-b.md': 'also `lib/badge.js`\n',
    'lib/badge.js': 'x\n',
    'hooks/inject.js': 'x\n',
  }), 'flat');
  const r = sweep(clean);
  // A pair and an uncovered directory are both present and neither is a defect:
  // a command that always exits non-zero has an exit code that means nothing.
  assert.ok(r.overlaps.length && r.uncovered.length);
  assert.equal(audit.defects(r), 0);
});

// This claim rotted in two places — skills/fankeel/SKILL.md and docs/pipeline.md
// both still said "first three" after defects() grew a fourth category — and
// nothing went red. Tracked in TODO.md and still shipped. The count here comes
// from defects() itself rather than being hardcoded, so the next category added
// to that function fails this test until the prose catches up with it.
test('the prose names as many sections as defects() actually sums', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'docs-audit.js'), 'utf8');
  const body = /function defects\(r\) \{([\s\S]*?)\n\}/.exec(src)[1];
  const fields = new Set();
  for (const m of body.matchAll(/r\.(\w+)/g)) fields.add(m[1]);
  const count = fields.size;

  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
  const word = WORDS[count];

  const skillText = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'documents.md'), 'utf8');
  const pipelineText = fs.readFileSync(path.join(__dirname, '..', 'docs', '02-architecture', 'pipeline.md'), 'utf8');

  // documents.md counts the rows of the table directly above its sentence, and
  // those four rows are the four defects, so counting is right there.
  assert.match(skillText, new RegExp('first ' + word + ' fail the run'));

  // `docs/pipeline.md` counted the report's *sections* instead, where `pairs`
  // prints fourth and is context — the count was right and the referent was
  // not, so it names them now. The guard is unchanged in kind: a field
  // `defects()` starts summing with no label below fails this test until the
  // prose catches up with it, which is the whole point of deriving from the
  // function rather than hardcoding.
  const LABEL = {
    drift: 'drift',
    landed: 'landed plans',
    index: 'a broken index',
    diagrams: 'diagrams',
    flows: 'stale flow regions',
  };
  // Whitespace-collapsed, because the sentence is wrapped and a reflow must
  // not decide whether this passes. Every occurrence is a candidate: the page
  // says "fail the run" once about `residue.js` too, and anchoring on the
  // first hit checked that unrelated sentence for these four words.
  const flat = pipelineText.replace(/\s+/g, ' ');
  for (const f of fields) {
    assert.ok(LABEL[f], 'defects() sums r.' + f + ' and this test has no prose label for it');
  }
  const windows = [];
  for (let i = flat.indexOf('fail the run'); i !== -1; i = flat.indexOf('fail the run', i + 1)) {
    windows.push(flat.slice(Math.max(0, i - 200), i + 20));
  }
  assert.ok(windows.length, 'docs/pipeline.md no longer says what fails the run');
  const names = (w) => Array.from(fields).every((f) => w.includes(LABEL[f]));
  assert.ok(windows.some(names),
    'no sentence in docs/pipeline.md names all ' + count + ' of what defects() sums');

  // The table above the sentence has to carry at least that many rows, or "the
  // first N" cannot be true of what is actually printed.
  const idx = skillText.indexOf('Only the first');
  const rows = (skillText.slice(0, idx).match(/^\|\s*\*\*/gm) || []).length;
  assert.ok(rows >= count, `table has ${rows} rows above the sentence, defects() sums ${count}`);
});

// The table above lists what sweep() can report, but nothing checked it against
// what sweep() actually returns — a key could be added to the return literal and
// the table would just go on describing the old set. This parses the keys out of
// the literal itself and requires each one classified, either as bookkeeping or
// as a row, so a new key fails this test until it is sorted into one or the other.
test('the sweep table names every category sweep() returns', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'docs-audit.js'), 'utf8');
  // Take sweep()'s own body first, the way the test above takes defects()'s.
  // Anchoring straight at `\n    return {` found a *different* function's
  // return the moment sweep()'s was reformatted onto one line, and went on to
  // parse that object's keys as though they were categories.
  const fn = /\nfunction sweep\([\s\S]*?\n\}/.exec(src);
  assert.ok(fn, 'scripts/docs-audit.js has no sweep() this test can find');
  const literal = /\n\s*return \{([\s\S]*?)\n\s*\};/.exec(fn[0]);
  assert.ok(literal, "sweep()'s return literal is not a shape this test can read");
  const keys = [];
  for (const line of literal[1].split('\n')) {
    for (const entry of line.replace(/\/\/.*$/, '').split(',')) {
      const token = entry.trim();
      if (!token) continue;
      keys.push(token.includes(':') ? token.slice(0, token.indexOf(':')).trim() : token);
    }
  }

  // A nested value, or a string with a comma in it, splits into tokens that are
  // not keys at all, and the assertion below then names garbage instead of
  // whatever somebody actually added. Say which token broke the parse.
  for (const key of keys) {
    assert.match(key, /^[A-Za-z_$][\w$]*$/,
      "sweep()'s return literal has a shape this parser cannot read — "
      + JSON.stringify(key) + ' is not a key');
  }

  // And that the parse landed on the right object: sweep() has reported drift
  // since the beginning, so drift missing means this read something else.
  assert.ok(keys.includes('drift'),
    "the keys parsed out of sweep()'s return do not include drift — this test read the wrong object");

  // Not findings: what the run was, not what it found.
  const BOOKKEEPING = new Set(['tree', 'error', 'since', 'implied', 'markdown',
    'dates', 'pool', 'declaredOf', 'rejectedEarlier']);

  // Every other key is a category the sweep can report, and the table owes it a
  // row. Two keys share one row on purpose — the table pairs them because both
  // are "nothing points at it" — so the map is to the row, not to the key.
  const ROW = {
    drift: '**drift**',
    landed: '**landed plans**',
    index: '**the index**',
    diagrams: '**diagrams**',
    flows: '**flow regions**',
    overlaps: '**pairs**',
    unresolved: '**unresolved**',
    orphans: '**orphans, uncovered**',
    uncovered: '**orphans, uncovered**',
    unfiled: '**unfiled**',
    undeclared: '**undeclared**',
  };

  // The same table lives on two pages — documents.md and the audit skill —
  // and a guard over one let the other fall behind with nothing to say so. Each
  // page words its rows its own way, so each carries its own row map and its own
  // anchors; the keys and the bookkeeping above are shared.
  const PAGES = [
    {
      file: 'docs/90-agent/reference/documents.md',
      start: '| | |',
      end: 'Only the first five fail the run.',
      row: ROW,
    },
    {
      file: 'skills/fankeel-audit/SKILL.md',
      start: '| Section | Defect | What it means |',
      end: '## The part only reading finds',
      row: {
        drift: '**fallen behind the code they describe**',
        landed: '**plans look landed**',
        index: '**index**',
        diagrams: '**diagrams behind their directory**',
        flows: '**stale flow regions**',
        overlaps: '**pairs describing the same code**',
        unresolved: '**unresolved source_of_truth**',
        orphans: '**linked from nowhere**',
        uncovered: '**directories with no reference document**',
        unfiled: '**unfiled**',
        undeclared: '**undeclared**',
      },
    },
  ];

  for (const page of PAGES) {
    const text = fs.readFileSync(path.join(__dirname, '..', ...page.file.split('/')), 'utf8');
    // Slice the table out rather than searching the whole page — a bold phrase in
    // unrelated prose elsewhere would pass a whole-file search.
    const endAt = text.indexOf(page.end);
    assert.notEqual(endAt, -1, page.file + ' has no ' + JSON.stringify(page.end));
    const start = text.lastIndexOf(page.start, endAt);
    assert.notEqual(start, -1, page.file + ' has no table above ' + JSON.stringify(page.end));
    const table = text.slice(start, endAt);

    for (const key of keys) {
      if (BOOKKEEPING.has(key)) continue;
      assert.ok(page.row[key], 'sweep() returns r.' + key + ' and ' + page.file + ' has no row mapped for it — classify it');
      assert.ok(table.includes(page.row[key]),
        'the sweep table in ' + page.file + ' has no ' + page.row[key] + ' row for r.' + key);
    }
  }
});

test('a clean sweep says so rather than printing nothing', () => {
  const root = withTree(tree({
    'docs/README.md': '- [A](01-a.md)\n',
    'docs/01-a.md': '# a\n',
  }), 'flat');
  const r = sweep(root);
  assert.equal(audit.defects(r), 0);
  const text = audit.report(r);
  assert.match(text, /Nothing drifted, nothing stranded/);
  // An empty pairs list is the case that most needs the denominator — two pages
  // with nothing to read against each other and two the scan could not see into
  // print the same nothing — and it is the case `section` renders nothing for.
  // It is a footnote, so it must not cost the all-clear above.
  assert.match(text, /Drawn from 2 pages claiming to be current, 2 of which name no code at all/);
});

test('arguments parse, and a nonsense window is ignored rather than obeyed', () => {
  assert.equal(audit.parseArgs([]).since, audit.DEFAULT_SINCE);
  assert.equal(audit.parseArgs(['--since', '30']).since, 30);
  assert.equal(audit.parseArgs(['--since', 'soon']).since, audit.DEFAULT_SINCE);
  assert.equal(audit.parseArgs(['--since', '-5']).since, audit.DEFAULT_SINCE);
  assert.equal(audit.parseArgs(['--root', 'x', '--quiet']).quiet, true);
});

const pick = ({ since, settled }) => ({ since, settled });

// The numbers are written out rather than read back off the module, because the
// assertions above compare the default against the constant that produces it and
// so cannot fail whatever it is set to. These are the promise: two different
// defaults, and one explicit `--since` that overrides both — which is what makes
// `--since 0` still the way to see everything either window is holding back.
test('the two windows default apart, and an explicit --since sets both', () => {
  assert.equal(audit.parseArgs([]).since, 14);
  assert.equal(audit.parseArgs([]).settled, 3);
  assert.deepEqual(pick(audit.parseArgs(['--since', '0'])), { since: 0, settled: 0 });
  assert.deepEqual(pick(audit.parseArgs(['--since', '30'])), { since: 30, settled: 30 });
  // A rejected window falls back to both defaults, not to one of them twice.
  assert.deepEqual(pick(audit.parseArgs(['--since', 'soon'])), { since: 14, settled: 3 });
});

// `--since` is the one flag here that validates before it consumes. A token that
// is not a number was never its value, so it stays in the stream to be read as
// whatever else it is -- and the flag that follows a forgotten number is the one
// that would otherwise be swallowed silently. The root case is the expensive
// one: swallowed, it audits the working directory and says nothing.
test('--since with no number leaves the next flag alone', () => {
  // This test is about which token `--root` captured, not about what that token
  // resolves to — that is the sibling test's job. So the checks below never
  // recompute the resolution formula: a drive-qualified absolute needs no base
  // at all, and a relative one is checked by the name it ends in.
  assert.equal(audit.parseArgs(['--since', '--quiet']).quiet, true);
  assert.equal(audit.parseArgs(['--since', '--quiet']).since, audit.DEFAULT_SINCE);
  assert.equal(audit.parseArgs(['--since', '--root', 'F:/tmp']).root, path.resolve('F:/tmp'));
  assert.equal(audit.parseArgs(['--since']).since, audit.DEFAULT_SINCE);
  // The other direction: after a flag that takes a value, `--since` is that
  // value rather than a flag, so it is not the one being dropped.
  assert.equal(path.basename(audit.parseArgs(['--root', '--since']).root), '--since');
  assert.equal(path.basename(audit.parseArgs(['--root', '--since', '--quiet']).root), '--since');
  assert.equal(audit.parseArgs(['--root', '--since', '--quiet']).quiet, true);
});

test('quiet says nothing when there is nothing, and everything when there is', () => {
  const clean = withTree(tree({ 'docs/README.md': '# index\n' }), 'flat');
  assert.equal(audit.main(['--root', clean, '--quiet'], NOW).text, '');

  const bad = withTree(tree({
    'docs/README.md': '- [Gone](99-gone.md)\n',
  }), 'flat');
  const r = audit.main(['--root', bad, '--quiet'], NOW);
  assert.equal(r.code, 1);
  assert.match(r.text, /99-gone\.md/);
});

test('pointsAt separates documents from code and never counts the file itself', () => {
  const root = tree({
    'docs/01-a.md': 'see [b](02-b.md) and `lib/badge.js` and [itself](01-a.md)\n',
    'docs/02-b.md': '# b\n',
    'lib/badge.js': 'x\n',
  });
  const p = audit.pointsAt(root, 'docs/01-a.md', new Set(['docs', 'lib']));
  assert.deepEqual(p.code, ['lib/badge.js']);
  assert.deepEqual(p.markdown, ['docs/02-b.md']);
  assert.deepEqual(p.unbuilt, []);
});

// The placeholder is stripped for the resolve attempt and for nothing else. A
// plan naming `<plugin>/scripts/gone.js` is naming a file in somebody's
// installation, not a file this plan has yet to build, and reading it the second
// way would hold the plan open forever.
test('a placeholder path that resolves to nothing is not an unbuilt plan', () => {
  const root = tree({
    'docs/01-a.md': 'run `<plugin>/scripts/here.js`, and one day `<plugin>/scripts/gone.js`\n',
    'scripts/here.js': 'x\n',
  });
  const p = audit.pointsAt(root, 'docs/01-a.md', new Set(['docs', 'scripts']));
  assert.deepEqual(p.code, ['scripts/here.js']);
  assert.deepEqual(p.unbuilt, []);
});

// The two guards `docs-check.js` learned and this file did not. A trailing slash
// makes it a shape rather than a file — `docs/archive/` is a convention a project
// may not have filled yet — and everything under the state directory is where
// this software writes at run time, so naming it says where the registry goes
// rather than naming a file the plan is waiting for. Both arrived here as
// `unbuilt`, and one `.fankeel/sessions/` in a plan held that plan out of the
// landed report forever — in every clone where the directory had not been
// generated yet, which is the only place it is ever read from.
test('a shape and a runtime path are not unbuilt', () => {
  const root = tree({
    'docs/plans/01-p.md': 'the registry is `.fankeel/sessions/`, the map is `.fankeel/map.md`,'
      + ' retired pages go to `docs/archive/`, and `scripts/here.js` is here\n',
    'scripts/here.js': 'x\n',
  });
  const p = audit.pointsAt(root, 'docs/plans/01-p.md', new Set(['docs', '.fankeel', 'scripts']));
  assert.deepEqual(p.unbuilt, []);
  // The control on the guards: a path that is neither still reaches `code`.
  assert.deepEqual(p.code, ['scripts/here.js']);
});

// The other half of the fix `docs-check.js` and `survey.js` already got:
// `--root` is documented as overriding where the registry is, not as a path
// re-based onto the project it names. Run from inside the project a relative
// `--root` names, the old behaviour resolved to `<project>/<project>`, which
// is not there. `SKILL.md` prints this command as an equivalent of
// `docs-check --root`, and it stayed wrong about the two being the same until
// this resolved the same way.
test('--root resolves against the registry, not against the project it names', () => {
  const registryRoot = tmp('fankeel-docsaudit-registry-');
  fs.mkdirSync(path.join(registryRoot, '.fankeel', 'sessions'), { recursive: true });
  const project = path.join(registryRoot, 'widget');
  fs.mkdirSync(project, { recursive: true });

  const prevCwd = process.cwd();
  process.chdir(project);
  try {
    const parsed = audit.parseArgs(['--root', 'widget']);
    assert.equal(parsed.root, project);
  } finally {
    process.chdir(prevCwd);
  }
});

// A source_of_truth entry resolving to nothing used to be dropped in the same
// silence as one that was never a path. The typo is the case worth catching;
// the legitimate sentence is why this is context rather than a defect, so both
// halves are asserted — the line appears, and the exit code does not move.
test('an unresolvable source_of_truth entry is reported, and is not a defect', () => {
  const root = tree({
    '.fankeel/docs.json': { age: 1, body: JSON.stringify({
      index: 'docs/README.md',
      buckets: [{ path: 'docs', role: 'reference', depth: 1 }],
    }) },
    'docs/README.md': { age: 1, body: '# Index\n\n- [a](a.md)\n- [b](b.md)\n' },
    'docs/a.md': { age: 1, body: '---\nstatus: current\nlast_verified: 2026-08-21\nsource_of_truth: lib/gone.js\n---\n\n# A\n' },
    // No comma in this value, deliberately. The field is a comma list and
    // `unresolvedRefs` splits on it, so a sentence with a comma in it is two
    // entries and two rows — correct behaviour, and not what this test is
    // pinning down.
    'docs/b.md': { age: 1, body: '---\nstatus: current\nlast_verified: 2026-08-21\nsource_of_truth: this file is the prompt with no upstream\n---\n\n# B\n' },
  });

  const r = audit.sweep(root, audit.DEFAULT_SINCE, NOW);
  assert.deepEqual(r.unresolved.map((u) => u.page + ' | ' + u.entry).sort(), [
    'docs/a.md | lib/gone.js',
    'docs/b.md | this file is the prompt with no upstream',
  ]);
  assert.match(audit.report(r), /2 source_of_truth entries in 2 reference documents resolve to no file:/);
  assert.equal(audit.defects(r), 0, 'an unresolvable source_of_truth entry must not fail the run');
});

test('the count is of entries and the pages are counted separately', () => {
  const root = tree({
    '.fankeel/docs.json': { age: 1, body: JSON.stringify({
      index: 'docs/README.md',
      buckets: [{ path: 'docs', role: 'reference', depth: 1 }],
    }) },
    'docs/README.md': { age: 1, body: '# Index\n\n- [a](a.md)\n- [b](b.md)\n' },
    // Two entries on one page: the field is a comma list, so this page is one
    // document and two of the count.
    'docs/a.md': { age: 1, body: '---\nstatus: current\nlast_verified: 2026-08-21\nsource_of_truth: lib/gone.js, lib/also-gone.js\n---\n\n# A\n' },
    'docs/b.md': { age: 1, body: '---\nstatus: current\nlast_verified: 2026-08-21\nsource_of_truth: lib/third-gone.js\n---\n\n# B\n' },
  });

  const r = audit.sweep(root, audit.DEFAULT_SINCE, NOW);
  assert.equal(r.unresolved.length, 3);
  assert.equal(new Set(r.unresolved.map((u) => u.page)).size, 2);
  assert.match(audit.report(r), /3 source_of_truth entries in 2 reference documents resolve to no file:/);
  assert.equal(audit.defects(r), 0);
});
