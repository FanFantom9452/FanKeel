'use strict';

// todo.js amend (docs/90-agent/plans/2026-11-22-todo-patrol-4-e-todo-amend.md):
// an open entry's timing, group and stamp change in place, --append adds a
// dated paragraph and never rewrites the body, and a closed or missing id is
// refused with the reason and a non-zero exit.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo.js');
const NOW = new Date(2026, 10, 22, 12, 0).getTime();
const BODY = 'From the 2026-11-22 patrol: the entry waits for the redesign session.\n\n完成條件：the redesign lands.';
const GAP = '現在：it waits. 缺什麼：the redesign. 不補會怎樣：nothing moves.';

function entry(state, extra) {
  return Object.assign({ label: 'x', title: '條目｜等著', description: GAP, state, link: '', group: '', timing: '',
    stamp: '', done: null, body: BODY }, extra || {});
}

function project() {
  const dir = tmp('fankeel-todoamend-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  const put = (id, e) => fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), lib.serialize(e));
  put('wait-1', entry('blocked', { group: '等重做', timing: 'after: the redesign', stamp: '2026-11-01' }));
  put('look-1', entry('watch', { group: '再發生', timing: 'if: it recurs', stamp: '2026-11-01' }));
  put('ready-1', entry('ready'));
  put('shut-1', entry('done', { done: { at: '2026-11-20', sha: 'abcdef1', disposition: 'done', session: '' } }));
  return dir;
}

const read = (dir, id) => fs.readFileSync(path.join(dir, 'docs', 'todo', id + '.md'), 'utf8');
const amend = (dir, id, flags) => main(['amend', id, '--root', dir].concat(flags), NOW);

test('amend changes an open entry\'s timing, group and stamp in place and prints amended: <path>', () => {
  const dir = project();
  const r = amend(dir, 'wait-1', ['--timing', 'upstream: the phone redesign lands', '--group', '等手機版重做',
    '--stamp', '2026-11-22']);
  assert.equal(r.ok, true, r.text);
  assert.equal(r.text, 'amended: docs/todo/wait-1.md');
  const e = lib.parse(read(dir, 'wait-1'));
  assert.deepEqual([e.state, e.group, e.timing, e.stamp],
    ['blocked', '等手機版重做', 'upstream: the phone redesign lands', '2026-11-22']);
  assert.deepEqual([e.title, e.description, e.body, e.done], ['條目｜等著', GAP, BODY, null]);
  const w = amend(dir, 'look-1', ['--timing', 'if: it happens twice.']);
  assert.equal(w.ok, true, w.text);
  assert.equal(lib.parse(read(dir, 'look-1')).timing, 'if: it happens twice');
  const on = amend(dir, 'wait-1', ['--timing', 'on: 12-01']);
  assert.equal(on.ok, true, on.text);
  assert.equal(lib.parse(read(dir, 'wait-1')).timing, 'on: 12-01');
  assert.equal(lib.parse(read(dir, 'wait-1')).group, '等手機版重做', 'a flag not given is left as it was');
});

test('--append adds a dated paragraph after the body and leaves the text already there alone', () => {
  const dir = project();
  const before = lib.parse(read(dir, 'ready-1')).body;
  const r = amend(dir, 'ready-1', ['--append', '使用者原話：  手機版\n要有原本的功能。']);
  assert.equal(r.ok, true, r.text);
  const once = lib.parse(read(dir, 'ready-1')).body;
  assert.equal(once, before + '\n\n2026-11-22 使用者原話： 手機版 要有原本的功能。');
  const again = amend(dir, 'ready-1', ['--append', 'second']);
  assert.equal(again.ok, true, again.text);
  const twice = lib.parse(read(dir, 'ready-1'));
  assert.equal(twice.body, once + '\n\n2026-11-22 second');
  assert.equal(twice.state, 'ready');
});

test('amend refuses a closed or missing id, a flag the state does not take and a malformed value, and leaves the file as it was', () => {
  const dir = project();
  const cases = [
    ['nope-1', ['--append', 'x'], /no entry nope-1 in docs\/todo/],
    ['shut-1', ['--append', 'x'], /shut-1 is already done; amend changes only an open entry/],
    ['wait-1', [], /nothing to amend/],
    ['wait-1', ['--timing', 'if: it recurs'], /a blocked entry's --timing is on: after: upstream:/],
    ['look-1', ['--timing', 'after: the redesign'], /a watch entry's --timing is if:/],
    ['wait-1', ['--timing', 'the redesign'], /a blocked entry's --timing is on: after: upstream:/],
    ['wait-1', ['--timing', 'on: next week'], /on: needs MM-DD/],
    ['wait-1', ['--timing', 'after:'], /names nothing to wait for/],
    ['wait-1', ['--stamp', '11-22'], /--stamp is YYYY-MM-DD/],
    ['wait-1', ['--group', '一二三四五六七八九十一二三四五'], /--group is 30 columns, cap is 28/],
    ['ready-1', ['--timing', 'after: x'], /--timing is for a blocked or watch entry; ready-1 is ready/],
    ['ready-1', ['--stamp', '2026-11-22'], /--stamp is for a blocked or watch entry; ready-1 is ready/],
    ['Bad_Id', ['--append', 'x'], /"Bad_Id" is not a lowercase kebab id/],
  ];
  for (const [id, flags, said] of cases) {
    const file = path.join(dir, 'docs', 'todo', id + '.md');
    const before = fs.existsSync(file) ? read(dir, id) : null;
    const r = amend(dir, id, flags);
    assert.equal(r.ok, false, id + ' ' + flags.join(' '));
    assert.match(r.text, /^fankeel todo: /);
    assert.match(r.text, said);
    if (before !== null) assert.equal(read(dir, id), before, id + ' left unchanged');
  }
  assert.equal(main(['amend', '--root', dir], NOW).ok, false, 'no id, no amend');
  assert.match(amend(dir, 'wait-1', ['--state', 'someday']).text, /--state takes ready or decision/);
  assert.match(amend(dir, 'shut-1', ['--state', 'ready']).text, /shut-1 is already done/);
});

test('the script exits 1 with the reason on a closed entry and 0 with amended: on an open one', () => {
  const dir = project();
  const run = (args) => spawnSync(process.execPath, [SCRIPT].concat(args, ['--root', dir]), { encoding: 'utf8' });
  const shut = run(['amend', 'shut-1', '--append', 'x']);
  assert.equal(shut.status, 1, shut.stdout + shut.stderr);
  assert.match(shut.stdout, /already done/);
  const ok = run(['amend', 'wait-1', '--stamp', '2026-11-22']);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(ok.stdout, 'amended: docs/todo/wait-1.md\n');
});

// The same docs-check new applies, but only to what this amendment brings in.
test('an --append naming a path the tree does not have is refused and the file put back @slow', () => {
  const dir = project();
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'here.js'), 'function here() {}\n');
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['add', '-A'], { cwd: dir });
  const tick = (p) => String.fromCharCode(96) + p + String.fromCharCode(96);
  const before = read(dir, 'ready-1');
  const gone = amend(dir, 'ready-1', ['--append', 'see ' + tick('lib/gone.js')]);
  assert.equal(gone.ok, false, gone.text);
  assert.match(gone.text, /^fankeel todo: not amended/);
  assert.match(gone.text, /gone: names lib\/gone\.js/);
  assert.equal(read(dir, 'ready-1'), before, 'the refused amendment is not left on disk');
  const here = amend(dir, 'ready-1', ['--append', 'see ' + tick('lib/here.js')]);
  assert.equal(here.ok, true, here.text);
});
