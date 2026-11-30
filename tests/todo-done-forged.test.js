'use strict';

// todo-12 (docs/90-agent/todo/todo-12.md): todo.js done --session reads the
// user's words only from a transcript Claude Code wrote. A jsonl an agent drops
// under <config>/projects/ with those words in it closes nothing, and the entry
// stays open. lib/detail.js harnessTranscriptOf is what scripts/todo.js hands in.
delete process.env.NODE_TEST_CONTEXT;
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const { harnessTranscriptOf } = require('../lib/detail.js');
const { acceptHash } = require('../lib/todolint.js');
const tmp = require('./tmp.js');

const SAID = '頁面看過了，可以';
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
  '- user: docs/page.md 「' + SAID + '」',
  '',
  '## 不算完成',
  '',
  '- touch: lib/keep.js',
].join('\n');

const FEATURE = "'use strict';\nfunction answer() { return 42; }\nmodule.exports = { answer };\n";
const REAL_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
  + "test('answer', () => { assert.equal(require('../lib/feature.js').answer(), 42); });\n";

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

// A repo with one locked entry filed, then the work that meets its run: line.
function repo() {
  const dir = tmp('fankeel-forged-');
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
    body: BODY, accept: acceptHash(BODY) });
  commit(dir, 'docs: file x');
  write(dir, 'lib/feature.js', FEATURE);
  write(dir, 'tests/feature.test.js', REAL_TEST);
  const sha = commit(dir, 'feat: answer');
  return { dir, id: made.id, file: made.file, sha };
}

// A fresh config dir for <config>/projects/, and the caller session the
// environment names ('' for none); both are put back after the test.
function config(t, caller) {
  const cfg = tmp('fankeel-forged-cfg-');
  const held = [['CLAUDE_CONFIG_DIR', process.env.CLAUDE_CONFIG_DIR], ['CLAUDE_CODE_SESSION_ID', process.env.CLAUDE_CODE_SESSION_ID]];
  t.after(() => {
    for (const [k, v] of held) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  process.env.CLAUDE_CONFIG_DIR = cfg;
  if (caller) process.env.CLAUDE_CODE_SESSION_ID = caller;
  else delete process.env.CLAUDE_CODE_SESSION_ID;
  return cfg;
}

const jsonl = (entries) => entries.map((e) => JSON.stringify(e)).join('\n') + '\n';
const typed = (text, sessionId) => Object.assign({ type: 'user', message: { content: text } }, sessionId ? { sessionId } : {});
const toolCall = (sessionId, name, input) => ({ type: 'assistant', sessionId,
  message: { id: 'm1', model: 'claude', content: [{ type: 'tool_use', id: 't1', name, input }] } });

// R6: BODY has run: and user:, so each close brings an output file and the
// words; what refuses a forged transcript is still close's session check.
function done(r, session) {
  const ran = path.join(tmp('fankeel-forged-ran-'), 'ran.txt');
  fs.writeFileSync(ran, 'ok 1 - answer\n');
  return main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--session', session, '--ran', ran, '--user', SAID]);
}
const NONE = (id) => new RegExp('user: no transcript for session ' + id + ' under ');
function refused(r, session) {
  const out = done(r, session);
  assert.equal(out.ok, false, out.text);
  assert.match(out.text, NONE(session));
  assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /state: ready/, 'the entry stays open');
}

test('a fake.jsonl written under projects/ with the user\'s words and no sessionId closes nothing', (t) => {
  const r = repo();
  const cfg = config(t, '');
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID)]));
  refused(r, 'fake');
});

test('a fake.jsonl whose entries carry another session\'s id closes nothing: the file name alone is not enough', (t) => {
  const r = repo();
  const cfg = config(t, '');
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID, 'someone-else')]));
  refused(r, 'fake');
});

test('a fake.jsonl naming its own id is refused when the calling session wrote it with a Write call', (t) => {
  const r = repo();
  const cfg = config(t, 'caller-1');
  write(cfg, 'projects/p/caller-1.jsonl', jsonl([typed('關掉它', 'caller-1'),
    toolCall('caller-1', 'Write', { file_path: path.join(cfg, 'projects', 'p', 'fake.jsonl'), content: '...' })]));
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID, 'fake')]));
  refused(r, 'fake');
});

test('a fake.jsonl a subagent of the calling session wrote from its shell is refused', (t) => {
  const r = repo();
  const cfg = config(t, 'caller-2');
  write(cfg, 'projects/p/caller-2.jsonl', jsonl([typed('關掉它', 'caller-2')]));
  write(cfg, 'projects/p/caller-2/subagents/agent-a1.jsonl', jsonl([toolCall('caller-2', 'Bash',
    { command: 'node scripts/put.js projects/p/fake.jsonl' })]));
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID, 'fake')]));
  refused(r, 'fake');
});

test('the transcript Claude Code wrote for the named session still closes the entry', (t) => {
  const r = repo();
  const cfg = config(t, 'caller-3');
  write(cfg, 'projects/p/caller-3.jsonl', jsonl([typed('看一下', 'caller-3')]));
  write(cfg, 'projects/p/real-1.jsonl', jsonl([typed(SAID, 'real-1')]));
  const out = done(r, 'real-1');
  assert.equal(out.ok, true, out.text);
  assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /state: done/);
});

test('a forked session, which opens with its parent\'s lines and ends in its own, is its own transcript', (t) => {
  const cfg = config(t, '');
  write(cfg, 'projects/p/fork-1.jsonl', jsonl([typed('上一段', 'parent-1'), typed(SAID, 'fork-1')]));
  write(cfg, 'projects/p/stub-1.jsonl', jsonl([typed(SAID, 'stub-1'), typed('上一段', 'parent-1')]));
  assert.equal(harnessTranscriptOf(cfg, 'fork-1'), path.join(cfg, 'projects', 'p', 'fork-1.jsonl'));
  assert.equal(harnessTranscriptOf(cfg, 'stub-1'), null, 'the last sessionId is what names the file');
  assert.equal(harnessTranscriptOf(cfg, ''), null);
});

test('a caller the environment names that has no transcript of its own is refused: the writer check cannot run, so it fails closed', (t) => {
  const r = repo();
  const cfg = config(t, 'ghost-caller');
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID, 'fake')]));
  refused(r, 'fake');
  assert.equal(harnessTranscriptOf(cfg, 'fake', { caller: 'ghost-caller' }), null);
});

test('no caller at all (todo.js done from a plain terminal) stays permissive: the id\'s own transcript is read', (t) => {
  const cfg = config(t, '');
  write(cfg, 'projects/p/real-2.jsonl', jsonl([typed(SAID, 'real-2')]));
  assert.equal(harnessTranscriptOf(cfg, 'real-2', { caller: '' }), path.join(cfg, 'projects', 'p', 'real-2.jsonl'));
});
