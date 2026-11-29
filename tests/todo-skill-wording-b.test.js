'use strict';

// todo-acceptance §1 and §4: land, retro-all and init describe the entry body
// as the other three skills do — the three sections, no 「完成條件：」 line —
// and land's done line carries --session and stops land when done refuses.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);
const SECTIONS = ['`## 要做的`', '`## 驗收`', '`## 不算完成`'];

test('land:247 and retro-all:77 ask for the three sections, not a 完成條件 line', () => {
  for (const [rel, line] of [['skills/fankeel-land/SKILL.md', 247], ['skills/fankeel-retro-all/SKILL.md', 77]]) {
    const text = read(rel).slice(line - 2, line + 2).join('\n');
    assert.ok(text.includes('todo.js new'), 'line moved: ' + rel);
    for (const s of SECTIONS) assert.ok(text.includes(s), rel + ' lacks ' + s);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
    assert.ok(!text.includes('`要做成：` is not reason'), rel + ' keeps the old aside');
  }
});

test('land:162 closes with --session, and a refused done stops land', () => {
  const text = read('skills/fankeel-land/SKILL.md')[161];
  assert.ok(text.includes('`todo.js done <id> --sha <sha> --session <id> --record'), 'the done line has no --session');
  assert.ok(text.includes('a refused `done` stops land: show the user its lines; close it no other way'),
    'land does not stop on a refused done');
  assert.ok(text.includes('`[任務紀錄](<the filed: path from record.js write, relative to the TODO file>#<anchor>)`'),
    'the record link is not described');
});

test('init has a migrated entry rewritten into the three sections through todo.js rewrite, and no 200 characters', () => {
  const text = read('skills/fankeel-init/SKILL.md').slice(175, 190).join('\n');
  assert.ok(text.includes('`no accept`'));
  assert.ok(text.includes('through `todo.js rewrite`'));
  for (const s of SECTIONS) assert.ok(text.includes(s), s);
  assert.ok(!text.includes('「完成條件：」'));
  assert.ok(!/at\s+least 200 characters together/.test(text));
});
