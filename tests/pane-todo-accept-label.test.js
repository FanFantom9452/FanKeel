'use strict';
// pane-39 (docs/90-agent/todo/pane-39.md): the TODO tab's full view labels a three-section entry's ## 驗收
// items 驗收；an older entry that still carries a 完成條件 line keeps 完成條件：.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: [] };
const line = (row) => row.segs.map((seg) => seg.text).join('');
const words = (rows) => rows.filter((r) => r.block === 'survey' && r.segs.length).map((r) => line(r).trim());
const base = (over) => Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', desktop: true }, over);
const REPORT = ['一條 TODO。', '', '- do now：盤點｜已做完未關', '', '## Ready', '', '- todo-12 盤點｜已做完未關 — 理由 — do now（12 條 done 未關）', '', 'class: bounded — 一塊。', 'route: unchanged'].join('\n');
const NEW = ['---', 'title: 盤點｜已做完未關', 'state: ready', 'label: todo', '---', '', '逐條找做完它的 commit。', '', '## 要做的', '- scripts/todo.js 關掉做完的', '', '## 驗收', '- run: node scripts/a.js', '', '## 不算完成', '- touch: docs/a.md'].join('\n');
const OLD = ['---', 'title: 盤點｜已做完未關', 'state: done', 'label: todo', '---', '', '逐條找做完它的 commit。', '完成條件：12 條都關掉'].join('\n');

async function detail(text, lang) {
  const m = await hook('pane-status.ts');
  const p = await hook('pane.ts');
  const sv = await hook('pane-survey.ts');
  const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
  return words(m.statusRows(base({ survey, lang, todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', text) }, todoCur: 'todo-12' })));
}

test('a TODO with ## 驗收 shows its item under 驗收：, not 完成條件：', async () => {
  const got = await detail(NEW, 'zh');
  assert.ok(got.includes('驗收：run: node scripts/a.js'), got.join(' | '));
  assert.ok(!got.some((t) => t.startsWith('完成條件：')), got.join(' | '));
});

test('an older done TODO with a 完成條件 line keeps 完成條件：', async () => {
  const got = await detail(OLD, 'zh');
  assert.ok(got.includes('完成條件：12 條都關掉'), got.join(' | '));
  assert.ok(!got.some((t) => t.startsWith('驗收：')), got.join(' | '));
});

test('in English the three-section label is acceptance:', async () => {
  const got = await detail(NEW, 'en');
  assert.ok(got.includes('acceptance: run: node scripts/a.js'), got.join(' | '));
});

const BOTH = ['---', 'title: 盤點｜已做完未關', 'state: done', 'label: todo', '---', '', '逐條找做完它的 commit。', '完成條件：舊的一行', '', '## 驗收', '- run: node scripts/a.js'].join('\n');

test('an entry with both a 完成條件 line and ## 驗收 items labels the items 驗收：', async () => {
  const got = await detail(BOTH, 'zh');
  assert.ok(got.includes('驗收：run: node scripts/a.js'), got.join(' | '));
  assert.ok(!got.some((t) => t.startsWith('完成條件：')), got.join(' | '));
});
