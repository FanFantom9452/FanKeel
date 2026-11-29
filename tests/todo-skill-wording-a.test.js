'use strict';

// todo-acceptance §1: the TODO-writing steps in the skills name the three
// sections the body carries — ## 要做的, ## 驗收, ## 不算完成 — and no longer a
// 「完成條件：」 line, which todo.js new now refuses; not a character count.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);
const SECTIONS = ['`## 要做的`', '`## 驗收`', '`## 不算完成`'];

for (const [rel, line, needle] of [
  ['skills/fankeel/SKILL.md', 297, 'todo.js new'],
  ['skills/fankeel-build/SKILL.md', 678, 'todo.js new'],
  ['skills/fankeel-audit/SKILL.md', 222, 'todo.js new'],
]) {
  test(rel + ':' + line + ' tells the writer to carry the three sections, not a 完成條件 line', () => {
    const text = read(rel).slice(line - 2, line + 2).join('\n');
    assert.ok(text.includes(needle), 'line moved: ' + rel);
    for (const s of SECTIONS) assert.ok(text.includes(s), rel + ' lacks ' + s);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
    assert.ok(!/at least 200 characters/.test(text), rel + ' still counts characters');
  });
}

test('skills/fankeel/SKILL.md:297 names the three acceptance kinds and that todo.js new lints the body', () => {
  const text = read('skills/fankeel/SKILL.md')[296];
  for (const s of ['`run:`', '`measure:`', '`user:`', 'which `todo.js new` lints']) assert.ok(text.includes(s), s);
});
