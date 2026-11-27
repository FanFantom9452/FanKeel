'use strict';

// docs/90-agent/todo/design-23.md 完成條件：索引檔每列都有狀態欄；
// design-34.md：漏列的 19 個來源各有一列，狀態不是空的。
// design-23.md 的 HTML 頁（Task 3 接在下面）；design-29 在 tests/design-sources-fill.test.js。
// 跑法：node --test tests/design-sources.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'design-sources');
const { STATES, LAYERS, JUDGEMENTS34, ids, target, numbered } = require('../docs/90-agent/reference/design-sources/build.js');

const rows = fs.readFileSync(path.join(DIR, 'rows.jsonl'), 'utf8').trim().split(/\r?\n/).map((l) => JSON.parse(l));
const byId = new Map(rows.map((r) => [r.id, r]));
const rules = rows.filter((r) => r.kind === 'rule');

test('every row of the index carries one of the five states', () => {
  for (const r of rows) assert.ok(STATES.includes(r.state), r.id + ': state ' + JSON.stringify(r.state));
});

test('ids are unique and every rule row names its source, layer and place', () => {
  assert.equal(byId.size, rows.length, 'duplicate ids');
  for (const r of rules) {
    assert.ok(r.source, r.id + ': no source');
    assert.ok(LAYERS.includes(r.layer), r.id + ': layer ' + r.layer);
    assert.ok(r.where, r.id + ': no where');
  }
});

test('an 已收進 rule names a path:line and an 排除 one says why', () => {
  for (const r of rules) {
    if (r.state === '已收進') assert.match(r.where, /:\d+(-\d+)?$/, r.id);
    if (r.state === '排除') assert.ok(r.note, r.id + ': 排除 with no reason');
  }
});

test('ui-guide 368, ux_dose 100 and uxerflow 327 are one row each', () => {
  const count = (src) => rules.filter((r) => r.source === src).length;
  assert.equal(count('ux-snacks'), 368);
  assert.equal(count('ux-dose'), 100);
  assert.equal(count('uxerflow'), 327);
});

test('the 19 sources design-34 names each have a row with a state', () => {
  const want = ['S-mwg', 'S-astryx', 'S-diagram-design', 'S-dts', 'S-shadcn', 'S-homelab', ...JUDGEMENTS34.map((n) => 'J-' + n)];
  assert.equal(want.length, 19);
  for (const id of want) assert.ok(byId.get(id) && byId.get(id).state, id);
  for (const n of JUDGEMENTS34) assert.ok(fs.existsSync(path.join(DIR, '..', '..', 'judgements', n + '.md')), n);
  assert.match(byId.get('S-astryx').note, /2026-11-25-design-skill-next-and-task-cards\.md:215/);
  assert.match(byId.get('S-mwg').note, /2026-11-25-design-skill-next-and-task-cards\.md:215/);
});

test('the nine contrary rules wait for the user, the existing rule standing', () => {
  for (const id of ['p-05#4', 'p-04#4', 'p-28#2', 'p-03#5', 'p-14#3', 'p-43#1', 'p-03#3', 'p-62#3', 'p-52#1', 'p-14#4']) {
    assert.equal(byId.get(id) && byId.get(id).state, '待決', id);
  }
});

test('ids() reads the shorthands the judgement uses', () => {
  assert.deepEqual(ids('p-52#1、p-18#2'), ['p-52#1', 'p-18#2']);
  assert.deepEqual(ids('V-14#1、#5'), ['V-14#1', 'V-14#5']);
  assert.deepEqual(ids('p-35#2～#4'), ['p-35#2', 'p-35#3', 'p-35#4']);
  assert.deepEqual(ids('p-45#3-4'), ['p-45#3', 'p-45#4']);
});

test('target() turns the judgement short refs into paths', () => {
  assert.equal(target('G:127'), 'skills/fankeel-design/design-guide.md:127');
  assert.equal(target('landing:14、G:127'), 'skills/fankeel-design/rules/landing.md:14');
  assert.equal(target('UG:307、409'), 'docs/90-agent/reference/ui-guide.md:307');
  assert.equal(target('app.md'), 'skills/fankeel-design/rules/app.md');
  assert.equal(target('G「最多兩個字族」'), null);
});

test('numbered names a page that has no Key insights section instead of skipping it', () => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ds-'));
  const f = path.join(dir, 'p-99-none.md');
  fs.writeFileSync(f, 'Title\n\nNo insights here\n');
  try {
    assert.throws(() => numbered(f), /p-99-none\.md: no Key insights section/);
    fs.writeFileSync(f, 'Key insights\nOne\nTwo\n\n');
    assert.deepEqual(numbered(f).map((x) => x.text), ['One', 'Two']);
  } finally { fs.rmSync(dir, { recursive: true }); }
});

// docs/90-agent/todo/design-23.md 完成條件：HTML 能依來源、層、狀態篩選。
const { page } = require('../docs/90-agent/reference/design-sources/html.js');
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');

function embedded(text) {
  const m = text.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  assert.ok(m, 'no embedded data');
  return JSON.parse(m[1]);
}

test('index.html carries every row of rows.jsonl', () => {
  assert.equal(embedded(html).length, rows.length);
});

test('it filters by source, layer and state, offering every value', () => {
  for (const key of ['source', 'layer', 'state']) {
    const sel = html.match(new RegExp('<select data-key="' + key + '">([\\s\\S]*?)</select>'));
    assert.ok(sel, 'no ' + key + ' filter');
    for (const v of new Set(rows.map((r) => r[key]))) assert.ok(sel[1].includes('<option>' + v + '</option>'), key + ' lacks ' + v);
  }
});

test('text from a corpus cannot close the data block', () => {
  const evil = '</script><img src=x onerror=alert(1)>';
  const out = page([{ id: 'x', source: 's', kind: 'rule', text: evil, state: '當參考', where: 'w', layer: '參考', trigger: '—', note: '' }]);
  assert.equal(out.split('</script>').length - 1, 2);
  assert.equal(embedded(out)[0].text, evil);
});

test('design-sources.md links the page', () => {
  assert.match(fs.readFileSync(path.join(DIR, '..', 'design-sources.md'), 'utf8'), /\(design-sources\/index\.html\)/);
});
