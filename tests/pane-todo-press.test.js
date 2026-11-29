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
// The same report with a row under each of 要你決定, 等 and 保留, so the chip row of three counts is on the page.
const THREE = REPORT.replace(/^- pane-30.*$/m, [
    '- pane-30 Pane｜遠端 chip 沒反應 — 剩 Desktop 實按 — needs the user（要你在 Desktop 上按）',
    '- pane-31 另一條要你決定 — 理由 — needs the user（要你選）',
    '- docs-40 等上游 — 理由 — waiting on docs-39',
    '- docs-41 留著看 — 理由 — keep（不急）',
].join('\n'));
const T12 = ['---', 'title: 盤點｜已做完未關', 'description: 12 條 TODO 做完了卻沒關', 'state: ready', 'label: todo', '---', '', '逐條找做完它的 commit。', '完成條件：12 條都關掉'].join('\n');
// todo-acceptance §1: todo-12 rewritten in three sections — its ## 驗收 item is drawn where 完成條件 was, under 驗收 (pane-39).
const T12_NEW = ['---', 'title: 盤點｜已做完未關', 'description: 12 條 TODO 做完了卻沒關', 'state: ready', 'label: todo', '---', '',
    '逐條找做完它的 commit。', '', '## 要做的', '- scripts/todo.js 關掉做完的', '', '## 驗收', '- run: node scripts/a.js', '',
    '## 不算完成', '- touch: docs/a.md'].join('\n');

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

test('an opened TODO in three sections shows its ## 驗收 item under 驗收 once, and its other sections as body', async () => {
    const m = await hook('pane-status.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    const open = base({ survey, todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', T12_NEW) }, todoCur: 'todo-12' });
    const detail = words(m.statusRows(open), 'survey');
    assert.ok(detail.includes('驗收：run: node scripts/a.js'), detail.join(' | '));
    assert.equal(detail.filter((t) => t.includes('run: node scripts/a.js')).length, 1, detail.join(' | '));
    assert.ok(detail.includes('## 要做的') && detail.includes('- scripts/todo.js 關掉做完的'), detail.join(' | '));
    assert.ok(!detail.includes('## 驗收'), detail.join(' | '));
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

// pane-33: the reads' 讀不到 · 不確定 · 略過 row rides on the reads fold head's right end, past its dotted leader,
// instead of a row of its own under it.
test('pane-33: the reads fold head carries the counts past a dotted leader, and they are drawn nowhere else', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const input = base({ survey: p.surveyNext(sv.parseSurvey(REPORT), entry.route) });
    const parts = s.paneParts(input, m.statusRows(input), { client: true });
    const head = parts.find((x) => x.id === 'fold-survey');
    assert.ok(head && 'source' in head, 'the reads head is a drawing with its own hit layer');
    assert.ok(head.source.includes('讀不到 1 · 不確定 0 · 略過 3'), 'the counts are on the head');
    assert.match(head.source, /stroke-dasharray="1 3"/, 'a dotted leader runs to them');
    assert.ok(head.alt.includes('讀不到 1 · 不確定 0 · 略過 3'), 'the alt still says them');
    assert.deepEqual(head.hits.map((h) => h.act), [{ press: 'fold', fold: 'survey' }]);
    const elsewhere = parts.filter((x) => x !== head && ('source' in x ? x.source.includes('略過 3') : x.rows.some((r) => r.segs.some((g) => g.text.includes('略過 3')))));
    assert.deepEqual(elsewhere.map((x) => x.id ?? 'rows'), [], 'not drawn again under the head');
});

// The page .fankeel/render.json shoots as `pane-todo` (the flow table's `new:pane-todo`): the Pane is drawn inside
// Claude Code and served nowhere, so this writes the TODO tab's drawings, as paneParts makes them, into a static page.
// pane-33 adds the extreme, empty and tasks-notes frames, a 412 twin in render.json, an empty-state file, and one
// frame that answers a press on a pick and Esc, so render.json's `act` walks F1 on it.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const EMPTY = { picks: [], groups: [], conclusion: '這輪沒有要做的 TODO。', cls: 'bounded', next: 'design', reads: [], counts: { notFound: 0, unknown: 0, skipped: 0 } };
const long = (n, v) => Array.from({ length: n }, (_, i) => T('row-' + (i + 1), '很長的標題'.repeat(12), '很長的理由'.repeat(16), v));
const EXTREME = { picks: long(12, 'now'), groups: [{ name: 'Needs a decision', rows: long(128, 'ask') }, { name: 'Blocked', rows: long(305, 'wait') }, { name: 'Watch', rows: long(512, 'keep') }], conclusion: '結論'.repeat(60), cls: 'architectural', next: 'design', reads: Array.from({ length: 8 }, (_, i) => ({ path: 'docs/90-agent/judgements/' + i + '.md', why: '原因'.repeat(20) })), counts: { notFound: 12, unknown: 34, skipped: 56 } };
const NOTES = Object.assign({}, entry, { notes: ['先關做完的', '盤點結果在 survey-1.md', 'pane-30 要在 Desktop 上按'] });
const CSS = 'body{margin:0;padding:16px;background:#1f1e1d;color:#e4e4e4;font:12px ui-monospace,Consolas,monospace;display:flex;gap:24px;flex-wrap:wrap}' +
    '.pane{width:100%;max-width:328px}pre{margin:0;white-space:pre;color:#8a8a8a}figure{margin:0}figcaption{color:#8a8a8a;margin-bottom:8px}div>svg{display:block;max-width:100%;height:auto}' +
    '.hit{position:relative}.hit button{position:absolute;background:transparent;border:0;padding:0;cursor:pointer}' +
    '[data-state="list"] .open,[data-state="open"] .list{display:none}' +
    '.exempt{flex-basis:100%;max-width:328px;margin:0;color:#8a8a8a;line-height:1.5}';
// pane-33 (R20): the note both pane-todo pages print above their frames, saying what render.json's `exempt` records.
const EXEMPT_NOTE = '<p class="exempt">這幾格是 328 寬的終端畫面（terminal-pane SVG，固定寬）：305 寬側捲、終端列按鈕 328x16、stress 的 overflow 三項記在 .fankeel/render.json 的 exempt，不算 finding。</p>';
// The press frame: its list answers a click on a pick's button, the document answers Escape.
const SCRIPT = '<script>(function(){var f=document.querySelector(\'[data-block="pane-todo-press"]\');' +
    'f.addEventListener("click",function(e){if(e.target.closest(\'[data-action="open-todo"]\'))f.dataset.state="open";});' +
    'document.addEventListener("keydown",function(e){if(e.key==="Escape")f.dataset.state="list";});})();</script>';

async function pageParts() {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    const pre = (x) => '<pre>' + x.rows.map((r) => esc(r.segs.map((g) => g.text).join(''))).join('\n') + '</pre>';
    // One frame's pane: the tab bar, then each part — a drawing, or the rows paneParts left as text. `buttons` lays a
    // transparent open-todo button over each pick's hit in the `survey` drawing.
    const pane = (over, buttons) => {
        const input = base(Object.assign({ survey, lang: 'zh' }, over));
        const tabs = s.tabsSvg(input.tab, 41, 'zh', undefined, s.tabCounts(input));
        const body = s.paneParts(input, m.statusRows(input), { client: true }).map((x) => {
            if (!('source' in x)) return pre(x);
            const hits = buttons && x.id === 'survey' ? (x.hits || []).filter((h) => h.act.press === 'open-todo') : [];
            if (!hits.length) return '<div>' + x.source + '</div>';
            return '<div class="hit">' + x.source + hits.map((h) => '<button type="button" data-action="open-todo" data-id="' + esc(h.act.id) + '" aria-label="' + esc(h.name) + '" style="left:' + h.x + 'px;top:' + h.y + 'px;width:' + h.w + 'px;height:' + h.h + 'px"></button>').join('') + '</div>';
        }).join('');
        return '<div class="pane">' + tabs.source + body + '</div>';
    };
    const frame = (name, over, extra = '') => '<figure data-block="' + name + '"' + extra + '><figcaption>' + name + '</figcaption>' + pane(over) + '</figure>';
    const opened = { todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', T12) }, todoCur: 'todo-12' };
    const press = '<figure data-block="pane-todo-press" data-state="list"><figcaption>pane-todo-press</figcaption>' +
        '<div class="list">' + pane({}, true) + '</div><div class="open">' + pane(opened) + '</div></figure>';
    const doc = (title, frames, note = '') => '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>' + title + '</title><style>' + CSS + '</style></head>' +
        '<body>' + note + '<main data-block="pane-todo">' + frames + '</main>' + (frames.includes('pane-todo-press') ? SCRIPT : '') + '</body></html>';
    const html = doc('Pane TODO 分頁',
        frame('pane-todo-loading', { survey: null }) +
        frame('pane-todo-list', { survey: p.surveyNext(sv.parseSurvey(THREE), entry.route) }) +
        frame('pane-todo-reads', { folded: { survey: true } }) +
        frame('pane-todo-detail', opened) +
        frame('pane-todo-empty', { survey: EMPTY }) +
        frame('pane-todo-notes', { tab: 'tasks', entry: NOTES }) +
        press +
        frame('pane-todo-extreme', { survey: EXTREME }), EXEMPT_NOTE);
    const empty = doc('Pane TODO 分頁 — 空', frame('pane-todo-empty', { survey: EMPTY }), EXEMPT_NOTE);
    // The tasks tab with no plan (render-verdict F1 Q3): the session's own steps under 本站步驟, and the unread state.
    const STEPS = [{ content: '讀 pane-status.ts 的任務分頁', status: 'completed' }, { content: '改用詞表', status: 'completed' },
        { content: '接上本站步驟', status: 'in_progress' }, { content: '補測試', status: 'pending' }, { content: '跑 pane 測試', status: 'pending' }];
    const stepped = (steps) => frame('pane-tasks-steps', { tab: 'tasks', entry: Object.assign({}, entry, { stage: 'build', notes: [] }), steps });
    const tasks = doc('Pane 任務分頁 — 本站步驟', stepped(STEPS));
    const unread = doc('Pane 任務分頁 — 讀不到步驟', stepped('unread'));
    return { html, empty, tasks, unread };
}

test('writes the pane-todo page render.json names: the list, a TODO opened from it, survey reading, and pane-33\'s frames', async () => {
    const { html, empty } = await pageParts();
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'pane-todo');
    assert.ok(page, 'render.json has a pane-todo page');
    assert.equal(page.url, 'build/pane-todo/index.html');
    // lib/shots.js cells(): a url that is not http(s) is a path against the render.json directory.
    const file = path.resolve(path.join(root, '.fankeel'), page.url);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    assert.ok(page.states && page.states.empty, 'pane-todo declares its empty state');
    fs.writeFileSync(path.resolve(path.join(root, '.fankeel'), page.states.empty), empty);
    assert.match(fs.readFileSync(file, 'utf8'), /本輪 TODO/);
    assert.match(html, /survey 讀取中…/);
    assert.ok(html.indexOf('data-block="pane-todo-loading"') < html.indexOf('data-block="pane-todo-detail"'), 'the loading frame is above the tall frames');
    const reads = html.slice(html.indexOf('data-block="pane-todo-reads"'));
    assert.ok(reads.includes('lib/todo.js — STATES 與 done 的寫法') && reads.includes('scripts/todo-check.js — 哪條檢查擋'), 'the reads fold is open, its rows listed with their reasons');
    assert.ok(html.includes('.pane{width:100%;max-width:328px}') && html.includes('max-width:100%;height:auto'), 'the pane and its drawings yield to a narrow viewport');
    for (const chip of ['要你決定 2', '在等別的 1', '先不做 1']) assert.ok(html.includes(chip), chip + ' on the page');
    assert.match(html, /‹ 回到 TODO 分頁/);
    for (const name of ['pane-todo-empty', 'pane-todo-notes', 'pane-todo-press', 'pane-todo-extreme']) assert.ok(html.includes('data-block="' + name + '"'), name + ' frame on the page');
    assert.ok(empty.includes('data-block="pane-todo"') && empty.includes('data-block="pane-todo-empty"') && empty.includes('<svg'), 'the empty-state file has the ready selector\'s svg');
    const notes = html.slice(html.indexOf('data-block="pane-todo-notes"'), html.indexOf('data-block="pane-todo-press"'));
    assert.ok(notes.includes('pane-30 要在 Desktop 上按'), 'the tasks tab shows the notes at its bottom');
    const pressed = html.slice(html.indexOf('data-block="pane-todo-press"'), html.indexOf('data-block="pane-todo-extreme"'));
    assert.match(pressed, /<button type="button" data-action="open-todo" data-id="todo-12"/, 'the first button is the first pick');
    assert.ok(pressed.includes('完成條件：12 條都關掉'), 'the open half holds the first pick\'s detail');
    assert.match(html, /e\.key==="Escape"/);
});

test('writes the pane-tasks-steps page render.json names: the tasks tab with no plan shows 本站步驟, and its unread state', async () => {
    const { tasks, unread } = await pageParts();
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'pane-tasks-steps');
    assert.ok(page, 'render.json has a pane-tasks-steps page');
    assert.equal(page.url, 'build/pane-tasks/index.html');
    assert.deepEqual(page.states, { error: 'build/pane-tasks/unread.html' });
    assert.equal(page.ready, '[data-block="pane-todo"] svg');
    fs.mkdirSync(path.join(root, '.fankeel', 'build', 'pane-tasks'), { recursive: true });
    fs.writeFileSync(path.resolve(path.join(root, '.fankeel'), page.url), tasks);
    fs.writeFileSync(path.resolve(path.join(root, '.fankeel'), page.states.error), unread);
    assert.ok(tasks.includes('data-block="pane-tasks-steps"') && tasks.includes('<svg'), 'the steps page draws');
    assert.ok(tasks.includes('本站步驟 做完 2/5 步'), 'the head counts done of all');
    assert.ok(tasks.includes('接上本站步驟'), 'the doing step is listed');
    assert.ok(unread.includes('這個 session 讀不到步驟清單') && !unread.includes('本站步驟 做完'), 'the unread state says so and has no block');
});

test('pane-33: render.json shoots pane-todo at 412, its empty state, and one press on the first pick then Esc', async () => {
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'pane-todo');
    const twin = conf.pages.find((x) => x.name === 'pane-todo-412');
    assert.ok(twin, 'a 412 twin');
    assert.deepEqual([twin.url, twin.viewport, twin.ready], [page.url, '412,900', page.ready]);
    assert.deepEqual(twin.src, page.src);
    assert.deepEqual(page.states, { empty: 'build/pane-todo/empty.html' });
    const { parseSteps } = require('../lib/act.js');
    const steps = parseSteps(JSON.stringify(page.act));
    assert.deepEqual(steps.map((x) => x.kind), ['click', 'expect', 'shot', 'key', 'expect', 'wait']);
    assert.equal(steps[0].sel, '[data-block="pane-todo-press"] button[data-action="open-todo"]');
    assert.equal(steps[1].sel, '[data-block="pane-todo-press"][data-state="open"]');
    assert.equal(steps[3].key, 'Escape');
    assert.equal(steps[4].sel, '[data-block="pane-todo-press"][data-state="list"]');
    const { parseTargets, cells } = require('../lib/shots.js');
    const got = cells(parseTargets(JSON.stringify(conf)), path.join(root, '.fankeel')).map((c) => c.page);
    for (const name of ['pane-todo', 'pane-todo__empty', 'pane-todo-412']) assert.ok(got.includes(name), name + ' is a cell');
});

// pane-33, the user's pick 記成豁免 (handoff-sweep design R20): the 328-wide terminal-pane SVG is a terminal screen of a
// fixed width, so reflow at 305, the 328x16 terminal-row button and the stress overflow are recorded as exempt on both
// pages, and the page itself says so above its frames.
const EXEMPT_FINDINGS = ['reflow page: scrolls sideways at width 305', 'tap-target button 328x16', 'overflow pane-todo x'];
test('pane-33: pane-todo and pane-todo-412 carry the terminal-pane exemption, and the page says so', async () => {
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    for (const name of ['pane-todo', 'pane-todo-412']) {
        const p = conf.pages.find((x) => x.name === name);
        assert.ok(p.exempt && typeof p.exempt.why === 'string', name + ' has an exempt with a why');
        assert.match(p.exempt.why, /328/);
        assert.match(p.exempt.why, /終端畫面/);
        for (const f of EXEMPT_FINDINGS) assert.ok(p.exempt.findings.includes(f), name + ' exempts ' + f);
    }
    assert.ok(conf.pages.find((x) => x.name === 'pane-todo-412').exempt.findings.includes('overflow page'), 'the 412 twin also exempts its stress page overflow');
    assert.equal(conf.pages.find((x) => x.name === 'pane-tasks-steps').exempt, undefined, 'the steps page is not exempt');
    const { html, empty, tasks } = await pageParts();
    for (const doc of [html, empty]) assert.match(doc, /<p class="exempt">[^<]*328 寬的終端畫面/);
    assert.ok(!tasks.includes('class="exempt"'), 'the steps page carries no note');
});

// ---- the runtime path: pane.ts pressed / surveyOf / todoFileOf / tick, driven through the real handlers ----
const RID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const TDIR = ROOT + '/.fankeel/build/task-20261125T080438';
const live = { task: 'demo', stage: 'design', class: 'bounded', active: true, route: ['survey', 'design', 'build'], started: '2026-11-25T08:04:38.000Z', claims: [] };
const DOCS = JSON.stringify({ buckets: [{ role: 'todo', path: 'docs/todo' }] });
const DESK = { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } };
const kids = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(kids)];

async function rig(files, { throwOn = () => false } = {}) {
    const store = Object.assign({ [ROOT + '/.fankeel/sessions/' + RID + '.json']: JSON.stringify(live), [ROOT + '/.fankeel/docs.json']: DOCS, [ROOT + '/docs/todo/todo-12.md']: T12 }, files);
    const mtimes = {};
    const logs = [];
    const ticks = [];
    const st = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: mtimes[p] || 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: { id: async () => RID, root: async () => ROOT, usage: async () => ({ startedAt: 0, context: { tokens: 1, window: 1000000, percent: 1 }, rateLimits: [] }), surfaces: async () => ['desktop'], surface: async () => 'desktop', model: async () => null },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => { if (throwOn(p)) throw new Error('EBUSY ' + p); return store[p]; },
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT'); return st(p); },
            list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/')).map((p) => Object.assign({ name: p.slice(dir.length + 1) }, st(p))),
        },
        clock: { now: async () => NOW, every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; } },
        command: { register: async () => ({}) },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [{ id: 'fankeel', isPlaced: true }], toast() {}, invalidate() {}, log: (m) => { logs.push(String(m)); }, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    const { register } = await hook('pane.ts');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const send = (id, data) => hooks['ui.message']($, { element: 'hit-' + id, data: Object.assign({ id }, data) }, async () => 'next');
    const tree = async () => hooks['ui.render']($, DESK);
    const layer = async (id) => kids(await tree()).filter((n) => n.tag === 'Client').map((n) => n.props.props).find((l) => l.id === id);
    const drawn = async () => kids(await tree()).filter((n) => n.tag === 'Svg').map((n) => n.props.alt + ' ' + n.props.source).join('\n');
    const todoTab = (await layer('tabs')).targets.findIndex((t) => t.name.includes('TODO'));
    await send('tabs', { at: todoTab });
    const open = async (id) => send('survey', { at: (await layer('survey')).targets.findIndex((t) => t.name.includes(id)) });
    return { hooks, store, mtimes, logs, ticks, send, layer, drawn, open };
}
const withSurvey = { [TDIR + '/survey-1.md']: REPORT };

test('pane.ts pressed: a press on a pick opens that TODO whole, and the back row closes it', async () => {
    const r = await rig(withSurvey);
    assert.ok((await r.drawn()).includes('合併 docs-23 與 ask-5'), 'the list is drawn');
    await r.open('todo-12');
    const open = await r.drawn();
    assert.ok(open.includes('完成條件：12 條都關掉') && !open.includes('關掉 ask-5'), 'the TODO is shown whole, in place of the list');
    const back = (await r.layer('survey')).targets.findIndex((t) => t.name.includes('回到 TODO 分頁'));
    assert.equal(back, 0, 'the back row is the first target');
    await r.send('survey', { at: back });
    const list = await r.drawn();
    assert.ok(list.includes('關掉 ask-5') && !list.includes('完成條件：12 條都關掉'), 'back returns to the list');
});

test('pane.ts pressed: the back row carries Esc, and that key press closes the open TODO', async () => {
    const r = await rig(withSurvey);
    await r.open('todo-12');
    const esc = (await r.layer('survey')).targets.findIndex((t) => t.key === 'Escape');
    assert.ok(esc >= 0, 'a target takes Escape');
    await r.send('survey', { at: esc });
    assert.ok((await r.drawn()).includes('關掉 ask-5'), 'the list is back');
});

test('pane.ts pressed: a press on a group row lists its rows, and a second press closes it', async () => {
    const r = await rig(withSurvey);
    const at = (await r.layer('survey')).targets.findIndex((t) => t.name.includes('要你決定'));
    assert.ok(at >= 0, 'the group row is a target');
    await r.send('survey', { at });
    assert.ok((await r.drawn()).includes('pane-30'), 'the group lists its row');
    await r.send('survey', { at });
    assert.ok(!(await r.drawn()).includes('pane-30'), 'the second press closes it');
});

test('surveyOf: the newest survey-<n>.md draws, route: unchanged takes the station after survey, an edit shows on the next tick', async () => {
    const r = await rig({ [TDIR + '/survey-1.md']: REPORT.replace('合併 docs-23 與 ask-5', '舊的一輪'), [TDIR + '/survey-2.md']: REPORT });
    const first = await r.drawn();
    assert.ok(first.includes('合併 docs-23 與 ask-5') && !first.includes('舊的一輪'), 'survey-2 over survey-1');
    assert.ok(first.includes('bounded → design'), 'the station after survey on the entry\'s route');
    r.store[TDIR + '/survey-2.md'] = REPORT.replace('合併 docs-23 與 ask-5', '改過的標題');
    r.mtimes[TDIR + '/survey-2.md'] = 5;
    await r.ticks[0]();
    assert.ok((await r.drawn()).includes('改過的標題'), 'a moved stamp is parsed again');
});

test('surveyOf: while survey runs with no gate out, the last round\'s report is not drawn', async () => {
    const r = await rig(withSurvey);
    r.store[ROOT + '/.fankeel/sessions/' + RID + '.json'] = JSON.stringify(Object.assign({}, live, { stage: 'survey' }));
    await r.ticks[0]();
    const text = await r.drawn();
    assert.ok(text.includes('survey 讀取中…') && !text.includes('合併 docs-23 與 ask-5'), 'loading, not the old picks');
});

test('todoFileOf: a TODO file that is not there logs nothing', async () => {
    const r = await rig(withSurvey);
    delete r.store[ROOT + '/docs/todo/todo-12.md'];
    await r.open('todo-12');
    await r.ticks[0]();
    assert.deepEqual(r.logs.filter((l) => /TODO file|docs\.json/.test(l)), []);
});

test('todoFileOf: a TODO file that stays unreadable is logged once across ticks, not each tick', async () => {
    let broken = false;
    const r = await rig(withSurvey, { throwOn: (p) => broken && p.endsWith('/todo-12.md') });
    broken = true;
    await r.open('todo-12');
    for (let i = 0; i < 4; i++) await r.ticks[0]();
    assert.equal(r.logs.filter((l) => l.includes('TODO file todo-12 unreadable')).length, 1, r.logs.join('\n'));
});

test('todoFileOf: a read failure that comes back after the file was absent is logged again', async () => {
    let broken = true;
    const r = await rig(withSurvey, { throwOn: (p) => broken && p.endsWith('/todo-12.md') });
    const file = ROOT + '/docs/todo/todo-12.md';
    await r.open('todo-12');
    await r.ticks[0]();
    const kept = r.store[file];
    delete r.store[file];
    await r.ticks[0]();
    r.store[file] = kept;
    await r.ticks[0]();
    assert.equal(r.logs.filter((l) => l.includes('TODO file todo-12 unreadable')).length, 2, r.logs.join('\n'));
});

test('todoFileOf: an unreadable docs.json is logged once, naming the TODO that could not be read', async () => {
    const r = await rig(withSurvey);
    r.store[ROOT + '/.fankeel/docs.json'] = '{ not json';
    r.mtimes[ROOT + '/.fankeel/docs.json'] = 9;
    await r.open('todo-12');
    for (let i = 0; i < 3; i++) await r.ticks[0]();
    assert.equal(r.logs.filter((l) => l.includes('docs.json unreadable, TODO file todo-12')).length, 1, r.logs.join('\n'));
});

test('tick: an open TODO is closed when the task moves to another project', async () => {
    const r = await rig(withSurvey);
    await r.open('todo-12');
    assert.ok((await r.drawn()).includes('完成條件：12 條都關掉'));
    r.store[ROOT + '/.fankeel/projects.json'] = JSON.stringify({ projects: [{ name: 'other', path: 'other' }] });
    r.store[ROOT + '/.fankeel/sessions/' + RID + '.json'] = JSON.stringify(Object.assign({}, live, { project: 'other' }));
    await r.ticks[0]();
    r.store[ROOT + '/.fankeel/sessions/' + RID + '.json'] = JSON.stringify(live);
    await r.ticks[0]();
    const back = await r.drawn();
    assert.ok(back.includes('關掉 ask-5') && !back.includes('完成條件：12 條都關掉'), 'coming back shows the list, not the TODO opened before');
});

test('tick: an open TODO\'s file is read again each tick, so an edit to it shows', async () => {
    const r = await rig(withSurvey);
    await r.open('todo-12');
    r.store[ROOT + '/docs/todo/todo-12.md'] = T12.replace('12 條都關掉', '改成這句');
    r.mtimes[ROOT + '/docs/todo/todo-12.md'] = 7;
    await r.ticks[0]();
    assert.ok((await r.drawn()).includes('完成條件：改成這句'));
});

test('pane.ts pressed: a TODO file in three sections opens with its ## 驗收 item drawn', async () => {
    const r = await rig(Object.assign({}, withSurvey, { [ROOT + '/docs/todo/todo-12.md']: T12_NEW }));
    await r.open('todo-12');
    const open = await r.drawn();
    assert.ok(open.includes('驗收：run: node scripts/a.js'), 'the 驗收 item is drawn where 完成條件 was');
    assert.ok(!open.includes('## 驗收'), 'the 驗收 heading is not drawn as a body line');
});

test('a survey with three groups lists 要你決定, 在等別的 and 先不做 each with its count', async () => {
    const m = await hook('pane-status.ts');
    const sv = await hook('pane-survey.ts');
    const survey = (await hook('pane.ts')).surveyNext(sv.parseSurvey(THREE), entry.route);
    const list = words(m.statusRows(base({ survey })), 'survey');
    assert.ok(list.includes('▸ 要你決定 2') && list.some((t) => /^▸ 在等別的 1/.test(t)) && list.some((t) => /^▸ 先不做 1/.test(t)), list.join(' | '));
});
