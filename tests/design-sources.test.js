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
const tmp = require('./tmp.js');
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
  const dir = tmp('ds-');
  const f = path.join(dir, 'p-99-none.md');
  fs.writeFileSync(f, 'Title\n\nNo insights here\n');
  {
    assert.throws(() => numbered(f), /p-99-none\.md: no Key insights section/);
    fs.writeFileSync(f, 'Key insights\nOne\nTwo\n\n');
    assert.deepEqual(numbered(f).map((x) => x.text), ['One', 'Two']);
  }
});

// docs/90-agent/todo/design-23.md 完成條件：HTML 能依來源、層、狀態篩選。
// test-31：下面讀 page() 的輸出，不讀已提交的 index.html；篩選在假 DOM 上真的跑
// CLIENT 的 draw()。拿掉 every 子句、搜尋 q 分支或選項排序，各有一條轉紅。
const vm = require('node:vm');
const { page } = require('../docs/90-agent/reference/design-sources/html.js');
const html = page(rows);

function embedded(text) {
  const m = text.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  assert.ok(m, 'no embedded data');
  return JSON.parse(m[1]);
}

// 頁面第二個 <script> 跑在 draw() 用到的那幾個 DOM 介面上：getElementById、
// querySelectorAll('[data-key]')、createElement、append、replaceChildren、
// addEventListener('input')。set(key, value) 等於使用者改一個篩選，回傳畫出的 id。
function client(text) {
  const data = text.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
  const code = text.match(/<script>([\s\S]*?)<\/script>/)[1];
  const controls = [...text.matchAll(/data-key="(\w+)"/g)].map((m) => ({
    dataset: { key: m[1] }, value: '', heard: [],
    addEventListener(type, f) { if (type === 'input') this.heard.push(f); },
  }));
  const body = { rows: [], replaceChildren(...kids) { this.rows = kids; } };
  const count = { textContent: '' };
  const byId = { data: { textContent: data }, rows: body, count };
  const make = (tag) => ({ tag, className: '', textContent: '', dataset: {}, kids: [], append(k) { this.kids.push(k); } });
  vm.runInNewContext(code, { document: {
    getElementById: (id) => byId[id],
    querySelectorAll: (sel) => (sel === '[data-key]' ? controls : []),
    createElement: make,
  } });
  const shown = () => body.rows.map((tr) => tr.kids[0].textContent);
  const set = (key, value) => {
    const c = controls.find((x) => x.dataset.key === key);
    c.value = value;
    for (const f of c.heard) f();
    return shown();
  };
  return { shown, set, count };
}

// 四列，來源第一次出現的順序（zeta、alpha、mid）和排序後不同，狀態也是。
const FIX = [
  { id: 'r1', source: 'zeta', kind: 'rule', text: '卡片要有標題', state: '已收進', where: 'a.md:1', layer: '參考', trigger: '—', note: '' },
  { id: 'r2', source: 'alpha', kind: 'rule', text: '按鈕放右下', state: '排除', where: 'b.md:2', layer: '規則', trigger: '—', note: 'Needle here' },
  { id: 'r3', source: 'zeta', kind: 'rule', text: '表格可捲', state: '待決', where: 'c.md:3', layer: '規則', trigger: '—', note: '' },
  { id: 'r4', source: 'mid', kind: 'source', text: '來源本身', state: '已收進', where: 'd.md', layer: '參考', trigger: '—', note: '' },
];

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

test('the committed index.html is what page() draws from rows.jsonl @docs', () => {
  assert.equal(fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), page(rows));
});

test('draw() shows every row until a filter is set', () => {
  assert.deepEqual(client(page(FIX)).shown(), ['r1', 'r2', 'r3', 'r4']);
});

test('each of source, layer and state narrows the rows, and two of them combine', () => {
  const c = client(page(FIX));
  assert.deepEqual(c.set('source', 'zeta'), ['r1', 'r3']);
  assert.deepEqual(c.set('layer', '規則'), ['r3']);
  c.set('source', '');
  assert.deepEqual(c.set('layer', ''), ['r1', 'r2', 'r3', 'r4']);
  assert.deepEqual(c.set('layer', '規則'), ['r2', 'r3']);
  c.set('layer', '');
  assert.deepEqual(c.set('state', '已收進'), ['r1', 'r4']);
  assert.equal(c.count.textContent, '2 列　已收進 2');
});

test('the search box matches any column, ignoring case', () => {
  const c = client(page(FIX));
  assert.deepEqual(c.set('q', 'NEEDLE'), ['r2']);
  assert.deepEqual(c.set('q', 'c.md'), ['r3']);
  assert.deepEqual(c.set('q', ''), ['r1', 'r2', 'r3', 'r4']);
});

test('each filter offers its values sorted, not in the order the rows first use them', () => {
  const out = page(FIX);
  const offered = (key) => [...out.match(new RegExp('<select data-key="' + key + '">([\\s\\S]*?)</select>'))[1]
    .matchAll(/<option>([^<]*)<\/option>/g)].map((m) => m[1]);
  assert.deepEqual(offered('source'), ['alpha', 'mid', 'zeta']);
  assert.deepEqual(offered('state'), ['已收進', '待決', '排除']);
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
