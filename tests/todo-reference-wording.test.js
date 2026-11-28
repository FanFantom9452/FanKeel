'use strict';

// The reference page describes todo.js new and todo-check as they now behave:
// the body carries ## 要做的, ## 驗收 and ## 不算完成, the acceptance is locked
// by accept:, and length is only a warning. registry.md is not this group's
// page and still says 「完成條件：」.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = (name) => fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', name), 'utf8');
const writer = () => fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-todo-writer.md'), 'utf8');

test('todo.md no longer says the body has a floor that refuses or fails', () => {
  const text = page('todo.md').replace(/\s+/g, ' ');
  assert.ok(!text.includes('still has a floor (at least 200 characters'));
  assert.ok(!text.includes('carries a body of at least 200 characters'));
  assert.ok(!text.includes('refuses an entry with no `--body` or one under 200'));
  assert.ok(!text.includes('an open entry whose body is under 200 characters;'));
  assert.match(text, /warning/);
});

test('todo.md states the three sections, the three acceptance kinds and the lock', () => {
  const text = page('todo.md').replace(/\s+/g, ' ');
  for (const s of ['`## 要做的`', '`## 驗收`', '`## 不算完成`', '`run:`', '`measure:`', '`user:`', '`touch:`', '`limit:`', '`skip:`',
    '`accept:`', 'todo.js rewrite', 'todo.js lint --all', '`accept changed`', 'amend <id> --state ready', '驗收改過：']) {
    assert.ok(text.includes(s), s);
  }
  assert.ok(!text.includes('a line beginning 「完成條件：」'), 'the old done line is still described');
});

test('the todo writer files a three-section body and knows ready needs a red run', () => {
  const text = writer().replace(/\s+/g, ' ');
  for (const s of ['## 要做的', '## 驗收', '## 不算完成', 'run:', 'user:', '--from']) assert.ok(text.includes(s), s);
  assert.ok(!text.includes('完成條件：<the test or check that shows it done>'), 'the old body is still the example');
});

test('registry.md asks for the three sections, not 200 characters', () => {
  const text = page('registry.md').replace(/\s+/g, ' ');
  assert.ok(!text.includes('with a body of at least 200 characters saying where it came from'));
  for (const s of ['`## 要做的`', '`## 驗收`', '`## 不算完成`']) assert.ok(text.includes(s), s);
  assert.ok(!text.includes('「完成條件：」 line'));
});
