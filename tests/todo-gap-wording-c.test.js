'use strict';

// todo-gap: land, retro-all and init state the title and description format
// beside the body rule they already carry, pointing at reference/todo.md.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);
const LINK = '[reference/todo.md](../../docs/90-agent/reference/todo.md)';

for (const [rel, line] of [
  ['skills/fankeel-land/SKILL.md', 248],
  ['skills/fankeel-retro-all/SKILL.md', 77],
]) {
  test(rel + ':' + line + ' states 對象｜狀態 and the three-part description', () => {
    const text = read(rel)[line - 1];
    assert.ok(text.includes('todo.js new'), 'line moved: ' + rel);
    assert.ok(text.includes('`## 驗收`'), 'line moved: ' + rel);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
    assert.ok(text.includes('`對象｜狀態`'), rel + ' lacks the title rule');
    assert.ok(text.includes('`現在：… 缺什麼：… 不補會怎樣：…`'), rel + ' lacks the description rule');
    assert.ok(text.includes(LINK), rel + ' does not point at reference/todo.md');
  });
}

test('init:182 tells a migrated project to rewrite title and description', () => {
  const text = read('skills/fankeel-init/SKILL.md')[181];
  assert.ok(text.includes('`## 驗收`') && !text.includes('「完成條件：」'), 'line moved: skills/fankeel-init/SKILL.md');
  assert.ok(text.includes('`對象｜狀態`'), 'init lacks the title rule');
  assert.ok(text.includes('`現在：… 缺什麼：… 不補會怎樣：…`'), 'init lacks the description rule');
  assert.ok(text.includes('`no gap`') && text.includes('`no bar title`'), 'init does not name the two errors');
  assert.ok(text.includes(LINK), 'init does not point at reference/todo.md');
});
