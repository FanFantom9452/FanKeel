'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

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
  for (const form of ['MISSING: <上游 path:行> — ', 'CHANGED: <上游 path:行> → <產出 path:行> — ', 'OK: <上游 path:行> — <產出 path:行>']) {
    assert.ok(text.includes(form), form);
  }
});

test('brief: demands one line per upstream rule, names the small details, and has no clean escape', () => {
  const text = upstream.brief([J108, J107], 'p.md');
  assert.ok(!text.includes('clean'));
  assert.match(text, /每一條上游都要回一行/);
  for (const w of ['標籤', '數字', '不要', '預設值', '範圍']) assert.ok(text.includes(w), w);
});

test('tally: OK lines are not counted as MISSING, CHANGED or bad cites', () => {
  const up = [{ file: 'docs/j.md', text: ['a', 'b', ''].join('\n') }];
  const reply = ['OK: docs/j.md:1 — out.md:3', 'OK: docs/j.md:99 — out.md:4', 'MISSING: docs/j.md:2 — b', ''].join('\n');
  assert.deepEqual(upstream.tally(reply, up), { missing: 1, changed: 0, badCite: [] });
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

const SCRIPT = path.join(__dirname, '..', 'scripts', 'upstream.js');
const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('upstream.js sources --todo ask-4 prints the judgements, the words, then the index', () => {
  const r = run(['sources', '--todo', 'ask-4', '--root', ROOT]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const lines = r.stdout.trim().split('\n');
  assert.ok(lines.includes('judgement ' + J108 + ' 108'), r.stdout);
  assert.ok(lines.includes('judgement ' + J107 + ' 107'), r.stdout);
  assert.ok(lines.some((l) => /^words docs\/90-agent\/todo\/ask-4\.md:\d+-\d+$/.test(l)), r.stdout);
  assert.equal(lines[lines.length - 1], 'index ' + ASK4);
});

test('upstream.js sources prints upstream: none for no entry and for a session with no todo', () => {
  const none = run(['sources', '--todo', 'no-such-entry', '--root', ROOT]);
  assert.equal(none.status, 0);
  assert.equal(none.stdout.trim(), 'upstream: none');
  const root = tmp('fankeel-upstream-');
  const r = run(['sources', '--session', '00000000-0000-0000-0000-000000000000', '--root', root]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.trim(), 'upstream: none');
});

test('upstream.js negations prints the 一題多選 MISSING for the ask-4 draft and exits 1', () => {
  const r = run(['negations', '--upstream', J108, '--product', 'tests/fixtures/upstream/ask-4-draft.md', '--root', ROOT]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(r.stdout.split('\n').includes('MISSING: ' + J108 + ':138 「一題多選」'), r.stdout);
});

test('upstream.js negations prints negations: clean when every prohibition is carried', () => {
  const root = tmp('fankeel-upstream-');
  fs.writeFileSync(path.join(root, 'j.md'), '# 3 — t\n不採用「甲案」\n');
  fs.writeFileSync(path.join(root, 'p.md'), '甲案不做\n');
  const r = run(['negations', '--upstream', 'j.md', '--product', 'p.md', '--root', root]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.trim(), 'negations: clean');
});

test('upstream.js brief writes the prompt, and tally counts the reply with its bad cites', () => {
  const root = tmp('fankeel-upstream-');
  fs.mkdirSync(path.join(root, 'up'));
  fs.writeFileSync(path.join(root, 'up', 'j.md'), 'a\nb\nc\n');
  fs.writeFileSync(path.join(root, 'p.md'), 'x\n');
  const b = run(['brief', '--upstream', 'up/j.md', '--product', 'p.md', '--out', 'out/brief.md', '--root', root]);
  assert.equal(b.status, 0, b.stdout + b.stderr);
  assert.equal(b.stdout.trim(), 'brief: out/brief.md');
  const prompt = fs.readFileSync(path.join(root, 'out', 'brief.md'), 'utf8');
  assert.ok(prompt.includes('- up/j.md') && prompt.includes('- p.md'), prompt);
  fs.writeFileSync(path.join(root, 'reply.md'), 'MISSING: up/j.md:2 — b\nMISSING: up/j.md:7 — 沒這行\n');
  const t = run(['tally', 'reply.md', '--upstream', 'up/j.md', '--root', root]);
  assert.equal(t.status, 1, t.stdout + t.stderr);
  assert.deepEqual(t.stdout.trim().split('\n'), ['bad cite: MISSING: up/j.md:7 — 沒這行', 'cold read: 2 MISSING, 0 CHANGED, 1 bad cite']);
  fs.writeFileSync(path.join(root, 'reply.md'), 'clean\n');
  const c = run(['tally', 'reply.md', '--upstream', 'up/j.md', '--root', root]);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  assert.equal(c.stdout.trim(), 'cold read: 0 MISSING, 0 CHANGED, 0 bad cite');
});

test('upstream.js takes --upstream <file>:<from>-<to> as only those lines', () => {
  const root = tmp('fankeel-upstream-');
  fs.mkdirSync(path.join(root, 'todo'));
  fs.writeFileSync(path.join(root, 'todo', 'x.md'), '不要甲\n使用者原話：不要乙\n不要丙\n');
  fs.writeFileSync(path.join(root, 'p.md'), '甲\n');
  const n = run(['negations', '--upstream', 'todo/x.md:2-2', '--product', 'p.md', '--root', root]);
  assert.equal(n.status, 1, n.stdout + n.stderr);
  assert.deepEqual(n.stdout.trim().split('\n'), ['MISSING: todo/x.md:2 「乙」']);
  const b = run(['brief', '--upstream', 'todo/x.md:2-2', '--product', 'p.md', '--out', 'b.md', '--root', root]);
  assert.equal(b.status, 0, b.stdout + b.stderr);
  assert.ok(fs.readFileSync(path.join(root, 'b.md'), 'utf8').includes('- todo/x.md:2-2'));
  fs.writeFileSync(path.join(root, 'reply.md'), 'MISSING: todo/x.md:3 — 範圍外\n');
  const t = run(['tally', 'reply.md', '--upstream', 'todo/x.md:2-2', '--root', root]);
  assert.equal(t.status, 1);
  assert.deepEqual(t.stdout.trim().split('\n'), ['bad cite: MISSING: todo/x.md:3 — 範圍外', 'cold read: 1 MISSING, 0 CHANGED, 1 bad cite']);
  const bad = run(['negations', '--upstream', 'todo/x.md:3-2', '--product', 'p.md', '--root', root]);
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /the span needs 1 <= from <= to/);
});

test('upstream.js sources --session reads the todo ids from the session entry', () => {
  const root = project({ 'root/docs/todo/a.md': '見 [j](../judgements/j.md)\n', 'root/docs/judgements/j.md': JUDG });
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'abcdef12-0000.json'), JSON.stringify({ todo: ['a'] }));
  const r = run(['sources', '--session', 'abcdef12-0000', '--root', root]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(r.stdout.trim().split('\n'), ['judgement docs/judgements/j.md 5', 'index docs/todo/a.md']);
});

test('upstream.js with no subcommand prints its usage and exits 1', () => {
  const r = run([]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^usage: upstream\.js sources/);
});

test('upstream.js with an unknown flag exits 1 with fankeel upstream: and the usage', () => {
  const r = run(['sources', '--bogus']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^fankeel upstream: /);
  assert.match(r.stdout, /usage: upstream\.js sources/);
});

test('upstream.js brief names a missing upstream or product file, and negations and tally exit 1 on a missing file', () => {
  const root = tmp('fankeel-upstream-');
  fs.writeFileSync(path.join(root, 'p.md'), 'x\n');
  fs.writeFileSync(path.join(root, 'u.md'), '不要甲\n');
  const miss = run(['brief', '--upstream', 'nope.md', '--product', 'p.md', '--out', 'b.md', '--root', root]);
  assert.equal(miss.status, 1);
  assert.equal(miss.stdout.trim(), 'fankeel upstream: nope.md not found');
  assert.ok(!fs.existsSync(path.join(root, 'b.md')));
  const noProduct = run(['brief', '--upstream', 'u.md', '--product', 'gone.md', '--out', 'b.md', '--root', root]);
  assert.equal(noProduct.status, 1);
  assert.equal(noProduct.stdout.trim(), 'fankeel upstream: gone.md not found');
  const n1 = run(['negations', '--upstream', 'nope.md', '--product', 'p.md', '--root', root]);
  assert.equal(n1.status, 1);
  assert.match(n1.stdout, /^fankeel upstream: .*nope\.md/);
  const n2 = run(['negations', '--upstream', 'u.md', '--product', 'gone.md', '--root', root]);
  assert.equal(n2.status, 1);
  assert.match(n2.stdout, /^fankeel upstream: .*gone\.md/);
  const t1 = run(['tally', 'nope-reply.md', '--upstream', 'u.md', '--root', root]);
  assert.equal(t1.status, 1);
  assert.match(t1.stdout, /^fankeel upstream: .*nope-reply\.md/);
  fs.writeFileSync(path.join(root, 'r.md'), 'clean\n');
  const t2 = run(['tally', 'r.md', '--upstream', 'nope.md', '--root', root]);
  assert.equal(t2.status, 1);
  assert.match(t2.stdout, /^fankeel upstream: .*nope\.md/);
});

test('upstream.js prints the usage and exits 1 when a required argument is missing', () => {
  const root = tmp('fankeel-upstream-');
  fs.writeFileSync(path.join(root, 'u.md'), '不要甲\n');
  fs.writeFileSync(path.join(root, 'p.md'), 'x\n');
  fs.writeFileSync(path.join(root, 'r.md'), 'clean\n');
  const cases = {
    'sources without --todo or --session': ['sources'],
    'negations without --product': ['negations', '--upstream', 'u.md'],
    'negations without --upstream': ['negations', '--product', 'p.md'],
    'brief without --out': ['brief', '--upstream', 'u.md', '--product', 'p.md'],
    'tally without a reply file': ['tally', '--upstream', 'u.md'],
    'tally without --upstream': ['tally', 'r.md'],
  };
  for (const [name, args] of Object.entries(cases)) {
    const r = run([...args, '--root', root]);
    assert.equal(r.status, 1, name + ': ' + r.stdout + r.stderr);
    assert.match(r.stdout, /^usage: upstream\.js sources/, name);
  }
});

test('upstream.js tally exits 0 with an all-zero count for a reply that cites nothing', () => {
  const root = tmp('fankeel-upstream-');
  fs.writeFileSync(path.join(root, 'u.md'), 'a\n');
  fs.writeFileSync(path.join(root, 'r.md'), 'all carried\n');
  const r = run(['tally', 'r.md', '--upstream', 'u.md', '--root', root]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.trim(), 'cold read: 0 MISSING, 0 CHANGED, 0 bad cite');
});
