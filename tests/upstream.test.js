'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const upstream = require('../lib/upstream.js');

const ROOT = path.join(__dirname, '..');
const J108 = 'docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md';
const J107 = 'docs/90-agent/judgements/2026-11-23-ask-image-retention.md';
const ASK4 = 'docs/90-agent/todo/ask-4.md';
const DRAFT = path.join(__dirname, 'fixtures', 'upstream', 'ask-4-draft.md');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const judgement = (rel) => {
  const text = read(rel);
  return { file: rel, text, number: upstream.judgementNumber(text) };
};

test('the ask-4 draft fixture is the transcript Write, unchanged', () => {
  const draft = fs.readFileSync(DRAFT, 'utf8');
  assert.equal(draft.length, 3437);
  assert.equal((draft.match(/一題多選/g) || []).length, 0);
});

test('negations: the ask-4 draft never says 一題多選, so 108:138 is MISSING', () => {
  const found = upstream.negations([judgement(J108)], fs.readFileSync(DRAFT, 'utf8'));
  assert.ok(found.some((f) => f.file === J108 && f.line === 138 && f.keyword === '一題多選'), JSON.stringify(found));
});

test('negations: ask-4 as filed writes 一題多選 and cites 108:138-143, so 108:138 is not MISSING', () => {
  const found = upstream.negations([judgement(J108)], read(ASK4));
  assert.ok(!found.some((f) => f.line === 138), JSON.stringify(found));
});

test('negations: a citation counts when it starts at the line, a keyword counts anywhere', () => {
  const up = [{ file: 'docs/j.md', text: '# 9 — t\n\n不要用「舊做法」\n', number: 9 }];
  assert.deepEqual(upstream.negations(up, '見 9:1-5'), [{ file: 'docs/j.md', line: 3, keyword: '舊做法' }]);
  assert.equal(upstream.negations(up, '見 9:3-5').length, 0);
  assert.equal(upstream.negations(up, '見 9:3').length, 0);
  assert.equal(upstream.negations(up, '見 `docs/j.md:3`').length, 0);
  assert.equal(upstream.negations(up, '別再用舊做法').length, 0);
});

test('negations: 特別、要不要、能不能 are not prohibitions; no quote takes the fragment after the word', () => {
  assert.equal(upstream.negations([{ file: 'a.md', text: '這裡特別說明\n要不要都可以\n能不能送出查不到\n', number: null }], '').length, 0);
  const found = upstream.negations([{ file: 'a.md', text: '禁止內嵌圖檔，改用連結\n', number: null }], '');
  assert.deepEqual(found, [{ file: 'a.md', line: 1, keyword: '內嵌圖檔' }]);
});

test('sources: ask-4 names judgements 107 and 108, its 使用者原話, and itself as the index', () => {
  const s = upstream.sources(ROOT, ['ask-4']);
  assert.deepEqual(s.index, [{ id: 'ask-4', file: ASK4 }]);
  assert.deepEqual(s.judgements.map((j) => j.file).sort(), [J107, J108].sort());
  assert.deepEqual(s.judgements.map((j) => j.number).sort(), [107, 108]);
  assert.ok(s.words.length >= 1);
  const lines = read(ASK4).split(/\r?\n/);
  for (const w of s.words) {
    assert.equal(w.file, ASK4);
    assert.match(lines[w.from - 1], /使用者原話/);
    assert.ok(w.to >= w.from);
  }
});

test('sources: an id with no entry file gives three empty lists', () => {
  assert.deepEqual(upstream.sources(ROOT, ['no-such-entry']), { index: [], judgements: [], words: [] });
  assert.deepEqual(upstream.sources(ROOT, []), { index: [], judgements: [], words: [] });
});

test('tally: a cite past the end of its upstream file, or into no upstream file, is a bad cite', () => {
  const up = [{ file: 'docs/j.md', text: 'a\nb\nc\n' }];
  const reply = [
    '前言一行不算',
    'MISSING: docs/j.md:2 — b 沒寫',
    'MISSING: `docs/j.md:99` — 沒有這行',
    'CHANGED: docs/j.md:1-3 → out.md:4 — 走樣',
    'CHANGED: docs/other.md:1 → out.md:1 — 不是上游',
  ].join('\n');
  const t = upstream.tally(reply, up);
  assert.equal(t.missing, 2);
  assert.equal(t.changed, 2);
  assert.deepEqual(t.badCite, ['MISSING: `docs/j.md:99` — 沒有這行', 'CHANGED: docs/other.md:1 → out.md:1 — 不是上游']);
  assert.deepEqual(upstream.tally('clean\n', up), { missing: 0, changed: 0, badCite: [] });
});

test('an upstream span limits negations and tally to its lines', () => {
  const up = [{ file: 'docs/w.md', text: '不要甲\n使用者原話：不要乙\n不要丙\n', number: null, from: 2, to: 2 }];
  assert.deepEqual(upstream.negations(up, '').map((f) => f.line), [2]);
  const t = upstream.tally('MISSING: docs/w.md:2 — 乙\nMISSING: docs/w.md:3 — 丙在範圍外\n', up);
  assert.deepEqual(t.badCite, ['MISSING: docs/w.md:3 — 丙在範圍外']);
});

test('brief: names only the paths and the three reply forms', () => {
  const draft = 'tests/fixtures/upstream/ask-4-draft.md';
  const text = upstream.brief([J108, J107], draft);
  for (const p of [J108, J107, draft]) assert.ok(text.includes(p), p);
  for (const form of ['MISSING: <上游 path:行> — ', 'CHANGED: <上游 path:行> → <產出 path:行> — ', '`clean`']) {
    assert.ok(text.includes(form), form);
  }
});

const tmp = require('./tmp.js');
const DOCS_JSON = JSON.stringify({ buckets: [{ path: 'docs/todo', role: 'todo' }] });

// A root whose todo bucket is docs/todo; `files` maps a path under a shared
// base to a body, so one can sit outside the root.
function project(files) {
  const base = tmp('fankeel-upstream-');
  const root = path.join(base, 'root');
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), DOCS_JSON);
  for (const [rel, body] of Object.entries(files)) {
    const file = path.join(base, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return root;
}
const JUDG = '# 5 — t\n\n不要甲\n';

test('sources: a TODO linking a judgement that does not exist yields no judgement and does not throw', () => {
  const root = project({ 'root/docs/todo/a.md': '見 [j](../judgements/gone.md)\n' });
  const s = upstream.sources(root, ['a']);
  assert.deepEqual(s.index, [{ id: 'a', file: 'docs/todo/a.md' }]);
  assert.deepEqual(s.judgements, []);
});

test('sources: a linked path unreadable for a reason other than missing throws', () => {
  const root = project({ 'root/docs/todo/a.md': '見 [j](../judgements/dir.md)\n', 'root/docs/judgements/dir.md/.keep': '' });
  assert.throws(() => upstream.sources(root, ['a']), { code: 'EISDIR' });
});

test('sources: frontmatter is skipped when finding 使用者原話, and lines are file lines', () => {
  const root = project({ 'root/docs/todo/a.md': '---\ndescription: 使用者原話：假的\n---\n\n使用者原話：\n真的\n\n尾\n' });
  assert.deepEqual(upstream.sources(root, ['a']).words, [{ file: 'docs/todo/a.md', from: 5, to: 6 }]);
});

test('negations: a negation word inside an upstream file frontmatter is not reported', () => {
  const up = [{ file: 'a.md', text: '---\ndescription: 不要甲\n---\n正文\n', number: null }];
  assert.deepEqual(upstream.negations(up, ''), []);
});

test('sources: a todo id such as ../x is rejected', () => {
  const root = project({ 'root/docs/x.md': '使用者原話：x\n' });
  assert.deepEqual(upstream.sources(root, ['../x']), { index: [], judgements: [], words: [] });
});

test('sources: a linked path escaping the root is not read', () => {
  const root = project({ 'root/docs/todo/a.md': '見 [j](../../../judgements/out.md)\n', 'judgements/out.md': JUDG });
  assert.deepEqual(upstream.sources(root, ['a']).judgements, []);
});

test('sources: the same judgement linked twice from one TODO appears once', () => {
  const root = project({
    'root/docs/todo/a.md': '[j](../judgements/j.md) 與 [again](../judgements/j.md#x)\n',
    'root/docs/judgements/j.md': JUDG,
  });
  assert.deepEqual(upstream.sources(root, ['a']).judgements, [{ file: 'docs/judgements/j.md', number: 5 }]);
});

test('negations: a negation with nothing after the word takes the text before it as keyword', () => {
  const found = upstream.negations([{ file: 'a.md', text: '舊做法不要\n', number: null }], '');
  assert.deepEqual(found, [{ file: 'a.md', line: 1, keyword: '舊做法' }]);
});
