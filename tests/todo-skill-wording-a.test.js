'use strict';

// The TODO-writing steps in the skills say the body carries where it came from,
// what it should become, and a 「完成條件：」 line — not a character count.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);

for (const [rel, line, needle] of [
  ['skills/fankeel/SKILL.md', 297, 'todo.js new'],
  ['skills/fankeel-build/SKILL.md', 669, 'todo.js new'],
  ['skills/fankeel-audit/SKILL.md', 219, 'todo.js new'],
]) {
  test(rel + ':' + line + ' tells the writer to carry a 完成條件 line', () => {
    const text = read(rel).slice(line - 2, line + 2).join('\n');
    assert.ok(text.includes(needle), 'line moved: ' + rel);
    assert.ok(text.includes('「完成條件：」'), rel + ' lacks 「完成條件：」');
    assert.ok(!/at least 200 characters/.test(text), rel + ' still counts characters');
  });
}
