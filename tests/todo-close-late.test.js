'use strict';

// todo-7: an entry closed too early can take its 完成紀錄 later, once.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

function project() {
  const dir = tmp('fankeel-todoclose-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}

function entry(dir) {
  return lib.add(dir, { label: 'x', title: 'late thing', description: 'late thing', state: 'ready', link: 'docs/a.md' });
}

test('a closed entry takes a record once, and keeps the done: it was closed with', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1', at: '2026-11-01' });
  lib.close(dir, made.id, { sha: '1234abc', at: '2026-11-06', record: '補上紀錄。', commits: ['abcdef1'] });
  const text = fs.readFileSync(path.join(dir, made.file), 'utf8');
  assert.match(text, /\n## 完成紀錄\n\n補上紀錄。\n\n- commit abcdef1\n$/);
  assert.match(text, /sha: abcdef1/, 'the first close stays the closing commit');
  assert.doesNotMatch(text, /1234abc\n|sha: 1234abc/);
});

test('a closed entry that already has a record refuses a second one', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1', record: '第一份。' });
  const before = fs.readFileSync(path.join(dir, made.file), 'utf8');
  assert.throws(() => lib.close(dir, made.id, { sha: 'abcdef1', record: '第二份。' }), /already has a 完成紀錄/);
  assert.equal(fs.readFileSync(path.join(dir, made.file), 'utf8'), before);
});

test('a closed entry without --record is still already done', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1' });
  assert.throws(() => lib.close(dir, made.id, { sha: 'abcdef1' }), /is already done$/);
});

test('todo.js done --record on a closed entry reports closed and writes the section', () => {
  const dir = project();
  const made = entry(dir);
  lib.close(dir, made.id, { sha: 'abcdef1' });
  const out = main(['done', made.id, '--sha', 'abcdef1', '--record', '補上。', '--root', dir]);
  assert.equal(out.ok, true, out.text);
  assert.match(fs.readFileSync(path.join(dir, made.file), 'utf8'), /## 完成紀錄/);
});
