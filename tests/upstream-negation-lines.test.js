'use strict';
// upstream-1 (docs/90-agent/todo/upstream-1.md): negations reads a whole judgement's rules, not the words it
// quotes, its ask-human option lines or the TODO list rows it pastes. A span upstream — a TODO's 使用者原話 —
// is those words themselves and is still read whole.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const upstream = require('../lib/upstream.js');

const ROOT = path.join(__dirname, '..');
const USERS_FIRST = 'docs/90-agent/judgements/2026-11-24-workflow-users-first.md';
const INJECTION = 'docs/90-agent/judgements/2026-11-26-todo-skill-injection.md';
const judgement = (rel) => {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  return { file: rel, text, number: upstream.judgementNumber(text) };
};
const lines = (up, product) => upstream.negations(up, product || '').map((f) => f.line);

test('negations: a line whose every negation sits inside 「…」 is a quote, not a rule', () => {
  const up = [{ file: 'q.md', text: '使用者說：「完全不能用」\n- 「不要全部讀取」\n「把改動存到別處」這不可行\n不採用「乙案」\n', number: null }];
  assert.deepEqual(lines(up), [3, 4]);
});

test('negations: nested 「…」 still counts as inside the quote; a negation after the close does not', () => {
  const up = [{ file: 'n.md', text: '他說「她說「不要」」\n他說「好」，不要\n', number: null }];
  assert.deepEqual(lines(up), [2]);
});

test('negations: ask-human option, pro, con, reason and q lines are skipped, indented or bulleted', () => {
  const up = [{ file: 'o.md', text: '    option: 什麼都不推，連備份分支也不要 (assumed)\n      pro: 你不用先回想\n- con: 不能退\nreason: 不准猜\n  - q: 要不要推？不要\n不要甲\n', number: null }];
  assert.deepEqual(lines(up), [6]);
});

test('negations: a TODO list row as todo.js list prints it is skipped', () => {
  const up = [{ file: 'l.md', text: 'blocked foreign-1 別專案試跑｜Trovara / watch foreign-model-5 Gemini｜不准程式接\nwatch survey-2 graphify 還不能接\nready 不要這樣寫\n', number: null }];
  assert.deepEqual(lines(up), [3]);
});

test('negations: a span upstream is read whole — its quoted and option lines are the words themselves', () => {
  const up = [{ file: 's.md', text: '「不要乙」\noption: 不要丙\n', number: null, from: 1, to: 2 }];
  assert.deepEqual(lines(up), [1, 2]);
});

test('negations: workflow-users-first keeps its rule lines and drops the quoted user words', () => {
  const got = lines([judgement(USERS_FIRST)]);
  for (const n of [19, 33, 34, 35]) assert.ok(!got.includes(n), 'quoted line ' + n + ' still listed: ' + got.join(','));
  assert.ok(got.includes(209), ':209 不要一套固定配方 is a real rule: ' + got.join(','));
});

test('negations: todo-skill-injection drops list rows and option lines and keeps 不可行', () => {
  const got = lines([judgement(INJECTION)]);
  for (const n of [54, 63, 122, 135]) assert.ok(!got.includes(n), 'line ' + n + ' still listed: ' + got.join(','));
  for (const n of [162, 228]) assert.ok(got.includes(n), ':' + n + ' 不可行 is a real ruling: ' + got.join(','));
});

test('upstream.js negations prints no MISSING for a quoted line and still prints the real rule', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fk-neg-'));
  const product = path.join(dir, 'product.md');
  fs.writeFileSync(product, '空的成品\n');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'upstream.js'), 'negations', '--upstream', USERS_FIRST, '--product', product, '--root', ROOT], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  const out = r.stdout.split('\n');
  assert.ok(!out.some((l) => l.startsWith('MISSING: ' + USERS_FIRST + ':33 ')), r.stdout);
  assert.ok(out.some((l) => l.startsWith('MISSING: ' + USERS_FIRST + ':209 ')), r.stdout);
});
