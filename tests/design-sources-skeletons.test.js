'use strict';

// 版型截圖集：skeletons.jsonl 與 skeletons.md 要對得上。
// 跑法：node --test tests/design-sources-skeletons.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'docs', '90-agent', 'reference', 'design-sources');
const KEYS = ['id', 'category', 'product', 'url', 'shotAt', 'seen', 'license', 'file', 'thumb'];
const LABELS = ['排法：', '適合的工作：', '適合的筆數：', '會壞的筆數：'];

function load() {
  const f = path.join(DIR, 'skeletons.jsonl');
  assert.ok(fs.existsSync(f), 'skeletons.jsonl missing');
  return fs.readFileSync(f, 'utf8').trim().split(/\r?\n/).map((l, i) => {
    try { return JSON.parse(l); } catch (e) { throw new Error('skeletons.jsonl line ' + (i + 1) + ': ' + e.message); }
  });
}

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

test('skeletons.jsonl has at least 36 rows with every key and unique ids', () => {
  const rows = load();
  assert.ok(rows.length >= 36, 'only ' + rows.length + ' rows, need 36');
  const seen = new Set();
  for (const r of rows) {
    for (const k of KEYS.filter((k) => k !== 'thumb')) assert.ok(r[k] !== undefined && r[k] !== '', (r.id || '?') + ': missing ' + k);
    assert.equal(typeof r.category, 'number', r.id + ': category not a number');
    assert.ok(!seen.has(r.id), 'duplicate id ' + r.id);
    seen.add(r.id);
  }
});

test('every non-closed row has a thumb .jpg on disk, closed rows have none', () => {
  for (const r of load()) {
    if (r.license === 'closed') {
      assert.ok(r.thumb == null, r.id + ': closed row carries thumb ' + r.thumb);
    } else {
      assert.ok(typeof r.thumb === 'string' && r.thumb.endsWith('.jpg'), r.id + ': thumb not .jpg: ' + r.thumb);
      assert.ok(fs.existsSync(path.join(ROOT, r.thumb)), r.id + ': thumb not on disk: ' + r.thumb);
    }
  }
});

test('skeletons/ holds only .jpg files of non-closed rows, and every non-closed thumb points into it', () => {
  const PREFIX = 'docs/90-agent/reference/design-sources/skeletons/';
  const rows = load();
  const open = new Set(rows.filter((r) => r.license !== 'closed').map((r) => r.id));
  for (const f of fs.readdirSync(path.join(DIR, 'skeletons'))) {
    assert.ok(f.endsWith('.jpg'), 'skeletons/' + f + ' is not .jpg');
    assert.ok(open.has(f.slice(0, -4)), 'skeletons/' + f + ' has no non-closed row');
  }
  for (const r of rows.filter((r) => r.license !== 'closed')) assert.ok(r.thumb.startsWith(PREFIX), r.id + ': thumb outside ' + PREFIX + ': ' + r.thumb);
});

test('skeletons.md has category headings and each has >= 3 rows', () => {
  const rows = load();
  const secs = sections();
  assert.ok(secs.length > 0, 'no "## <n>. <name>" headings');
  assert.equal(new Set(secs.map((s) => s.n)).size, secs.length, 'duplicate category heading');
  for (const s of secs) {
    const n = rows.filter((r) => r.category === s.n).length;
    assert.ok(n >= 3, 'category ' + s.n + ' (' + s.name + ') has ' + n + ' rows, need 3');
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

test('page() renders every product and no script', () => {
  const { page } = require('../docs/90-agent/reference/design-sources/skeletons-html.js');
  const html = page([
    { id: 'a1', category: 1, product: 'ProdAlpha', url: 'https://a.example/', shotAt: '2026-11-28', seen: '看到 5 筆', license: 'MIT', file: 'a1.png', thumb: 'x/a1.jpg' },
    { id: 'b1', category: 2, product: 'ProdBeta<x>', url: 'https://b.example/', shotAt: '2026-11-28', seen: '看到 9 筆', license: 'closed', file: 'b1.png', thumb: null },
  ], { names: { 1: '清單', 2: '看板' } });
  assert.ok(html.includes('ProdAlpha'), 'ProdAlpha missing');
  assert.ok(html.includes('ProdBeta&lt;x&gt;'), 'ProdBeta not escaped or missing');
  assert.ok(html.includes('清單') && html.includes('看板'), 'category names missing');
  assert.ok(!/<script/i.test(html), 'page contains <script');
});
