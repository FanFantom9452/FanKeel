'use strict';

// The two reference pages describe todo.js new and todo-check as they now
// behave: a 「完成條件：」 line is required, length is only a warning.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const page = (name) => fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', name), 'utf8');

test('todo.md no longer says the body has a floor that refuses or fails', () => {
  const text = page('todo.md').replace(/\s+/g, ' ');
  assert.ok(!text.includes('still has a floor (at least 200 characters'));
  assert.ok(!text.includes('carries a body of at least 200 characters'));
  assert.ok(!text.includes('refuses an entry with no `--body` or one under 200'));
  assert.ok(!text.includes('an open entry whose body is under 200 characters;'));
  assert.ok(text.includes('「完成條件：」'));
  assert.match(text, /warning/);
});

test('registry.md asks the implementer for the 完成條件 line, not 200 characters', () => {
  const text = page('registry.md').replace(/\s+/g, ' ');
  assert.ok(!text.includes('with a body of at least 200 characters saying where it came from'));
  assert.ok(text.includes('「完成條件：」'));
});
