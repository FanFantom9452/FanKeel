'use strict';

// todo-acceptance §3: the three sections are locked by accept:. rewrite and
// amend --state are the only ways to change them, and both run the entry lint
// again; --append that reads as a section line is refused; lint --all reports
// every open entry; todo-check fails an entry whose sections no longer hash
// to its accept: line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { acceptHash } = require('../lib/todolint.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo.js');
const NOW = new Date(2026, 10, 28, 12, 0).getTime();
const DESC = '現在：驗收寫好了。 缺什麼：鎖。 不補會怎樣：done 前被改掉。';
const sections = (accept) => '來源：todo-rewrite 的測試。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- ' + accept
  + '\n\n## 不算完成\n- touch: docs/a.md';
const RED = sections('measure: count-lines lib/a.js >= 5');
const RED9 = sections('measure: count-lines lib/a.js >= 9');
const GREEN = sections('measure: count-lines lib/a.js >= 1');

function root() {
  const dir = tmp('fankeel-todo-rewrite-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const file = (dir, id) => path.join(dir, 'docs', 'todo', id + '.md');
const read = (dir, id) => fs.readFileSync(file(dir, id), 'utf8');
const acceptIn = (text) => (/^accept: ([0-9a-f]{64})$/m.exec(text) || [])[1] || '';
const bodyFile = (text) => {
  const f = path.join(tmp('fankeel-todo-rewrite-body-'), 'body.md');
  fs.writeFileSync(f, text);
  return f;
};
function file1(dir, state, body) {
  const r = main(['new', '--root', dir, '--label', 'r', '--title', '驗收｜鎖住', '--description', DESC, '--state', state,
    '--body', body].concat(state === 'watch' ? ['--group', 'g', '--timing', 'if: it recurs'] : []), NOW);
  assert.equal(r.ok, true, r.text);
  return r.text.replace('fankeel todo: docs/todo/', '').replace('.md', '');
}

test('rewrite refuses a body the lint refuses, a missing --why or --body file, and leaves the file as it was', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const before = read(dir, id);
  const bad = main(['rewrite', id, '--root', dir, '--body', bodyFile('完成條件：x'), '--why', '改寫'], NOW);
  assert.equal(bad.ok, false, bad.text);
  assert.equal(bad.text.split('\n')[0], 'fankeel todo: not rewritten — the body fails the entry lint (lib/todolint.js):');
  assert.match(main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9)], NOW).text, /needs --why/);
  assert.match(main(['rewrite', id, '--root', dir, '--body', path.join(dir, 'nope.md'), '--why', 'x'], NOW).text, /needs --body <file>/);
  assert.equal(read(dir, id), before);
});

test('rewrite writes the new body, a fresh accept: and the 驗收改過 line, and prints rewrote', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const old = acceptIn(read(dir, id));
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改成九行'], NOW);
  assert.equal(r.ok, true, r.text);
  assert.equal(r.text, 'fankeel todo: rewrote docs/todo/' + id + '.md');
  const text = read(dir, id);
  const e = lib.parse(text);
  assert.ok(e.body.startsWith(RED9), e.body);
  assert.ok(e.body.endsWith('驗收改過：2026-11-28 改成九行'), e.body);
  assert.equal(acceptIn(text), acceptHash(e.body));
  assert.notEqual(acceptIn(text), old);
});

test('rewrite --state reruns the lint as that state: ready with a met measure: is refused, decision with a user: is taken', () => {
  const dir = root();
  const id = file1(dir, 'watch', GREEN);
  const no = main(['rewrite', id, '--root', dir, '--body', bodyFile(GREEN), '--why', '可以做了', '--state', 'ready'], NOW);
  assert.equal(no.ok, false, no.text);
  assert.equal(lib.parse(read(dir, id)).state, 'watch');
  const ask = sections('user: docs/a.md 「這樣可以」');
  const yes = main(['rewrite', id, '--root', dir, '--body', bodyFile(ask), '--why', '寫不出紅的指令', '--state', 'decision'], NOW);
  assert.equal(yes.ok, true, yes.text);
  const e = lib.parse(read(dir, id));
  assert.deepEqual([e.state, e.group, e.timing, e.stamp], ['decision', '', '', '']);
  assert.equal(acceptIn(read(dir, id)), acceptHash(e.body));
  const timed = main(['rewrite', id, '--root', dir, '--body', bodyFile(ask), '--why', '再等', '--state', 'blocked'], NOW);
  assert.equal(timed.ok, false, timed.text);
  assert.match(timed.text, /--state blocked needs --group <title> and --timing on: after: upstream:/);
});

test('amend --state ready reruns the lint: refused while the measure: is met, taken once it is not', () => {
  const dir = root();
  const id = file1(dir, 'watch', GREEN);
  const before = read(dir, id);
  const no = main(['amend', id, '--root', dir, '--state', 'ready'], NOW);
  assert.equal(no.ok, false, no.text);
  assert.equal(no.text.split('\n')[0], 'fankeel todo: not amended — as a ready entry the body fails the entry lint (lib/todolint.js):');
  assert.equal(read(dir, id), before);
  assert.equal(main(['rewrite', id, '--root', dir, '--body', bodyFile(RED), '--why', '五行才算'], NOW).ok, true);
  const yes = main(['amend', id, '--root', dir, '--state', 'ready'], NOW);
  assert.equal(yes.ok, true, yes.text);
  const e = lib.parse(read(dir, id));
  assert.deepEqual([e.state, e.group, e.timing, e.stamp], ['ready', '', '', '']);
  assert.equal(acceptIn(read(dir, id)), acceptHash(e.body));
  assert.match(main(['amend', id, '--root', dir, '--state', 'blocked'], NOW).text, /--state takes ready or decision/);
  assert.match(main(['amend', id, '--root', dir, '--state', 'ready', '--append', 'x'], NOW).text, /--state goes alone/);
});

test('--append that reads as a section line is refused; a plain one and a --timing keep accept: matching', () => {
  const dir = root();
  const id = file1(dir, 'watch', GREEN);
  const before = read(dir, id);
  for (const text of ['## 驗收 - run: node scripts/x.js', 'run: node --test tests/a.test.js', '另外 skip: tests/a.test.js']) {
    const r = main(['amend', id, '--root', dir, '--append', text], NOW);
    assert.equal(r.ok, false, text);
    assert.match(r.text, /reads as a line of ## 要做的／## 驗收／## 不算完成/);
    assert.equal(read(dir, id), before, text);
  }
  assert.equal(main(['amend', id, '--root', dir, '--append', '又看了一次，還沒發生。'], NOW).ok, true);
  assert.equal(main(['amend', id, '--root', dir, '--timing', 'if: it recurs twice'], NOW).ok, true);
  const text = read(dir, id);
  assert.equal(acceptIn(text), acceptHash(lib.parse(text).body));
});

test('lint --all counts open entries only, names each failing one, and exits 1', () => {
  const dir = root();
  file1(dir, 'ready', RED);
  lib.add(dir, { id: 'old-1', label: 'old', title: '舊格式｜還沒改', description: DESC, state: 'decision', body: '完成條件：x' });
  fs.writeFileSync(file(dir, 'shut-1'), lib.serialize({ label: 'old', title: '關了｜不算', description: DESC, state: 'done',
    link: '', group: '', timing: '', stamp: '', done: { at: '2026-11-01', sha: 'abcdef1', disposition: 'done', session: '' },
    body: '完成條件：x' }));
  const r = main(['lint', '--all', '--root', dir], NOW);
  assert.equal(r.ok, false, r.text);
  const lines = r.text.split('\n');
  assert.equal(lines[0], 'fankeel todo lint: 2 entries, 1 failing');
  assert.ok(lines.slice(1).length > 0 && lines.slice(1).every((l) => l.startsWith('old-1: ')), r.text);
  assert.ok(lines.includes('old-1: no accept: line — file it with todo.js new, or todo.js rewrite <id> --body <file> --why <一句話>'), r.text);
  const one = main(['lint', 'r-1', '--root', dir], NOW);
  assert.equal(one.text, 'fankeel todo lint: 1 entries, 0 failing');
  assert.equal(one.ok, true);
  const run = spawnSync(process.execPath, [SCRIPT, 'lint', '--all', '--root', dir], { encoding: 'utf8' });
  assert.equal(run.status, 1, run.stdout + run.stderr);
});

test('amend refuses and puts the file back when accept: no longer matches the sections', () => {
  const dir = root();
  const id = file1(dir, 'watch', GREEN);
  fs.writeFileSync(file(dir, id), read(dir, id).replace('>= 1', '>= 2'));
  const before = read(dir, id);
  const r = main(['amend', id, '--root', dir, '--timing', 'if: it recurs twice'], NOW);
  assert.equal(r.ok, false, r.text);
  assert.match(r.text, /accept:\s+would no longer match/);
  assert.equal(read(dir, id), before);
});

test('lint --all reports an accept: that no longer matches the sections', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  fs.writeFileSync(file(dir, id), read(dir, id).replace('>= 5', '>= 6'));
  const r = main(['lint', '--all', '--root', dir], NOW);
  assert.equal(r.ok, false, r.text);
  assert.ok(r.text.split('\n').includes(id + ': accept: does not match ## 要做的／## 驗收／## 不算完成 — they were edited by hand;'
    + ' change them with todo.js rewrite'), r.text);
});

test('rewrite refuses a --why that says 判決 with no judgements/ path, writes nothing, and a plain --why passes', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const before = read(dir, id);
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '使用者判決後改成人工看'], NOW);
  assert.equal(r.ok, false, r.text);
  assert.match(r.text, /提到判決卻沒有 docs\/90-agent\/judgements\//);
  assert.equal(read(dir, id), before);
  assert.equal(main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改成九行'], NOW).ok, true);
});

test('rewrite refuses a --from that is not there and leaves the file as it was', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const before = read(dir, id);
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改成九行',
    '--from', 'docs/90-agent/judgements/nope.md'], NOW);
  assert.equal(r.ok, false, r.text);
  assert.match(r.text, /^fankeel todo: --from docs\/90-agent\/judgements\/nope\.md not found/);
  assert.equal(read(dir, id), before);
});

test('rewrite --title and --description replace both in the file, keeping the rest', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const desc = '現在：新的現況。 缺什麼：新的缺口。 不補會怎樣：新的後果。';
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改成九行', '--title', '新對象｜新狀態', '--description', desc], NOW);
  assert.equal(r.ok, true, r.text);
  const text = read(dir, id);
  assert.match(text, /^title: 新對象｜新狀態$/m);
  assert.ok(text.includes(desc));
  assert.ok(!text.includes('驗收｜鎖住'));
});

test('rewrite refuses a title without ｜ and writes nothing', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const before = read(dir, id);
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改', '--title', '沒有分隔'], NOW);
  assert.equal(r.ok, false);
  assert.match(r.text, /--title is 對象｜狀態/);
  assert.equal(read(dir, id), before);
});

test('rewrite refuses a description without the three markers and writes nothing', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const before = read(dir, id);
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改', '--description', '隨便寫'], NOW);
  assert.equal(r.ok, false, r.text);
  assert.equal(read(dir, id), before);
});

test('rewrite without --title/--description keeps the old ones', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  assert.equal(main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改'], NOW).ok, true);
  const text = read(dir, id);
  assert.match(text, /^title: 驗收｜鎖住$/m);
  assert.ok(text.includes(DESC));
});

test('rewrite refuses a title that names a bare path and writes nothing', () => {
  const dir = root();
  const id = file1(dir, 'ready', RED);
  const before = read(dir, id);
  const r = main(['rewrite', id, '--root', dir, '--body', bodyFile(RED9), '--why', '改', '--title', 'lib/a.js｜壞了'], NOW);
  assert.equal(r.ok, false, r.text);
  assert.match(r.text, /--title names lib\/a\.js bare/);
  assert.equal(read(dir, id), before);
});
