'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { scan, report, defects, emptyDirs, sizeOf } = require('../scripts/residue.js');
const tmp = require('./tmp.js');

function repo() {
  const root = tmp('fankeel-residue-');
  const git = (args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' });
  git(['init', '-q']);
  git(['config', 'user.email', 't@example.com']);
  git(['config', 'user.name', 'T']);
  fs.writeFileSync(path.join(root, 'kept.txt'), 'kept');
  git(['add', '-A']);
  git(['commit', '-qm', 'first']);
  return { root, git };
}

test('a clean repository is clean @slow', () => {
  const { root } = repo();
  const result = scan(root);
  assert.equal(result.repo, true);
  assert.deepEqual(result.undecided, []);
  assert.equal(defects(result), 0);
  assert.match(report(result), /Nothing undecided and no spent worktrees/);
});

test('untracked and unignored is a defect; ignored is not @slow', () => {
  const { root, git } = repo();
  fs.mkdirSync(path.join(root, 'scratch'), { recursive: true });
  fs.writeFileSync(path.join(root, 'scratch', 'note.txt'), 'x');
  fs.writeFileSync(path.join(root, '.gitignore'), 'heavy/\n');
  fs.mkdirSync(path.join(root, 'heavy'), { recursive: true });
  fs.writeFileSync(path.join(root, 'heavy', 'blob.bin'), 'z'.repeat(4096));
  git(['add', '.gitignore']);
  git(['commit', '-qm', 'ignore heavy']);

  const result = scan(root);
  assert.ok(result.undecided.includes('scratch/'), 'scratch/ is undecided');
  assert.equal(result.undecided.includes('heavy/'), false, 'ignored is not undecided');
  assert.ok(result.weight.some((w) => w.path === 'heavy/' && w.bytes >= 4096));
  assert.ok(defects(result) > 0);
  assert.match(report(result), /nobody has decided/);
});

test('a parent matched by no pattern, holding only ignored content, is weight and not a decision @slow', () => {
  const { root, git } = repo();
  // `full/` is matched by nothing; everything under it is. `wrap/` is the
  // control for the same shape — one file in it is not ignored, so it stays a
  // decision somebody can actually act on.
  fs.writeFileSync(path.join(root, '.gitignore'), 'full/inner/\nwrap/inner/\n');
  git(['add', '.gitignore']);
  git(['commit', '-qm', 'ignore the inner directories']);
  fs.mkdirSync(path.join(root, 'full', 'inner'), { recursive: true });
  fs.writeFileSync(path.join(root, 'full', 'inner', 'blob.bin'), 'z'.repeat(4096));
  fs.mkdirSync(path.join(root, 'wrap', 'inner'), { recursive: true });
  fs.writeFileSync(path.join(root, 'wrap', 'inner', 'blob.bin'), 'z'.repeat(2048));
  fs.writeFileSync(path.join(root, 'wrap', 'loose.txt'), 'x');

  const result = scan(root);

  // `git add full/` stages nothing at all, so "commit it" is not one of the
  // three choices the undecided section is asking somebody to make.
  assert.equal(result.undecided.includes('full/'), false, 'nothing in it can be committed');
  assert.ok(result.undecided.includes('wrap/'), 'a parent holding an unignored file is still a decision');

  // git answers `full/` and `full/inner/` to the ignored question, and they are
  // the same bytes. deepEqual, not includes: the double count is the bug.
  assert.deepEqual(result.weight.map((w) => w.path), ['full/', 'wrap/inner/']);
  assert.equal(result.weight.find((w) => w.path === 'full/').bytes, 4096);
  assert.equal(defects(result), 1, 'wrap/ alone');
});

test('an empty directory is context, not a defect, and only the topmost @slow', () => {
  const { root } = repo();
  fs.mkdirSync(path.join(root, 'hollow', 'one', 'two'), { recursive: true });
  fs.mkdirSync(path.join(root, 'empty2'), { recursive: true });
  const result = scan(root);
  // deepEqual, not includes: `includes('hollow')` passes whether or not the
  // three levels under it are also reported, which is how the every-level bug
  // survived its own test.
  assert.deepEqual(result.empty, ['empty2', 'hollow']);
  assert.equal(defects(result), 0, 'git cannot represent it, so nobody chose it');
});

test('emptyDirs keeps the parent when the whole branch is hollow', () => {
  const root = tmp('fankeel-hollow-');
  fs.mkdirSync(path.join(root, 'a', 'b', 'c'), { recursive: true });
  fs.mkdirSync(path.join(root, 'kept'), { recursive: true });
  fs.writeFileSync(path.join(root, 'kept', 'f.txt'), 'x');
  assert.deepEqual(emptyDirs(root), ['a']);
});

test('sizeOf says "at least" when it stopped early', () => {
  const root = tmp('fankeel-size-');
  for (const dir of ['a', 'b']) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
    for (let i = 0; i < 3; i++) fs.writeFileSync(path.join(root, dir, 'f' + i), '0123456789');
  }

  const whole = sizeOf(root);
  assert.equal(whole.bytes, 60);
  assert.equal(whole.partial, false);

  // The cap stops it between directories, not between files: it finishes the
  // directory that crosses the line. Three entries in means the root and one of
  // the two subdirectories, so half the bytes come back and `partial` says so.
  const stopped = sizeOf(root, 3);
  assert.equal(stopped.partial, true, 'the cap was reached');
  assert.equal(stopped.bytes, 30, 'one directory of the two');
});

test('a worktree whose branch is merged is spent @slow', () => {
  const { root, git } = repo();
  git(['branch', 'done']);
  const where = path.join(root, '.claude', 'worktrees', 'done');
  execFileSync('git', ['worktree', 'add', '-q', where, 'done'], { cwd: root, stdio: 'ignore' });
  const result = scan(root);
  assert.ok(result.worktrees.some((w) => w.branch === 'done'), 'reported: ' + JSON.stringify(result.worktrees));
  assert.ok(defects(result) > 0);
  assert.match(report(result), /already merged into/);
});

test('the worktree you are standing in is not spent by standing in it', () => {
  const { root, git } = repo();
  git(['branch', 'done']);
  const where = path.join(root, '.claude', 'worktrees', 'done');
  execFileSync('git', ['worktree', 'add', '-q', where, 'done'], { cwd: root, stdio: 'ignore' });

  // Run from inside the linked worktree. Its own branch is merged into HEAD by
  // definition — HEAD is that branch — so anything that only asks "is this
  // branch merged" reports the caller's own worktree, for ever.
  const result = scan(where);
  assert.deepEqual(result.worktrees, [], 'reported: ' + JSON.stringify(result.worktrees));
  assert.equal(defects(result), 0);
  assert.match(report(result), /no spent worktrees/);
});

test('a merged worktree with uncommitted changes is dirty context, not a spent worktree', () => {
  const { root, git } = repo();
  // The real repository ignores `.claude/worktrees/` (see the comment above
  // `undecided` in scripts/residue.js). Without it here, `.claude/` itself —
  // holding the linked worktree's own `.git` file — comes back untracked and
  // undecided, which is a fixture gap, not a defect in scan() or report().
  fs.writeFileSync(path.join(root, '.gitignore'), '.claude/worktrees/\n');
  git(['add', '.gitignore']);
  git(['commit', '-qm', 'ignore worktrees']);
  git(['branch', 'done']);
  const where = path.join(root, '.claude', 'worktrees', 'done');
  execFileSync('git', ['worktree', 'add', '-q', where, 'done'], { cwd: root, stdio: 'ignore' });
  fs.writeFileSync(path.join(where, 'scratch.txt'), 'uncommitted');
  const result = scan(root);
  assert.deepEqual(result.worktrees, []);
  assert.ok(result.dirty.some((w) => w.branch === 'done'), 'reported: ' + JSON.stringify(result.dirty));
  assert.equal(defects(result), 0, 'a dirty worktree needs a human decision, not automatic cleanup');
  assert.match(report(result), /not clean/);
});

// docs/99-archive/2026-10-02-worktree-habit-design.md §5: commit.js lands
// an agent branch by cherry-pick, so it is never an ancestor of HEAD.
test('an agent branch whose patch HEAD already holds is spent; one with a commit HEAD lacks is not', () => {
  const { root, git } = repo();
  const out = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const home = out(['rev-parse', '--abbrev-ref', 'HEAD']);
  git(['checkout', '-q', '-b', 'worktree-agent-picked']);
  fs.writeFileSync(path.join(root, 'picked.txt'), 'p\n');
  git(['add', 'picked.txt']);
  git(['commit', '-qm', 'picked']);
  const sha = out(['rev-parse', 'HEAD']);
  git(['checkout', '-q', home]);
  git(['checkout', '-q', '-b', 'worktree-agent-open']);
  fs.writeFileSync(path.join(root, 'open.txt'), 'o\n');
  git(['add', 'open.txt']);
  git(['commit', '-qm', 'open']);
  git(['checkout', '-q', home]);
  git(['cherry-pick', sha]);
  git(['branch', 'worktree-agent-ancestor']);
  git(['branch', 'unrelated']);

  const result = scan(root);
  assert.deepEqual(result.agentSpent.slice().sort(), ['worktree-agent-ancestor', 'worktree-agent-picked']);
  assert.deepEqual(result.agentUnmerged, ['worktree-agent-open']);
  assert.equal(defects(result), 2);
  const text = report(result);
  assert.match(text, /2 spent agent branches/);
  assert.match(text, /worktree-agent-open/);
});

// `git branch -D` refuses a branch checked out anywhere, the main tree included.
test('an agent branch checked out in the main tree is not listed as spent', () => {
  const { root, git } = repo();
  git(['checkout', '-q', '-b', 'worktree-agent-here']);
  const result = scan(root);
  assert.deepEqual(result.agentSpent, []);
  assert.deepEqual(result.agentUnmerged, []);
});

test('an agent branch checked out in the worktree scan runs from is not listed as spent', () => {
  const { root, git } = repo();
  const wt = path.join(root, '..', path.basename(root) + '-linked');
  git(['worktree', 'add', '-q', '-b', 'worktree-agent-linked', wt]);
  const result = scan(wt);
  assert.deepEqual(result.agentSpent, []);
});

// `git cherry` cannot be made to fail by history shape (unrelated histories
// still compare); a branch ref that points at a blob, not a commit, is the
// least artificial way to make it exit non-zero.
test('an agent branch whose git cherry fails is listed unmerged, not dropped', () => {
  const { root, git } = repo();
  const blob = execFileSync('git', ['hash-object', '-w', 'kept.txt'], { cwd: root, encoding: 'utf8' }).trim();
  fs.writeFileSync(path.join(root, '.git', 'refs', 'heads', 'worktree-agent-broken'), blob + '\n');
  const result = scan(root);
  assert.deepEqual(result.agentSpent, []);
  assert.deepEqual(result.agentUnmerged, ['worktree-agent-broken']);
});

test('outside a repository the git sections are absent and the rest still runs', () => {
  const root = tmp('fankeel-norepo-');
  const result = scan(root);
  assert.equal(result.repo, false);
  assert.equal(defects(result), 0);
  assert.match(report(result), /not a git repository/);
});

// The marker is `pyvenv.cfg` rather than a list of names. `.venv-uv`,
// `.venv-docling` and four more siblings live in one real directory here, and a
// name list would have missed every one of them.
function venv(root, rel, home) {
  fs.mkdirSync(path.join(root, rel), { recursive: true });
  fs.writeFileSync(path.join(root, rel, 'pyvenv.cfg'),
    'home = ' + home + '\nversion = 3.12.0\n');
  fs.writeFileSync(path.join(root, rel, 'ballast.bin'), 'x'.repeat(2048));
}

test('an environment nothing can rebuild or run is an orphan, repository or not', () => {
  const root = tmp('fankeel-orphan-');
  const live = path.dirname(process.execPath);          // wherever node is, it is there
  fs.writeFileSync(path.join(root, 'pyproject.toml'), '[project]\nname = "x"\n');

  venv(root, 'good', live);                             // manifest beside it, interpreter alive
  venv(root, 'dead', path.join(root, 'no-such-python')); // manifest beside it, interpreter gone
  fs.mkdirSync(path.join(root, 'sub'), { recursive: true });
  venv(root, 'sub/lonely', live);                       // interpreter alive, nothing to rebuild from

  const result = scan(root);
  assert.equal(result.repo, false, 'no git here, and it still answers');
  assert.deepEqual(result.orphans.map((o) => o.path), ['dead', 'sub/lonely']);
  assert.match(result.orphans[0].why, /interpreter/);
  assert.match(result.orphans[1].why, /manifest/);
  assert.ok(result.orphans[0].bytes >= 2048, 'sized, so the report can say what it costs');
  assert.equal(defects(result), 2, 'somebody has to delete each one');

  const text = report(result);
  assert.match(text, /dead/);
  assert.match(text, /sub\/lonely/);
  assert.equal(/(^|\n)\s*good\b/.test(text), false, 'the live one is not named');
});

test('the walk stops at an environment rather than reading through it', () => {
  const root = tmp('fankeel-nodescend-');
  venv(root, 'env', path.join(root, 'gone'));
  // A vendored interpreter carries thousands of these. Descending into one
  // turned a 15-line report into 165 lines on a real workspace.
  fs.mkdirSync(path.join(root, 'env', 'Lib', 'site-packages', 'numpy'), { recursive: true });
  fs.writeFileSync(path.join(root, 'env', 'Lib', 'site-packages', 'numpy', 'pyvenv.cfg'), 'home = /nowhere\n');

  assert.deepEqual(scan(root).orphans.map((o) => o.path), ['env']);
});

test('emptyDirs stops where the orphan walk stops', () => {
  const root = tmp('fankeel-envhollow-');
  venv(root, 'env', path.dirname(process.execPath));
  // Python creates this one itself on Windows and leaves it empty. Reporting it
  // asks somebody to decide something Python already decided.
  fs.mkdirSync(path.join(root, 'env', 'Include'), { recursive: true });
  fs.mkdirSync(path.join(root, 'mine'), { recursive: true });

  assert.deepEqual(emptyDirs(root), ['mine']);
});

// Judgement 2026-11-10-agent-write-path-rules, step C: the scratch roots are
// ignored, so only their own section shows them — counted, not a defect.
test('the report counts each scratch root that holds entries, and they are no defect', () => {
  const root = tmp('fankeel-residue-scratch-');
  fs.mkdirSync(path.join(root, '.fankeel', 'tmp', 'aaaaaaaa'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'tmp', 'loose.txt'), 'x');
  const result = scan(root);
  const text = report(result);
  assert.match(text, /1 scratch root holds entries — node <plugin>\/scripts\/tmp-clean\.js lists what may go:/);
  assert.match(text, /^  \.fankeel\/tmp\/  2$/m);
  assert.doesNotMatch(text, /\.fankeel\/build\/ask/);
  assert.equal(defects(result), 0);
});
