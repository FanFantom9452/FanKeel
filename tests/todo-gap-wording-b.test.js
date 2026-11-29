'use strict';

// todo-gap: the three skills that state the TODO body rule also state the
// title and description format, on the same line, pointing at reference/todo.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);

for (const [rel, line] of [
  ['skills/fankeel/SKILL.md', 297],
  ['skills/fankeel-build/SKILL.md', 678],
  ['skills/fankeel-audit/SKILL.md', 222],
]) {
  test(rel + ':' + line + ' states 對象｜狀態 and the three-part description', () => {
    const text = read(rel)[line - 1];
    assert.ok(text.includes('todo.js new'), 'line moved: ' + rel);
    assert.ok(text.includes('`## 驗收`'), 'line moved: ' + rel);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
    assert.ok(text.includes('`對象｜狀態`'), rel + ' lacks the title rule');
    assert.ok(text.includes('`現在：… 缺什麼：… 不補會怎樣：…`'), rel + ' lacks the description rule');
    assert.ok(text.includes('[reference/todo.md](../../docs/90-agent/reference/todo.md)'), rel + ' does not point at reference/todo.md');
  });
}
