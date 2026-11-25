'use strict';
// design-2.md §2 proves-it-done: a survey-2.md with three do-now rows draws three titles and bounded → design; a press
// on the first shows its title and 完成條件, back returns to the list. Also the redraw budget and the pane-todo page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });

const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);
const ID = '12404e2d-af65-4f62-8036-d871bcdae8e1';
const NOW = Date.parse('2026-11-25T09:00:00.000Z');
const entry = { task: 'TODO 全表盤點', class: 'bounded', route: ['survey', 'design', 'plan', 'build'], stage: 'survey', active: true, notes: ['先關做完的'] };
const T = (id, title, why, verdict) => ({ id, title, why, verdict });
const line = (row) => row.segs.map((seg) => seg.text).join('');
const block = (rows, name) => rows.filter((r) => r.block === name && r.segs.length);
const words = (rows, name) => block(rows, name).map((r) => line(r).trim());
const base = (over) => Object.assign({ id: ID, entry, others: [], plan: null, cols: 41, room: 200, now: NOW, tab: 'todo', desktop: true }, over);

// A survey-2.md in the grammar A1's parseSurvey reads (GatePage.tsx gateTodosOf, lib/gatereport.js parseReport,
// lib/handoff.js readsOf): the conclusion first, the do-now titles split at ；, every row under a `## ` heading as the
// patrol report docs/90-agent/records/task-20261124T130719/survey.md writes them, then the keys and the reads.
const REPORT = [
    '47 條 TODO 裡 12 條已做完未關、3 條互相重複，先在 design 決定合併規則。',
    '',
    '- do now：盤點｜已做完未關；合併 docs-23 與 ask-5；關掉 ask-5',
    '',
    '## Ready',
    '',
    '- todo-12 盤點｜已做完未關 — lib/todo.js:35 的 done 行都在，state 還是 ready — do now（12 條 done 未關）',
    '- docs-23 合併 docs-23 與 ask-5 — 兩條講同一件事 — do now（跟 ask-5 講同一件事）',
    '- ask-5 關掉 ask-5 — 跟 docs-23 重複 — do now',
    '',
    '## Needs a decision',
    '',
    '- pane-30 Pane｜遠端 chip 沒反應 — 剩 Desktop 實按 — needs the user（要你在 Desktop 上按）',
    '',
    'not found: todo-12 的 done commit',
    'unknown: none',
    'skipped: 3 個檔超過大小上限',
    'class: bounded — 兩個既有流程各加一塊。',
    'route: unchanged',
    '',
    'reads:',
    'lib/todo.js — STATES 與 done 的寫法',
    'scripts/todo-check.js — 哪條檢查擋重複標題',
].join('\n');
const T12 = ['---', 'title: 盤點｜已做完未關', 'description: 12 條 TODO 做完了卻沒關', 'state: ready', 'label: todo', '---', '', '逐條找做完它的 commit。', '完成條件：12 條都關掉'].join('\n');

test('REPORT parses as A1 reads it: three picks in do-now order, one group under its raw heading, the counts and the reads', async () => {
    const sv = await hook('pane-survey.ts');
    const s = sv.parseSurvey(REPORT);
    assert.deepEqual(s.picks.map((t) => [t.id, t.why]), [['todo-12', '12 條 done 未關'], ['docs-23', '跟 ask-5 講同一件事'], ['ask-5', '跟 docs-23 重複']]);
    assert.deepEqual(s.groups.map((g) => [g.name, g.rows.map((t) => t.id)]), [['Needs a decision', ['pane-30']]]);
    assert.equal(s.conclusion, '47 條 TODO 裡 12 條已做完未關、3 條互相重複，先在 design 決定合併規則。');
    assert.deepEqual([s.cls, s.next], ['bounded', '']);
    assert.deepEqual(s.counts, { notFound: 1, unknown: 0, skipped: 3 });
    assert.equal(s.reads.length, 2);
});

test('todoNav: open-todo opens and marks the row, back-todo returns to the list, open-group toggles', async () => {
    const p = await hook('pane.ts');
    const start = { open: null, cur: null, group: null };
    const opened = p.todoNav(start, { press: 'open-todo', id: 'todo-12' });
    assert.deepEqual(opened, { open: 'todo-12', cur: 'todo-12', group: null });
    assert.deepEqual(p.todoNav(opened, { press: 'back-todo' }), { open: null, cur: 'todo-12', group: null });
    const listed = p.todoNav(start, { press: 'open-group', group: 'ask' });
    assert.equal(listed.group, 'ask');
    assert.equal(p.todoNav(listed, { press: 'open-group', group: 'ask' }).group, null);
    assert.equal(p.todoNav(start, { press: 'tab', tab: 'todo' }), start);
});

test('a survey-2.md with three do-now rows: three titles and bounded → design; the first opened shows its title and 完成條件; back returns', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    assert.equal(survey.next, 'design');
    const input = base({ survey });
    const list = words(m.statusRows(input), 'survey');
    for (const title of ['盤點｜已做完未關', '合併 docs-23 與 ask-5', '關掉 ask-5']) assert.ok(list.some((t) => t.includes(title)), title + ' in ' + list.join(' | '));
    assert.ok(list.includes('分類 bounded → design'), list.join(' | '));
    assert.ok(list.includes('▸ 要你決定 1'), list.join(' | '));
    assert.ok(list.includes('讀不到 1 · 不確定 0 · 略過 3'), list.join(' | '));
    const first = s.paneParts(input, m.statusRows(input), { client: true }).find((x) => x.id === 'survey').hits[0];
    let nav = p.todoNav({ open: null, cur: null, group: null }, first.act);
    assert.equal(nav.open, 'todo-12');
    const open = Object.assign({}, input, { todoOpen: { id: nav.open, entry: sv.parseTodoEntry('todo-12', T12) }, todoCur: nav.cur });
    const detail = words(m.statusRows(open), 'survey');
    assert.ok(detail.includes('盤點｜已做完未關'), detail.join(' | '));
    assert.ok(detail.includes('完成條件：12 條都關掉'), detail.join(' | '));
    const back = s.paneParts(open, m.statusRows(open), { client: true }).find((x) => x.id === 'survey').hits[0];
    nav = p.todoNav(nav, back.act);
    const again = m.statusRows(Object.assign({}, input, { todoOpen: nav.open ? { id: nav.open, entry: undefined } : null, todoCur: nav.cur }));
    assert.deepEqual(words(again, 'survey'), list);
    assert.ok(block(again, 'survey').some((r) => r.segs.some((g) => g.arg === 'todo-12' && g.bold)), 'the row opened last is drawn bold');
});

test('surveyNext keeps a route the report names and takes the station after survey for route: unchanged', async () => {
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const got = sv.parseSurvey(REPORT);
    assert.equal(p.surveyNext(Object.assign({}, got, { next: 'plan' }), ['survey', 'design']).next, 'plan');
    assert.equal(p.surveyNext(got, ['survey', 'build']).next, 'build');
    assert.equal(p.surveyNext(got, []).next, '');
});

// design-2 Situation budget: the survey block must not push one redraw over 5 ms. The largest data set the design
// table names (12 picks with a 60-character title and an 80-character reason, groups of three digits, 8 reads, a
// 120-character conclusion), drawn as the Desktop Pane draws it, 20 times; each drawing stays under SVG_MAX.
test('budget: the largest TODO tab draws in under 5 ms a redraw', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const rows = (n, v) => Array.from({ length: n }, (_, i) => T('row-' + (i + 1), '標題'.repeat(30), '理由'.repeat(40), v));
    const big = { picks: rows(12, 'now'), groups: [{ name: 'Needs a decision', rows: rows(128, 'ask') }, { name: 'Blocked', rows: rows(305, 'wait') }, { name: 'Watch', rows: rows(512, 'keep') }], conclusion: '結論'.repeat(60), cls: 'architectural', next: 'design', reads: Array.from({ length: 8 }, (_, i) => ({ path: 'docs/90-agent/judgements/' + i + '.md', why: '原因'.repeat(20) })), counts: { notFound: 12, unknown: 34, skipped: 56 } };
    const input = base({ survey: big, folded: { survey: true }, todoGroup: 'keep' });
    s.paneParts(input, m.statusRows(input), { client: true });
    const t0 = process.hrtime.bigint();
    let parts = [];
    for (let i = 0; i < 20; i++) parts = s.paneParts(input, m.statusRows(input), { client: true });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 20;
    assert.ok(ms < 5, ms.toFixed(2) + ' ms a redraw');
    for (const p of parts) if ('source' in p) assert.ok(p.source.length <= s.SVG_MAX, p.id + ' ' + p.source.length);
});

// The page .fankeel/render.json shoots as `pane-todo` (the flow table's `new:pane-todo`): the Pane is drawn inside
// Claude Code and served nowhere, so this writes the TODO tab's drawings, as paneParts makes them, into a static page.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
test('writes the pane-todo page render.json names: the list, a TODO opened from it, and survey still reading', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    const frame = (name, over) => {
        const input = base(Object.assign({ survey, lang: 'zh' }, over));
        const rows = m.statusRows(input);
        const tabs = s.tabsSvg('todo', 41, 'zh', undefined, s.tabCounts(input));
        const body = s.paneParts(input, rows, { client: true }).map((x) => ('source' in x ? '<div>' + x.source + '</div>' : '<pre>' + x.rows.map((r) => esc(r.segs.map((g) => g.text).join(''))).join('\n') + '</pre>')).join('');
        return '<figure data-block="' + name + '"><figcaption>' + name + '</figcaption><div class="pane">' + tabs.source + body + '</div></figure>';
    };
    const html = '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>Pane TODO 分頁</title>' +
        '<style>body{margin:0;padding:16px;background:#1f1e1d;color:#e4e4e4;font:12px ui-monospace,Consolas,monospace;display:flex;gap:24px;flex-wrap:wrap}' +
        '.pane{width:328px}pre{margin:0;white-space:pre;color:#8a8a8a}figure{margin:0}figcaption{color:#8a8a8a;margin-bottom:8px}div>svg{display:block}</style></head>' +
        '<body><main data-block="pane-todo">' +
        frame('pane-todo-list', {}) +
        frame('pane-todo-detail', { todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', T12) }, todoCur: 'todo-12' }) +
        frame('pane-todo-loading', { survey: null }) +
        '</main></body></html>';
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'pane-todo');
    assert.ok(page, 'render.json has a pane-todo page');
    assert.equal(page.url, 'build/pane-todo/index.html');
    // lib/shots.js cells(): a url that is not http(s) is a path against the render.json directory.
    const file = path.resolve(path.join(root, '.fankeel'), page.url);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    assert.match(fs.readFileSync(file, 'utf8'), /survey 挑的這輪任務/);
    assert.match(html, /survey 讀取中…/);
    assert.match(html, /‹ 回到 TODO 清單/);
});
