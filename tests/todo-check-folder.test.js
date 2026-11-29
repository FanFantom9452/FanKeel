'use strict';

// todo-check, blame and orient in folder mode
// (docs/99-archive/2026-09-29-todo-files-design.md §3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const check = require('../scripts/todo-check.js');
const lib = require('../lib/todo.js');
const blame = require('../lib/blame.js');
const tmp = require('./tmp.js');
const { acceptHash } = require('../lib/todolint.js');
// An open entry filed with the accept: todo.js new would give it (todo-acceptance §3).
const add = (dir, fields) => lib.add(dir, Object.assign({ accept: acceptHash(fields.body || '') }, fields));
const repos = require('./helpers/repo.js');

const ORIENT = path.join(__dirname, '..', 'scripts', 'orient.js');
// An open entry's body is at least 200 characters (lib/todo.js MIN_BODY_CHARS).
const BODY = 'b'.repeat(200);
// An open entry's title is 對象｜狀態 and its description has the three parts,
// or todo-check reports no bar title / no gap (docs/99-archive/2026-11-13-todo-gap-design.md §2).
const GAP = (now) => '現在：' + now + ' 缺什麼：還沒做。 不補會怎樣：一直開著。';

function root() {
  const dir = tmp('fankeel-todofolder-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  return dir;
}
const git = (dir, args, when) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
  cwd: dir, stdio: 'ignore',
  env: Object.assign({}, process.env, when ? { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when } : {}),
});
const problems = (dir) => check.check(path.join(dir, 'TODO.md')).problems;
const kinds = (dir) => problems(dir).map((p) => p.kind);
const warnings = (dir) => check.check(path.join(dir, 'TODO.md')).warnings;

test('with a todo folder the folder alone is clean, and a root TODO.md is refused', () => {
  const dir = root();
  add(dir, { label: 'a', title: '條目｜一', description: GAP('first — [a.md](docs/a.md).'), state: 'ready', body: BODY });
  assert.equal(fs.existsSync(path.join(dir, 'TODO.md')), false);
  assert.deepEqual(kinds(dir), []);
  assert.deepEqual(check.check(dir).problems, [], 'a directory is checked the same as its TODO.md path');
  fs.writeFileSync(path.join(dir, 'TODO.md'), '# TODO\n\n- a hand line\n');
  const got = check.check(dir).problems;
  assert.deepEqual(got.map((p) => [p.file, p.kind]), [['TODO.md', 'hand TODO.md']]);
  assert.match(got[0].detail, /todo\.js migrate/);
  fs.unlinkSync(path.join(dir, 'TODO.md'));
  assert.deepEqual(kinds(dir), []);
});

test('--migrate on a folder root says nothing to migrate, and still checks', () => {
  const dir = root();
  add(dir, { label: 'a', title: '條目｜一', description: GAP('first — [a.md](docs/a.md).'), state: 'ready', body: BODY });
  const out = check.main(['--root', dir, '--migrate']);
  assert.match(out.text, /^fankeel todo-check --migrate: nothing to migrate - .* is a folder of entries, not a TODO\.md\./);
  assert.equal(out.ok, true);
});

test('an open entry under 200 characters is a thin body warning, never a problem; a done one raises none', () => {
  const dir = root();
  add(dir, { label: 'a', title: '條目｜thin', description: GAP('thin one'), state: 'decision', body: 'b'.repeat(199) });
  add(dir, { label: 'a', title: '條目｜full', description: GAP('full one'), state: 'decision', body: BODY });
  lib.add(dir, { label: 'a', title: '條目｜shut', description: GAP('shut one'), state: 'ready' });
  lib.close(dir, 'a-3', { sha: 'abcdef1', at: '2026-09-29' });
  assert.deepEqual(problems(dir), []);
  const got = warnings(dir);
  assert.deepEqual(got.map((p) => p.file + ' ' + p.kind), ['docs/todo/a-1.md thin body']);
  assert.match(got[0].detail, /^199 characters, at least 200/);
  const run = check.main(['--root', dir]);
  assert.equal(run.ok, true, 'a warning does not fail the run');
  assert.match(run.text, /warnings/);
  assert.match(run.text, /docs\/todo\/a-1\.md:1 {2}thin body/);
});

// The 2026-10-08 migration wrote seventeen entries whose body is the template
// and the description again: 來源…, 要做成…, 完成條件…. Those three
// paragraphs and a repeat of the description do not count as a reason.
const DESC = 'ab.sh 改成在 worktree 裡 commit profile（pin.sh）；修好的 script 還沒重跑，重跑要核准約 30 美元';
const GAP_DESC = GAP(DESC);
const FROM = '來源：根目錄 TODO.md 第 89 行的條目（2026-09-26 記），改成逐條的 todo 檔，讓它被 todo-check 與 station 讀到，而不是只躺在根目錄一份沒人讀的清單裡。';
const MAKE = '要做成：' + DESC;
const DONE = '完成條件：條目所述的事做完，或查證後確認不必做；結果與證據，也就是（指令輸出、commit sha 或不做的理由）寫回這個檔案的正文，再用 todo.js done 結案。';
const TEMPLATE = [FROM, MAKE, DONE].join('\n\n');

test('a body of only the 來源 paragraph has no reason', () => {
  assert.equal(check.reasonChars(FROM, 'x'), 0);
});

test('a body of only the 要做成 paragraph has no reason', () => {
  assert.equal(check.reasonChars(MAKE, 'x'), 0);
});

test('a body of only the 完成條件 paragraph has no reason', () => {
  assert.equal(check.reasonChars(DONE, 'x'), 0);
});

test('a paragraph that is the description again has no reason', () => {
  assert.equal(check.reasonChars(DESC, DESC), 0);
});

test('a reason after the template is counted whole', () => {
  assert.equal(check.reasonChars(TEMPLATE + '\n\n' + 'r'.repeat(200), 'x'), 200);
});

test('a paragraph that only begins with the description is kept as reason', () => {
  assert.equal(check.reasonChars(DESC + ' 而且還有原因', DESC), Array.from(DESC + ' 而且還有原因').length);
});

test('a template head in the middle of a paragraph does not drop it', () => {
  assert.equal(check.reasonChars('見 要做成：這句話是原因', 'x'), Array.from('見 要做成：這句話是原因').length);
});

test('an open entry with only the template is warned as no reason, not failed', () => {
  const dir = root();
  add(dir, { label: 'a', title: '條目｜只有範本', description: GAP_DESC, state: 'decision', body: TEMPLATE });
  add(dir, { label: 'a', title: '條目｜有原因', description: GAP_DESC, state: 'decision', body: TEMPLATE + '\n\n' + 'why '.repeat(60) });
  assert.deepEqual(problems(dir), []);
  assert.deepEqual(warnings(dir).map((p) => p.file + ' ' + p.kind), ['docs/todo/a-1.md no reason']);
  assert.match(warnings(dir)[0].detail, /^0 characters of reason/);
});

test('the reason threshold is 200 characters: 199 is warned, 200 is clean', () => {
  const dir = root();
  add(dir, { label: 'a', title: '條目｜短', description: GAP_DESC, state: 'decision', body: TEMPLATE + '\n\n' + 'r'.repeat(199) });
  add(dir, { label: 'a', title: '條目｜夠', description: GAP_DESC, state: 'decision', body: TEMPLATE + '\n\n' + 'r'.repeat(200) });
  assert.deepEqual(warnings(dir).map((p) => p.file + ' ' + p.kind), ['docs/todo/a-1.md no reason']);
  assert.match(warnings(dir)[0].detail, /^199 characters of reason/);
});

test('a done entry whose body is only the template raises no finding', () => {
  const dir = root();
  lib.add(dir, { label: 'a', title: '條目｜關了', description: GAP_DESC, state: 'ready', body: TEMPLATE });
  lib.close(dir, 'a-1', { sha: 'abcdef1', at: '2026-09-29' });
  assert.deepEqual(problems(dir), []);
});

test('frontmatter rules land on the entry file', () => {
  const dir = root();
  const put = (id, fields) => fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), lib.serialize(Object.assign(
    { label: '', title: 't', description: 'd', accept: acceptHash(BODY), state: 'ready', link: '', group: '', timing: '', stamp: '', done: null, body: BODY },
    fields)));
  put('wide-1', { title: '這是一個超過二十八欄寬的標題文字啊啊' });
  put('odd-1', { state: 'someday' });
  put('wait-1', { state: 'blocked', group: 'g', timing: 'after: x' });
  put('shut-1', { state: 'done', done: { at: '2026-09-29', sha: 'nope', disposition: 'done', session: '' } });
  put('Bad_Id', {});
  const got = problems(dir).map((p) => (p.file || '') + ' ' + p.kind);
  for (const want of ['docs/todo/odd-1.md bad state', 'docs/todo/wait-1.md undated',
    'docs/todo/shut-1.md bad done', 'docs/todo/Bad_Id.md bad id']) {
    assert.ok(got.includes(want), want + ' not in ' + JSON.stringify(got));
  }
  const text = check.report(check.check(path.join(dir, 'TODO.md')));
  assert.ok(!got.includes('docs/todo/wide-1.md long title'), 'a long title is not a problem');
  assert.deepEqual(check.check(path.join(dir, 'TODO.md')).warnings.map((p) => p.file + ' ' + p.kind), ['docs/todo/wide-1.md long title']);
  assert.match(text, /docs\/todo\/wide-1\.md:1 {2}long title/);
});

test('a committed entry file that is gone is a deleted entry', () => {
  const dir = root();
  lib.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready', body: BODY });
  repos.init(dir);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'x']);
  fs.unlinkSync(path.join(dir, 'docs', 'todo', 'a-1.md'));
  assert.deepEqual(kinds(dir), ['deleted entry']);
});

test('in folder mode Needs a decision is ordered by each file\'s last commit @slow', () => {
  const dir = root();
  lib.add(dir, { label: 'a', title: 'old', description: 'old one', state: 'decision', body: BODY });
  lib.add(dir, { label: 'a', title: 'new', description: 'new one', state: 'decision', body: BODY });
  repos.init(dir);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'x'], '2026-01-01T00:00:00Z');
  const f = path.join(dir, 'docs', 'todo', 'a-1.md');
  fs.appendFileSync(f, '\nmore detail\n');
  assert.equal(blame.fileTime(dir, 'docs/todo/a-1.md'), Infinity);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'y'], '2026-01-05T00:00:00Z');
  const needs = lib.load(dir).entries.filter((e) => e.section === 'Needs a decision');
  assert.deepEqual(blame.orderByEdit(dir, 'TODO.md', needs).map((e) => e.id), ['a-1', 'a-2']);
  assert.equal(blame.fileTime(dir, 'docs/todo/a-2.md'), Date.parse('2026-01-01T00:00:00Z'));
});

test('orient\'s todo: block in folder mode names the folder and every id it offers', () => {
  const dir = root();
  lib.add(dir, { label: 'r', title: '可做｜ready', description: GAP('ready one'), state: 'ready', body: BODY });
  lib.add(dir, { label: 'q', title: '問題｜待回答', description: GAP('a question'), state: 'decision', body: BODY });
  // A repository, so orient reads dir as the one project rather than docs/ inside it.
  repos.init(dir);
  const out = execFileSync(process.execPath, [ORIENT, '--root', dir], { encoding: 'utf8', cwd: dir });
  assert.match(out, /^todo: docs\/todo\/$/m);
  assert.match(out, /^ {2}Ready 1$/m);
  assert.match(out, /^ {4}\[r-1\] 可做｜ready$/m);
  assert.match(out, /^ {4}\[q-1\] (〔q〕)?問題｜待回答$/m);
  assert.match(out, /--todo <id>/);
});

test('trackedIn: no repository and no commit yet are nothing tracked, a broken repository throws', () => {
  const plain = tmp('fankeel-tracked-');
  assert.deepEqual(check.trackedIn(plain, 'docs/todo'), []);
  const fresh = tmp('fankeel-tracked-');
  repos.init(fresh);
  assert.deepEqual(check.trackedIn(fresh, 'docs/todo'), []);
  const dir = root();
  lib.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready', body: BODY });
  repos.init(dir);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'x']);
  for (const d of fs.readdirSync(path.join(dir, '.git', 'objects'))) {
    if (/^[0-9a-f]{2}$/.test(d)) fs.rmSync(path.join(dir, '.git', 'objects', d), { recursive: true, force: true });
  }
  assert.throws(() => check.trackedIn(dir, 'docs/todo'), /git ls-tree failed/);
  assert.ok(check.check(path.join(dir, 'TODO.md')).problems.some((p) => p.kind === 'unchecked'));
});

test('an entry folder that cannot be read is an unreadable folder problem, not a crash', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'docs', 'todo', 'broken.md'));
  const r = check.check(path.join(dir, 'TODO.md'));
  assert.ok(r.problems.some((p) => p.kind === 'unreadable folder'), JSON.stringify(r.problems));
});

test('trackedIn asks git in the C locale, so its nothing-tracked match cannot be translated away', () => {
  const bin = tmp('fankeel-fakegit-');
  fs.copyFileSync(process.execPath, path.join(bin, process.platform === 'win32' ? 'git.exe' : 'git'));
  const stub = path.join(bin, 'stub.js');
  const marker = path.join(bin, 'ran.txt');
  fs.writeFileSync(stub, [
    "require('node:fs').appendFileSync(" + JSON.stringify(marker) + ", 'ran\\n');",
    "process.stderr.write(process.env.LC_ALL === 'C' ? 'fatal: not a git repository\\n' : 'fatal: pas un depot git\\n');",
    'process.exit(128);',
  ].join('\n'));
  const keep = { PATH: process.env.PATH, NODE_OPTIONS: process.env.NODE_OPTIONS, LC_ALL: process.env.LC_ALL };
  try {
    process.env.PATH = bin + path.delimiter + keep.PATH;
    process.env.NODE_OPTIONS = '--require "' + stub.replace(/\\/g, '/') + '"';
    process.env.LC_ALL = 'fr_FR.UTF-8';
    assert.deepEqual(check.trackedIn(tmp('fankeel-tracked-'), 'docs/todo'), []);
    assert.ok(fs.existsSync(marker), 'the stub never ran, so the locale was never seen');
  } finally {
    for (const k of Object.keys(keep)) {
      if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k];
    }
  }
});

test('trackedIn lists only .md files under the folder', () => {
  const dir = root();
  lib.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready', body: BODY });
  fs.writeFileSync(path.join(dir, 'docs', 'todo', 'notes.txt'), 'x\n');
  repos.init(dir);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'x']);
  assert.deepEqual(check.trackedIn(dir, 'docs/todo'), ['docs/todo/a-1.md']);
});

test('trackedIn: a deleted tracked entry is still listed and reported as a deleted entry problem', () => {
  const dir = root();
  lib.add(dir, { label: 'a', title: 'one', description: 'first', state: 'ready', body: BODY });
  repos.init(dir);
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', 'x']);
  fs.rmSync(path.join(dir, 'docs', 'todo', 'a-1.md'));
  assert.deepEqual(check.trackedIn(dir, 'docs/todo'), ['docs/todo/a-1.md']);
  assert.ok(check.check(path.join(dir, 'TODO.md')).problems.some((p) => p.kind === 'deleted entry'));
});
// todo-acceptance §3: an open entry's three sections hash to its accept:
// line; edited by hand they do not, and an open entry with no accept: at all
// is the old format — both fail todo-check.
test('an open entry with no accept: is no accept; one whose sections no longer hash to it is accept changed', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  const LOCKED = '來源：todo-check 的測試，一條三段的條目。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n'
    + '- user: docs/a.md 「這樣可以」\n\n## 不算完成\n- touch: docs/a.md';
  const made = require('../scripts/todo.js').main(['new', '--root', dir, '--label', 'a', '--title', '條目｜鎖住',
    '--description', GAP('locked one'), '--state', 'decision', '--body', LOCKED]);
  assert.equal(made.ok, true, made.text);
  assert.deepEqual(kinds(dir), []);
  lib.add(dir, { label: 'b', title: '條目｜舊格式', description: GAP('old one'), state: 'decision', body: BODY });
  const old = problems(dir);
  assert.deepEqual(old.map((p) => p.file + ' ' + p.kind), ['docs/todo/b-1.md no accept']);
  assert.ok(old[0].detail.startsWith('b-1: open entry has no accept:'), old[0].detail);
  fs.unlinkSync(path.join(dir, 'docs', 'todo', 'b-1.md'));
  const f = path.join(dir, 'docs', 'todo', 'a-1.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('「這樣可以」', '「隨便」'));
  assert.deepEqual(problems(dir).map((p) => p.file + ' ' + p.kind), ['docs/todo/a-1.md accept changed']);
  assert.match(problems(dir)[0].detail, /todo\.js rewrite/);
  assert.equal(check.main(['--root', dir]).ok, false);
});
