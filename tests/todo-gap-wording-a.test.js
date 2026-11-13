'use strict';

// todo-gap: the reference page states the title and description format —
// 對象｜狀態, and one line 現在：… 缺什麼：… 不補會怎樣：… — and what refuses it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = () => fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'todo.md'), 'utf8');
const flat = () => page().replace(/\s+/g, ' ');

test('the title row says 對象｜狀態 with one full-width ｜', () => {
  const row = page().split(/\r?\n/).find((l) => l.startsWith('| `title` |'));
  assert.ok(row, 'no title row');
  assert.ok(row.includes('對象｜狀態'), 'title row lacks 對象｜狀態');
  assert.ok(row.includes('28 columns'), 'title row lost the 28-column cap');
  assert.ok(row.includes('U+FF5C'), 'title row does not name the full-width bar');
});

test('the description row gives the three markers, the length and the code-term rule', () => {
  const row = page().split(/\r?\n/).find((l) => l.startsWith('| `description` |'));
  assert.ok(row, 'no description row');
  assert.ok(row.includes('`現在：<what happens today> 缺什麼：<what is missing> 不補會怎樣：<what it costs if nobody does it>`'), 'description row lacks the three-part line');
  assert.ok(row.includes('80 to 150 CJK characters'), 'description row lacks the length');
  assert.ok(row.includes('plain language'), 'description row lost plain language');
  assert.ok(row.includes('followed by a plain sentence saying what it is'), 'description row lacks the code-term rule');
});

test('todo.js new refuses a missing marker or ｜, and todo-check names both errors', () => {
  const text = flat();
  assert.ok(text.includes('a `--description` missing any of 現在：, 缺什麼： or 不補會怎樣：'), 'todo.js new rule missing');
  assert.ok(text.includes('a `--title` without exactly one ｜'), 'todo.js new title rule missing');
  assert.ok(text.includes('(`no gap`)'), 'todo-check no gap missing');
  assert.ok(text.includes('(`no bar title`)'), 'todo-check no bar title missing');
});

test('the station panel shows the three parts on three rows', () => {
  assert.ok(flat().includes('shows the three parts on three rows under the title'), 'station rule missing');
});

test('the existing plain-language rule stays', () => {
  const text = flat();
  assert.ok(text.includes('under 200 characters'));
  assert.ok(text.includes('token use is not a reason to shorten'));
  assert.ok(text.includes('plain-language.md'));
  assert.ok(text.includes('「完成條件：」'));
});
