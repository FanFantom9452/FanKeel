'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-10-14T06:00:00.000Z');
const M = 60000;
const entry = {
    task: 'Pane 視覺化改版', next: 'task 5 的 agent 回來後跑 pane 測試', stage: 'build', active: true,
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
    clock: { survey: [NOW - 118 * M, NOW - 107 * M], design: [NOW - 106 * M, NOW - 69 * M], plan: [NOW - 68 * M, NOW - 48 * M], build: [NOW - 47 * M, null] },
    moves: [['survey', NOW - 118 * M], ['design', NOW - 106 * M], ['plan', NOW - 68 * M], ['build', NOW - 47 * M]],
    waited: { design: 6 * M, plan: 2 * M, build: 4 * M },
    claims: ['hooks/pane.ts', 'hooks/pane-status.ts'],
    inflight: { stage: 'build', at: NOW - 12 * M, group: 2 },
    notes: ['終端維持文字'],
    updated: new Date(NOW - M).toISOString(),
};
const others = [
    { id: 'b41e07d2-0000-4000-8000-000000000001', entry: { task: 'band 倒數改秒數', stage: 'build', active: true, claims: ['hooks/pane.ts', 'hooks/pane-status.ts'], updated: new Date(NOW - 12 * M).toISOString() } },
    { id: 'c9a2f310-0000-4000-8000-000000000002', entry: { task: 'TODO 歸檔', stage: 'verify', active: true, claims: ['hooks/pane-status.ts'], updated: new Date(NOW - 3 * M).toISOString() } },
];
const context = { tokens: 372000, at: 450000, window: 1000000 };
const limits = [
    { kind: 'five_hour', percentUsed: 46, resetsAt: new Date(NOW + 2.4 * 3600e3).toISOString() },
    { kind: 'seven_day', percentUsed: 64, resetsAt: new Date(NOW + 2.8 * 86400e3).toISOString() },
];
// The text of every <text> element, in order.
const words = (source) => [...source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);

test('altOf is the rows as the terminal draws them, without the rail, one line a row', async () => {
    const { altOf } = await load('pane-svg');
    assert.equal(altOf([[{ text: '▌' }, { text: 'FANKEEL PLAN' }, { text: '●●', gap: 2 }], [{ text: ' ' }, { text: 'ctx ' }, { text: '212k' }]]), 'FANKEEL PLAN  ●●\nctx 212k');
});

// F12: the band's second row is the overview's limits block, one meter a row.
const X = { 190: '#d7ff00', 193: '#d7ffaf', 200: '#ff00d7', 201: '#ff00ff', 208: '#ff8700', 214: '#ffaf00', 226: '#ffff00' };
const meterCtx = (tokens, window) => ({ tokens, at: 450000, window });

test('limitsSvg: ctx, 5h and 7d one meter a row, the compact point in ctx and the even pace in 5h and 7d, inside the Pane', async () => {
    const { limitsSvg } = await load('pane-svg');
    const { deviation, signed } = await load('pane-bar');
    const source = limitsSvg(context, limits, NOW, 41);
    // Three rows of 22px take 66px: five whole Pane rows.
    assert.match(source, /^<svg [^>]*width="328" height="80"/);
    const w = words(source);
    assert.deepEqual(w.slice(0, 3), ['ctx', '372k', '/1M']);
    assert.deepEqual(w.slice(w.indexOf('5h'), w.indexOf('5h') + 2), ['5h', '46%']);
    assert.deepEqual(w.slice(w.indexOf('7d'), w.indexOf('7d') + 3), ['7d', '64%', signed(deviation(limits[1], NOW))]);
    // The compact point: 450k of the 1M window, on a 168px well that starts at x 36.
    assert.ok(source.includes('<rect x="110.7" y="2" width="2" height="18" rx="1" fill="#8a8a8a"/>'), 'no compact point');
    assert.equal((source.match(/width="1\.5" height="16" fill="#8a8a8a"/g) || []).length, 2, 'one pace tick on 5h and one on 7d');
    assert.ok(rightEdge(source) <= widthOf(source), String(rightEdge(source)));
});

test('limitsSvg: no window is measured against the threshold, compact.at off with no window is the count alone, and nothing is no drawing', async () => {
    const { limitsSvg } = await load('pane-svg');
    assert.deepEqual(words(limitsSvg({ tokens: 372000, at: 450000 }, [], NOW, 41)), ['ctx', '372k', '/450k', '⚠']);
    const bare = limitsSvg({ tokens: 212000, at: Infinity }, [], NOW, 41);
    assert.deepEqual(words(bare), ['ctx', '212k']);
    assert.ok(!bare.includes('height="10" rx="2"'), 'a well with nothing to measure against');
    const off = limitsSvg({ tokens: 212000, at: Infinity, window: 1000000 }, [], NOW, 41);
    assert.ok(!off.includes('width="2" height="18"'), 'compact.at off still drew its point');
    assert.equal(limitsSvg(null, [], NOW, 41), '');
});

test('limitsSvg: the ctx meter follows TokenBar\'s tier of the window, the 💥💥 and 💥💥💥 rungs on 1M, and a NaN, Infinity or negative window reads as none', async () => {
    const { limitsSvg } = await load('pane-svg');
    const row = (tokens, window) => limitsSvg(meterCtx(tokens, window), [], NOW, 41);
    assert.ok(row(250000, 500000).includes(X[214]));
    assert.ok(row(400000, 800000).includes(X[208]));
    assert.deepEqual(words(row(400000, 500000)), ['ctx', '400k', '/500k', '⚠']);
    assert.ok(row(400000, 500000).includes(X[201]));
    assert.deepEqual(words(row(640000, 800000)), ['ctx', '640k', '/800k', '⚠']);
    assert.deepEqual(words(row(750000, 1000000)), ['ctx', '750k', '/1M', '💥💥']);
    assert.deepEqual(words(row(850000, 1000000)), ['ctx', '850k', '/1M', '💥💥💥']);
    assert.ok(row(100000, 200000).includes('#ffff00'));
    assert.deepEqual(words(limitsSvg({ tokens: 900000, at: 950000, window: 1000000 }, [], NOW, 41)), ['ctx', '900k', '/1M', '💀']);
    const unsized = { tokens: 372000, at: 450000 };
    for (const window of [NaN, Infinity, -1]) assert.equal(limitsSvg(Object.assign({}, unsized, { window }), [], NOW, 41), limitsSvg(unsized, [], NOW, 41), String(window));
});

test('ctxWindowPaint switches tier one token past 500000 and past 800000, and each 1M rung one token under its edge', async () => {
    const { ctxWindowPaint } = await load('pane-bar');
    assert.equal(ctxWindowPaint(250000, 500000).color, X[214]);
    assert.equal(ctxWindowPaint(250000, 500001).color, X[208]);
    assert.equal(ctxWindowPaint(400000, 800000).color, X[208]);
    assert.equal(ctxWindowPaint(400000, 800001).color, X[214]);
    assert.equal(ctxWindowPaint(640000, 800000).mark, '⚠');
    assert.equal(ctxWindowPaint(520001, 800001).mark, '💥');
    assert.equal(ctxWindowPaint(699999, 1000000).color, '#ff00af');
    for (const [tokens, mark] of [[649999, '⚠'], [749999, '💥'], [849999, '💥💥'], [899999, '💥💥💥']]) assert.equal(ctxWindowPaint(tokens, 1000000).mark, mark, String(tokens));
});

test('gateSvg: two rows, a GUARD rail, the ring full at the whole wait, the words and the seconds left at the right end', async () => {
    const { gateSvg } = await load('pane-svg');
    const source = gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 41);
    assert.match(source, /^<svg [^>]*width="328" height="32"/);
    assert.deepEqual(words(source), ['gate 在等', '還 42 秒']);
    // 42 of 60 seconds left: 0.7 of a ring of 40.8.
    assert.match(source, /stroke="#d7af5f" stroke-width="2\.5" stroke-dasharray="28\.6 40\.8"/);
    assert.match(gateSvg({ until: NOW + 42000, at: null }, NOW, 41), /stroke-dasharray="40\.8 40\.8"/);
    assert.deepEqual(words(gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 41, 'en')), ['gate waiting', '42s left']);
    assert.ok(rightEdge(source) <= widthOf(source));
});

test('paneParts draws the overview\'s gate head row and limits block as Svg, and keeps them as rows with nothing to draw from', async () => {
    const { paneParts } = await load('pane-svg');
    const seg = (text) => ({ text });
    const gateRows = [{ block: 'gate', segs: [seg('▌'), seg('gate 在等 還 42 秒')] }, { block: 'gate', segs: [seg(' '), seg('Go on?')] }];
    const limitRows = [{ block: 'limits', segs: [] }, { block: 'limits', segs: [seg('▌'), seg('ctx 37%')] }];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const parts = paneParts(base, [...gateRows, ...limitRows], { gate: { until: NOW + 42000, at: NOW - 18000 }, context, limits });
    assert.equal(parts[0].alt, 'gate 在等 還 42 秒');
    assert.deepEqual(parts[1], { rows: [gateRows[1], limitRows[0]] });
    assert.equal(parts[2].alt, 'ctx 37%');
    assert.ok(words(parts[2].source).includes('46%'));
    assert.deepEqual(paneParts(base, [...gateRows, ...limitRows]), [{ rows: [...gateRows, ...limitRows] }]);
});

test('paneParts draws the overview\'s summary block as the cards and its spend block as the spend, once, not again before the foot', async () => {
    const { paneParts } = await load('pane-svg');
    const seg = (text) => ({ text });
    const rows = [
        { block: 'summary', segs: [seg('▌'), seg('agents 1')] },
        { block: 'spend', segs: [] }, { block: 'spend', segs: [seg('▌'), seg('花費 $0.50')] },
        { block: 'foot', segs: [] }, { block: 'foot', segs: [seg('▌'), seg('abcdef12 · /fankeel-panel')] },
    ];
    const spend = { main: { usd: 0.5, share: 100, reports: 0 }, foreground: null, background: null, workflow: null, total: 0.5 };
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, tab: 'overview', agents: [{ id: 'a', title: 't', type: 'x', model: 'opus', effort: 'high', at: NOW - M, end: null, kids: [] }] };
    const parts = paneParts(input, rows, { client: true, spend });
    assert.equal(parts.filter((p) => p.id === 'cards').length, 1);
    const spent = parts.filter((p) => 'source' in p && p.alt.startsWith('花費'));
    assert.equal(spent.length, 2, 'the spend head and its cards, once');
    assert.ok(parts.findIndex((p) => p === spent[0]) < parts.findIndex((p) => 'rows' in p && p.rows.some((r) => r.block === 'foot')));
});

test('F12: the band\'s two drawings are gone from pane-svg', async () => {
    const mod = await load('pane-svg');
    assert.equal(mod.bandRow1Svg, undefined);
    assert.equal(mod.bandRow2Svg, undefined);
});

test('tabAt in one row of zh: the pills are 32px tall from y 8, so rows 0 and 1 hit and row 2 is past the pill, and a pill\'s first and last cell are its own', async () => {
    const { tabsSvg, tabAt } = await load('pane-svg');
    const { rows, hits } = tabsSvg('overview', 41, 'zh');
    assert.equal(rows, 3);
    for (const p of hits) assert.deepEqual([p.y, p.h], [8, 32]);
    hits.forEach((p, i) => {
        const first = Math.ceil((p.x - 4) / 8);
        const last = Math.floor((p.x + p.w - 4 - 0.01) / 8);
        for (const x of [first, last]) {
            assert.equal(tabAt(x, 0, 41, 'zh'), i, `tab ${i} at cell ${x}, row 0`);
            assert.equal(tabAt(x, 1, 41, 'zh'), i, `tab ${i} at cell ${x}, row 1`);
            assert.equal(tabAt(x, 2, 41, 'zh'), null, `tab ${i} at cell ${x}, row 2`);
        }
        // One cell either side of the pill is the gap or the edge: no tab.
        assert.notEqual(tabAt(first - 1, 0, 41, 'zh'), i);
        assert.notEqual(tabAt(last + 1, 0, 41, 'zh'), i);
    });
});

test('the clash is a stack: each shared file on its own row, then a row a session holding it, with its stage colour and age', async () => {
    const { clashSvg } = await load('pane-svg');
    const { RAMP } = await load('pane-status');
    const source = clashSvg(entry, others, NOW, 41);
    assert.deepEqual(words(source), ['⚑', 'hooks/pane.ts', 'band 倒數改秒數', 'build · 12m', '⚑', 'hooks/pane-status.ts', 'band 倒數改秒數', 'build · 12m', 'TODO 歸檔', 'verify · 3m']);
    // pane.ts is held by one neighbour, pane-status.ts by both: one stem a file, one branch a hold.
    assert.equal((source.match(/<path d="M 14 [\d.]+ H 22"/g) || []).length, 3);
    assert.ok(source.includes(`r="3.5" fill="${RAMP.build}"`) && source.includes(`r="3.5" fill="${RAMP.verify}"`));
    assert.equal(clashSvg(entry, [], NOW, 41), '');
});

// A plan of `total` tasks, the first `done` complete, the numbers in `user` the user's.
const planOf = (total, done, user = []) => ({
    name: 'demo',
    done: Array.from({ length: done }, (_, i) => i + 1),
    tasks: Array.from({ length: total }, (_, i) => ({ n: i + 1, name: 'task ' + (i + 1), user: user.includes(i + 1) })),
});

// hooks/pane.ts on a fake engine: the parts of tests/pane.test.js fake() the two drawings read, and `resolve` hands
// out Svg on the desktop alone, as the engine's Elements table does.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const SID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const PLAN = 'docs/plans/2026-10-14-demo.md';
const LEDGER = ROOT + '/.fankeel/build/2026-10-14-demo/progress.md';
const planText = ['# Demo', '', ...Array.from({ length: 9 }, (_, i) => ['## Task ' + (i + 1) + ': task ' + (i + 1), '', '**Dispatch:** ' + (i === 5 ? 'user — look.' : 'implementer, sonnet — code.'), '']).flat(), '## Coverage', ''].join('\n');
function engine({ profile = null, tokens = 400000, bare = false, svgThrows = false, client = false } = {}) {
    const logs = [];
    const T = Date.now();
    const mine = Object.assign({}, entry, {
        clock: { survey: [T - 118 * M, T - 107 * M], design: [T - 106 * M, T - 69 * M], plan: [T - 68 * M, T - 48 * M], build: [T - 47 * M, null] },
        moves: [['survey', T - 118 * M], ['design', T - 106 * M], ['plan', T - 68 * M], ['build', T - 47 * M]],
        inflight: { stage: 'build', at: T - 12 * M },
        started: '2026-10-10T20:33:51.000Z', claims: ['hooks/pane.ts', PLAN],
    });
    const store = {
        [ROOT + '/.fankeel/sessions/' + SID + '.json']: JSON.stringify(mine),
        [ROOT + '/.fankeel/sessions/' + others[0].id + '.json']: JSON.stringify(Object.assign({}, others[0].entry, { updated: new Date(T - 12 * M).toISOString() })),
        [ROOT + '/' + PLAN]: planText,
        [LEDGER]: '# fankeel build ledger — plan: ' + PLAN + '\n' + [1, 2, 3, 4].map((n) => 'Task ' + n + ': complete — task ' + n).join('\n') + '\n',
    };
    if (bare) delete store[ROOT + '/.fankeel/sessions/' + others[0].id + '.json'];
    if (profile) store[ROOT + '/.fankeel/profile.json'] = JSON.stringify(profile);
    const ticks = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            id: async () => SID,
            root: async () => ROOT,
            usage: async () => ({ startedAt: 0, context: bare ? null : { tokens, window: 1000000, percent: 40 }, rateLimits: bare ? [] : limits }),
            surfaces: async () => ['desktop'],
            surface: async () => 'desktop',
        },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            stat: async (p) => {
                if (!(p in store)) throw new Error('ENOENT ' + p);
                return stat(p);
            },
            list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/'))
                .map((p) => Object.assign({ name: p.slice(dir.length + 1) }, stat(p))),
        },
        clock: { now: async () => T, every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; } },
        command: { register: async () => ({}) },
        ui: {
            open: async () => ({ isPlaced: true }),
            close: async () => {},
            panes: async () => [],
            invalidate: () => {},
            log: (text, opts) => { logs.push([text, opts]); },
            resolve: (e) => (e.surface === 'desktop' ? { Box: 'Box', Text: 'Text', Button: 'Button', get Svg() { if (svgThrows) throw new Error('no Svg'); return 'Svg'; }, ...(client ? { Client: 'Client' } : {}) } : { Box: 'Box', Text: 'Text', Button: 'Button' }),
        },
    };
    return { $, ticks, store, logs };
}
async function drawn(over) {
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    const { $, ticks, store, logs } = engine(over);
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const pane = (surface) => hooks['ui.render']($, { surface, props: { bodyColumns: 41, scroll: { offset: 0, bodyRows: 60 } } });
    return { pane, store, logs, tick: ticks[0], hooks, $ };
}
const kids = (tree) => tree.children.filter((c) => c && c.tag);
const textOf = (node) => (node.tag === 'Text' ? String(node.children.join('')) : node.tag === 'Button' ? String(node.props.label) : (node.children || []).filter((c) => c && c.tag).map(textOf).join(''));
// A drawing without its onPress handlers: each render makes new ones, so two renders compare by what they draw.
const bare = (tree) => JSON.parse(JSON.stringify(tree));
// The terminal's rows, without the cell each one opens with.
const plain = (tree) => kids(tree).map(textOf).map((t) => t.slice(1));

test('on Claude Desktop the Pane draws the route and the clash as Svg, and the tasks and the rest as the terminal does; no context block, at the threshold or past it', async () => {
    const { pane } = await drawn();
    const desk = await pane('desktop');
    const term = await pane('terminal');
    const routeOrClash = (n) => n.tag === 'Svg' && (n.props.alt.startsWith('survey') || n.props.alt.startsWith('⚑'));
    const svgs = kids(desk).filter(routeOrClash);
    assert.equal(svgs.length, 2);
    for (const n of svgs) assert.ok(n.props.source.startsWith('<svg ') && n.props.source.length <= 131072);
    assert.deepEqual(svgs.map((n) => n.props.isInteractive === true), [false, false]);
    const rows = plain(term);
    const block = (from, to) => rows.slice(rows.findIndex((t) => t.startsWith(from)), to === undefined ? undefined : rows.findIndex((t) => t.startsWith(to)) - 1).join('\n');
    assert.equal(svgs[0].props.alt, 'survey › design › plan › build › verify\nland');
    // F12: the overview's meters follow the clash on the terminal; on Claude Desktop they are an Svg of their own.
    assert.equal(svgs[1].props.alt, block('⚑ 撞檔', 'ctx '));
    assert.ok(rows.includes('▾ 計畫步驟 4/9'));
    assert.ok(!rows.some((t) => t.startsWith('context')));
    assert.ok(!svgs.some((n) => n.props.alt.startsWith('context')));
    const hot = await drawn({ tokens: 463000 });
    assert.ok(!plain(await hot.pane('terminal')).some((t) => t.startsWith('context')));
    assert.equal(kids(await hot.pane('desktop')).filter(routeOrClash).length, 2);
    const words2 = kids(desk).filter((n) => n.tag !== 'Svg').map(textOf);
    assert.ok(words2.includes(' Pane 視覺化改版'));
    assert.ok(words2.some((t) => t.startsWith(' 下一步： task 5')));
    assert.ok(words2.includes('▌筆記'));
    assert.ok(words2.some((t) => t.startsWith('▌abcdef12 · /fankeel-panel')));
    // The tasks are the terminal's own rows on the desktop too: a row a task.
    assert.ok(words2.includes(' ◉ 5 task 5 · 出去 12 分'), words2.join('\n'));
    assert.ok(words2.includes(' ○ 7 task 7 · sonnet'), words2.join('\n'));
});

test('every surface but the desktop draws the text exactly, and asks the engine for no Svg', async () => {
    const { pane } = await drawn();
    for (const surface of ['terminal', 'vscode', 'mobile']) assert.deepEqual(bare(await pane(surface)), bare(await pane(undefined)), surface);
    const tags = (node) => [node.tag, ...(node.children || []).filter((c) => c && c.tag).flatMap(tags)];
    assert.ok(!tags(await pane('terminal')).includes('Svg'));
});

test('a long clash, the gate, the meters and a forty-station route stay far under the engine\'s 131072 characters', async () => {
    const { clashSvg, gateSvg, limitsSvg, routeSvg, SVG_MAX } = await load('pane-svg');
    const many = Array.from({ length: 20 }, (_, i) => ({ id: 'n' + i, entry: { task: 'y'.repeat(200), stage: 'build', claims: entry.claims } }));
    const stages = Array.from({ length: 40 }, (_, i) => 's' + 'x'.repeat(30) + i);
    const longRoute = Object.assign({}, entry, { route: stages, stage: stages[30], clock: Object.fromEntries(stages.slice(0, 31).map((s, i) => [s, [NOW - (40 - i) * M, i === 30 ? null : NOW - (39 - i) * M]])), waited: Object.fromEntries(stages.map((s) => [s, 9 * M])) });
    for (const source of [clashSvg(entry, many, NOW, 41), gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 200), limitsSvg(context, limits, NOW, 200), routeSvg(longRoute, NOW, 200)]) {
        assert.ok(source.length > 0 && source.length < SVG_MAX / 4, String(source.length));
    }
    assert.equal(SVG_MAX, 131072);
});

test('a Pane drawing that throws on Claude Desktop falls back to the terminal rows, and logs once to debug', async () => {
    const { pane, logs } = await drawn({ svgThrows: true });
    assert.deepEqual(bare(await pane('desktop')), bare(await pane('terminal')));
    assert.deepEqual(bare(await pane('desktop')), bare(await pane('terminal')));
    const said = logs.filter(([t]) => /Pane Svg not drawn/.test(t));
    assert.equal(said.length, 1);
    assert.equal(said[0][1].to, 'debug');
});

test('paneParts keeps a block as rows when its drawing is empty', async () => {
    const { paneParts } = await load('pane-svg');
    const seg = (text) => ({ text });
    const clashRows = [{ block: 'clash', segs: [seg('▌'), seg('⚑ hooks/pane.ts')] }];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    // No other session holds a file: clashSvg draws nothing, so the rows stay.
    assert.deepEqual(paneParts(base, clashRows), [{ rows: clashRows }]);
});

test('paneParts keeps a block as rows when its drawing is over SVG_MAX', async () => {
    const { paneParts } = await load('pane-svg');
    const clashRows = [{ block: 'clash', segs: [{ text: '▌' }, { text: '⚑ hooks/pane.ts' }] }];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    // 2000 shared files draw far past 131072 characters.
    const files = Array.from({ length: 2000 }, (_, i) => 'f/' + i + '.ts');
    const big = Object.assign({}, entry, { claims: files });
    const input = Object.assign({}, base, { entry: big, others: [{ id: 'o', entry: { task: 'o', stage: 'build', claims: files } }] });
    assert.deepEqual(paneParts(input, clashRows), [{ rows: clashRows }]);
});

test('paneParts draws nothing as Svg when there is no task', async () => {
    const { paneParts } = await load('pane-svg');
    const rows = [
        { block: 'task', segs: [{ text: '▌' }, { text: 'x' }] },
        { block: 'notes', segs: [] },
        { block: 'notes', segs: [{ text: '▌' }, { text: 'notes' }] },
    ];
    const parts = paneParts({ id: 'x', entry: null, others: [], plan: null, cols: 41, room: 60, now: NOW }, rows);
    assert.deepEqual(parts, [{ rows }]);
});

test('paneParts leaves the tasks block as rows when statusRows cut it to its title', async () => {
    const { paneParts } = await load('pane-svg');
    const rows = [{ block: 'tasks', segs: [{ text: '▌' }, { text: 'tasks' }, { text: ' 4 of 9' }] }];
    const parts = paneParts({ id: 'x', entry, others: [], plan: planOf(9, 4), cols: 41, room: 60, now: NOW }, rows);
    assert.deepEqual(parts, [{ rows }]);
});

test('paneParts: a task titled like a station keeps its title row as Text and the route rows become the Svg', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const named = Object.assign({}, entry, { task: 'build' });
    const input = { id: 'x', entry: named, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const rows = statusRows(input);
    const parts = paneParts(input, rows);
    const svgs = parts.filter((p) => 'source' in p);
    assert.equal(svgs.length, 1);
    assert.ok(parts.some((p) => 'rows' in p && p.rows.some((r) => r.segs.some((s) => s.text === 'build'))));
    assert.equal(svgs[0].alt, 'survey › design › plan › build › verify\nland');
});

test('paneParts passes input.lang to the route graph: en draws no Chinese, zh and unset do', async () => {
    const { paneParts } = await load('pane-svg');
    const CJK = /[㐀-鿿]/;
    const rows = [
        { block: 'task', segs: [] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'build the thing' }] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'survey' }, { text: ' › ' }, { text: 'design' }] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'plan' }, { text: ' › ' }, { text: 'build' }] },
    ];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const svgOf = (extra) => paneParts(Object.assign({}, base, extra), rows).find((p) => 'source' in p).source;
    assert.doesNotMatch(svgOf({ lang: 'en' }), CJK);
    assert.match(svgOf({ lang: 'zh' }), CJK);
    assert.match(svgOf({}), CJK);
});

test('paneParts draws the route ring when the main row closes the task block, and keeps the main row as rows under it', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 78000, usd: 0.5, written: 1000 } };
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, main };
    const rows = statusRows(input);
    // hooks/pane-status.ts puts the main row last in the task block, under the route rows.
    const task = rows.filter((r) => r.block === 'task' && r.segs.length);
    assert.match(task[task.length - 1].segs.map((s) => s.text).join(''), /主對話 · opus 5\.5/);
    for (const client of [false, true]) {
        const parts = paneParts(input, rows, { client });
        const at = parts.findIndex((p) => 'source' in p && p.alt.startsWith('survey'));
        assert.ok(at >= 0, `client ${client}: no route ring`);
        assert.equal(parts[at].alt, 'survey › design › plan › build › verify\nland');
        assert.match(parts[at].source, /<g class="stop">/);
        const next = parts[at + 1];
        assert.ok(next && 'rows' in next, `client ${client}: nothing under the ring`);
        assert.match(next.rows[0].segs.map((s) => s.text).join(''), /主對話 · opus 5\.5/);
    }
});

test('paneParts with route rows and no route head draws the last run of them as the ring, and keeps the rows before and after as rows', async () => {
    const { paneParts } = await load('pane-svg');
    const blank = { block: 'task', segs: [] };
    const title = { block: 'task', segs: [{ text: '▌' }, { text: 'build the thing' }] };
    const later = { block: 'task', segs: [{ text: '▌' }, { text: 'next: run the tests' }] };
    const rows = [
        blank, title,
        { block: 'task', segs: [{ text: '▌' }, { text: 'survey' }, { text: ' › ' }, { text: 'design' }] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'plan' }, { text: ' › ' }, { text: 'build' }] },
        later,
    ];
    const parts = paneParts({ id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW }, rows);
    assert.equal(parts.length, 3);
    assert.deepEqual(parts[0], { rows: [blank, title] });
    assert.equal(parts[1].alt, 'survey › design\nplan › build');
    assert.match(parts[1].source, /<g class="stop">/);
    assert.deepEqual(parts[2], { rows: [later] });
});

test('paneParts on a folded route draws no ring, only its head, and keeps the main row under it as rows', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 78000, usd: 0.5, written: 1000 } };
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, main, folded: { route: true } };
    const rows = statusRows(input);
    for (const client of [false, true]) {
        const parts = paneParts(input, rows, { client });
        assert.ok(!parts.some((p) => 'source' in p && p.source.includes('class="stop"')), `client ${client}: a folded route drew its timeline`);
        const kept = parts.filter((p) => 'rows' in p).flatMap((p) => p.rows).map((r) => r.segs.map((seg) => seg.text).join(''));
        const head = client ? parts.findIndex((p) => p.id === 'fold-route') : -1;
        if (client) assert.ok(head >= 0 && 'source' in parts[head], 'client true: no route head Svg');
        else assert.ok(kept.some((t) => t.includes('▸') && t.includes('4/6 站 build')), 'client false: no folded route head row');
        assert.ok(kept.some((t) => /主對話 · opus 5\.5/.test(t)), `client ${client}: the main row is gone`);
        assert.ok(!kept.some((t) => t.includes('survey')), `client ${client}: a route row was drawn`);
    }
});

test('nothing the gate row, the meters or the route draw is animated, and the route is never drawn interactive', async () => {
    const mod = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    assert.equal(mod.breathing, undefined);
    for (const s of [mod.gateSvg({ until: NOW + 42000, at: NOW - 18000 }, NOW, 41), mod.limitsSvg(context, limits, NOW, 41)]) assert.ok(!/<animate|fk-br|fk-pulse|class="[^"]*live/.test(s));
    assert.equal((mod.routeSvg(entry, NOW, 41).match(/<animate/g) || []).length, 0);
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const route = mod.paneParts(input, statusRows(input)).find((p) => 'source' in p && p.alt.startsWith('survey'));
    assert.ok(route && !route.isInteractive);
});

test('paneParts keeps the tasks block as rows, its head Button and a row a task, and draws no Svg for it', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: planOf(4, 2), cols: 41, room: 60, now: NOW };
    const parts = paneParts(input, statusRows(input));
    assert.deepEqual(parts.filter((p) => 'source' in p).map((p) => p.alt.split('\n')[0]), ['survey › design › plan › build › verify']);
    const kept = parts.filter((p) => 'rows' in p).flatMap((p) => p.rows).filter((r) => r.block === 'tasks' && r.segs.length);
    assert.equal(kept.length, 5);
    assert.equal(kept[0].segs[1].press, 'fold');
    assert.equal((await load('pane-svg')).tasksSvg, undefined);
});

// Row one's right edge: each <text>'s x plus its width by the em rule of hooks/pane-svg.ts px().
const WIDE_PX = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦⚑]/;
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const rightEdge = (source) => Math.max(...[...source.matchAll(/<text x="([\d.]+)"[^>]*>([^<]*)<\/text>/g)]
    .map((m) => Number(m[1]) + [...unesc(m[2])].reduce((n, ch) => n + (WIDE_PX.test(ch) ? 12 : 7.2), 0)));
const widthOf = (source) => Number(/^<svg [^>]*width="([\d.]+)"/.exec(source)[1]);

test('under ui.lang en the route is English; unset is Chinese', async () => {
    const { routeSvg } = await load('pane-svg');
    const CJK = /[\u3400-\u9fff]/;
    const en = routeSvg(entry, NOW, 41, 'en');
    assert.deepEqual(words(en), ['11m', '37m', '20m', 'build 47m']);
    assert.doesNotMatch(en, CJK);
    assert.equal(routeSvg(entry, NOW, 41, 'zh'), routeSvg(entry, NOW, 41));
});

const tabBar = (tree) => kids(tree)[0];
// A press at the centre of a target, in the cells hooks/pane-tabs.ts posts.
const centre = (t) => ({ x: Math.floor((t.x + t.w / 2) / 8), y: Math.floor((t.y + t.h / 2) / 16) });
const press = (hooks, $, id, at) => hooks['ui.message']($, { data: Object.assign({ id }, at) }, async () => 'next');
const flatten = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(flatten)];
// Each Client hit layer of a drawing, with the Box it sits in and the Svg it lies over.
const layers = (tree) => flatten(tree).filter((n) => n.tag === 'Box' && n.children[1] && n.children[1].children && n.children[1].children[0] && n.children[1].children[0].tag === 'Client')
    .map((box) => {
        const c = box.children[1].children[0];
        // The Client's own size beside the props its module is handed.
        return { box, svg: box.children[0], client: { props: Object.assign({}, c.props, c.props.props) } };
    });

test('a press on the tab bar switches the Desktop Pane tab: Tasks lists the notes at its bottom, the overview carries the counts', async () => {
    const { pane, hooks, $ } = await drawn({ client: true });
    const { tabsSvg } = await load('pane-svg');
    const texts = async () => (await pane('desktop')).children.filter((c) => c.tag === 'Box').map(textOf);
    const before = await pane('desktop');
    assert.equal(tabBar(before).props.height, 3);
    assert.equal(tabBar(before).children[0].tag, 'Svg');
    assert.equal(tabBar(before).children[1].props.position, 'absolute');
    assert.equal(tabBar(before).children[1].children[0].tag, 'Client');
    assert.ok(!(await texts()).some((r) => r.includes('終端維持文字')));
    assert.ok(layers(before).some((l) => l.client.props.id === 'cards' && l.svg.props.alt.includes('筆記 1')));
    assert.equal(await press(hooks, $, 'tabs', centre(tabsSvg('overview', 41).hits[3])), 'next');
    const after = await pane('desktop');
    assert.ok(tabBar(after).children[0].props.alt.includes('▸任務'));
    assert.ok((await texts()).some((r) => r.includes('終端維持文字')));
    assert.ok(!layers(after).some((l) => l.client.props.id === 'jump-now'));
});

test('every Client hit layer lies over its Svg row for row, and a press at each target does what the target draws', async () => {
    const { pane, hooks, $ } = await drawn({ client: true });
    const tree = await pane('desktop');
    const found = layers(tree);
    // F12: the overview counts the plan steps in the summary row, so its tasks block and that fold head are gone.
    // design §4: the ask row, hit layer remote, is the overview's first part, under the tab bar. pane-37: hooks/pane.ts
    // passes pending, so under the task come the ctx/5h/7d row, the two cards and the TODO and spend rings.
    assert.deepEqual(found.map((l) => l.client.props.id), ['tabs', 'remote', 'jump-task', 'jump-limits', 'cards', 'donuts', 'foot']);
    for (const { box, svg, client } of found) {
        const [, w, h] = /^<svg [^>]*width="([\d.]+)" height="([\d.]+)"/.exec(svg.props.source).map(Number);
        // The Svg is as many 16px rows tall as the Box and its Client, and the Pane's 41 cells wide.
        assert.equal(h, box.props.height * 16, client.props.id);
        assert.deepEqual([client.props.rows, client.props.height, client.props.columns, client.props.width], [box.props.height, box.props.height, 41, 41], client.props.id);
        assert.equal(w, 41 * 8);
        for (const t of client.props.targets) assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.w <= 41 && t.y + t.h <= box.props.height, `${client.props.id}: ${JSON.stringify(t)}`);
    }
    // pane-37: the meters open the spend tab, the agents card the agents tab, the TODO ring the TODO tab, the spend ring the spend tab.
    for (const [id, at, word, tab] of [['jump-limits', 0, '前往花費', '▸花費'], ['cards', 0, '前往代理', '▸代理'], ['donuts', 0, '前往TODO', '▸TODO'], ['donuts', 1, '前往花費', '▸花費']]) {
        const fresh = await drawn({ client: true });
        const go = layers(await fresh.pane('desktop')).find((l) => l.client.props.id === id).client.props.targets[at];
        assert.ok(go.name.endsWith(word), go.name);
        await press(fresh.hooks, fresh.$, id, { x: go.x + Math.floor(go.w / 2), y: go.y + Math.floor(go.h / 2) });
        assert.ok(tabBar(await fresh.pane('desktop')).children[0].props.alt.includes(tab), `${id} ${at}`);
    }
});

test('a ui.message that is not a numeric {x, y} reaches next and changes no tab', async () => {
    const { pane, hooks, $ } = await drawn({ client: true });
    await pane('desktop');
    const seen = [];
    for (const data of [null, 'hi', { x: '28', y: 1 }, { other: 1 }, { x: 28 }]) {
        seen.push(await hooks['ui.message']($, { data }, async () => 'next'));
    }
    assert.deepEqual(seen, ['next', 'next', 'next', 'next', 'next']);
    assert.ok(tabBar(await pane('desktop')).children[0].props.alt.startsWith('▸總覽'));
});

test('the terminal draws no tab bar and no Client, and Desktop without a Client draws none either', async () => {
    const { pane } = await drawn({ client: true });
    const flat = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(flat)];
    assert.ok(!flat(await pane('terminal')).some((n) => n.tag === 'Client' || (n.props && n.props.height === 3)));
    const plain = await drawn();
    assert.ok(!flat(await plain.pane('desktop')).some((n) => n.tag === 'Client'));
    assert.ok(plain.logs.some(([t]) => /no Client/.test(t)));
});

test('tabsSvg: the active pill is an outline with an underline and lit bold words, never filled; the five others a LINE outline; six labels in each language, under SVG_MAX', async () => {
    const { tabsSvg, SVG_MAX } = await load('pane-svg');
    const { WHERE } = await load('pane-status');
    const zh = tabsSvg('agents', 41);
    assert.equal(zh.rows, 3);
    assert.ok(!/#d97757|#3a3a3a/.test(zh.source));
    // Open station is the Pane's one solid button: no pill is filled, and no border is the 2.2:1 DIM.
    assert.equal(zh.source.split(`rx="3" fill="${WHERE}"/>`).length - 1, 0);
    assert.ok(!zh.source.includes('stroke="#585858"'));
    assert.equal(zh.source.split('fill-opacity="0" stroke="#7a7a7a" stroke-width="1"/>').length - 1, 5);
    assert.equal(zh.source.split(`fill-opacity="0.12" stroke="${WHERE}" stroke-width="1.5"/>`).length - 1, 1);
    assert.equal(zh.source.split(`height="2" rx="1" fill="${WHERE}"/>`).length - 1, 1);
    assert.ok(zh.source.includes('fill="#e4e4e4" font-weight="700">代理<'));
    assert.ok(zh.source.length < SVG_MAX);
    assert.ok(zh.source.includes('height="48"'));
    for (const word of ['總覽', '代理', 'Shell', '任務', 'TODO', '花費']) assert.ok(zh.source.includes('>' + word + '<'), word);
    assert.match(zh.alt, /^總覽 \/ ▸代理 \/ Shell \/ 任務/);
    assert.ok(tabsSvg('overview', 41, 'en').source.includes('>Overview<'));
    const both = tabsSvg('agents', 41, 'both');
    assert.ok(both.source.includes('>代理(Agents)<'));
    assert.equal(both.rows, 5);
    assert.ok(both.source.includes('height="80"'));
});

test('tabsSvg draws the pill a mark names: under the pointer tinted 0.2 and 1px up, held down tinted 0.5 with a lit border and 1px down; another layer\'s mark, or none, changes nothing', async () => {
    const { tabsSvg } = await load('pane-svg');
    const plain = tabsSvg('agents', 41).source;
    const at = (hover, down) => tabsSvg('agents', 41, 'zh', { hover, down }).source;
    // Pill 0 (總覽) rests at x 3, y 8: its outline is drawn half a pixel in.
    assert.match(plain, /<rect x="3.5" y="8.5" [^>]*fill-opacity="0" stroke="#7a7a7a" stroke-width="1"\/>/);
    const hov = at({ id: 'tabs', at: 0 }, null);
    assert.match(hov, /<rect x="3.5" y="7.5" [^>]*fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
    assert.ok(hov.includes('fill="#e4e4e4">總覽<'));
    assert.match(at({ id: 'tabs', at: 0 }, { id: 'tabs', at: 0 }), /<rect x="3.5" y="9.5" [^>]*fill-opacity="0.5" stroke="#e4e4e4" stroke-width="1"\/>/);
    assert.equal(at({ id: 'cards', at: 0 }, { id: 'foot', at: 0 }), plain);
    assert.equal(tabsSvg('agents', 41, undefined, undefined).source, plain);
    assert.deepEqual(tabsSvg('agents', 41, 'zh', { hover: { id: 'tabs', at: 2 }, down: null }).hits, tabsSvg('agents', 41).hits);
    // The selected pill under the pointer keeps its 1.5px border and its underline.
    const onHover = at({ id: 'tabs', at: 1 }, null);
    assert.match(onHover, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1.5"\/>/);
    assert.equal(onHover.split('height="2" rx="1" fill="#8a8a8a"/>').length - 1, 1);
});

test('a count card rests tinted with a LINE border, apart from the borderless spend cards; the mark lights it under the pointer and darkens it held down', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, tab: 'overview' };
    const cards = (mark) => paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'cards');
    const rest = cards();
    assert.ok(rest, 'no cards');
    assert.match(rest.source, /rx="3" fill="#8a8a8a" fill-opacity="0.12" stroke="#7a7a7a" stroke-width="1"\/>/);
    const hov = cards({ hover: { id: 'cards', at: 0 }, down: null });
    assert.match(hov.source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
    assert.match(cards({ hover: null, down: { id: 'cards', at: 0 } }).source, /fill-opacity="0.5" stroke="#e4e4e4" stroke-width="1"\/>/);
    assert.deepEqual(hov.hits, rest.hits);
});

test('a fold head under the pointer is tinted across its row with lit words, held down darker with its chevron 1px lower; another head\'s mark changes nothing', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const route = (mark) => paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'fold-route').source;
    const rest = route();
    assert.ok(!rest.includes('fill-opacity'));
    const hov = route({ hover: { id: 'fold-route', at: 0 }, down: null });
    assert.match(hov, /<rect x="0" y="2" width="328" height="28" rx="3" fill="#8a8a8a" fill-opacity="0.2"\/>/);
    assert.match(hov, /<polyline points="12,14 16,18 20,14" fill="none" stroke="#e4e4e4"/);
    const down = route({ hover: null, down: { id: 'fold-route', at: 0 } });
    assert.match(down, /fill-opacity="0.5"\/>/);
    assert.match(down, /<polyline points="12,15 16,19 20,15"/);
    assert.equal(route({ hover: { id: 'fold-task', at: 0 }, down: null }), rest);
});

// WCAG 2 relative luminance and contrast of two #rrggbb colours.
const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
};

test('borders are 3:1 and grey words 4.5:1 on the dark and the light Pane ground, the light ground through each Svg\'s own colour-scheme style', async () => {
    const { tabsSvg, routeSvg, limitsSvg, spendSvg } = await load('pane-svg');
    const DARK = '#1f1e1d';
    const LIGHT = '#faf9f5';
    for (const ground of [DARK, LIGHT]) assert.ok(contrast('#7a7a7a', ground) >= 3, 'LINE on ' + ground);
    assert.ok(contrast('#8a8a8a', DARK) >= 4.5);
    assert.ok(contrast('#616161', LIGHT) >= 4.5);
    assert.ok(contrast('#e4e4e4', DARK) >= 4.5 && contrast('#1f1e1d', LIGHT) >= 4.5);
    // Open station's black words on each of its three fills.
    for (const fill of ['#8a8a8a', '#a8a8a8', '#767676']) assert.ok(contrast('#000000', fill) >= 4.5, fill);
    const THEME = '@media (prefers-color-scheme: light) { [fill="#8a8a8a"]:not(.solid) { fill: #616161; }';
    for (const s of [tabsSvg('overview', 41).source, routeSvg(entry, NOW, 41), limitsSvg(context, limits, NOW, 41)]) assert.ok(s.includes(THEME));
    // The empty ("No data") spend row: a LINE dashed square, and its #878787 words 4.63:1 on dark, 3.41:1 on light,
    // so the style darkens them to #616161 (5.88:1) there.
    const empty = spendSvg({ main: { usd: 0.5, share: 100, reports: 0 }, foreground: null, background: null, workflow: null, total: 0.5 }, 41).source;
    assert.match(empty, /fill="none" stroke="#7a7a7a" stroke-width="1" stroke-dasharray="2 2"\/>/);
    assert.match(empty, /fill="#878787"[^>]*>尚無資料</);
    assert.ok(contrast('#878787', DARK) >= 4.5);
    assert.ok(contrast('#878787', LIGHT) < 4.5);
    assert.ok(empty.includes('[fill="#878787"] { fill: #616161; }'));
});

test('the spend head adds up the cards as drawn: $0.50 and $0.33 head $0.83, not the unrounded total\'s $0.84', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: { usd: 0.504, share: 60, reports: 0 }, foreground: null, background: { usd: 0.334, share: 40, reports: 0 }, workflow: null, total: 0.838 };
    const s = spendSvg(cats, 41);
    assert.ok(words(s.source).includes('$0.50') && words(s.source).includes('$0.33'));
    assert.equal(s.head, '已知 $0.83');
    assert.match(s.alt, /^花費 已知 \$0\.83：/);
});

test('the spend head adds up the dollars the cards print: $0.015 and $0.105 print $0.01 and $0.10 and head $0.11', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: { usd: 0.015, share: 13, reports: 0 }, foreground: null, background: { usd: 0.105, share: 87, reports: 0 }, workflow: null, total: 0.12 };
    const s = spendSvg(cats, 41);
    assert.ok(words(s.source).includes('$0.01') && words(s.source).includes('$0.10'));
    assert.equal(s.head, '已知 $0.11');
});

test('in both languages the pills take two rows, and tabAt finds each tab across its own pill, not a sixth of the bar', async () => {
    const { tabsSvg, tabAt } = await load('pane-svg');
    const { TABS } = await load('pane-status');
    const { hits } = tabsSvg('overview', 41, 'both');
    // A pill is as wide as its words: no two rows share one width.
    assert.ok(new Set(hits.map((p) => Math.round(p.w))).size > 1);
    hits.forEach((p, i) => {
        // The first and last cells whose centre lies inside the pill, and one between.
        const first = Math.ceil((p.x - 4) / 8);
        const last = Math.floor((p.x + p.w - 4 - 0.01) / 8);
        const row = Math.floor((p.y + p.h / 2) / 16);
        for (const x of [first, Math.floor((first + last) / 2), last]) assert.equal(tabAt(x, row, 41, 'both'), i, `${TABS[i]} at cell ${x}, row ${row}`);
    });
    assert.ok(hits[3].y > hits[0].y && hits[3].x === hits[0].x);
    // Below the bar, no tab.
    assert.equal(tabAt(1, 100, 41, 'both'), null);
    // A sixth of 41 cells is 6.8: at cell 7 the first pill of both still holds.
    assert.equal(tabAt(7, Math.floor((hits[0].y + hits[0].h / 2) / 16), 41, 'both'), 0);
});

test('spendSvg: a null category is a 尚無資料 card and the head says what is known; a partial one draws its floor', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: { usd: 1, share: 67, reports: 0 }, foreground: { usd: 0.5, share: 33, reports: 2, partial: true }, background: null, workflow: null, total: 1.5 };
    const s = spendSvg(cats, 41);
    assert.equal(words(s.source).filter((w) => w === '尚無資料').length, 2);
    assert.equal(s.head, '已知 $1.50');
    assert.ok(words(s.source).includes('$0.50') && words(s.source).includes('33%'));
    assert.doesNotMatch(s.source + s.alt, /NaN|null|undefined/);
    assert.match(spendSvg(cats, 41, 'both').source, />尚無資料\(No data\)</);
    assert.match(spendSvg(cats, 41, 'en').alt, /^Spend known \$1\.50：Main session 67% \$1\.00/);
});

test('spendSvg: a $0 total has no shares, and draws a dash for each, never null% or NaN', async () => {
    const { spendSvg } = await load('pane-svg');
    const zero = { usd: 0, share: null, reports: 0 };
    const s = spendSvg({ main: zero, foreground: zero, background: zero, workflow: zero, total: 0 }, 41);
    assert.doesNotMatch(s.source + s.alt, /NaN|null|undefined|Infinity/);
    assert.equal(words(s.source).filter((w) => w === '—').length, 4);
    assert.equal(s.head, '$0.00');
});

test('F12: the mod draws no band above the prompt; the Pane is its one ui.render', async () => {
    const { register } = await load('pane');
    const drawings = [];
    register((event, a) => { if (event === 'ui.render') drawings.push(a && a.component); });
    assert.deepEqual(drawings, ['Pane']);
});

test('overviewLimits: ctx in whole percent of the window, else of the compact threshold, else none; 5h and 7d the engine\'s percentUsed', async () => {
    const { overviewLimits } = await load('pane');
    assert.deepEqual(overviewLimits(context, limits), { ctx: 37, five: 46, seven: 64 });
    assert.deepEqual(overviewLimits({ tokens: 225000, at: 450000 }, []), { ctx: 50, five: null, seven: null });
    assert.deepEqual(overviewLimits({ tokens: 212000, at: Infinity }, []), { ctx: null, five: null, seven: null });
    assert.deepEqual(overviewLimits({ tokens: 212000, at: 450000, window: NaN }, []), { ctx: 47, five: null, seven: null });
    assert.deepEqual(overviewLimits(null, limits), { ctx: null, five: 46, seven: 64 });
});

test('F12: on Claude Desktop the overview draws the gate ring from the pending file\'s at to its until, and ctx in the limits block', async () => {
    const { pane, store, tick } = await drawn({ client: true });
    const T = Date.now();
    store[ROOT + '/.fankeel/build/task-20261010T203351/build-pending.json'] = JSON.stringify({ questions: [{ question: 'Go on?', options: [{ label: 'Yes' }] }], at: T - 30000, until: T + 30000 });
    await tick();
    const svgs = flatten(await pane('desktop')).filter((n) => n.tag === 'Svg');
    const gate = svgs.find((n) => words(n.props.source).includes('gate 在等'));
    assert.ok(gate, 'no gate Svg');
    // Half of the 60 seconds left, give or take the second the test took: about half a circle of 40.8.
    const share = Number(/stroke-dasharray="([\d.]+) 40\.8"/.exec(gate.props.source)[1]) / 40.8;
    assert.ok(share > 0.45 && share <= 0.53, String(share));
    // pane-37: the v3 overview draws the old limitsSvg on its own again: ctx as tokens against the window.
    const meters = svgs.find((n) => /<text [^>]*>ctx<\/text>/.test(n.props.source) && words(n.props.source).includes('/1M'));
    assert.ok(meters, 'no limits Svg');
    assert.ok(words(meters.props.source).includes('400k'), words(meters.props.source).join(' | '));
});

// remoteOf through the Desktop overview's ask row, whose chip carries 遠端 (design §4), on a fake engine with just what the tick touches.
const RC_ENTRY = ROOT + '/.fankeel/sessions/' + SID + '.json';
const rcLive = { task: 'demo task', stage: 'design', class: 'bounded', active: true, guard: 'deny', route: ['survey', 'design', 'build'], started: '2026-10-10T20:33:51.000Z', claims: ['a.js'] };
const rcSession = (bridge) => JSON.stringify({ sessionId: SID, bridgeSessionId: bridge });
async function remoteRig({ entryData, files = {}, env = {} }) {
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event] = typeof a === 'function' ? a : b; });
    const store = Object.assign({ [RC_ENTRY]: JSON.stringify(entryData) }, files);
    const reads = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const ticks = [];
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            id: async () => SID, root: async () => ROOT + '/sub', surfaces: async () => ['terminal'], surface: async () => 'terminal',
            usage: async () => ({ startedAt: 0, context: { tokens: 312400, window: 1000000, percent: 31 }, rateLimits: [] }),
        },
        env: { get: async (name) => env[name] },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => { reads.push(p); return store[p]; },
            write: async (p, text) => { store[p] = text; },
            stat: async (p) => { if (!(p in store)) throw new Error('ENOENT ' + p); return stat(p); },
            list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/')).map((p) => Object.assign({ name: p.slice(dir.length + 1) }, stat(p))),
        },
        clock: { now: async () => Date.parse('2026-10-12T00:00:00.000Z'), every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; } },
        command: { register: async () => ({}) },
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
    };
    await hooks['session.start']($, {}, async () => ({}));
    const tick = async () => {
        await ticks[0]();
        const tree = await hooks['ui.render']($, { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } });
        const chip = flatten(tree).find((n) => n.tag === 'Svg' && n.props.source.includes('>遠端</text>'));
        return chip ? words(chip.props.source).join(' ') : '';
    };
    return { tick, store, reads };
}

test('remoteOf finds the file under a configDir ending in / or //, and the Pane says 遠端 已連', async () => {
    for (const configDir of ['F:/cfg/', 'F:/cfg//']) {
        const r = await remoteRig({ entryData: Object.assign({}, rcLive, { configDir }), files: { 'F:/cfg/sessions/1.json': rcSession('br') } });
        assert.match(await r.tick(), /遠端 已連/, configDir);
    }
});

test('remoteOf falls back to USERPROFILE/.claude when HOME is unset, and reads ✗ with no configDir, HOME or USERPROFILE', async () => {
    // The /sessions file is what a missing `if (!configDir) return false` would read.
    const files = { 'F:/home/.claude/sessions/1.json': rcSession('br'), '/sessions/1.json': rcSession('br') };
    assert.match(await (await remoteRig({ entryData: rcLive, files, env: { USERPROFILE: 'F:/home' } })).tick(), /遠端 已連/);
    assert.doesNotMatch(await (await remoteRig({ entryData: rcLive, files, env: {} })).tick(), /遠端 已連/);
});

test('remoteOf: two files of this session with the same mtime read ✓ when either is connected, in either listing order, and ✗ when both are null', async () => {
    const a = 'F:/cfg/sessions/1.json';
    const b = 'F:/cfg/sessions/2.json';
    const cfg = Object.assign({}, rcLive, { configDir: 'F:/cfg' });
    assert.match(await (await remoteRig({ entryData: cfg, files: { [a]: rcSession(null), [b]: rcSession(null) } })).tick(), /遠端 未連/);
    for (const files of [{ [a]: rcSession('br'), [b]: rcSession(null) }, { [a]: rcSession(null), [b]: rcSession('br') }]) {
        assert.match(await (await remoteRig({ entryData: cfg, files })).tick(), /遠端 已連/);
    }
});

test('remoteOf: a tick on another directory keeps the first directory cache', async () => {
    const a = 'F:/cfg/sessions/1.json';
    const r = await remoteRig({ entryData: Object.assign({}, rcLive, { configDir: 'F:/cfg' }), files: { [a]: rcSession('br'), 'F:/other/sessions/1.json': rcSession(null) } });
    assert.match(await r.tick(), /遠端 已連/);
    r.store[RC_ENTRY] = JSON.stringify(Object.assign({}, rcLive, { configDir: 'F:/other' }));
    assert.match(await r.tick(), /遠端 未連/);
    r.store[RC_ENTRY] = JSON.stringify(Object.assign({}, rcLive, { configDir: 'F:/cfg' }));
    const before = r.reads.filter((p) => p === a).length;
    assert.match(await r.tick(), /遠端 已連/);
    assert.equal(r.reads.filter((p) => p === a).length, before, 'the first directory was read again');
});

test('§1: six pills stay on one row uncut at 41 cells; short of room the counted pills drop their icon first, then every pill does', async () => {
    const { tabsSvg } = await load('pane-svg');
    const icons = (s) => s.split('scale(0.5)').length - 1;
    const plain = tabsSvg('overview', 41, 'zh');
    assert.equal(plain.rows, 3);
    assert.equal(icons(plain.source), 6);
    assert.equal(icons(tabsSvg('overview', 41, 'zh', undefined, { agents: '4' }).source), 5);
    for (const counts of [{ agents: '4', shell: '1', tasks: '2/5' }, { agents: '362', shell: '12', tasks: '23/23' }]) {
        const got = tabsSvg('overview', 41, 'zh', undefined, counts);
        assert.equal(got.rows, 3, JSON.stringify(counts));
        assert.equal(icons(got.source), 0);
        for (const h of got.hits) {
            assert.ok(h.x >= 2.99 && h.x + h.w <= 41 * 8 - 2.99, JSON.stringify(h));
            assert.ok(words(got.source).includes(h.name), 'a label was cut: ' + h.name);
        }
    }
});

test('tabCounts: the agents running less the stalled, the shells running, the plan done of all; nothing where it is 0', async () => {
    const { tabCounts } = await load('pane-svg');
    const a = (id, end, stalled = false, kids = []) => ({ id, title: id, type: 't', model: 'm', effort: 'e', at: NOW, end, tokens: null, kids, stalled });
    const agents = [a('r', null, false, [a('k1', null, true), a('k2', NOW)]), a('g', null)];
    const shells = [{ id: 's1', command: 'npm test', at: NOW, end: null, code: null }, { id: 's2', command: 'x', at: NOW, end: NOW, code: 1 }];
    const base = { id: 'x', entry, others: [], cols: 41, room: 32, now: NOW };
    assert.deepEqual(tabCounts(Object.assign({}, base, { agents, shells, plan: planOf(5, 2) })), { agents: '2', shell: '1', tasks: '2/5' });
    assert.deepEqual(tabCounts(Object.assign({}, base, { plan: null })), {});
});

test('F2, F5-F8: an overview block with a jump is one drawing with its › and one target, a tab; on a Client the gate is the ask row\'s second target; the clash has none', async () => {
    const { paneParts } = await load('pane-svg');
    const rail = { text: '▌' };
    const r = (block, text, jump) => Object.assign({ block, segs: [rail, { text }] }, jump ? { jump } : {});
    const gap = (block) => ({ block, segs: [] });
    const stations = ['survey', 'design', 'plan', 'build', 'verify', 'land'].flatMap((s, i) => (i ? [{ text: ' › ' }, { text: s }] : [{ text: s }]));
    const rows = [r('gate', 'gate 在等', 'gate'), r('gate', '帶這 21 條進 plan？', 'gate'), gap('clash'), r('clash', '⚑ lib/x.js'),
        gap('away'), r('away', '離開中 12 分', 'tasks'), gap('task'), r('task', 'TODO 全表盤點', 'tasks'), { block: 'task', segs: [rail, ...stations], jump: 'tasks' }];
    const input = { id: 'abc', entry, others: [], plan: null, cols: 41, room: 32, now: NOW, tab: 'overview' };
    const parts = paneParts(input, rows, { client: true, gate: { until: NOW + 40000, at: NOW - 20000 } });
    const by = (id) => parts.find((p) => p.id === id);
    assert.deepEqual(by('remote').hits[1].act, { press: 'station', to: '#/s/abc/gate' });
    assert.ok(!by('jump-gate'), 'a Client overview draws the gate in the ask row only');
    assert.deepEqual(by('jump-away').hits[0].act, { press: 'tab', tab: 'tasks' });
    assert.deepEqual(by('jump-task').hits[0].act, { press: 'tab', tab: 'tasks' });
    assert.ok(by('jump-task').source.includes('class="stop"'), 'the task block draws no route');
    for (const id of ['jump-away', 'jump-task']) {
        const p = by(id);
        const h = Number(/height="([\d.]+)"/.exec(p.source)[1]);
        assert.equal(h, p.cells * 16, id);
        assert.deepEqual([p.hits[0].x, p.hits[0].y, p.hits[0].w, p.hits[0].h], [0, 0, 328, h], id);
        assert.ok(p.source.includes('<polyline points="318,'), id + ' draws no ›');
    }
    assert.ok(!parts.some((p) => p.id === 'jump-clash'));
});

test('F5-F8 on the engine: a press on a jumping block opens the tab it names; the overview with the clash and a plan fits 44 rows unscrolled', async () => {
    const { pane, hooks, $ } = await drawn({ client: true });
    const tree = await pane('desktop');
    const tallOf = (n) => (n.tag === 'Box' && n.props.height ? n.props.height : n.tag === 'Svg' ? Math.ceil(Number(/height="([\d.]+)"/.exec(n.props.source)[1]) / 16) : 1);
    // 30 rows before the approved mockup, which adds the foot's second row (2), the TODO ring and its blank row (7) and a second row of boxes (4).
    assert.ok(kids(tree).reduce((n, c) => n + tallOf(c), 0) <= 44, kids(tree).map(tallOf).join(','));
    const jumps = layers(tree).filter((l) => l.client.props.id.startsWith('jump-') && /前往/.test(l.client.props.targets[0].name));
    assert.ok(jumps.length >= 2, layers(tree).map((l) => l.client.props.id).join(','));
    for (const l of jumps) {
        const t = l.client.props.targets[0];
        await press(hooks, $, l.client.props.id, { x: t.x + Math.floor(t.w / 2), y: t.y });
        assert.ok(tabBar(await pane('desktop')).children[0].props.alt.includes('▸' + /前往(.+)$/.exec(t.name)[1]), t.name);
        await hooks['ui.message']($, { data: { id: 'tabs', at: 0 } }, async () => 'next');
        // The next press needs the overview's layers drawn again: a press reads the hits of the last drawing.
        await pane('desktop');
    }
});

test('362 agents: at most 20 rows a level, a spend on every agent row, and a folded second level draws no rows under it and Σ its subtree', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const node = (id, kids = [], end = null) => ({ id, title: 'agent ' + id, type: 'fankeel-reader', model: 'sonnet 5.5', effort: 'medium', at: NOW - 5 * M, end, tokens: 1000, spend: { peak: 1000, usd: 0.01, written: 10 }, kids, stalled: false });
    const tree = [node('r0', Array.from({ length: 10 }, (_, i) => node('k' + i, Array.from({ length: 35 }, (_, j) => node(`k${i}-${j}`, [], NOW - M))))), node('r1')];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 2000, now: NOW, agents: tree, tab: 'agents' };
    const draw = (collapsed) => {
        const input = Object.assign({}, base, { collapsed });
        const rows = statusRows(input);
        return { rows: rows.filter((r) => r.block === 'agents' && r.agent), part: paneParts(input, rows, { client: true }).find((p) => p.id === 'agents') };
    };
    const open = draw([]);
    const level = [];
    for (const r of open.rows) {
        level.length = r.agent.depth + 1;
        level[r.agent.depth] = (level[r.agent.depth] || 0) + 1;
        assert.ok(level[r.agent.depth] <= 20, `more than 20 rows under one parent at depth ${r.agent.depth}`);
    }
    assert.equal(words(open.part.source).filter((w) => /^(Σ )?\$\d/.test(w)).length, open.rows.length);
    assert.ok(open.part.hits.some((h) => h.act.press === 'agent' && h.act.id === 'r0'));
    const folded = draw(['k0']);
    assert.ok(!folded.rows.some((r) => r.agent.id.startsWith('k0-')));
    assert.ok(words(folded.part.source).includes('Σ $0.36'), 'Σ is not k0 and its 35 agents at $0.01 each');
});

test('§4 timeline: a dot a station on one line, the current one large with its name and minutes, done ones their minutes, ahead hollow', async () => {
    const { routeSvg } = await load('pane-svg');
    const s = routeSvg(entry, NOW, 41);
    assert.match(s, /^<svg [^>]*height="48"/);
    const dots = [...s.matchAll(/<g class="stop"><title>([^<]*)<\/title><circle cx="([\d.]+)" cy="12" r="(\d+)" fill="([^"]+)"/g)];
    assert.deepEqual(dots.map((d) => d[3]), ['4', '4', '4', '7', '4', '4']);
    assert.deepEqual(dots.slice(4).map((d) => d[4]), ['none', 'none']);
    for (const w of ['11分', '37分', '20分', 'build 47分']) assert.ok(words(s).includes(w), w + ' in ' + words(s).join('|'));
    assert.ok(!/<animate/.test(s));
    const long = Object.assign({}, entry, { route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], stage: 'verify', clock: Object.assign({}, entry.clock, { build: [NOW - 1300 * M, NOW - 1234 * M], verify: [NOW - 1234 * M, null] }), waited: {} });
    const xs = [...routeSvg(long, NOW, 41).matchAll(/<text x="([\d.]+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual(xs, [...xs].sort((a, b) => a - b), 'the labels are not left to right');
    assert.ok(words(routeSvg(long, NOW, 41)).includes('verify 1234分'));
});

test('§4 foot: one row — the two buttons and the version; no model chip, effort bar or remote chip', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, station: 'http://127.0.0.1:28888/', version: '0.238.2', main: { model: 'opus 5.5', effort: 'medium', spend: null }, remote: true };
    const foot = (over, mark) => {
        const input = Object.assign({}, base, over);
        return paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'foot');
    };
    const rest = foot({});
    assert.match(rest.source, /^<svg [^>]*height="32"/);
    assert.deepEqual(rest.hits.map((h) => [h.key, h.y]), [['s', 0], ['l', 0]]);
    assert.ok(!rest.source.includes('class="lv'));
    assert.equal(words(rest.source)[0], 'v0.238.2');
    assert.ok(!rest.source.includes('<title>遠端'));
    assert.equal(rest.source.split('class="solid"').length - 1, 1);
    assert.match(foot({}, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="1" [^>]*fill="#a8a8a8"/);
    assert.match(foot({}, { hover: null, down: { id: 'foot', at: 0 } }).source, /class="solid" x="[\d.]+" y="3" [^>]*fill="#767676"/);
    assert.match(foot({ opening: true }, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="2" [^>]*fill="#767676"/);
    assert.match(foot({}, { hover: { id: 'foot', at: 1 }, down: null }).source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"/);
});
