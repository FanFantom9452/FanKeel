'use strict';

// Land, retro-all and init describe the entry body the same way as the other
// three skills: where it came from, what it should become, a 「完成條件：」 line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);

test('land:240 and retro-all:77 ask for a 完成條件 line', () => {
  for (const [rel, line] of [['skills/fankeel-land/SKILL.md', 242], ['skills/fankeel-retro-all/SKILL.md', 77]]) {
    const text = read(rel).slice(line - 2, line + 2).join('\n');
    assert.ok(text.includes('todo.js new'), 'line moved: ' + rel);
    assert.ok(text.includes('「完成條件：」'), rel + ' lacks 「完成條件：」');
    assert.ok(!text.includes('`要做成：` is not reason'), rel + ' keeps the old aside');
  }
});

test('init no longer quotes 200 characters as a failure, and keeps thin body', () => {
  const text = read('skills/fankeel-init/SKILL.md').slice(175, 190).join('\n');
  assert.ok(text.includes('thin body'));
  assert.ok(text.includes('「完成條件：」'));
  assert.ok(!/at\s+least 200 characters together/.test(text));
});
