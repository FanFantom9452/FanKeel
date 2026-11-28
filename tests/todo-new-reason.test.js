'use strict';

// todo-acceptance §2: todo.js new runs the entry lint (lib/todolint.js) on
// --body before it looks at the description or the title, writes no file
// when it refuses, and stamps accept: — the sha256 of the three sections —
// on the file it files. A ready entry's measure: has to be unmet when filed;
// a blocked one's need not be.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lib = require('../lib/todo.js');
const { acceptHash } = require('../lib/todolint.js');
const { main } = require('../scripts/todo.js');
const check = require('../scripts/todo-check.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 28, 12, 0).getTime();
const DESC = '現在：the index shows this line. 缺什麼：a reason to keep it. 不補會怎樣：nobody reads the entry.';
const WHY = '來源：session 9a6a429a 的觀察。\n\n';
const RED = 'measure: count-lines lib/a.js >= 5';
const GREEN = 'measure: count-lines lib/a.js >= 1';
const ASK = 'user: docs/a.md 「這樣可以」';
const body = (accept) => WHY + '## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- ' + accept + '\n\n## 不算完成\n- touch: docs/a.md';
const HEAD = 'fankeel todo: not filed — the body fails the entry lint (lib/todolint.js):';

function root() {
  const dir = tmp('fankeel-todo-new-reason-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const args = (dir, state, text) => ['new', '--root', dir, '--label', 'r', '--title', '理由｜測試用', '--description', DESC,
  '--state', state, '--body', text].concat(state === 'blocked' ? ['--group', 'g', '--timing', 'after: x'] : []);
const files = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo'));

for (const state of ['ready', 'decision']) {
  test('todo.js new refuses a ' + state + ' body in the old 完成條件 form, one violation a line, and writes no file', () => {
    const dir = root();
    const r = main(args(dir, state, WHY + '要做成：一條會被讀到的條目。\n\n完成條件：一個測試紅轉綠。'), NOW);
    assert.equal(r.ok, false);
    const lines = r.text.split('\n');
    assert.equal(lines[0], HEAD);
    assert.ok(lines.length > 1 && lines.slice(1).every((l) => l.startsWith('  ')), r.text);
    assert.deepEqual(files(dir), [], 'no file was written');
  });
}

test('todo.js new files a ready entry whose measure: is unmet, and stamps accept: from the three sections', () => {
  const dir = root();
  const r = main(args(dir, 'ready', body(RED)), NOW);
  assert.equal(r.ok, true, r.text);
  assert.equal(r.text, 'fankeel todo: docs/todo/r-1.md');
  const text = fs.readFileSync(path.join(dir, 'docs', 'todo', 'r-1.md'), 'utf8');
  const m = /^accept: ([0-9a-f]{64})$/m.exec(text);
  assert.ok(m, text);
  assert.equal(m[1], acceptHash(lib.parse(text).body));
  assert.equal(lib.parse(text).state, 'ready');
});

test('todo.js new files a decision entry whose acceptance is a user: line', () => {
  const dir = root();
  const r = main(args(dir, 'decision', body(ASK)), NOW);
  assert.equal(r.ok, true, r.text);
  assert.match(fs.readFileSync(path.join(dir, 'docs', 'todo', 'r-1.md'), 'utf8'), /^accept: [0-9a-f]{64}$/m);
});

test('a ready entry whose measure: is already met is refused; the same body files as blocked', () => {
  const dir = root();
  const r = main(args(dir, 'ready', body(GREEN)), NOW);
  assert.equal(r.ok, false, r.text);
  assert.equal(r.text.split('\n')[0], HEAD);
  assert.deepEqual(files(dir), []);
  const b = main(args(dir, 'blocked', body(GREEN)), NOW);
  assert.equal(b.ok, true, b.text);
  assert.deepEqual(check.check(path.join(dir, 'TODO.md')).problems.map((p) => p.kind), []);
});
