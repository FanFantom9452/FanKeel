'use strict';
// todo-gap §3 and the success line on the station panel: an entry whose
// description gapOf splits draws three rows under its title, one without draws
// its one description line — counted from the same station data todoOf builds.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const todo = require('../lib/todo.js');
const station = require('../lib/station.js');
const { page, stringsLeft } = require('./station-module.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 13, 12, 0).getTime();
const A = 'F:\\w/gap';
const GAP = '現在：面板只印一行。 缺什麼：三段沒有分開。 不補會怎樣：使用者看不懂 `lib/todo.js` 的缺口。';

function openOf() {
  const dir = tmp('fankeel-station-todo-gap-');
  fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  todo.add(dir, { id: 'gap-1', label: 'gap', title: '面板｜敘述看不懂', description: GAP, state: 'ready' });
  todo.add(dir, { id: 'plain-1', label: 'plain', title: 'plain one', description: 'one plain line', state: 'ready' });
  return station.todoOf(dir, NOW).open;
}

function mod(lang) {
  const { win } = page(['tip.js', 'projects-page.js', 'project-page.js'], {});
  if (lang) win.FK_I18N = { lang };
  win.FK_PROJECT.reset();
  return win.FK_PROJECT;
}
const draw = (P, open) => P.page({ sessions: [], projects: [{ todos: [{ pkey: A, open }] }] }, A,
  { names: {}, now: NOW, redraw() {} });
const rowOf = (html, id) => {
  const at = html.indexOf('<li id="todo-' + id + '"');
  assert.notEqual(at, -1, id + ' is not drawn');
  return html.slice(at, html.indexOf('</li>', at));
};
const count = (s, needle) => s.split(needle).length - 1;

test('every entry draws as many rows as gapOf says: three with a gap, one without', () => {
  const open = openOf();
  const html = draw(mod(), open);
  for (const x of open) {
    const row = rowOf(html, x.id);
    assert.deepEqual(x.gap, todo.gapOf(x.description));
    assert.equal(count(row, 'class="tg-r') + count(row, 'class="tr-cd"'), x.gap ? 3 : 1, x.id);
  }
  assert.equal(count(rowOf(html, 'gap-1'), 'class="tg-r'), 3);
  assert.equal(count(rowOf(html, 'plain-1'), 'class="tg-r'), 0);
  assert.ok(rowOf(html, 'plain-1').includes('<span class="tr-cd">one plain line</span>'));
});

test('the gap block sits under the title: markers as dt, the cost row marked, names as code', () => {
  const row = rowOf(draw(mod(), openOf()), 'gap-1');
  assert.ok(row.includes('<b>面板｜敘述看不懂</b><dl class="tg todo-gap" data-block="todo-gap">'), row);
  assert.ok(row.includes('<div class="tg-r"><dt>現在</dt><dd>面板只印一行。</dd></div>'), row);
  assert.ok(row.includes('<div class="tg-r"><dt>缺什麼</dt><dd>三段沒有分開。</dd></div>'), row);
  assert.ok(row.includes('<div class="tg-r tg-risk"><dt>不補會怎樣</dt><dd>使用者看不懂 <code>lib/todo.js</code> 的缺口。</dd></div>'), row);
  assert.ok(!row.includes('現在：'), 'the markers are not repeated inside the text');
});

test('the markers have English, and every string in the module still does', () => {
  const P = mod('en');
  const row = rowOf(draw(P, openOf()), 'gap-1');
  assert.ok(row.includes('<dt>Now</dt>') && row.includes('<dt>Missing</dt>') && row.includes('<dt>If left</dt>'), row);
  assert.deepEqual(stringsLeft('project-page.js', P.EN), []);
});

test('the stylesheet lays the gap out as the mockup does, the cost row bold and the label above the title on a phone', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'project-page.css'), 'utf8');
  assert.match(css, /\.tg\{display:grid;grid-template-columns:max-content minmax\(0,1fr\)/);
  assert.match(css, /\.tg-r\{display:contents\}/);
  assert.match(css, /\.tg-risk dd\{color:var\(--ink\);font-weight:600\}/);
  const phone = css.slice(css.lastIndexOf('@media (max-width:640px)'));
  assert.match(phone, /\.tr-lb\{grid-column:1;grid-row:1\}/);
  assert.match(phone, /\.tr-tx\{grid-column:1\/-1;grid-row:2\}/);
});
