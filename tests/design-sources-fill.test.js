'use strict';

// docs/90-agent/todo/design-29.md 完成條件：27 條都有一句內文、一個狀態和一個層，
// 寫進設計來源去向表的索引檔。
// 跑法：node --test tests/design-sources-fill.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'design-sources');
const { STATES, LAYERS } = require('../docs/90-agent/reference/design-sources/build.js');

const rows = fs.readFileSync(path.join(DIR, 'rows.jsonl'), 'utf8').trim().split(/\r?\n/).map((l) => JSON.parse(l));
const byId = new Map(rows.map((r) => [r.id, r]));

// designmotionhq 判決 :508-509。
const BARE = [
  'p-32#2', 'p-32#4', 'p-33#6', 'p-34#5', 'p-35#2', 'p-35#3', 'p-35#4', 'p-36#2', 'p-38#4', 'p-39#4', 'p-40#4', 'p-41#5', 'p-42#5', 'p-43#4', 'p-45#2',
  'p-32#3', 'p-33#3', 'p-33#4', 'p-34#4', 'p-36#5', 'p-37#4', 'p-37#5', 'p-39#5',
];
const fill = JSON.parse(fs.readFileSync(path.join(DIR, 'dmhq-fill.json'), 'utf8'));

test('the 23 number-only ids are filled, and each entry says why it is here', () => {
  for (const f of fill) assert.ok(f.why === 'bare' || f.why === 'unaccounted', f.id + ': why ' + f.why);
  assert.deepEqual(fill.filter((f) => f.why === 'bare').map((f) => f.id).sort(), [...BARE].sort());
});

test('the unaccounted ones sit in p-16 to p-30', () => {
  const left = fill.filter((f) => f.why === 'unaccounted');
  assert.deepEqual(left.map((f) => f.id).sort(), ['p-17#5', 'p-18#4', 'p-18#6', 'p-25#4', 'p-25#5', 'p-26#6']);
  for (const f of left) {
    const page = Number(f.id.slice(2, 4));
    assert.ok(/^p-\d\d#\d+$/.test(f.id) && page >= 16 && page <= 30, f.id);
  }
});

test('every filled id is in rows.jsonl with a sentence, a state and a layer', () => {
  for (const f of fill) {
    const r = byId.get(f.id);
    assert.ok(r, f.id + ' is not in rows.jsonl — run build.js');
    assert.ok(r.text.trim().length > 0, f.id + ': no text');
    assert.ok(STATES.includes(r.state) && r.state !== '沒讀到', f.id + ': state ' + r.state);
    assert.ok(LAYERS.includes(r.layer), f.id + ': layer ' + r.layer);
    assert.match(r.where, /\/p-\d\d-[^/:]+\.md:\d+$/, f.id + ': where');
    if (r.state === '排除') assert.ok(r.note, f.id + ': 排除 with no reason');
  }
});

test('no designmotionhq rule is left 沒讀到', () => {
  const left = rows.filter((r) => r.kind === 'rule' && r.source === 'designmotionhq' && r.state === '沒讀到');
  assert.deepEqual(left.map((r) => r.id), []);
});

test('p-18#4 is 待決 against universal.md:23', () => {
  const r = byId.get('p-18#4');
  assert.equal(r.state, '待決');
  assert.match(r.note, /universal\.md:23/);
});
