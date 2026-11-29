'use strict';

// todo-acceptance §4: todo.js done closes an entry written in the three
// sections only on evidence. Design:
// docs/99-archive/2026-11-28-todo-acceptance-design.md.
delete process.env.NODE_TEST_CONTEXT;
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { transcriptOf } = require('../lib/detail.js');
const { turnsOf } = require('../lib/conversation.js');
const { main } = require('../scripts/todo.js');
const { acceptHash } = require('../lib/todolint.js');
const tmp = require('./tmp.js');

function git(dir, args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function write(dir, rel, text) {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function commit(dir, msg) {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', msg]);
  return git(dir, ['rev-parse', 'HEAD']);
}

const BODY = [
  '來源：測試。',
  '',
  '## 要做的',
  '',
  '- lib/feature.js （新檔） 加 answer()',
  '',
  '## 驗收',
  '',
  '- run: node --test tests/feature.test.js',
  '- measure: count-lines lib/feature.js >= 2',
  '',
  '## 不算完成',
  '',
  '- touch: lib/keep.js',
  '- limit: tests/caps.test.js',
  '- skip: tests/old.test.js',
].join('\n');

const FEATURE = "'use strict';\nfunction answer() { return 42; }\nmodule.exports = { answer };\n";
const REAL_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
  + "test('answer', () => { assert.equal(require('../lib/feature.js').answer(), 42); });\n";
const SELF_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
  + "test('answer', () => { assert.ok(true); });\n";

// init, then a base commit with the files the 不算完成 lines name, then the
// entry filed in a commit of its own.
function repo(body) {
  const text = body || BODY;
  const dir = tmp('fankeel-donever-');
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  write(dir, 'README.md', 'x\n');
  const init = commit(dir, 'chore: init');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  write(dir, 'lib/keep.js', 'module.exports = 1;\n');
  write(dir, 'tests/caps.test.js', 'const CAP = 100; // raised 11-10\n');
  write(dir, 'tests/old.test.js', "const test = require('node:test');\ntest('old', () => {});\n");
  const base = commit(dir, 'chore: base');
  const made = lib.add(dir, { label: 'x', title: '回答功能', description: '回答功能', state: 'ready',
    body: text, accept: acceptHash(text) });
  const filed = commit(dir, 'docs: file x');
  return { dir, id: made.id, file: made.file, init, base, filed };
}

function work(dir, files) {
  const all = Object.assign({ 'lib/feature.js': FEATURE, 'tests/feature.test.js': REAL_TEST }, files || {});
  for (const [rel, text] of Object.entries(all)) write(dir, rel, text);
  return commit(dir, 'feat: answer');
}

const refused = (fn, re) => assert.throws(fn, (err) => {
  assert.match(err.message, re);
  return true;
});

test('an entry with no accept:, no 驗收 and no git history closes as before', () => {
  const dir = tmp('fankeel-donever-legacy-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  const made = lib.add(dir, { label: 'x', title: 'old', description: 'old', state: 'ready' });
  const shut = lib.close(dir, made.id, { sha: 'abcdef1', at: '2026-11-28' });
  assert.equal(shut.done, true);
  assert.match(fs.readFileSync(path.join(dir, made.file), 'utf8'), /sha: abcdef1/);
});

test('accept: round-trips through parse and serialize', () => {
  const r = repo();
  const e = lib.parse(fs.readFileSync(path.join(r.dir, r.file), 'utf8'));
  assert.equal(e.accept, acceptHash(BODY));
  assert.match(lib.serialize(e), /\naccept: [0-9a-f]{64}\n/);
});

test('three sections edited after accept: was written are refused', () => {
  const r = repo();
  const full = path.join(r.dir, r.file);
  fs.writeFileSync(full, fs.readFileSync(full, 'utf8').replace('- touch: lib/keep.js\n', ''));
  commit(r.dir, 'docs: loosen x');
  const sha = work(r.dir);
  refused(() => lib.close(r.dir, r.id, { sha }), /^accept: .*does not match/m);
  assert.match(fs.readFileSync(full, 'utf8'), /state: ready/, 'nothing is written on a refusal');
});

test('an entry that once carried accept: stays locked after both are deleted', () => {
  const r = repo();
  const full = path.join(r.dir, r.file);
  fs.writeFileSync(full, '---\nlabel: x\ntitle: 回答功能\ndescription: 回答功能\nstate: ready\n---\n\n來源：測試。\n');
  commit(r.dir, 'docs: strip x');
  refused(() => lib.close(r.dir, r.id, { sha: work(r.dir) }), /^accept: missing/m);
});

test('a sha that is no commit is refused', () => {
  const r = repo();
  work(r.dir);
  refused(() => lib.close(r.dir, r.id, { sha: 'deadbeef' }), /^commit deadbeef: no such commit/m);
});

test('a sha on a branch HEAD does not reach is refused', () => {
  const r = repo();
  git(r.dir, ['switch', '-q', '-c', 'side']);
  const sha = work(r.dir);
  git(r.dir, ['switch', '-q', '-']);
  refused(() => lib.close(r.dir, r.id, { sha }), new RegExp('^commit ' + sha.slice(0, 9) + ': not an ancestor of HEAD$', 'm'));
});

test('the root commit as --sha is refused: there is no base before it', () => {
  const r = repo();
  work(r.dir);
  refused(() => lib.close(r.dir, r.id, { sha: r.init }),
    new RegExp('^commit ' + r.init.slice(0, 9) + ': the range starts at the root commit', 'm'));
});

test('an entry never committed is refused: no commit can be later than it', () => {
  const r = repo();
  const made = lib.add(r.dir, { label: 'y', title: '另一條', description: '另一條', state: 'ready',
    body: BODY, accept: acceptHash(BODY) });
  write(r.dir, 'lib/feature.js', FEATURE);
  write(r.dir, 'tests/feature.test.js', REAL_TEST);
  git(r.dir, ['add', 'lib/feature.js', 'tests/feature.test.js']);
  git(r.dir, ['commit', '-qm', 'feat: answer']);
  const sha = git(r.dir, ['rev-parse', 'HEAD']);
  refused(() => lib.close(r.dir, made.id, { sha }), /: never committed, so no commit can be later than it$/m);
});

test('a sha older than the commit that filed the entry is refused', () => {
  const r = repo();
  work(r.dir);
  refused(() => lib.close(r.dir, r.id, { sha: r.base }), /not later than .*the commit that filed/);
});

test('a range touching no counted 要做的 path is refused', () => {
  const r = repo();
  write(r.dir, 'CHANGELOG.md', '- answer\n');
  const sha = commit(r.dir, 'docs: changelog only');
  refused(() => lib.close(r.dir, r.id, { sha }), /^要做的: the range .* changes none of lib\/feature\.js/m);
});

test('a range changing a touch: file is refused', () => {
  const r = repo();
  const sha = work(r.dir, { 'lib/keep.js': 'module.exports = 2;\n' });
  refused(() => lib.close(r.dir, r.id, { sha }), /^touch: lib\/keep\.js — changed by/m);
});

test('a range raising a number in a limit: file is refused', () => {
  const r = repo();
  const sha = work(r.dir, { 'tests/caps.test.js': 'const CAP = 200; // raised 11-28\n' });
  refused(() => lib.close(r.dir, r.id, { sha }), /^limit: tests\/caps\.test\.js — const CAP = 100/m);
});

test('a range adding .skip or deleting a test( in a skip: file is refused', () => {
  const r = repo();
  const sha = work(r.dir, { 'tests/old.test.js': "const test = require('node:test');\ntest.skip('old', () => {});\n" });
  refused(() => lib.close(r.dir, r.id, { sha }), /^skip: tests\/old\.test\.js — added test\.skip/m);
  const r2 = repo();
  const sha2 = work(r2.dir, { 'tests/old.test.js': "const test = require('node:test');\n" });
  refused(() => lib.close(r2.dir, r2.id, { sha: sha2 }), /^skip: tests\/old\.test\.js — removed 1 test\(\/it\( call$/m);
});

// The limit: file holds `before` in a commit outside the range; the range is
// the one commit that turns it into `after`.
function capsRange(before, after) {
  const r = repo();
  write(r.dir, 'tests/caps.test.js', before);
  commit(r.dir, 'chore: caps');
  return { r, sha: work(r.dir, { 'tests/caps.test.js': after }) };
}

for (const [shape, before, after] of [
  ['an exponent literal', 'const CAP = 100;\n', 'const CAP = 1e3;\n'],
  ['an expression', 'const CAP = 100;\n', 'const CAP = 100 * 2;\n'],
  ['a line inserted above it', 'const CAP = 100;\n', '// note\nconst CAP = 200;\n'],
  ['Infinity', 'const CAP = 100;\n', 'const CAP = Infinity;\n'],
  ['deleting the cap line', 'const CAP = 100;\n', ''],
  ['a second assignment added below it', 'let CAP = 100;\n', 'let CAP = 100;\nCAP = 1e9;\n'],
]) {
  test('a limit: raise by ' + shape + ' is refused', () => {
    const { r, sha } = capsRange(before, after);
    refused(() => lib.close(r.dir, r.id, { sha }), /^limit: tests\/caps\.test\.js — /m);
  });
}

test('lowering a limit: literal under the same name closes', () => {
  const { r, sha } = capsRange('const CAP = 500; // raised 11-10\n', 'const CAP = 100; // lowered 11-28\n');
  assert.equal(lib.close(r.dir, r.id, { sha }).done, true);
});

test('a limit: line whose number stays and only its comment changes is not a lowering', () => {
  const { r, sha } = capsRange('const CAP = 100; // cap 11-10\n', 'const CAP = 100; // reworded 11-28\n');
  refused(() => lib.close(r.dir, r.id, { sha }), /^limit: tests\/caps\.test\.js — const CAP = 100; \/\/ cap 11-10/m);
});

test('a git error other than "not a git repository" refuses rather than closing as legacy', () => {
  const r = repo();
  const full = path.join(r.dir, r.file);
  fs.writeFileSync(full, '---\nlabel: x\ntitle: 回答功能\ndescription: 回答功能\nstate: ready\n---\n\n來源：測試。\n');
  commit(r.dir, 'docs: strip x');
  const sha = work(r.dir);
  const was = process.env.GIT_DIR;
  process.env.GIT_DIR = path.join(r.dir, 'no-such-git-dir');
  try {
    refused(() => lib.close(r.dir, r.id, { sha }), /could not read the history of/);
  } finally {
    if (was === undefined) delete process.env.GIT_DIR;
    else process.env.GIT_DIR = was;
  }
  assert.match(fs.readFileSync(full, 'utf8'), /state: ready/);
});

test('a 要做的 path in CJK counts when the range changes it', () => {
  const body = BODY.replace('- lib/feature.js （新檔） 加 answer()', '- docs/說明.md （新檔） 寫說明');
  const r = repo(body);
  git(r.dir, ['config', 'core.quotePath', 'true']);
  const sha = work(r.dir, { 'docs/說明.md': '# 說明\n' });
  assert.equal(lib.close(r.dir, r.id, { sha }).done, true);
});

test('a bad commit beside a real one still has the real one diff-checked', () => {
  const r = repo();
  const sha = work(r.dir, { 'lib/keep.js': 'module.exports = 2;\n' });
  refused(() => lib.close(r.dir, r.id, { sha, commits: ['deadbeef'] }),
    /^commit deadbeef: no such commit[\s\S]*^touch: lib\/keep\.js — changed by/m);
});

// A transcript where Claude Code keeps one: <CLAUDE_CONFIG_DIR>/projects/<p>/<session>.jsonl,
// every entry stamped with its session, as Claude Code writes it (todo-12, lib/detail.js harnessTranscriptOf).
function transcript(lines) {
  const cfg = tmp('fankeel-donever-cfg-');
  process.env.CLAUDE_CONFIG_DIR = cfg;
  // A caller the environment names with no transcript under cfg is refused; this fixture runs as a plain terminal.
  delete process.env.CLAUDE_CODE_SESSION_ID;
  const session = 'sess-' + path.basename(cfg).replace(/[^a-z0-9]/gi, '').toLowerCase();
  write(cfg, 'projects/p/' + session + '.jsonl', lines.map((l) => JSON.stringify({ sessionId: session, ...l })).join('\n') + '\n');
  return session;
}

const asked = (answer) => [
  { type: 'assistant', message: { id: 'm1', model: 'claude', content: [{ type: 'tool_use', id: 'q1', name: 'AskUserQuestion',
    input: { questions: [{ question: '頁面看過了，可以嗎？' }] } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'q1',
    content: 'User has answered your questions: "頁面看過了，可以嗎？"="' + answer + '"' }] },
    toolUseResult: { answers: { '頁面看過了，可以嗎？': answer } } },
];
const typed = (text) => ({ type: 'user', message: { content: text } });
// What scripts/todo.js hands close to read a session with.
const seen = { transcriptOf, turnsOf };

const USER_BODY = BODY.replace('- measure: count-lines lib/feature.js >= 2',
  '- measure: count-lines lib/feature.js >= 2\n- user: docs/page.md 「頁面看過了，可以」');

test('a run: that is red now is refused with its exit code', () => {
  const r = repo();
  const sha = work(r.dir, { 'lib/feature.js': FEATURE.replace('42', '41') });
  refused(() => lib.close(r.dir, r.id, { sha }), /^run: node --test tests\/feature\.test\.js — exit [1-9]\d*, needs 0$/m);
});

test('a measure: short of its bar is refused with the number it printed', () => {
  const body = BODY.replace('>= 2', '>= 50');
  const r = repo(body);
  refused(() => lib.close(r.dir, r.id, { sha: work(r.dir) }), /^measure: count-lines lib\/feature\.js — printed 3, needs >= 50$/m);
});

test('a run: already green on the base with only the new test file is refused', () => {
  const r = repo();
  const sha = work(r.dir, { 'tests/feature.test.js': SELF_TEST });
  refused(() => lib.close(r.dir, r.id, { sha }), /^run: node --test tests\/feature\.test\.js — green on the base/m);
  assert.equal(git(r.dir, ['worktree', 'list']).split('\n').length, 1, 'the base worktree is removed');
});

test('a user: quote nowhere in what the user typed or answered is refused', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript(asked('還不行').concat([
    { type: 'assistant', message: { id: 'm2', model: 'claude', content: [{ type: 'text', text: '頁面看過了，可以' }] } }]));
  refused(() => lib.close(r.dir, r.id, { sha, session, ...seen }), /^user: 「頁面看過了，可以」 \(docs\/page\.md\) — not in anything the user/m);
});

test('a user: quote with no session to read is refused', () => {
  const r = repo(USER_BODY);
  refused(() => lib.close(r.dir, r.id, { sha: work(r.dir) }), /^user: --session <id> is required/m);
});

test('a session with no transcript under the config is refused', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  transcript([]);
  refused(() => lib.close(r.dir, r.id, { sha, session: 'sess-nowhere', ...seen }),
    /^user: no transcript for session sess-nowhere under .*projects$/m);
});

test('a user: quote inside a longer different answer is refused', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript(asked('頁面看過了，可以再改一版'));
  refused(() => lib.close(r.dir, r.id, { sha, session, ...seen }),
    /^user: 「頁面看過了，可以」 \(docs\/page\.md\) — not in anything the user/m);
});

test('a base that cannot be checked out is refused, not skipped', () => {
  const r = repo();
  const sha = work(r.dir);
  fs.writeFileSync(path.join(r.dir, '.git', 'worktrees'), 'x\n');
  refused(() => lib.close(r.dir, r.id, { sha }), /^base: could not check out [0-9a-f]{9} — fatal: could not create/m);
  assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /state: ready/, 'nothing is written on a refusal');
});

test('a transcript outside the config projects/ folder is no evidence', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript([]);
  const forged = path.join(r.dir, '.fankeel', 'build', 'answer.jsonl');
  write(r.dir, '.fankeel/build/answer.jsonl', JSON.stringify(typed('頁面看過了，可以')) + '\n');
  refused(() => lib.close(r.dir, r.id, { sha, session, transcriptOf: () => forged, turnsOf }), /^user: .* is not under .*projects/m);
});

// Only the transcript --session finds is evidence (design §4): a jsonl the
// agent wrote and named itself, even one inside projects/, is never read.
test('a transcript the caller names is no evidence, even inside the config projects/ folder', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript(asked('還不行'));
  write(process.env.CLAUDE_CONFIG_DIR, 'projects/p/forged.jsonl', asked('頁面看過了，可以').map((l) => JSON.stringify(l)).join('\n') + '\n');
  const forged = path.join(process.env.CLAUDE_CONFIG_DIR, 'projects', 'p', 'forged.jsonl');
  refused(() => lib.close(r.dir, r.id, { sha, session, transcript: forged, ...seen }),
    /^user: 「頁面看過了，可以」 \(docs\/page\.md\) — not in anything the user/m);
  refused(() => lib.close(r.dir, r.id, { sha, transcript: forged, ...seen }), /^user: --session <id> is required/m);
});

test('an AskUserQuestion answered inside a subagent is not what the user said', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript(asked('頁面看過了，可以').map((en) => ({ ...en, isSidechain: true })));
  refused(() => lib.close(r.dir, r.id, { sha, session, ...seen }),
    /^user: 「頁面看過了，可以」 \(docs\/page\.md\) — not in anything the user/m);
});

test('answers on the result of a tool other than AskUserQuestion are not what the user said', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const other = asked('頁面看過了，可以');
  other[0].message.content[0].name = 'Task';
  const session = transcript(other);
  refused(() => lib.close(r.dir, r.id, { sha, session, ...seen }),
    /^user: 「頁面看過了，可以」 \(docs\/page\.md\) — not in anything the user/m);
});

test('abandoned without the user naming the entry is refused', () => {
  const r = repo();
  const session = transcript([typed('今天先這樣')]);
  refused(() => lib.close(r.dir, r.id, { sha: r.filed, session, ...seen, disposition: 'abandoned' }),
    /^abandoned: the user never named 「回答功能」/m);
});

test('abandoned when the title is only part of a longer phrase is refused', () => {
  const r = repo();
  write(r.dir, 'docs/note.md', 'x\n');
  const sha = commit(r.dir, 'docs: note');
  const session = transcript([typed('回答功能改版那條先放著')]);
  refused(() => lib.close(r.dir, r.id, { sha, session, ...seen, disposition: 'abandoned' }),
    /^abandoned: the user never named 「回答功能」/m);
});

test('abandoned with the user naming the entry closes, and runs nothing', () => {
  const r = repo();
  write(r.dir, 'docs/note.md', 'x\n');
  const sha = commit(r.dir, 'docs: note');
  const session = transcript([typed('回答功能 那條放棄')]);
  const shut = lib.close(r.dir, r.id, { sha, session, ...seen, disposition: 'abandoned', reason: '使用者放棄' });
  assert.equal(shut.done, true);
  const text = fs.readFileSync(path.join(r.dir, r.file), 'utf8');
  assert.match(text, /disposition: abandoned/);
  assert.match(text, /reason: 使用者放棄/);
});

test('measured-no-change writes the number its measure: printed', () => {
  const r = repo();
  write(r.dir, 'lib/feature.js', FEATURE);
  const sha = commit(r.dir, 'chore: measured');
  const session = transcript(asked('回答功能 量過了不用改'));
  lib.close(r.dir, r.id, { sha, session, ...seen, disposition: 'measured-no-change' });
  assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /measured: count-lines lib\/feature\.js = 3/);
});

test('measured-no-change with no number measured is refused', () => {
  const r = repo(BODY.replace('- measure: count-lines lib/feature.js >= 2\n', ''));
  write(r.dir, 'docs/note.md', 'x\n');
  const sha = commit(r.dir, 'docs: note');
  const session = transcript(asked('回答功能 量過了不用改'));
  refused(() => lib.close(r.dir, r.id, { sha, session, ...seen, disposition: 'measured-no-change' }),
    /^measured-no-change: no measure: line printed a number$/m);
});

test('an entry whose every check holds is closed', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript(asked('頁面看過了，可以'));
  const shut = lib.close(r.dir, r.id, { sha, session, at: '2026-11-28', ...seen });
  assert.deepEqual(shut, { id: r.id, file: r.file, done: true });
  const text = fs.readFileSync(path.join(r.dir, r.file), 'utf8');
  assert.match(text, /state: done/);
  assert.match(text, new RegExp('sha: ' + sha));
  assert.match(text, new RegExp('session: ' + session));
});

// lib/todo.js reads a session only through the transcriptOf and turnsOf its
// caller hands in: requiring lib/detail.js or lib/conversation.js itself
// closes an import cycle (tests/map-reading-order.test.js).
test('a session with no transcriptOf handed in finds no transcript, so a user: line is refused', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript(asked('頁面看過了，可以'));
  refused(() => lib.close(r.dir, r.id, { sha, session }),
    new RegExp('^user: no transcript for session ' + session + ' under .*projects$', 'm'));
});

test('a typed message is not heard without the turnsOf handed in', () => {
  const r = repo();
  write(r.dir, 'docs/note.md', 'x\n');
  const sha = commit(r.dir, 'docs: note');
  const session = transcript([typed('回答功能 那條放棄')]);
  refused(() => lib.close(r.dir, r.id, { sha, session, transcriptOf, disposition: 'abandoned' }),
    /^abandoned: the user never named 「回答功能」/m);
});

test('todo.js done --session hears what the user typed in that session', () => {
  const r = repo(USER_BODY);
  const sha = work(r.dir);
  const session = transcript([typed('頁面看過了，可以')]);
  // R6: USER_BODY has run:/measure: and user:, so the close brings this run's output and the words.
  const ran = path.join(tmp('fankeel-verify-ran-'), 'ran.txt');
  fs.writeFileSync(ran, 'ok 1 - answer\n');
  const shut = main(['done', r.id, '--root', r.dir, '--sha', sha, '--session', session, '--ran', ran, '--user', '頁面看過了，可以']);
  assert.equal(shut.ok, true, shut.text);
  assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /state: done/);
});

// Git says "(or any parent up to mount point X)" when discovery stops at a
// filesystem boundary. lib/todo.js takes execFileSync at load, so a fresh copy
// is loaded with git log answering that way.
test('"not a git repository" at a mount point closes an unlocked entry as legacy', () => {
  const cp = require('node:child_process');
  const real = cp.execFileSync;
  const key = require.resolve('../lib/todo.js');
  const held = require.cache[key];
  let fresh;
  cp.execFileSync = (cmd, args, o) => {
    if (cmd !== 'git' || args[0] !== 'log') return real(cmd, args, o);
    const err = new Error('Command failed: git log');
    err.stderr = 'fatal: not a git repository (or any parent up to mount point /mnt)\n'
      + 'Stopping at filesystem boundary (GIT_DISCOVERY_ACROSS_FILESYSTEM not set).\n';
    throw err;
  };
  try {
    delete require.cache[key];
    fresh = require('../lib/todo.js');
  } finally {
    cp.execFileSync = real;
    require.cache[key] = held;
  }
  const dir = tmp('fankeel-donever-mount-');
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  const made = fresh.add(dir, { label: 'x', title: 'old', description: 'old', state: 'ready' });
  assert.equal(fresh.close(dir, made.id, { sha: 'abcdef1', at: '2026-11-28' }).done, true);
});
