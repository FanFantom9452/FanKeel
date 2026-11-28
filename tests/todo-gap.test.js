'use strict';
// TODO 條目的三段式 description 與「對象｜狀態」標題（docs/99-archive/2026-11-13-todo-gap-design.md §1–§2）：
// gapOf 拆三段、barTitle 認標題、todo.js new 對每一種 state 拒絕缺格式的條目而且不留檔、
// fromLine 從表單文字拆出標題，station 的 todoOf 把 gapOf 的結果放在 gap。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const todo = require('../lib/todo.js');
const station = require('../lib/station.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 13, 12, 0).getTime();
const GAP = '現在：面板只印一行。 缺什麼：三段沒有分開。 不補會怎樣：使用者看不懂缺口。';
const TITLE = '面板｜敘述看不懂';
const bodyFor = (state) => '來源：session e84bab35 的觀察。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- '
  + (state === 'decision' ? 'user: docs/a.md 「這樣可以」' : 'measure: count-lines lib/a.js >= 5')
  + '\n\n## 不算完成\n- touch: docs/a.md';
const HEAD = 'fankeel todo: --description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order';

function root() {
  const dir = tmp('fankeel-todo-gap-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const args = (dir, state, o) => ['new', '--root', dir, '--label', 'gap', '--title', o.title, '--description', o.description,
  '--state', state, '--body', o.body === undefined ? bodyFor(state) : o.body]
  .concat(state === 'blocked' ? ['--group', 'g', '--timing', 'after: x'] : []);
const files = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo'));

test('GAP_MARKERS are the three markers, in order', () => {
  assert.deepEqual(todo.GAP_MARKERS, ['現在：', '缺什麼：', '不補會怎樣：']);
});

test('gapOf splits a complete description into its three parts, markers dropped', () => {
  assert.deepEqual(todo.gapOf(GAP), { now: '面板只印一行。', gap: '三段沒有分開。', cost: '使用者看不懂缺口。' });
  assert.deepEqual(todo.gapOf('  現在：a\n   b 缺什麼：c 不補會怎樣：d  '), { now: 'a b', gap: 'c', cost: 'd' });
});

test('gapOf is null when a marker is missing, repeated, out of order, preceded by text, or a part is empty', () => {
  for (const d of [
    '缺什麼：b 不補會怎樣：c',
    '現在：a 不補會怎樣：c',
    '現在：a 缺什麼：b',
    '現在：a 不補會怎樣：c 缺什麼：b',
    '現在：a 缺什麼：b 缺什麼：b2 不補會怎樣：c',
    '前言 現在：a 缺什麼：b 不補會怎樣：c',
    '現在：a 缺什麼： 不補會怎樣：c',
    '現在：a 缺什麼：b 不補會怎樣：  ',
    'a plain line',
    '',
    undefined,
  ]) assert.equal(todo.gapOf(d), null, JSON.stringify(d));
});

test('barTitle wants one full-width bar with text on both sides', () => {
  for (const t of ['測試｜偶發紅', ' 測試 ｜ 偶發紅 ', 'station｜面板']) assert.equal(todo.barTitle(t), true, t);
  for (const t of ['plain title', '測試|偶發紅', '｜偶發紅', '測試｜', '測試｜ ', 'a｜b｜c', '', undefined]) {
    assert.equal(todo.barTitle(t), false, JSON.stringify(t));
  }
});

for (const state of ['ready', 'decision', 'blocked', 'watch']) {
  test('todo.js new refuses a ' + state + ' description missing markers, naming them, and writes no file', () => {
    const dir = root();
    const r = main(args(dir, state, { title: TITLE, description: '現在：只有一段。' }), NOW);
    assert.equal(r.ok, false);
    assert.equal(r.text, HEAD + ' — missing 缺什麼： 不補會怎樣：');
    assert.deepEqual(files(dir), []);
  });

  test('todo.js new refuses a ' + state + ' title with no full-width bar, and writes no file', () => {
    const dir = root();
    const r = main(args(dir, state, { title: 'plain title', description: GAP }), NOW);
    assert.equal(r.ok, false);
    assert.equal(r.text, 'fankeel todo: --title is 對象｜狀態 — one full-width ｜ with text on both sides, not "plain title"');
    assert.deepEqual(files(dir), []);
  });

  test('todo.js new files a ' + state + ' entry with a bar title and a three-part description', () => {
    const dir = root();
    const r = main(args(dir, state, { title: TITLE, description: GAP }), NOW);
    assert.equal(r.ok, true, r.text);
    assert.equal(r.text, 'fankeel todo: docs/todo/gap-1.md');
    const e = todo.readFolder(dir, 'docs/todo').find((x) => x.id === 'gap-1');
    assert.deepEqual([e.title, e.description], [TITLE, GAP]);
  });
}

test('todo.js new names markers that are out of order, repeated, or preceded by text', () => {
  const dir = root();
  const say = (description) => main(args(dir, 'ready', { title: TITLE, description }), NOW).text;
  assert.equal(say('缺什麼：b 現在：a 不補會怎樣：c'), HEAD + ' — out of order: 缺什麼： 現在： 不補會怎樣：');
  assert.equal(say('現在：a 缺什麼：b 缺什麼：b2 不補會怎樣：c'), HEAD + ' — more than once: 缺什麼：');
  assert.equal(say('前言 現在：a 缺什麼：b 不補會怎樣：c'), HEAD + ' — text before 現在：');
  assert.equal(say('現在：a 缺什麼： 不補會怎樣：c'), HEAD + ' — a part is empty');
  assert.deepEqual(files(dir), []);
});

test('the body is checked before the description, and the description before the title', () => {
  const dir = root();
  const bad = { title: 'plain title', description: 'a plain line' };
  assert.match(main(args(dir, 'ready', Object.assign({ body: '' }, bad)), NOW).text, /--body <text> is required/);
  assert.match(main(args(dir, 'ready', Object.assign({ body: 'x'.repeat(300) }, bad)), NOW).text, /fails the entry lint/);
  assert.equal(main(args(dir, 'ready', bad), NOW).text, HEAD + ' — missing 現在： 缺什麼： 不補會怎樣：');
  assert.deepEqual(files(dir), []);
});

test('fromLine takes the text before 現在： as the title, and keeps the old split without it', () => {
  assert.deepEqual(todo.fromLine('〔test〕測試｜偶發紅 現在：a 缺什麼：b 不補會怎樣：c', 'docs/a.md', 'decision'), {
    label: 'test', title: '測試｜偶發紅', description: '現在：a 缺什麼：b 不補會怎樣：c', state: 'decision', link: 'docs/a.md' });
  assert.deepEqual(todo.fromLine('  〔station〕a  question：with detail ', '', 'decision'), {
    label: 'station', title: 'a question', description: 'a question：with detail', state: 'decision', link: '' });
});

test('station todoOf carries gapOf on every open entry in folder mode', () => {
  const dir = root();
  todo.add(dir, { id: 'gap-1', label: 'gap', title: TITLE, description: GAP, state: 'ready' });
  todo.add(dir, { id: 'plain-1', label: 'plain', title: 'plain one', description: 'one plain line', state: 'ready' });
  const open = station.todoOf(dir, NOW).open;
  assert.deepEqual(open.find((e) => e.id === 'gap-1').gap, todo.gapOf(GAP));
  assert.equal(open.find((e) => e.id === 'plain-1').gap, null);
});
