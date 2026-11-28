'use strict';

// docs/90-agent/todo/todo-11.md: a todo-writer sent from a worktree session
// filed into the main checkout twice, and once took a number the worktree
// already had. todo.js new now refuses a relative --root, and an entry whose
// file lands outside the --root it was given.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo.js');
const NOW = new Date(2026, 10, 24, 12, 0).getTime();
const DESC = '現在：a worktree files an entry. 缺什麼：nothing filed yet. 不補會怎樣：the test has nothing to find.';
const BODY = '來源：a worktree session filing one entry.\n\n## 要做的\n- lib/a.js one entry in the worktree\n\n## 驗收\n- measure: count-lines lib/a.js >= 5\n\n## 不算完成\n- touch: docs/a.md';
const DOCS = JSON.stringify({ buckets: [{ path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] });

// A checkout as findStateRoot sees one: .fankeel/sessions, a todo bucket,
// and the entries named, each filed through lib.add.
function project(prefix, ids) {
  const dir = tmp(prefix);
  fs.mkdirSync(path.join(dir, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), DOCS);
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  for (const id of ids) {
    lib.add(dir, { id, label: 'tw', title: id + '｜既有', description: '現在：x 缺什麼：y 不補會怎樣：z',
      state: 'ready', body: '完成條件：x' });
  }
  return dir;
}

const files = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo')).sort();
const args = (root) => ['new', '--root', root, '--label', 'tw', '--title', '條目｜在 worktree',
  '--description', DESC, '--state', 'ready', '--body', BODY];

test('new under an absolute worktree root files there, numbered after the worktree\'s own entries', () => {
  const mainDir = project('fankeel-todoroot-main-', ['tw-1', 'tw-7']);
  const wt = project('fankeel-todoroot-wt-', ['tw-1', 'tw-3']);
  const before = files(mainDir);
  const made = main(args(wt), NOW);
  assert.equal(made.ok, true, made.text);
  assert.equal(made.text, 'fankeel todo: docs/todo/tw-4.md');
  assert.ok(fs.existsSync(path.join(wt, 'docs', 'todo', 'tw-4.md')), 'the entry is in the worktree');
  assert.deepEqual(files(mainDir), before, 'the main checkout gained nothing');
});

test('new refuses a relative --root before writing anything, from a cwd in the main checkout', () => {
  const mainDir = project('fankeel-todoroot-main-', ['tw-1']);
  const wt = project('fankeel-todoroot-wt-', ['tw-1']);
  const before = [files(mainDir), files(wt)];
  for (const rel of ['.', path.relative(mainDir, wt)]) {
    const r = spawnSync(process.execPath, [SCRIPT].concat(args(rel)), { cwd: mainDir, encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /^fankeel todo: --root .+ is relative/);
  }
  assert.deepEqual([files(mainDir), files(wt)], before, 'neither tree gained a file');
});

test('new refuses an entry whose file lands outside --root, and leaves no file in either tree', () => {
  const mainDir = project('fankeel-todoroot-main-', ['tw-1']);
  const wt = tmp('fankeel-todoroot-wt-');
  fs.mkdirSync(path.join(wt, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(wt, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(wt, '.fankeel', 'docs.json'), DOCS);
  fs.mkdirSync(path.join(wt, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(wt, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(wt, 'docs', 'a.md'), '# a\n');
  fs.symlinkSync(path.join(mainDir, 'docs', 'todo'), path.join(wt, 'docs', 'todo'), 'junction');
  const before = files(mainDir);
  const out = main(args(wt), NOW);
  assert.equal(out.ok, false, out.text);
  assert.match(out.text, /^fankeel todo: not filed — docs\/todo\/tw-2\.md landed at .+, outside --root /);
  assert.deepEqual(files(mainDir), before, 'the main checkout gained nothing');
});

test('fankeel-todo-writer takes the brief\'s absolute root and reports the path todo.js printed', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-todo-writer.md'), 'utf8').replace(/\s+/g, ' ');
  for (const phrase of [
    '`<root>` is the absolute path the brief names',
    'never a relative one',
    'from the `fankeel todo: <file>` line it printed',
    'never a path you put together yourself',
    'A root in the brief that is not absolute.',
  ]) assert.ok(text.includes(phrase), phrase);
});
