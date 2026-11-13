'use strict';

// todo.js new refuses a ready or decision body with no 「完成條件：」 line,
// writes no file, and says so — before it looks at the description or the
// title; a body with the line is filed whatever its length; blocked and watch
// carry timing lines and are not asked for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { main } = require('../scripts/todo.js');
const check = require('../scripts/todo-check.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 9, 21, 12, 0).getTime();
const DESC = '現在：the index shows this line. 缺什麼：a reason to keep it. 不補會怎樣：nobody reads the entry.';
const WHY = '來源：session 9a6a429a 的觀察。\n\n要做成：一條會被讀到的條目。\n\n';

function root() {
  const dir = tmp('fankeel-todo-new-reason-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const args = (dir, state, body) => ['new', '--root', dir, '--label', 'r', '--title', '理由｜測試用', '--description', DESC,
  '--state', state, '--body', body].concat(state === 'blocked' ? ['--group', 'g', '--timing', 'after: x'] : []);

for (const state of ['ready', 'decision']) {
  test('todo.js new refuses a ' + state + ' body with no 完成條件 line, and writes no file', () => {
    const dir = root();
    const r = main(args(dir, state, WHY + '完成條件在這句話中間，不是行首。'), NOW);
    assert.equal(r.ok, false);
    assert.equal(r.text, 'fankeel todo: a ' + state + ' entry\'s --body needs a line beginning 完成條件： — what counts as done,'
      + ' so the entry can be closed on evidence');
    assert.deepEqual(fs.readdirSync(path.join(dir, 'docs', 'todo')), [], 'no file was written');
  });

  test('todo.js new files a short ' + state + ' body that has the line', () => {
    const dir = root();
    const r = main(args(dir, state, WHY + '完成條件：一個測試紅轉綠。'), NOW);
    assert.equal(r.ok, true, r.text);
    assert.equal(r.text, 'fankeel todo: docs/todo/r-1.md');
  });
}

test('todo.js new does not ask a blocked entry for the line', () => {
  const dir = root();
  const r = main(args(dir, 'blocked', WHY + '等 upstream 發版。'), NOW);
  assert.equal(r.ok, true, r.text);
  assert.deepEqual(check.check(path.join(dir, 'TODO.md')).problems.map((p) => p.kind), []);
});
