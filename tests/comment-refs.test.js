'use strict';

// scripts/comment-refs.js, audit-16: pointers in source comments, checked
// against the tree. The fixtures are one-line strings joined with \n. The
// scanner reads quotes per line, so a multi-line template literal in this file
// would be read as comment text when the script scans this repository.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const refs = require('../scripts/comment-refs.js');
const tmp = require('./tmp.js');

function tree(files) {
  const dir = tmp('fankeel-comment-refs-');
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return dir;
}

const lines = (...l) => l.join('\n') + '\n';
const found = (dir) => refs.scan(dir).findings.map((f) => f.tag + ' ' + f.file + ':' + f.line + ' ' + f.what).sort();

test('a docstring naming an ADR no file carries is reported, Trovara shape', () => {
  const dir = tree({
    'docs/decisions/ADR-0003-storage.md': '# 3\n',
    'backend/src/auth/service.py': lines('class S:', '    def codes(self):', '        """子集門用（`ADR-0021` D1）。"""', '        return 1'),
  });
  assert.deepEqual(found(dir), ['adr backend/src/auth/service.py:3 ADR-0021 is in no file here']);
});

test('a pointer at a file that is there is not reported', () => {
  const dir = tree({
    'docs/decisions/ADR-0003-storage.md': '# 3\n',
    'docs/adr/0021-old.md': '# 21\n',
    'lib/b.js': lines('a', 'b', 'c'),
    'lib/a.js': lines('// see ADR-0003, ADR-0021 and docs/decisions/ADR-0003-storage.md', '// lib/b.js:3 holds it; lib/b.js:1-3 too', 'const x = 1;'),
  });
  assert.deepEqual(found(dir), []);
});

test('a line carrying the history marker is not reported', () => {
  const dir = tree({
    'lib/a.js': lines('// ADR-0021 and lib/gone.js were the old rule  ' + refs.MARKER, 'const x = 1;'),
    'tools/b.py': lines('# ADR-0019 lives in tag docs-pre-slim  ' + refs.MARKER, 'x = 1'),
  });
  assert.equal(refs.MARKER, 'comment-refs: history');
  assert.deepEqual(found(dir), []);
});

test('a missing path and a line past the end are reported, block comments included', () => {
  const dir = tree({
    'lib/b.js': lines('a', 'b'),
    'lib/a.js': lines('// lib/gone.js and lib/b.js:7', '/* lib/b.js:1-5', '   spans */', 'const x = 1;'),
  });
  assert.deepEqual(found(dir), [
    'gone lib/a.js:1 names lib/gone.js',
    'past-end lib/a.js:1 lib/b.js:7 but lib/b.js ends at 2',
    'past-end lib/a.js:2 lib/b.js:1-5 but lib/b.js ends at 2',
  ].sort());
});

test('URLs, strings and somebody else\'s tree are not read as claims', () => {
  const dir = tree({
    'lib/a.js': lines('// https://example.com/lib/gone.js', 'const s = "// lib/gone.js ADR-0099";', '// Waypoint/web/src/x.ts is somebody else', 'const y = 2;'),
  });
  assert.deepEqual(found(dir), []);
});

test('python comments and docstrings are found, strings are not', () => {
  const got = refs.commentsOf(lines('x = "#no"  # yes', '"""', 'doc line', '"""', 'y = 1'), 'py')
    .map((c) => [c.line, c.text.trim()]);
  assert.deepEqual(got, [[1, 'yes'], [3, 'doc line']]);
});

test('it reports and never writes, and exits 1 on a finding', () => {
  const body = lines('// lib/gone.js', 'const x = 1;');
  const dir = tree({ 'lib/a.js': body });
  const r = refs.main(['--root', dir]);
  assert.equal(r.code, 1);
  assert.match(r.text, /^fankeel comment-refs — 1 source file read in \d+\.\d\d s$/m);
  assert.match(r.text, /^ {2}gone: lib\/a\.js:1 {2}names lib\/gone\.js$/m);
  assert.equal(fs.readFileSync(path.join(dir, 'lib/a.js'), 'utf8'), body, 'the source is unchanged');
});

test('a clean tree exits 0 and the advisory says nothing', () => {
  const dir = tree({ 'lib/b.js': lines('a'), 'lib/a.js': lines('// lib/b.js:1', 'const x = 1;') });
  const r = refs.main(['--root', dir]);
  assert.equal(r.code, 0);
  assert.match(r.text, /Every pointer in a comment resolves\./);
  assert.equal(refs.advisory(refs.scan(dir)), '');
});

test('a path cited from a package root above the file is read, a missing one is reported', () => {
  const dir = tree({
    'backend/src/real.py': lines('x = 1'),
    'backend/src/auth/s.py': lines('# src/gone.py holds it', 'x = 1'),
  });
  assert.deepEqual(found(dir), ['gone backend/src/auth/s.py:1 names src/gone.py']);
});

test('a path cited from a package root above the file resolves when it exists', () => {
  const dir = tree({
    'backend/src/real.py': lines('x = 1'),
    'backend/src/auth/s.py': lines('# src/real.py holds it', 'x = 1'),
  });
  assert.deepEqual(found(dir), []);
});

test('docs-check prints comment pointers and keeps its own exit code', () => {
  const { spawnSync } = require('node:child_process');
  const dir = tree({ 'lib/a.js': lines('// lib/gone.js', 'const x = 1;') });
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'docs-check.js'), '--root', dir], { encoding: 'utf8' });
  assert.match(r.stdout, /comment-refs \(advisory, does not fail this run\)/);
  assert.match(r.stdout, /^ {2}gone: lib\/a\.js:1 {2}names lib\/gone\.js$/m);
  assert.equal(r.status, 0, 'a comment pointer never fails docs-check');
});

test('started as a process, comment-refs prints the finding and exits 1', () => {
  const { spawnSync } = require('node:child_process');
  const dir = tree({ 'lib/a.js': lines('// lib/gone.js', 'const x = 1;') });
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'comment-refs.js'), '--root', dir], { encoding: 'utf8' });
  assert.match(r.stdout, /^ {2}gone: lib\/a\.js:1 {2}names lib\/gone\.js$/m);
  assert.equal(r.status, 1);
});

test('the implementer is told the same marker the script reads', () => {
  const impl = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-implementer.md'), 'utf8');
  const comments = impl.split(/\r?\n## Comments\r?\n/)[1].split(/\r?\n## /)[0];
  assert.ok(comments.includes(refs.MARKER), '## Comments names ' + refs.MARKER);
  assert.match(comments, /comment-refs\.js/);
});
