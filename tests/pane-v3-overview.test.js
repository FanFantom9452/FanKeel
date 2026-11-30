'use strict';
// covers: pane#pane-ask
// station-v3 §7 kept for the gate block (countdown, terminal wait keyed on gateAt, or 不需要你); pane-37
// (.fankeel/build/2026-11-28-pane-merged/mockup.html): under it the previous overview's graphics, all in 41×32.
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
// design.md Pane 總覽資料, extreme column: four questions of 80 characters, 999 agents, 999 TODO, $9,999.99.
const LONG_Q = (i) => ({ question: ('第' + i + '題' + '很長的題目'.repeat(16)).slice(0, 80), header: 'design', options: [{ label: '照這樣，畫其餘 (Recommended)' }, { label: '改圖' }, { label: '暫停' }] });
const MANY = Array.from({ length: 999 }, (_, i) => node(100 + i, i < 3 ? null : NOW - M, 0.1));
const TODOS_999 = [['ready', 210], ['decision', 87], ['blocked', 102], ['watch', 600]].flatMap(([state, n]) => Array.from({ length: n }, (_, i) => ({ id: `${state}-${i}`, title: state + i, state })));
const SPEND_MAX = { main: cat(2899.99, 29), foreground: null, background: cat(7100, 71), workflow: null, total: 9999.99 };
// The user's 11-28 limits: ctx 640k of a 1M window compacting at 780k, 5h 62% resetting in 110 min, 7d 48% resetting in
// three days (4 of 7 days gone, so 9 points under pace). paneParts reads them from more.context and more.limits.
const CTX = { tokens: 640000, at: 780000, window: 1000000 };
const LIMS = [{ kind: 'five_hour', percentUsed: 62, resetsAt: new Date(NOW + 110 * M).toISOString() }, { kind: 'seven_day', percentUsed: 48, resetsAt: new Date(NOW + 3 * 1440 * M).toISOString() }];
const EXTREME = frame({ gateAt: PENDING.at, pending: { questions: [1, 2, 3, 4].map(LONG_Q), at: PENDING.at, until: PENDING.until }, agents: MANY, todos: TODOS_999 });
const draw = async (input, more = {}) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    return paneParts(input, statusRows(input), Object.assign({ client: true, spend: SPEND, context: CTX, limits: LIMS, gate: input.pending && input.pending.until > NOW ? input.pending : null }, more));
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

test('paneParts v3 (pane-37): under the gate block the ctx/5h/7d row, the two cards and the TODO and spend rings', async () => {
    const ps = await draw(FRAMES.clear);
    const ids = ps.map((p) => p.id ?? 'rows');
    assert.ok(!ids.includes('jump-now') && !ids.includes('jump-todo') && !ids.includes('jump-spend'), ids.join(','));
    const meters = ps.find((p) => p.id === 'jump-limits');
    assert.ok(meters, ids.join(','));
    // The old limitsSvg, unchanged: one 22px row a meter (80px, three rows), ctx against the window with the grey
    // compact-point line, 5h and 7d with their even-pace ticks, 7d's signed deviation.
    assert.deepEqual(words(meters.source).filter((w) => ['ctx', '5h', '7d'].includes(w)), ['ctx', '5h', '7d']);
    for (const w of ['640k', '/1M', '62%', '48%', '-9%']) assert.ok(words(meters.source).includes(w), `${w}: ${words(meters.source).join(' | ')}`);
    assert.equal((meters.source.match(/width="2" height="18" rx="1"/g) || []).length, 1, 'the compact line inside the window');
    assert.equal((meters.source.match(/width="1.5" height="16"/g) || []).length, 2, 'the 5h and 7d pace ticks');
    assert.equal(heightOf(meters), 80);
    assert.deepEqual(meters.hits[0].act, { press: 'tab', tab: 'spend' });
    // 5h unread: a dashed well and a grey —, never left out; the alt says it too.
    const unread = (await draw(FRAMES.clear, { limits: LIMS.slice(1) })).find((p) => p.id === 'jump-limits');
    assert.ok(words(unread.source).includes('5h') && words(unread.source).includes('—'), words(unread.source).join(' | '));
    assert.match(unread.source, /stroke-dasharray="2 2"/);
    assert.match(unread.alt, /5h\s+—/);
    const cards = ps.find((p) => p.id === 'cards');
    assert.ok(cards, ids.join(','));
    assert.deepEqual(cards.hits.map((h) => h.act.tab), ['agents', 'shell']);
    assert.equal(heightOf(cards), 64);
    assert.match(cards.source, /font-size="16" font-weight="700" text-anchor="end">42</);
    assert.match(cards.alt, /代理 42 · 39 完成/);
    assert.match(cards.alt, /背景終端 1 · 1 在跑/);
    const rings = ps.find((p) => p.id === 'donuts');
    assert.ok(rings, ids.join(','));
    assert.equal((rings.source.match(/class="dn-arc"/g) || []).length, 6, 'four TODO arcs and two spend arcs');
    assert.ok(rings.source.includes('dn-sweep'));
    assert.ok(words(rings.source).includes('78'));
    assert.ok(words(rings.source).includes('$37.57'));
    assert.ok(words(rings.source).includes('已知'));
    assert.deepEqual(rings.hits.map((h) => h.act), [{ press: 'tab', tab: 'todo' }, { press: 'tab', tab: 'spend' }]);
    assert.match(rings.alt, /可做 16、待決定 6、卡住 12、觀察 44/);
    assert.match(rings.alt, /主對話 \$10\.87、代理 \$26\.70/);
    assert.equal(heightOf(rings), 80);
});

test('paneParts v3 (pane-37): a 1px LINE hairline between every block — gate | task | limits | cards | TODO+spend | foot', async () => {
    for (const name of ['count', 'terminal', 'clear']) {
        const ps = await draw(FRAMES[name]);
        const ids = ps.map((p) => p.id ?? 'rows').join(',');
        // gate | task is rule-task; the others are drawn at the bottom of the part above the boundary.
        assert.ok(ps.some((p) => p.id === 'rule-task'), `${name}: ${ids}`);
        for (const id of ['jump-task', 'jump-limits', 'cards', 'donuts']) {
            const p = ps.find((x) => x.id === id);
            assert.ok(p, `${name}: no ${id} in ${ids}`);
            assert.match(p.source, /<line x1="10" [^>]*stroke="#7a7a7a" stroke-width="1"\/>/, `${name}: ${id}`);
        }
    }
});
test('paneParts v3: count, terminal wait, clear, empty and the extreme data each fit 41×32 (328×512) under the tab bar with no scroll', async () => {
    const { tabsSvg, tabCounts } = await load('pane-svg');
    const cases = [...Object.entries(FRAMES).map(([name, input]) => [name, input, {}]), ['empty', OVERVIEW_EMPTY, {}], ['extreme', EXTREME, { spend: SPEND_MAX }]];
    for (const [name, input, more] of cases) {
        const ps = await draw(input, more);
        const tabs = tabsSvg('overview', 41, 'zh', undefined, tabCounts(input)).rows * 16;
        const sum = ps.reduce((n, p) => n + heightOf(p), 0);
        assert.ok(tabs + sum <= 512, `${name}: tabs ${tabs} + parts ${sum} > 512 — ${ps.map((p) => `${p.id ?? 'rows'}:${heightOf(p)}`).join(' ')}`);
        for (const p of ps) if (p.source) assert.ok(p.source.length < 131072, `${name}: ${p.id} over SVG_MAX`);
    }
    const rings = (await draw(EXTREME, { spend: SPEND_MAX })).find((p) => p.id === 'donuts');
    assert.ok(words(rings.source).includes('999'));
    // $9,999.99 rounds to whole dollars at 1000 and up, as spendSvg's centre does.
    assert.ok(words(rings.source).includes('$10,000'));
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
    // pane-37: below the task every block opens on no blank row; the hairlines sit inside the parts.
    const clear = await draw(FRAMES.clear);
    const from = clear.findIndex((p) => p.id === 'jump-task');
    const blanks = clear.slice(from, clear.findIndex((p) => p.id === 'foot')).filter((p) => 'rows' in p && p.rows.every((r) => !r.segs.length));
    assert.equal(blanks.length, 0, clear.map((p) => p.id ?? 'rows').join(','));
});

test('paneParts without pending keeps F12\'s overview: the donuts and the cards are drawn as before', async () => {
    const input = Object.assign({}, FRAMES.clear);
    delete input.pending;
    const ps = await draw(Object.assign(input, { room: 400 }));
    assert.ok(ps.some((p) => p.source && p.source.includes('dn-sweep')));
    assert.ok(!ps.some((p) => p.id === 'jump-now'));
});

test('paneParts v3: the parts run the meters, the cards, the rings, then the foot (mockup.html pane-limits, pane-cards, pane-donuts)', async () => {
    const ids = (ps) => ps.map((p) => p.id).filter((id) => ['jump-limits', 'cards', 'donuts', 'foot'].includes(id));
    assert.deepEqual(ids(await draw(FRAMES.clear)), ['jump-limits', 'cards', 'donuts', 'foot']);
    // No priced spend: the spend ring is the grey track with a dash, and keeps its place beside the TODO ring.
    const bare = Object.assign({}, FRAMES.clear, { main: { model: 'opus 5.5', effort: 'high' }, agents: RUNNING.map((a) => Object.assign({}, a, { spend: null })) });
    const ps = await draw(bare, { spend: null });
    assert.deepEqual(ids(ps), ['jump-limits', 'cards', 'donuts', 'foot']);
    assert.ok(words(ps.find((p) => p.id === 'donuts').source).includes('—'));
});
// design §4–§5: the same three frames at build, the lone plan 12 of 34 done (its ledger's), for the steps row.
const BUILD_ENTRY = Object.assign({}, entry, {
    stage: 'build',
    clock: { survey: [NOW - 173 * M, NOW - 161 * M], design: [NOW - 161 * M, NOW - 120 * M], plan: [NOW - 120 * M, NOW - 90 * M], build: [NOW - 90 * M, null] },
});
const STEPS = { name: '2026-11-28-demo', done: Array.from({ length: 12 }, (_, i) => i + 1), tasks: Array.from({ length: 34 }, (_, i) => ({ n: i + 1, name: 'task ' + (i + 1), user: false, dispatch: 'sonnet' })) };
const BUILD = {
    count: frame({ entry: BUILD_ENTRY, plan: STEPS, gateAt: PENDING.at, pending: PENDING, agents: DONE }),
    terminal: frame({ entry: BUILD_ENTRY, plan: STEPS, gateAt: NOW - 16 * M, pending: null, agents: DONE }),
    clear: frame({ entry: BUILD_ENTRY, plan: STEPS, pending: null, agents: [...RUNNING, ...DONE] }),
};
const stepsRow = (ps) => ps.find((p) => p.id === 'build-progress');

test('paneParts v3 (design §4): at build, waiting or clear, a 16px steps row under the task block, inside 512; counting down, none', async () => {
    const { tabsSvg, tabCounts } = await load('pane-svg');
    for (const name of ['terminal', 'clear']) {
        const ps = await draw(BUILD[name]);
        const row = stepsRow(ps);
        assert.ok(row, `${name}: ${ps.map((p) => p.id ?? 'rows').join(',')}`);
        assert.match(row.source, /data-row="build-progress"/);
        assert.equal(heightOf(row), 16);
        assert.equal(ps[ps.indexOf(row) - 1].id, 'jump-task');
        assert.equal(row.hits, undefined);
        assert.deepEqual(words(row.source), ['build', '12', '/ 34 步']);
        // The approved row: a DIM well 168 wide at 52, its done part DONE (12/34 of the 166 inside), k bold at 228.
        assert.match(row.source, /<rect x="52" y="3" width="168" height="10" rx="2" fill="#585858"\/>/);
        assert.match(row.source, /<rect x="53" y="4" width="58\.6" height="8" rx="1\.5" fill="#87af5f"\/>/);
        assert.match(row.source, /<text x="228" y="12" fill="#e4e4e4" font-weight="700">12<\/text>/);
        assert.match(row.source, /<text x="246" y="12" fill="#8a8a8a">\/ 34 步<\/text>/);
        const tabs = tabsSvg('overview', 41, 'zh', undefined, tabCounts(BUILD[name])).rows * 16;
        const sum = ps.reduce((n, p) => n + heightOf(p), 0);
        assert.ok(tabs + sum <= 512, `${name}: tabs ${tabs} + parts ${sum} > 512 — ${ps.map((p) => `${p.id ?? 'rows'}:${heightOf(p)}`).join(' ')}`);
    }
    assert.equal(stepsRow(await draw(BUILD.count)), undefined, 'counting down draws no steps row');
    assert.equal(stepsRow(await draw(Object.assign({}, BUILD.clear, { entry }))), undefined, 'not at build');
    // No ledger yet: the plan's tasks, none done, and no DONE part in the well.
    const fresh = stepsRow(await draw(Object.assign({}, BUILD.clear, { plan: Object.assign({}, STEPS, { done: [] }) })));
    assert.deepEqual(words(fresh.source), ['build', '0', '/ 34 步']);
    assert.doesNotMatch(fresh.source, /fill="#87af5f"/);
});

test('paneParts (design §5): the tasks tab draws the same steps row right under ▾ 計畫步驟 k/n, with the same k/n', async () => {
    const input = Object.assign({}, BUILD.clear, { tab: 'tasks' });
    const ps = await draw(input);
    const head = ps.findIndex((p) => p.id === 'fold-tasks');
    assert.ok(head >= 0, ps.map((p) => p.id ?? 'rows').join(','));
    assert.match(ps[head].alt, /計畫步驟 12\/34/);
    assert.equal(ps[head + 1].id, 'build-progress');
    assert.deepEqual(words(ps[head + 1].source), ['build', '12', '/ 34 步']);
    // The task rows stay rows under it (over six: 完成 12, the next three, 還有 n 個).
    assert.ok('rows' in ps[head + 2]);
    // The overview's row says the same.
    assert.deepEqual(words(stepsRow(await draw(BUILD.clear)).source), words(ps[head + 1].source));
    // Folded: the head alone.
    assert.equal(stepsRow(await draw(Object.assign({}, input, { folded: { tasks: true } }))), undefined);
    // A group build keeps groupsBlock's text bar in the tab, and the overview counts the groups' whole.
    const g = (label, done, total) => ({ name: 'x-' + label, label, done, total, at: null, end: null, tokens: null, usd: null });
    const many = Object.assign({}, input, { groups: [g('a', 2, 3), g('b', 0, 3)], total: { done: 2, total: 6, ms: null, tokens: null, usd: null } });
    assert.equal(stepsRow(await draw(many)), undefined);
    assert.deepEqual(words(stepsRow(await draw(Object.assign({}, many, { tab: 'overview' }))).source), ['build', '2', '/ 6 步']);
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

    // task-20261130T051302 design F1/F2: with no station up the foot is the start button, then 啟動中…, or the reason it did not start.
    const none = { station: null, remote: false };
    const starts = { idle: [none, '啟動監控站'], starting: [Object.assign({}, none, { starting: true }), '啟動中…'], failed: [Object.assign({}, none, { startFail: 'port 28888 被占用' }), '沒啟動：port 28888'] };
    for (const [state, [over, mark]] of Object.entries(starts)) {
        const html = await overviewPage(Object.assign({}, FRAMES.clear, over), 'pane-overview ' + state);
        const page = conf.pages.find((x) => x.name === 'pane-overview-start-' + state);
        assert.ok(page && page.url === 'build/pane-overview/start-' + state + '.html' && page.viewport === '328,512', 'render.json has pane-overview-start-' + state);
        fs.writeFileSync(path.resolve(path.join(root, '.fankeel'), page.url), html);
        assert.ok(html.includes('<svg') && html.includes(mark), state + ' draws ' + mark);
    }
});
