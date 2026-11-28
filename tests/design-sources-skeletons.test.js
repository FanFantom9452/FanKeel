'use strict';

// 版型截圖集：skeletons.jsonl 與 skeletons.md 要對得上。
// 跑法：node --test tests/design-sources-skeletons.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'docs', '90-agent', 'reference', 'design-sources');
const KEYS = ['id', 'category', 'product', 'url', 'shotAt', 'seen', 'license', 'review', 'verdict'];
const LABELS = ['排法：', '適合的工作：', '適合的筆數：', '會壞的筆數：'];
const MIN_KEPT = 6;

function load() {
  const f = path.join(DIR, 'skeletons.jsonl');
  assert.ok(fs.existsSync(f), 'skeletons.jsonl missing');
  return fs.readFileSync(f, 'utf8').trim().split(/\r?\n/).map((l, i) => {
    try { return JSON.parse(l); } catch (e) { throw new Error('skeletons.jsonl line ' + (i + 1) + ': ' + e.message); }
  });
}

const kept = (rows) => rows.filter((r) => r.verdict === 'keep');

function sections() {
  const f = path.join(DIR, 'skeletons.md');
  assert.ok(fs.existsSync(f), 'skeletons.md missing');
  const out = [];
  let cur = null;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const h = /^##\s+(\d+)\.\s*(.+?)\s*$/.exec(line);
    if (h) { cur = { n: Number(h[1]), name: h[2], lines: [] }; out.push(cur); } else if (cur) cur.lines.push(line);
  }
  return out;
}

test('skeletons.jsonl has at least 36 kept rows, every row has its keys, review and a valid verdict, ids unique', () => {
  const rows = load();
  assert.ok(kept(rows).length >= 36, 'only ' + kept(rows).length + ' kept rows, need 36');
  const seen = new Set();
  for (const r of rows) {
    for (const k of KEYS) assert.ok(r[k] !== undefined && r[k] !== '', (r.id || '?') + ': missing ' + k);
    assert.equal(typeof r.category, 'number', r.id + ': category not a number');
    assert.ok(r.verdict === 'keep' || r.verdict === 'exclude', r.id + ': verdict is ' + r.verdict);
    if (r.verdict === 'keep') assert.ok(typeof r.file === 'string' && r.file.endsWith('.png'), r.id + ': kept row has no .png file');
    else assert.ok(typeof r.excludeReason === 'string' && r.excludeReason.trim(), r.id + ': excluded row has no excludeReason');
    assert.ok(!seen.has(r.id), 'duplicate id ' + r.id);
    seen.add(r.id);
  }
});

test('every category has at least 6 kept rows', () => {
  const rows = kept(load());
  for (const c of new Set(load().map((r) => r.category))) {
    const n = rows.filter((r) => r.category === c).length;
    assert.ok(n >= MIN_KEPT, 'category ' + c + ' has ' + n + ' kept rows, need ' + MIN_KEPT);
  }
});

test('a kept non-closed row has a thumb .jpg on disk; a closed or excluded row has none', () => {
  for (const r of load()) {
    if (r.verdict === 'exclude' || r.license === 'closed') {
      assert.ok(r.thumb == null, r.id + ': closed or excluded row carries thumb ' + r.thumb);
    } else {
      assert.ok(typeof r.thumb === 'string' && r.thumb.endsWith('.jpg'), r.id + ': thumb not .jpg: ' + r.thumb);
      assert.ok(fs.existsSync(path.join(ROOT, r.thumb)), r.id + ': thumb not on disk: ' + r.thumb);
    }
  }
});

test('skeletons/ holds only .jpg files of kept non-closed rows, and every such thumb points into it', () => {
  const PREFIX = 'docs/90-agent/reference/design-sources/skeletons/';
  const rows = load();
  const open = new Set(kept(rows).filter((r) => r.license !== 'closed').map((r) => r.id));
  for (const f of fs.readdirSync(path.join(DIR, 'skeletons'))) {
    assert.ok(f.endsWith('.jpg'), 'skeletons/' + f + ' is not .jpg');
    assert.ok(open.has(f.slice(0, -4)), 'skeletons/' + f + ' belongs to no kept non-closed row (an excluded row keeps no thumbnail)');
  }
  for (const r of kept(rows).filter((r) => r.license !== 'closed')) assert.ok(r.thumb.startsWith(PREFIX), r.id + ': thumb outside ' + PREFIX + ': ' + r.thumb);
});

test('skeletons.md has category headings and each has >= 6 kept rows', () => {
  const rows = kept(load());
  const secs = sections();
  assert.ok(secs.length > 0, 'no "## <n>. <name>" headings');
  assert.equal(new Set(secs.map((s) => s.n)).size, secs.length, 'duplicate category heading');
  for (const s of secs) {
    const n = rows.filter((r) => r.category === s.n).length;
    assert.ok(n >= MIN_KEPT, 'category ' + s.n + ' (' + s.name + ') has ' + n + ' kept rows, need ' + MIN_KEPT);
  }
});

test('the kept and excluded counts in skeletons.md match skeletons.jsonl, in the intro and in every section', () => {
  const rows = load();
  const md = fs.readFileSync(path.join(DIR, 'skeletons.md'), 'utf8');
  const intro = /目前共 (\d+) 列，保留 (\d+) 張、排除 (\d+) 張/.exec(md);
  assert.ok(intro, 'intro has no 「目前共 N 列，保留 N 張、排除 N 張」 line');
  assert.deepEqual(intro.slice(1).map(Number), [rows.length, kept(rows).length, rows.length - kept(rows).length]);
  for (const s of sections()) {
    const m = /^保留 (\d+) 張，排除 (\d+) 張。/m.exec(s.lines.join('\n'));
    assert.ok(m, 'category ' + s.n + ': no 「保留 N 張，排除 N 張。」 line');
    const mine = rows.filter((r) => r.category === s.n);
    assert.deepEqual([Number(m[1]), Number(m[2])], [kept(mine).length, mine.length - kept(mine).length], 'category ' + s.n + ' counts differ from jsonl');
    const listed = s.lines.filter((l) => /^- \S+ — /.test(l)).map((l) => /^- (\S+) — /.exec(l)[1]);
    assert.deepEqual(listed.sort(), kept(mine).map((r) => r.id).sort(), 'category ' + s.n + ': 例子 lines differ from the kept rows');
  }
});

test('every section carries the four labelled lines and 會壞的筆數 is tagged seen or inferred', () => {
  for (const s of sections()) {
    for (const label of LABELS) {
      const line = s.lines.find((l) => l.replace(/^[-*\s]+/, '').startsWith(label));
      assert.ok(line, 'category ' + s.n + ': no line starting ' + label);
      assert.ok(line.replace(/^[-*\s]+/, '').slice(label.length).trim(), 'category ' + s.n + ': empty ' + label);
      if (label === '會壞的筆數：') assert.match(line, /seen|inferred/, 'category ' + s.n + ': 會壞的筆數 has neither seen nor inferred');
    }
  }
});

test('every row category appears as a heading in skeletons.md', () => {
  const heads = new Set(sections().map((s) => s.n));
  for (const r of load()) assert.ok(heads.has(r.category), r.id + ': category ' + r.category + ' has no heading');
});

test('page() renders every kept product, lists an excluded one only in the collapsed section, and no script', () => {
  const { page } = require('../docs/90-agent/reference/design-sources/skeletons-html.js');
  const html = page([
    { id: 'a1', category: 1, product: 'ProdAlpha', url: 'https://a.example/', shotAt: '2026-11-28', seen: '看到 5 筆', license: 'MIT', file: 'a1.png', thumb: 'x/a1.jpg', review: '好掃讀', verdict: 'keep' },
    { id: 'b1', category: 2, product: 'ProdBeta<x>', url: 'https://b.example/', shotAt: '2026-11-28', seen: '看到 9 筆', license: 'closed', file: 'b1.png', thumb: null, review: '可以', verdict: 'keep' },
    { id: 'c1', category: 2, product: 'ProdGamma', url: 'https://c.example/', shotAt: '2026-11-28', seen: '空', license: 'MIT', file: null, thumb: null, review: '空白', verdict: 'exclude', excludeReason: '近乎空白' },
  ], { names: { 1: '清單', 2: '看板' } });
  assert.ok(html.includes('ProdAlpha'), 'ProdAlpha missing');
  assert.ok(html.includes('ProdBeta&lt;x&gt;'), 'ProdBeta not escaped or missing');
  assert.ok(html.includes('清單') && html.includes('看板'), 'category names missing');
  assert.ok(!/<script/i.test(html), 'page contains <script');
  const [cards, dropped] = html.split('<details>');
  assert.ok(!cards.includes('ProdGamma') && !cards.includes('skeletons/c1'), 'excluded row rendered as a card');
  assert.ok(dropped && dropped.includes('ProdGamma') && dropped.includes('近乎空白'), 'excluded row and its reason missing from the collapsed section');
});
