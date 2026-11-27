'use strict';
// covers: pane#pane-ask
// station-v3 §7 (.fankeel/build/2026-11-27-station-redesign/mockup-F6.html): the overview's first row is the gate
// countdown, the terminal wait keyed on gateAt, or 不需要你; the rows under it fit 41×32.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-27T04:40:13.000Z');
const M = 60000;
const CJK = /[㐀-鿿　-〿＀-￯]/;
const entry = {
    task: 'Station 前端重新設計：先談使用定義、使用者場景、每個功能做什麼，分清 overview 與點進去看的 detail',
    stage: 'design', active: true,
    route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'],
    clock: { survey: [NOW - 173 * M, NOW - 161 * M], design: [NOW - 161 * M, null] },
    updated: new Date(NOW - M).toISOString(),
};
const Q = { question: '額度長條和近 30 天花費圖照這樣，接著畫回顧・花費和 Pane 嗎？', header: 'design', options: [{ label: '照這樣，畫其餘 (Recommended)' }, { label: '改圖' }, { label: '暫停' }] };
// gate.station 300 s, asked 47 s ago: 253 s left (the mockup's first frame).
const PENDING = { questions: [Q], at: NOW - 47000, until: NOW + 253000 };
const base = { id: '20e8a5f8-8952-46ed-9fc3-d05ac8782b31', entry, others: [], plan: null, cols: 41, room: 400, now: NOW, tab: 'overview', lang: 'zh' };
const texts = (rows, block) => rows.filter((r) => r.block === block && r.segs.length).map((r) => r.segs.slice(1).map((s) => s.text).join(''));

test('askState: a pending file not yet past its until is the countdown, with its question, stage, option count and recommendation', async () => {
    const { askState } = await load('pane-status');
    const st = askState({ now: NOW, gateAt: PENDING.at, pending: PENDING, entry });
    assert.deepEqual(st, { kind: 'count', secs: 253, whole: 300, question: Q.question, meta: 'design 站 · 3 個選項 · 建議：照這樣，畫其餘' });
});

test('askState: no pending file and the entry\'s gateAt is the terminal wait in whole minutes; the question is not known there', async () => {
    const { askState } = await load('pane-status');
    assert.deepEqual(askState({ now: NOW, gateAt: NOW - 16 * M - 59000, pending: null, entry }), { kind: 'terminal', mins: 16, question: null, meta: null });
    // A countdown run out is the terminal wait too: hooks/gate.js asks in the terminal after it.
    const over = Object.assign({}, PENDING, { until: NOW - 1 });
    assert.equal(askState({ now: NOW, gateAt: NOW - 6 * M, pending: over, entry }).kind, 'terminal');
});

test('askState: gateClose deletes gateAt (lib/registry.js:802), so the row goes back to clear', async () => {
    const { askState } = await load('pane-status');
    const open = Object.assign({}, entry, { gateAt: NOW - 3 * M });
    assert.equal(askState({ now: NOW, gateAt: open.gateAt, pending: null, entry: open }).kind, 'terminal');
    const closed = Object.assign({}, open);
    delete closed.gateAt;
    assert.deepEqual(askState({ now: NOW, gateAt: closed.gateAt, pending: null, entry: closed }), { kind: 'clear' });
    assert.deepEqual(askState({ now: NOW, gateAt: Number.NaN, pending: null, entry: closed }), { kind: 'clear' });
});

test('statusRows: with pending given the overview gate block is the head, the question on two rows at most, the meta and where to answer', async () => {
    const { statusRows } = await load('pane-status');
    const count = texts(statusRows(Object.assign({}, base, { gateAt: PENDING.at, pending: PENDING })), 'gate');
    assert.equal(count[0], 'gate 在等 · 還 253 秒');
    assert.ok(count.length >= 4 && count.length <= 5, count.join(' | '));
    assert.ok(count.slice(1, -2).join('').startsWith('額度長條'), count.join(' | '));
    // The whole meta is 43 columns, over the 40 inner: the row is cut and the whole rides in `title`.
    assert.ok(count[count.length - 2].startsWith('design 站 · 3 個選項 · 建議：照這樣'), count.join(' | '));
    const metaRow = statusRows(Object.assign({}, base, { gateAt: PENDING.at, pending: PENDING })).filter((r) => r.block === 'gate').slice(-2)[0];
    assert.equal(metaRow.segs[1].title, 'design 站 · 3 個選項 · 建議：照這樣，畫其餘');
    assert.equal(count[count.length - 1], '在監控站回答；倒數完改在 terminal 問');
    const wait = texts(statusRows(Object.assign({}, base, { gateAt: NOW - 16 * M, pending: null })), 'gate');
    assert.deepEqual(wait, ['等你回答 · 已等 16 分', '在 terminal 回答；這台沒開監控站倒數']);
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { pending: null })), 'gate'), []);
});

test('statusRows: without pending the overview keeps F12\'s gate row, and the terminal keeps it whatever pending says', async () => {
    const { statusRows } = await load('pane-status');
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { gateAt: NOW - 240000 })), 'gate'), ['gate 在等 · 已等 240 秒']);
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { tab: undefined, gateAt: NOW - 240000, pending: PENDING })), 'gate'), ['gate 在等 · 已等 240 秒']);
});

test('statusRows: with pending given and nothing running, the summary row says so instead of being left out', async () => {
    const { statusRows, askSay } = await load('pane-status');
    assert.deepEqual(texts(statusRows(Object.assign({}, base, { pending: null })), 'summary'), [askSay('zh', 'nowNone')]);
    assert.deepEqual(texts(statusRows(base), 'summary'), []);
});

test('askSay: every word in both languages with the same {vars}, the English with no CJK; en askRows has no Chinese', async () => {
    const { askSay, askRows, ASK_KEYS } = await load('pane-status');
    const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
    for (const k of ASK_KEYS) {
        assert.doesNotMatch(askSay('en', k), CJK, k);
        assert.deepEqual(vars(askSay('en', k)), vars(askSay('zh', k)), k);
    }
    const rows = askRows({ kind: 'terminal', mins: 3, question: null, meta: null }, 40, 'en');
    assert.doesNotMatch(rows.map((r) => r.segs.map((s) => s.text).join('')).join('\n'), CJK);
});

test('hooks/pane.ts passes the pending file it read into the draw\'s StatusInput', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'pane.ts'), 'utf8');
    assert.match(src, /todoCur: state\.todo\.cur,\s*pending: seen\.pending,/);
});

// The mockup's three frames as paneParts input: the agents and shell of session 20e8a5f8, its spend and TODO.
const words = (source) => [...source.matchAll(/<text [^>]*>(?:<title>[^<]*<\/title>)?([^<]*)<\/text>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
const node = (i, end, usd) => ({ id: 'a' + i, title: i < 3 ? ['mockup F6 Pane', 'mockup F5 review overview', 'mockup F4 review spend'][i] : 'agent ' + i, type: 'fankeel-mockup', model: 'opus 5.5', effort: 'medium', at: NOW - 30 * M, end, tokens: null, kids: [], stalled: false, spend: { peak: 1000, usd, written: 0 } });
const RUNNING = [node(0, null, 0.49), node(1, null, 0.31), node(2, null, 0.65)];
const DONE = Array.from({ length: 39 }, (_, i) => node(3 + i, NOW - M, 0.1));
const SHELL = { id: 'b1', command: 'node scripts/serve.js', description: 'Serve project root on a free port', at: NOW - 138 * M, end: null, code: null };
const cat = (usd, share) => ({ usd, share, reports: 1 });
const SPEND = { main: cat(10.87, 29), foreground: null, background: cat(26.70, 71), workflow: null, total: 37.57 };
const TODOS = [['ready', 16], ['decision', 6], ['blocked', 12], ['watch', 44]].flatMap(([state, n]) => Array.from({ length: n }, (_, i) => ({ id: `${state}-${i}`, title: state + i, state })));
const frame = (over) => Object.assign({}, base, { room: 400, station: 'http://127.0.0.1:28888/', remote: true, version: '0.263.0', desktop: true, main: { model: 'opus 5.5', effort: 'high', spend: { usd: 10.87 } }, shells: [SHELL], todos: TODOS, pkey: 'F:/ymlab/fankeel', limits: { ctx: 19, five: null, seven: 10 } }, over);
const FRAMES = {
    count: frame({ gateAt: PENDING.at, pending: PENDING, agents: DONE }),
    terminal: frame({ gateAt: NOW - 16 * M, pending: null, agents: DONE }),
    clear: frame({ pending: null, agents: [...RUNNING, ...DONE] }),
};
const draw = async (input, more = {}) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    return paneParts(input, statusRows(input), Object.assign({ client: true, spend: SPEND, gate: input.pending && input.pending.until > NOW ? input.pending : null }, more));
};
const heightOf = (p) => ('rows' in p ? p.rows.length * 16 : Number(/height="([\d.]+)"/.exec(p.source)[1]));

test('askSvg: the terminal wait reads 等你回答 and 已等 16 分 with a full ring; clear reads the word it is given', async () => {
    const { askSvg } = await load('pane-svg');
    const wait = askSvg({ gate: { label: '等你回答', secs: -1, waited: '已等 16 分' }, remote: 'on' }, 328);
    assert.deepEqual(words(wait), ['等你回答', '已等 16 分', '遠端', '已連']);
    assert.match(wait, /stroke-dasharray="40\.8 40\.8"/);
    assert.deepEqual(words(askSvg({ gate: null, remote: 'on', clear: '不需要你' }, 328)).slice(0, 1), ['不需要你']);
    // Without `clear` the word is F10's, as before.
    assert.deepEqual(words(askSvg({ gate: null, remote: 'on' }, 328)).slice(0, 1), ['沒有要你處理的']);
});

test('paneParts v3: row one is the countdown, then the question block opening the gate page', async () => {
    const ps = await draw(FRAMES.count);
    assert.equal(ps[0].id, 'remote');
    assert.deepEqual(words(ps[0].source).slice(0, 2), ['gate 在等', '還 253 秒']);
    const q = ps.find((p) => p.id === 'jump-gate');
    assert.ok(q, ps.map((p) => p.id).join(','));
    assert.ok(words(q.source).some((w) => w.startsWith('額度長條')));
    assert.ok(words(q.source).includes('在監控站回答；倒數完改在 terminal 問'));
    assert.deepEqual(q.hits[0].act, { press: 'station', to: '#/s/20e8a5f8-8952-46ed-9fc3-d05ac8782b31/gate' });
});

test('paneParts v3: the terminal wait is 等你回答 · 已等 16 分 and clears when gateAt goes; clear says 不需要你 and why', async () => {
    const wait = await draw(FRAMES.terminal);
    assert.deepEqual(words(wait[0].source).slice(0, 2), ['等你回答', '已等 16 分']);
    assert.deepEqual(wait[0].hits[1].act, { press: 'station', to: '#/s/20e8a5f8-8952-46ed-9fc3-d05ac8782b31/gate' });
    const gone = await draw(Object.assign({}, FRAMES.terminal, { gateAt: undefined }));
    assert.equal(words(gone[0].source)[0], '不需要你');
    assert.equal(gone[0].hits.length, 1);
    const clear = await draw(FRAMES.clear);
    assert.equal(words(clear[0].source)[0], '不需要你');
    assert.ok(words(clear[1].source).includes('沒有關卡在等，也沒有撞檔、卡住或離開中'));
    assert.ok(!clear.some((p) => p.id === 'jump-gate'));
});

test('paneParts v3: 現在在做, the spend rows and the TODO counts replace the cards and both donuts', async () => {
    const ps = await draw(FRAMES.clear);
    const now = ps.find((p) => p.id === 'jump-now');
    assert.ok(now, ps.map((p) => p.id).join(','));
    assert.ok(words(now.source).includes('現在在做'));
    assert.ok(words(now.source).includes('3 在跑 · 39 完成'));
    assert.ok(words(now.source).includes('mockup F6 Pane'));
    assert.ok(words(now.source).includes('Shell · 138 分'));
    const idle = (await draw(FRAMES.terminal)).find((p) => p.id === 'jump-now');
    assert.ok(words(idle.source).includes('等你，沒有代理在跑'));
    const spend = ps.find((p) => p.id === 'jump-spend');
    assert.ok(words(spend.source).includes('$37.57'));
    assert.ok(words(spend.source).includes('主對話 $10.87 · 代理 $26.70'));
    assert.ok(words(spend.source).includes('ctx 19%'));
    assert.ok(words(spend.source).includes('7d 10%'));
    const todo = ps.find((p) => p.id === 'jump-todo');
    assert.deepEqual(words(todo.source), ['TODO', '78', '可做', '16', '待決定', '6', '卡住', '12', '觀察', '44']);
    assert.ok(!ps.some((p) => p.source && p.source.includes('dn-sweep')), 'no donut on the v3 overview');
    assert.ok(!ps.some((p) => p.id === 'cards'));
    assert.ok(!ps.some((p) => p.source && /<text [^>]*>5h</.test(p.source)));
});

test('paneParts v3: each of the three frames fits 41×32 (328×512) under the tab bar with no scroll', async () => {
    const { tabsSvg, tabCounts } = await load('pane-svg');
    for (const [name, input] of Object.entries(FRAMES)) {
        const ps = await draw(input);
        const tabs = tabsSvg('overview', 41, 'zh', undefined, tabCounts(input)).rows * 16;
        const sum = ps.reduce((n, p) => n + heightOf(p), 0);
        assert.ok(tabs + sum <= 512, `${name}: tabs ${tabs} + parts ${sum} > 512 — ${ps.map((p) => `${p.id ?? 'rows'}:${heightOf(p)}`).join(' ')}`);
        for (const p of ps) if (p.source) assert.ok(p.source.length < 131072, `${name}: ${p.id} over SVG_MAX`);
    }
});

test('paneParts v3: a drawn 16px rule, not a blank row, sits between the gate block and the task title', async () => {
    for (const name of ['count', 'terminal', 'clear']) {
        const ps = await draw(FRAMES[name]);
        const at = ps.findIndex((p) => p.id === 'jump-task');
        assert.ok(at > 0, name);
        const gap = ps[at - 1];
        assert.equal(gap.id, 'rule-task', `${name}: ${ps.map((p) => p.id ?? 'rows').join(',')}`);
        assert.equal(heightOf(gap), 16, name);
        assert.match(gap.source, /<line [^>]*stroke-width="1"/, name);
        // What is above the rule is the gate block (or 不需要你's why row), never the title itself.
        assert.notEqual(ps[at - 2].id, 'jump-task', name);
    }
    // The 不需要你 count row is LIT like the agent rows, not the grey of a meta line.
    const now = (await draw(FRAMES.clear)).find((p) => p.id === 'jump-now');
    assert.match(now.source, /<text [^>]*fill="#e4e4e4"[^>]*>3 在跑 · 39 完成</);
});

test('paneParts without pending keeps F12\'s overview: the donuts and the cards are drawn as before', async () => {
    const input = Object.assign({}, FRAMES.clear);
    delete input.pending;
    const ps = await draw(Object.assign(input, { room: 400 }));
    assert.ok(ps.some((p) => p.source && p.source.includes('dn-sweep')));
    assert.ok(!ps.some((p) => p.id === 'jump-now'));
});

test('paneParts v3: the parts run 現在在做, then the spend, then the TODO counts (mockup-review-F6.md:31)', async () => {
    const ids = (ps) => ps.map((p) => p.id).filter((id) => ['jump-now', 'jump-spend', 'jump-todo'].includes(id));
    assert.deepEqual(ids(await draw(FRAMES.clear)), ['jump-now', 'jump-spend', 'jump-todo']);
    // No priced spend yet: the spend part is drawn from the limits block alone, and keeps its place under 現在在做.
    const bare = Object.assign({}, FRAMES.clear, { main: { model: 'opus 5.5', effort: 'high' }, agents: RUNNING.map((a) => Object.assign({}, a, { spend: null })) });
    assert.deepEqual(ids(await draw(bare, { spend: null })), ['jump-now', 'jump-spend', 'jump-todo']);
});

// The pages .fankeel/render.json shoots as `pane-overview` (count, plus its empty state), `pane-overview-terminal` and
// `pane-overview-clear`: the Pane is drawn inside Claude Code and served nowhere, so this writes each frame's overview
// at 328 wide, as paneParts makes it, into a static page (the way tests/pane-todo-press.test.js writes pane-todo).
const OVERVIEW_EMPTY = frame({ pending: null, agents: [], shells: [], todos: [], limits: null, main: undefined });
async function overviewPage(input, title, more) {
    const { tabsSvg, tabCounts } = await load('pane-svg');
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tabs = tabsSvg('overview', 41, 'zh', undefined, tabCounts(input));
    const body = (await draw(input, more)).map((x) => ('source' in x ? '<div>' + x.source + '</div>' : '<pre>' + x.rows.map((r) => esc(r.segs.map((g) => g.text).join('') || ' ')).join('\n') + '</pre>')).join('');
    return '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>' + title + '</title><style>' +
        'body{margin:0;background:#1f1e1d;color:#e4e4e4;font:12px ui-monospace,Consolas,monospace}.pane{width:328px}pre{margin:0;white-space:pre;color:#8a8a8a;line-height:16px}div>svg{display:block}' +
        '</style></head><body><main data-block="pane-overview"><div class="pane">' + tabs.source + body + '</div></main></body></html>';
}

test('writes the pane-overview pages render.json names: the 41×32 overview at 328×512 for count, terminal wait, clear and empty', async () => {
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const files = { 'pane-overview': 'index.html', 'pane-overview-terminal': 'terminal.html', 'pane-overview-clear': 'clear.html' };
    const inputs = { 'pane-overview': FRAMES.count, 'pane-overview-terminal': FRAMES.terminal, 'pane-overview-clear': FRAMES.clear };
    const marks = { 'pane-overview': '還 253 秒', 'pane-overview-terminal': '已等 16 分', 'pane-overview-clear': '不需要你' };
    fs.mkdirSync(path.join(root, '.fankeel', 'build', 'pane-overview'), { recursive: true });
    for (const [name, file] of Object.entries(files)) {
        const page = conf.pages.find((x) => x.name === name);
        assert.ok(page, 'render.json has ' + name);
        assert.equal(page.url, 'build/pane-overview/' + file);
        assert.equal(page.viewport, '328,512');
        assert.equal(page.ready, '[data-block="pane-overview"] svg');
        const html = await overviewPage(inputs[name], name);
        fs.writeFileSync(path.resolve(path.join(root, '.fankeel'), page.url), html);
        assert.ok(html.includes('<svg') && html.includes('data-block="pane-overview"'), name + ' draws the overview');
        assert.ok(html.includes(marks[name]), name + ' shows ' + marks[name]);
    }
    const first = conf.pages.find((x) => x.name === 'pane-overview');
    assert.deepEqual(first.states, { empty: 'build/pane-overview/empty.html' });
    const empty = await overviewPage(OVERVIEW_EMPTY, 'pane-overview empty', { spend: null });
    fs.writeFileSync(path.resolve(path.join(root, '.fankeel'), first.states.empty), empty);
    assert.ok(empty.includes('<svg') && empty.includes('不需要你'), 'the empty state draws a clear overview');
});
