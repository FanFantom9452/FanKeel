'use strict';

// todo-check's no gap and no bar title (docs/99-archive/2026-11-13-todo-gap-design.md §2):
// an open entry whose description is not 現在：… 缺什麼：… 不補會怎樣：…, or whose
// title is not 對象｜狀態, is an error; a done entry is history and is not asked.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const check = require('../scripts/todo-check.js');
const lib = require('../lib/todo.js');
const tmp = require('./tmp.js');
const { acceptHash } = require('../lib/todolint.js');

const BODY = 'b'.repeat(200);
const GOOD = '現在：測試整套跑才偶爾紅。 缺什麼：還沒找到是哪兩個測試互相干擾。 不補會怎樣：每次 land 都要重跑一次整套。';
const NO_GAP = 'the description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order.';
const NO_BAR = 'the title is 對象｜狀態 — one full-width ｜ with text on both sides.';

function root() {
  const dir = tmp('fankeel-todogap-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const put = (dir, id, fields) => fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), lib.serialize(Object.assign(
  { label: '', title: '測試｜偶發紅', description: GOOD, state: 'ready', link: '', group: '', timing: '', stamp: '', done: null, body: BODY, accept: acceptHash(BODY) },
  fields)));
const gapKinds = (r) => r.problems.filter((p) => p.kind === 'no gap' || p.kind === 'no bar title')
  .map((p) => p.file + ' ' + p.kind).sort();

test('an open entry with 對象｜狀態 and all three parts raises neither error', () => {
  const dir = root();
  put(dir, 'ok-1', {});
  const r = check.check(dir);
  assert.deepEqual(r.problems, []);
  assert.ok(!r.warnings.some((p) => p.kind === 'no gap' || p.kind === 'no bar title'));
});

test('a description missing a marker, out of order, repeated or plain is a no gap error', () => {
  const dir = root();
  put(dir, 'gap-1', { description: '缺什麼：還沒找到。 不補會怎樣：一直重跑。' });
  put(dir, 'gap-2', { description: '現在：偶爾紅。 不補會怎樣：一直重跑。' });
  put(dir, 'gap-3', { description: '現在：偶爾紅。 缺什麼：還沒找到。' });
  put(dir, 'gap-4', { description: '現在：偶爾紅。 不補會怎樣：一直重跑。 缺什麼：還沒找到。' });
  put(dir, 'gap-5', { description: '現在：偶爾紅。 缺什麼：還沒找到。 缺什麼：又一次。 不補會怎樣：一直重跑。' });
  put(dir, 'gap-6', { description: 'two tests go red only in the full suite' });
  const r = check.check(dir);
  assert.deepEqual(gapKinds(r), ['1', '2', '3', '4', '5', '6'].map((n) => 'docs/todo/gap-' + n + '.md no gap'));
  for (const p of r.problems.filter((x) => x.kind === 'no gap')) {
    assert.equal(p.detail, NO_GAP);
    assert.equal(p.warn, undefined, 'an error, not a warning');
  }
});

test('a title with no ｜, two ｜, an ASCII | or an empty side is a no bar title error', () => {
  const dir = root();
  put(dir, 'bar-1', { title: '測試偶發紅' });
  put(dir, 'bar-2', { title: '測試｜偶發｜紅' });
  put(dir, 'bar-3', { title: '測試|偶發紅' });
  put(dir, 'bar-4', { title: '｜偶發紅' });
  put(dir, 'bar-5', { title: '測試｜ ' });
  const r = check.check(dir);
  assert.deepEqual(gapKinds(r), ['1', '2', '3', '4', '5'].map((n) => 'docs/todo/bar-' + n + '.md no bar title'));
  for (const p of r.problems.filter((x) => x.kind === 'no bar title')) assert.equal(p.detail, NO_BAR);
});

test('every open state is checked, and a done entry is not', () => {
  const dir = root();
  const plain = { title: 'plain', description: 'plain' };
  put(dir, 'r-1', Object.assign({ state: 'ready' }, plain));
  put(dir, 'd-1', Object.assign({ state: 'decision' }, plain));
  put(dir, 'b-1', Object.assign({ state: 'blocked', group: 'g', timing: 'after: x', stamp: '2026-11-13' }, plain));
  put(dir, 'w-1', Object.assign({ state: 'watch', group: 'h', timing: 'if: x', stamp: '2026-11-13' }, plain));
  put(dir, 'x-1', Object.assign({ state: 'done', done: { at: '2026-11-13', sha: 'abcdef1', disposition: 'done', session: '' } }, plain));
  const got = gapKinds(check.check(dir));
  for (const id of ['r-1', 'd-1', 'b-1', 'w-1']) {
    assert.ok(got.includes('docs/todo/' + id + '.md no gap'), id + ' no gap not in ' + JSON.stringify(got));
    assert.ok(got.includes('docs/todo/' + id + '.md no bar title'), id + ' no bar title not in ' + JSON.stringify(got));
  }
  assert.ok(!got.some((k) => k.startsWith('docs/todo/x-1.md')), 'a done entry raises neither');
});

test('one entry with both faults reports no gap first, and the run fails', () => {
  const dir = root();
  put(dir, 'both-1', { title: 'plain', description: 'plain' });
  const r = check.check(dir);
  assert.deepEqual(r.problems.map((p) => p.kind), ['no gap', 'no bar title']);
  const run = check.main(['--root', dir]);
  assert.equal(run.ok, false);
  assert.ok(run.text.includes('docs/todo/both-1.md:1  no gap — ' + NO_GAP), run.text);
  assert.ok(run.text.includes('docs/todo/both-1.md:1  no bar title — ' + NO_BAR), run.text);
});

test('an open entry with the right title and description but no accept: is still a no accept error', () => {
  const dir = root();
  put(dir, 'old-1', { accept: '' });
  const r = check.check(dir);
  assert.deepEqual(r.problems.map((p) => p.file + ' ' + p.kind), ['docs/todo/old-1.md no accept']);
  assert.equal(check.main(['--root', dir]).ok, false);
});
