'use strict';

// R6 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2): todo.js
// done on an entry whose ## 驗收 has run:/measure: takes this run's output
// (--ran), one with user: the user's words (--user); a sha alone is refused.
delete process.env.NODE_TEST_CONTEXT;
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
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

const RUN_BODY = [
  '來源：測試。',
  '',
  '## 要做的',
  '',
  '- lib/feature.js （新檔） 加 answer()',
  '',
  '## 驗收',
  '',
  '- run: node --test tests/feature.test.js',
  '',
  '## 不算完成',
  '',
  '- touch: lib/keep.js',
].join('\n');
const SAID = '頁面看過了，可以';
const USER_BODY = RUN_BODY.replace('- run: node --test tests/feature.test.js',
  '- run: node --test tests/feature.test.js\n- user: docs/page.md 「' + SAID + '」');

const FEATURE = "'use strict';\nfunction answer() { return 42; }\nmodule.exports = { answer };\n";
const REAL_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
  + "test('answer', () => { assert.equal(require('../lib/feature.js').answer(), 42); });\n";

// A repository with the entry filed, then the work committed; `sha` is the work.
function repo(body) {
  const dir = tmp('fankeel-evidence-');
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  write(dir, 'README.md', 'x\n');
  commit(dir, 'chore: init');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  write(dir, 'lib/keep.js', 'module.exports = 1;\n');
  commit(dir, 'chore: base');
  const made = lib.add(dir, { label: 'x', title: '回答功能', description: '回答功能', state: 'ready',
    body, accept: acceptHash(body) });
  commit(dir, 'docs: file x');
  write(dir, 'lib/feature.js', FEATURE);
  write(dir, 'tests/feature.test.js', REAL_TEST);
  const sha = commit(dir, 'feat: answer');
  return { dir, id: made.id, file: made.file, sha };
}

// A transcript under <CLAUDE_CONFIG_DIR>/projects/, as tests/todo-done-verify.test.js:267 builds it.
function transcript(t, said) {
  const held = [['CLAUDE_CONFIG_DIR', process.env.CLAUDE_CONFIG_DIR], ['CLAUDE_CODE_SESSION_ID', process.env.CLAUDE_CODE_SESSION_ID]];
  t.after(() => {
    for (const [k, v] of held) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  const cfg = tmp('fankeel-evidence-cfg-');
  process.env.CLAUDE_CONFIG_DIR = cfg;
  delete process.env.CLAUDE_CODE_SESSION_ID;
  const session = 'sess-' + path.basename(cfg).replace(/[^a-z0-9]/gi, '').toLowerCase();
  write(cfg, 'projects/p/' + session + '.jsonl', JSON.stringify({ sessionId: session, type: 'user', message: { content: said } }) + '\n');
  return session;
}

function ranFile(text) {
  const file = path.join(tmp('fankeel-evidence-ran-'), 'ran.txt');
  fs.writeFileSync(file, text);
  return file;
}

const read = (r) => fs.readFileSync(path.join(r.dir, r.file), 'utf8');

test('a run: entry closed on a sha alone is refused with the one line, and stays open', () => {
  const r = repo(RUN_BODY);
  const out = main(['done', r.id, '--root', r.dir, '--sha', r.sha]);
  assert.equal(out.ok, false);
  assert.equal(out.text, 'todo done: ' + r.id + ' 只有 sha，要 --ran 或 --user');
  assert.match(read(r), /state: ready/);
});

test('a run: entry closes with --ran, keeps the output under ## 驗收證據 and its accept: hash', () => {
  const r = repo(RUN_BODY);
  const empty = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--ran', ranFile('')]);
  assert.equal(empty.ok, false);
  assert.match(empty.text, /是空的/);
  const out = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--ran', ranFile('ok 1 - answer\n# pass 1\n'), '--at', '2026-11-29']);
  assert.equal(out.ok, true, out.text);
  const e = lib.parse(read(r));
  assert.equal(e.state, 'done');
  assert.match(e.body, /## 驗收證據\n\n2026-11-29 實跑輸出（ran\.txt，2 行）：\n\n```text\nok 1 - answer\n# pass 1\n```/);
  assert.equal(acceptHash(e.body), e.accept, 'the three sections hash as before');
});

test('a user: entry needs the user\'s words: --ran alone is refused, --user with the session closes it', (t) => {
  const r = repo(USER_BODY);
  const ran = ranFile('ok 1 - answer\n');
  const half = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--ran', ran]);
  assert.equal(half.ok, false);
  assert.equal(half.text, 'todo done: ' + r.id + ' 驗收有 user:，要 --user "<使用者原話>"');
  const session = transcript(t, SAID);
  const out = main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--session', session, '--ran', ran, '--user', SAID]);
  assert.equal(out.ok, true, out.text);
  assert.match(lib.parse(read(r)).body, new RegExp('使用者原話：「' + SAID + '」'));
});

test('an entry with no ## 驗收 still closes on a sha alone', () => {
  const dir = tmp('fankeel-evidence-legacy-');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  const made = lib.add(dir, { label: 'x', title: 'old', description: 'old', state: 'ready' });
  const out = main(['done', made.id, '--root', dir, '--sha', 'abcdef1']);
  assert.equal(out.ok, true, out.text);
});
