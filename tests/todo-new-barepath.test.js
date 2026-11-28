'use strict';

// todo-9: a bare repository path in a TODO entry's description is a
// frontmatter value nothing reads, and tests/source.test.js:228 fails the
// whole suite on it. todo.js new refuses it before writing, with the same
// word rule; a backticked one is a code span docs-check reads, and is filed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 17, 12, 0).getTime();
const BODY = '來源：todo-9 的測試。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- measure: count-lines lib/a.js >= 5\n\n## 不算完成\n- touch: docs/a.md';

function root() {
    const dir = tmp('fankeel-todo-new-barepath-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
    fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
    return dir;
}
const args = (dir, title, description) => ['new', '--root', dir, '--label', 'p', '--title', title,
    '--description', description, '--state', 'ready', '--body', BODY];

test('a bare path in --description is refused and no file is written', () => {
    const dir = root();
    const r = main(args(dir, '路徑｜測試用', '現在：lib/a.js:1 讀錯欄位。 缺什麼：改讀對的。 不補會怎樣：數字錯。'), NOW);
    assert.equal(r.ok, false, r.text);
    assert.match(r.text, /^fankeel todo: --description names lib\/a\.js bare/);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'docs', 'todo')), [], 'no file was written');
});

test('a bare path glued to CJK text in --title is refused too', () => {
    const dir = root();
    const r = main(args(dir, 'lib/a.js｜讀錯', '現在：讀錯欄位。 缺什麼：改讀對的。 不補會怎樣：數字錯。'), NOW);
    assert.equal(r.ok, false, r.text);
    assert.match(r.text, /^fankeel todo: --title names lib\/a\.js bare/);
    assert.deepEqual(fs.readdirSync(path.join(dir, 'docs', 'todo')), []);
});

test('the same path in backticks is filed', () => {
    const dir = root();
    const r = main(args(dir, '路徑｜測試用', '現在：`lib/a.js` 讀錯欄位。 缺什麼：改讀對的。 不補會怎樣：數字錯。'), NOW);
    assert.equal(r.ok, true, r.text);
    assert.equal(r.text, 'fankeel todo: docs/todo/p-1.md');
});

test('a path-shaped word the tree does not have is not refused here', () => {
    const dir = root();
    const r = main(args(dir, '路徑｜測試用', '現在：and/or 兩種寫法。 缺什麼：選一種。 不補會怎樣：讀者猜。'), NOW);
    assert.equal(r.ok, true, r.text);
});
