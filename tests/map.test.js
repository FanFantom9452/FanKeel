'use strict';

// The map is the one artefact that travels from survey to land, so what matters
// is that it says what it does not know rather than producing an empty section
// that reads as "there is nothing here".

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const map = require('../lib/map.js');
const docs = require('../lib/docs.js');
const tmp = require('./tmp.js');

const root = () => tmp('fankeel-map-');
const write = (dir, rel, text) => {
  const full = path.join(dir, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
};

const withFiles = (files) => {
  const dir = root();
  for (const [rel, text] of Object.entries(files)) write(dir, rel, text);
  return dir;
};

test('firstTable takes the first table of three rows or more', () => {
  const lines = [
    '# Title',
    '',
    'Some prose.',
    '',
    '| a | b |',
    '|---|---|',
    '| 1 | 2 |',
    '',
    'after',
  ];
  assert.deepEqual(map.firstTable(lines, 18, 160), ['| a | b |', '|---|---|', '| 1 | 2 |']);
});

test('firstTable refuses a two-row table, which is a formatting accident', () => {
  assert.deepEqual(map.firstTable(['| a |', '|---|'], 18, 160), []);
});

test('the signpost is the first of CLAUDE.md, AGENTS.md, README.md that exists', () => {
  const dir = root();
  write(dir, 'README.md', '| x | y |\n|---|---|\n| 1 | 2 |\n');
  assert.equal(map.signpost(dir).name, 'README.md');
  write(dir, 'CLAUDE.md', '| a | b |\n|---|---|\n| 1 | 2 |\n');
  assert.equal(map.signpost(dir).name, 'CLAUDE.md');
});

test('a navigation table longer than the cap says how many rows were dropped', () => {
  const dir = root();
  const rows = ['| a | b |', '|---|---|'];
  for (let i = 0; i < 28; i++) rows.push('| r' + i + ' | x |');
  write(dir, 'README.md', rows.join('\n') + '\n');
  const text = map.buildMap(dir);
  assert.match(text, /\.\.\. and 6 more, not listed/);
});

test('a project with no signpost says so rather than returning nothing', () => {
  const dir = root();
  write(dir, 'lib/thing.js', 'x');
  const text = map.buildMap(dir);
  assert.match(text, /no CLAUDE\.md, AGENTS\.md or README\.md/);
});

test('pages are grouped by what they declare about themselves', () => {
  const dir = root();
  write(dir, '.fankeel/docs.json', JSON.stringify({ preset: 'flat', index: 'docs/README.md' }));
  write(dir, 'docs/now.md', '---\nstatus: current\n---\n# Now\n');
  write(dir, 'docs/later.md', '---\nstatus: design-intent\n---\n# Later\n');
  write(dir, 'docs/gone.md', '---\nstatus: archived\n---\n# Gone\n');
  write(dir, 'docs/bare.md', '# Bare\n');
  const by = map.pagesByStatus(dir);
  assert.deepEqual(by.intent, ['docs/later.md']);
  assert.deepEqual(by.retired, ['docs/gone.md']);
  assert.deepEqual(by.undeclared, ['docs/bare.md']);
  assert.ok(by.current.includes('docs/now.md'));
});

// A fixture carries no contract by design, so a bare page under a `fixture`
// bucket is not an invitation to sign one — the same exemption docs-check
// gives its symbols and its scaffold's paths.
test('a bare page under a fixture bucket is not undeclared', () => {
  const dir = root();
  write(dir, '.fankeel/docs.json', JSON.stringify({ preset: 'flat', index: 'docs/README.md', buckets: [{ path: 'docs', role: 'reference' }, { path: 'evals', role: 'fixture' }] }));
  write(dir, 'docs/bare.md', '# Bare\n');
  write(dir, 'evals/case/prompt.md', '# A prompt\n');
  const by = map.pagesByStatus(dir);
  assert.deepEqual(by.undeclared, ['docs/bare.md']);
  assert.ok(by.current.includes('evals/case/prompt.md'));
});

// `README.md` and `TODO.md` are the two the project has decided must never carry
// a contract — GitHub renders one on a README as a stray table, and
// `todo-check.js` re-verifies TODO.md in full on every run. Listing them as
// undeclared invites a fix already ruled out, and on this repository they were
// the entire bucket. `isSignpost` rather than "anything at the root": a loose
// `NOTES.md` is a page nobody signed, and the map is the only tool that reports
// one outside the doc root. They stay in the count, which is what `documents:`
// adds up.
test('the front-door files are not undeclared, and are still counted', () => {
  const dir = root();
  write(dir, 'README.md', '# Front door\n');
  write(dir, 'TODO.md', '# TODO\n');
  write(dir, 'NOTES.md', '# Notes\n');
  write(dir, 'docs/bare.md', '# Bare\n');
  const by = map.pagesByStatus(dir);
  assert.deepEqual(by.undeclared, ['NOTES.md', 'docs/bare.md']);
  assert.ok(by.current.includes('README.md'));
  const total = Object.keys(by).reduce((n, k) => n + by[k].length, 0);
  assert.equal(total, 4, 'the count is every markdown file, signposts included');
});

test('the map names what was planned but not built, because nothing else does', () => {
  const dir = root();
  write(dir, '.fankeel/docs.json', JSON.stringify({ preset: 'flat', index: 'docs/README.md' }));
  write(dir, 'docs/roadmap.md', '---\nstatus: design-intent\n---\n# Roadmap\n');
  const text = map.buildMap(dir);
  assert.match(text, /planned, not built/);
  assert.match(text, /docs\/roadmap\.md/);
});

// Archiving is a move, not an edit, so a page in an archive bucket can still say
// `current` or `design-intent`. On 2026-09-11 twenty-four did, and the four
// saying the second were listed as planned, not built. Where it sits decides.
test('every page in an archive bucket is retired, whatever its frontmatter says', () => {
  const dir = root();
  write(dir, '.fankeel/docs.json', JSON.stringify({ preset: 'flat', index: 'docs/README.md', buckets: [{ path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/archive', role: 'archive' }] }));
  write(dir, 'docs/now.md', '---\nstatus: current\n---\n# Now\n');
  write(dir, 'docs/archive/old-plan.md', '---\nstatus: design-intent\n---\n# Old plan\n');
  write(dir, 'docs/archive/old-page.md', '---\nstatus: current\n---\n# Old page\n');
  write(dir, 'docs/archive/bare.md', '# Bare\n');
  const by = map.pagesByStatus(dir);
  assert.deepEqual(by.intent, []);
  assert.deepEqual(by.undeclared, []);
  assert.deepEqual(by.retired, ['docs/archive/bare.md', 'docs/archive/old-page.md', 'docs/archive/old-plan.md']);
  assert.ok(by.current.includes('docs/now.md'));
});

// The retired section names a bucket per line rather than a page per line, so
// `MAX_PAGES` never cuts it — on 2026-09-11 it held 59 and showed 30 — and the
// counts on `documents:` add up to the total, which is what lets a page named
// nowhere be read as current. With a list cut, that sentence would lie.
test('the map counts every status, files an archive bucket as one line, and says when an unnamed page is current', () => {
  const dir = root();
  write(dir, '.fankeel/docs.json', JSON.stringify({ preset: 'flat', index: 'docs/README.md', buckets: [{ path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/archive', role: 'archive' }] }));
  write(dir, 'docs/now.md', '---\nstatus: current\n---\n# Now\n');
  write(dir, 'docs/roadmap.md', '---\nstatus: design-intent\n---\n# Roadmap\n');
  write(dir, 'docs/gone.md', '---\nstatus: archived\n---\n# Gone\n');
  for (let i = 0; i < 40; i++) write(dir, 'docs/archive/p' + String(i).padStart(2, '0') + '.md', '---\nstatus: current\n---\n# P\n');
  const text = map.buildMap(dir);
  assert.match(text, /documents: 43 markdown files — 1 current, 1 planned, 41 retired\n/);
  assert.match(text, /a page named nowhere below is current\./);
  assert.match(text, /retired, do not follow — 41:\n  docs\/archive — 40, the whole archive bucket\n  docs\/gone\.md\n/);
  assert.doesNotMatch(text, /docs\/archive\/p\d\d\.md/);
  assert.doesNotMatch(text, /\.\.\. and \d+ more/);

  const many = root();
  for (let i = 0; i < 31; i++) write(many, 'docs/bare' + String(i).padStart(2, '0') + '.md', '# Bare\n');
  assert.doesNotMatch(map.buildMap(many), /a page named nowhere below is current/);
});

// The filing is half of what a map is for, and the bug this caught was silent:
// `docs.read` returns { tree, error }, so reading `.buckets` off the wrapper
// produced "nothing declared" for a project with seven buckets. Nothing failed —
// the map was just wrong, which is the only failure mode that matters here.
test('a project that declared its filing gets it listed, not "nothing declared"', () => {
  const dir = root();
  write(dir, '.fankeel/docs.json', JSON.stringify({
    preset: 'flat',
    index: 'docs/README.md',
    buckets: [{ path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/plans', role: 'plan' }],
  }));
  const text = map.buildMap(dir);
  assert.match(text, /docs\/plans — plan/);
  assert.match(text, /index: docs\/README\.md/);
  assert.doesNotMatch(text, /nothing declared/);
});

test('a docs.json that does not parse is said out loud, not read as absent', () => {
  const dir = root();
  write(dir, '.fankeel/docs.json', '{ not json');
  assert.match(map.buildMap(dir), /does not parse as JSON/);
});

test('the map declares itself generated so the sweep skips it', () => {
  const text = map.buildMap(root());
  assert.match(text, /^---\r?\nstatus: generated\r?\n/);
  assert.match(text, /source_of_truth: generated-by scripts\/map\.js/);
});

test('a worktree checked out under a dot-directory is not the project @slow', () => {
  const root = tmp('fankeel-map-git-');
  const git = (args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' });
  git(['init', '-q']);
  git(['config', 'user.email', 't@example.com']);
  git(['config', 'user.name', 'T']);
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'real.md'), '# real');
  git(['add', '-A']);
  git(['commit', '-qm', 'first']);

  // A worktree is a repository of its own, which is why git collapses it to a
  // single entry and never descends. This is the shape that made this project's
  // map count 75 documents where docs-check counted 30, and six of them were
  // being read as the project's own design intent.
  const stale = path.join(root, '.claude', 'worktrees', 'old');
  fs.mkdirSync(path.join(stale, 'docs'), { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: stale, stdio: 'ignore' });
  fs.writeFileSync(path.join(stale, 'docs', 'ghost.md'), '# ghost');
  fs.writeFileSync(path.join(stale, 'docs', 'ghost2.md'), '# ghost2');

  assert.deepEqual(map.markdownUnder(root), ['docs/real.md']);

  // A loose markdown file nobody has committed is not residue — it is the page
  // being written right now, and a map blind to it is the confident wrong answer
  // this plugin exists to prevent. residue.js is what says nobody decided on it.
  fs.writeFileSync(path.join(root, 'docs', 'draft.md'), '# draft');
  assert.deepEqual(map.markdownUnder(root), ['docs/draft.md', 'docs/real.md']);
});

test('the tree is found with nothing declared, even when another file sorts first', () => {
  const dir = withFiles({
    'CLAUDE.md': '# c\n\n| a | b |\n|---|---|\n| 1 | 2 |\n| 3 | 4 |\n',
    'README.md': '# r\n\n## 目錄結構\n\n├── lib/    the library\n├── docs/   the pages\n└── bin/    entry points\n',
  });
  const found = map.layoutBlock(dir, null);
  assert.equal(found.file, 'README.md');
  assert.equal(found.heading, '目錄結構');
  assert.equal(found.rows, 3);
  assert.equal(found.unfilled, 0);
});

test('a declared pointer overrides the structural search', () => {
  const dir = withFiles({
    'README.md': '# r\n\n## First\n\n├── a/  one\n├── b/  two\n└── c/  three\n\n'
      + '## Second\n\n├── x/  ex\n├── y/  why\n└── z/  zed\n',
    '.fankeel/docs.json': JSON.stringify({
      buckets: [{ path: 'docs', role: 'reference' }],
      layout: { file: 'README.md', heading: 'Second' },
    }),
  });
  const found = map.layoutBlock(dir, docs.read(dir).tree);
  assert.equal(found.heading, 'Second');
  assert.match(found.lines.join('\n'), /x\//);
  assert.doesNotMatch(found.lines.join('\n'), /a\//);
});

test('rows with a path and nothing after it are counted, not refused', () => {
  const dir = withFiles({
    'README.md': '# r\n\n## Layout\n\n├── lib/    the library\n├── docs/\n└── bin/\n',
  });
  const found = map.layoutBlock(dir, null);
  assert.equal(found.rows, 3);
  assert.equal(found.unfilled, 2);
});

test('fewer than three entry lines is a fragment, not a tree', () => {
  const dir = withFiles({ 'README.md': '# r\n\n## Layout\n\n├── lib/  one\n└── x/  two\n' });
  assert.equal(map.layoutBlock(dir, null), null);
});

test('a continuation line is part of the block but is not a row', () => {
  const dir = withFiles({
    'README.md': '# r\n\n## Layout\n\n├── lib/    the library\n│   └── x.js\n├── docs/   the pages\n└── bin/    entries\n',
  });
  const found = map.layoutBlock(dir, null);
  // Four entry lines, and the bare `│` line is carried but counted as neither a
  // row nor an unfilled one.
  assert.equal(found.rows, 4);
  assert.equal(found.unfilled, 1);
  assert.match(found.lines.join('\n'), /│   └── x\.js/);
});

test('a tree longer than the cap is cut and says how long it was', () => {
  const long = Array.from({ length: 60 }, (_, i) => '├── d' + i + '/  holds ' + i).join('\n');
  const dir = withFiles({ 'README.md': '# r\n\n## Layout\n\n' + long + '\n' });
  const found = map.layoutBlock(dir, null);
  assert.equal(found.total, 60);
  assert.equal(found.rows, 50);
  assert.equal(found.lines.filter((l) => /[├└]──/.test(l)).length, 50);
});

// `MAX_TREE` counts rows, and a `│` holding a subtree open is not one — so the
// row cap alone bounds nothing about how much gets printed. Measured over 51 real
// trees the worst case is Trovara at 66 lines for 50 rows, a ratio of 1.32, and
// none of the 51 exceeds a hundred lines. A file that is mostly continuations is
// what has no bound at all without the second cap.
test('a tree that is mostly continuation lines is bounded by lines, not just rows', () => {
  const held = Array.from({ length: 200 }, () => '│').join('\n');
  const dir = withFiles({
    'README.md': '# r\n\n## Layout\n\n├── a/  the first\n' + held + '\n├── b/  the second\n└── c/  the third\n',
  });
  const found = map.layoutBlock(dir, null);
  assert.equal(found.total, 3, 'every row is still counted');
  assert.ok(found.lines.length <= 100, 'printed ' + found.lines.length + ' lines');
});

test('a file with no box lines at all yields nothing', () => {
  const dir = withFiles({ 'README.md': '# r\n\n- lib/ the library\n- docs/ the pages\n- bin/ entries\n' });
  assert.equal(map.layoutBlock(dir, null), null);
});

// Found by running this against 43 real files: three of them draw a flow diagram
// with a single dash above the real tree, and seeking any box character landed in
// the diagram and abandoned the file. A directory tree uses two dashes; a flow
// diagram does not.
test('a single-dash diagram above the tree does not swallow the search', () => {
  const dir = withFiles({
    'README.md': '# r\n\n## Pipeline\n\n  ├─ Step 1: fetch\n  ├─ Step 2: transform\n  └─ Step 3: push\n\n'
      + '## Layout\n\n├── lib/    the library\n├── docs/   the pages\n└── bin/    entry points\n',
  });
  const found = map.layoutBlock(dir, null);
  assert.equal(found.heading, 'Layout');
  assert.equal(found.rows, 3);
  assert.doesNotMatch(found.lines.join('\n'), /Step 1/);
});

// A misspelt `layout.file` narrows the search to one file that is not there, and
// the absent-case line then names three signposts none of which were opened — on
// a project whose README holds a perfectly good tree. A confident sentence
// pointing the wrong way is the failure this whole section exists to prevent, so
// it must not be the failure mode of the section itself.
test('a declared layout that resolves to nothing names what was tried, not what was not', () => {
  const tree = '# r\n\n## Layout\n\n├── a/  one\n├── b/  two\n└── c/  three\n';

  const badFile = withFiles({
    'README.md': tree,
    '.fankeel/docs.json': JSON.stringify({
      buckets: [{ path: 'docs', role: 'reference' }],
      layout: { file: 'REAMDE.md' },
    }),
  });
  const missed = map.buildMap(badFile);
  assert.match(missed, /REAMDE\.md/);
  assert.doesNotMatch(missed, /no directory tree found in CLAUDE\.md/);

  const badHeading = withFiles({
    'README.md': tree,
    '.fankeel/docs.json': JSON.stringify({
      buckets: [{ path: 'docs', role: 'reference' }],
      layout: { file: 'README.md', heading: 'Nowhere' },
    }),
  });
  const wrong = map.buildMap(badHeading);
  assert.match(wrong, /Nowhere/);
  assert.doesNotMatch(wrong, /no directory tree found in CLAUDE\.md/);
});

test('a project with no tree is told so, and told what makes one', () => {
  const dir = withFiles({ 'README.md': '# r\n\nprose only\n' });
  const text = map.buildMap(dir);
  assert.match(text, /no directory tree found in CLAUDE\.md, AGENTS\.md, README\.md/);
  assert.match(text, /scripts\/layout\.js/);
  assert.doesNotMatch(text, /<plugin>/);
  // `[^<]+` rather than `.+`: the point is that the path is a real one, and `.+`
  // matches `<plugin>` too, so the earlier draft of this line proved nothing the
  // assertion above it had not already proved.
  assert.match(text, /`node [^<]+\/scripts\/layout\.js` prints a skeleton/);
});

test('a tree is printed with its file, its heading and its unfilled count', () => {
  const dir = withFiles({
    'README.md': '# r\n\n## 目錄結構\n\n├── lib/  the library\n├── docs/\n└── bin/\n',
  });
  const text = map.buildMap(dir);
  assert.match(text, /tree — 3 rows from README\.md, under 目錄結構, 2 with no responsibility/);
  assert.match(text, /├── lib\/  the library/);
});

test('a fully described tree says nothing about unfilled rows', () => {
  const dir = withFiles({
    'README.md': '# r\n\n## Layout\n\n├── lib/  one\n├── docs/  two\n└── bin/  three\n',
  });
  assert.match(map.buildMap(dir), /tree — 3 rows from README\.md, under Layout\n/);
});

// docs/plans/2026-09-26-station-redesign.md Task 6: the binding decisions are
// on the map, which design reads at its step 5; a superseded one is not.
test('the map lists binding decisions, and not one that was superseded', () => {
  const dir = withFiles({
    '.fankeel/docs.json': JSON.stringify(docs.PRESETS.flat),
    'docs/decisions/a.md': '---\nstatus: current\nbinding: true\n---\n# a\n',
    'docs/decisions/b.md': '---\nstatus: current\nbinding: true\nsuperseded_by: docs/decisions/a.md\n---\n# b\n',
    'docs/decisions/c.md': '---\nstatus: current\n---\n# c\n',
  });
  const out = map.buildMap(dir);
  assert.match(out, /\nbinding decisions — 1:\n  docs\/decisions\/a\.md\n/);
  assert.doesNotMatch(out, /docs\/decisions\/b\.md/);
  assert.doesNotMatch(out, /docs\/decisions\/c\.md/);
});

// design §4: buildMap() follows the tree with who already depends on whom.
test('the orientation section names the most required files and directory edges', () => {
  const dir = withFiles({
    'lib/a.js': "'use strict';\nconst b = require('./b.js');\nmodule.exports = { b };\n",
    'lib/b.js': "'use strict';\nmodule.exports = {};\n",
    'scripts/run.js': "'use strict';\nconst a = require('../lib/a.js');\nconst b = require('../lib/b.js');\n",
  });
  const text = map.buildMap(dir);
  assert.match(text, /\norientation:\n/);
  assert.match(text, /most required:\n {2}lib\/b\.js — required by 2\n {2}lib\/a\.js — required by 1/);
  assert.match(text, /directories:\n {2}scripts -> lib {2}2/);
});

// The one place this section is checked against real content rather than a
// fixture: this repository's own lib/ and scripts/ already require each
// other by relative path, so an empty section here would be this task's own
// code failing to find what it was written to find.
test('this repository\'s own orientation section is not empty', () => {
  const text = map.buildMap(path.join(__dirname, '..'));
  assert.match(text, /\norientation:\n/);
  assert.match(text, /most required:/);
});

// docs/90-agent/plans/2026-09-30-init-design.md §2a: the map marks a data
// bucket, and a bare page under it is not listed as undeclared.
test('a data bucket is marked in the filing and its pages are never undeclared', () => {
  const dir = root();
  write(dir, 'README.md', '# x\n');
  write(dir, 'docs/guide.md', '---\nstatus: current\n---\n# guide\n');
  write(dir, 'raw/minutes.md', '# minutes, no frontmatter\n');
  docs.write(dir, { buckets: [{ path: 'docs', role: 'reference' }, { path: 'raw', role: 'data' }] });
  assert.ok(!map.pagesByStatus(dir).undeclared.includes('raw/minutes.md'));
  assert.match(map.buildMap(dir), /^ {2}raw — data \(raw data, not documents\)$/m);
});

test('the orientation section lists the largest files by line count right after most required', () => {
  const dir = withFiles({
    'lib/a.js': "'use strict';\nconst b = require('./b.js');\nmodule.exports = { b };\n",
    'lib/b.js': "'use strict';\nmodule.exports = {};\n",
    'scripts/run.js': "'use strict';\nconst a = require('../lib/a.js');\nconst b = require('../lib/b.js');\n",
    'docs/long.md': 'x\n'.repeat(40),
    'data/blob.txt': 'a\0b\n'.repeat(100),
  });
  const text = map.buildMap(dir);
  assert.match(text, /\nlargest:\n {2}docs\/long\.md — 40 lines\n {2}lib\/a\.js — 3 lines\n {2}scripts\/run\.js — 3 lines\n {2}lib\/b\.js — 2 lines\n\ndirectories:/);
  assert.ok(text.indexOf('most required:') < text.indexOf('largest:'));
  assert.doesNotMatch(text, /blob\.txt — /);
  assert.equal(map.largest(dir, ['docs/long.md', 'lib/a.js', 'lib/b.js'], 1).length, 1);
});

test('buildMap names the commit it was generated at @slow', () => {
  const dir = tmp('fankeel-map-head-');
  const git = (args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  git(['init', '-q']);
  git(['config', 'user.email', 't@example.com']);
  git(['config', 'user.name', 'T']);
  fs.writeFileSync(path.join(dir, 'a.md'), '# a');
  git(['add', '-A']);
  git(['commit', '-qm', 'first']);
  const hash = git(['rev-parse', '--short', 'HEAD']).trim();
  assert.match(map.buildMap(dir), new RegExp('^generated at HEAD ' + hash + '$', 'm'));
});

test('buildMap outside a git repository says HEAD unknown and does not throw', () => {
  const dir = tmp('fankeel-map-nogit-');
  assert.match(map.buildMap(dir), /^generated at HEAD unknown$/m);
});

test('scripts/map.js output no longer claims the map cannot be stale', () => {
  const dir = tmp('fankeel-map-cli-');
  const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'map.js'), '--root', dir], { encoding: 'utf8' });
  assert.ok(!out.includes('cannot be stale'));
  assert.match(out, /snapshot of HEAD unknown/);
});
