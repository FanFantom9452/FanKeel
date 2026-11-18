'use strict';
// Drawn text that must fit where it is drawn, measured with pane-svg.ts's own px(): a Workflow row's meta and total,
// the spend donut's centre figure, and the overview spend legend's % column against the block's ›.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const M = 60000;
const entry = { task: 'TODO 全表盤點', stage: 'build', active: true, route: ['survey', 'build'], updated: new Date(NOW).toISOString() };
const base = { id: 'f0a58f35-0000-4000-8000-000000000000', entry, others: [], plan: null, cols: 41, room: 400, now: NOW, station: 'http://127.0.0.1:28888/', lang: 'en', main: { model: 'opus 5.5', effort: 'medium', spend: { usd: 8.45 } }, remote: true, pkey: 'F:/ws' };
const parts = async (over, more = {}) => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = Object.assign({}, base, over);
    return paneParts(input, statusRows(input), Object.assign({ client: true }, more));
};
// Every <text> as drawn: its anchor point, anchor, size, weight and words.
const texts = (source) => [...source.matchAll(/<text ([^>]*)>(?:<title>[^<]*<\/title>)?([^<]*)<\/text>/g)].map((m) => {
    const at = (k) => /(?:^| )KEY="([^"]*)"/.source.replace('KEY', k);
    const get = (k) => new RegExp(at(k)).exec(m[1])?.[1];
    return { x: Number(get('x')), y: Number(get('y')), anchor: get('text-anchor') ?? 'start', size: Number(get('font-size') ?? 12), s: m[2].replace(/&amp;/g, '&') };
});
// [left, right] of a drawn text.
const span = (px, t) => {
    const w = px(t.s, t.size);
    return t.anchor === 'end' ? [t.x - w, t.x] : t.anchor === 'middle' ? [t.x - w / 2, t.x + w / 2] : [t.x, t.x + w];
};
const node = (i, at, end, extra) => Object.assign({ id: 'a' + i, title: 'agent ' + i, type: 'fankeel-reader', model: 'opus 5.5', effort: 'medium', at, end, tokens: null, kids: [], stalled: false }, extra);
const cat = (usd, share) => ({ usd, share, reports: 1 });
const SPEND = { main: cat(8.45, 6), foreground: cat(2.08, 2), background: cat(35.72, 25), workflow: cat(94.08, 67), total: 140.33, who: null };

test('a 19 min Workflow row: its model and minutes end left of its total $45.15, never under it', async () => {
    const { px } = await load('pane-svg');
    const steps = [9.03, 9.03, 9.03, 9.03, 9.03].map((usd, i) => node(30 + i, NOW - 20 * M, NOW - M, { spend: { peak: 1000, usd, written: 0 } }));
    const wf = node(98, NOW - 20 * M, NOW - M, { title: 'Workflow wf_b01a7cb0-3b4', group: true, spend: null, kids: steps });
    const svg = (await parts({ tab: 'agents', agents: [wf] })).find((p) => p.id === 'agents').source;
    const row = texts(svg).filter((t) => t.y === 15 && t.anchor === 'end');
    const total = row.find((t) => t.s === 'total $45.15');
    const meta = row.find((t) => /19 min/.test(t.s));
    assert.ok(total && meta, 'the row draws its total and its minutes: ' + row.map((t) => t.s).join(' | '));
    assert.ok(span(px, meta)[1] < span(px, total)[0], `meta ends at ${span(px, meta)[1]}, total starts at ${span(px, total)[0]}`);
});

test('the spend donut\'s centre $140.33 fits inside the ring\'s hole', async () => {
    const { px, spendSvg } = await load('pane-svg');
    // Partial (a category unpriced) draws the figure under 已知 at 13px: still $140.33 with main $10.53.
    for (const sel of [SPEND, Object.assign({}, SPEND, { main: cat(10.53, 8), foreground: null })]) {
        const svg = spendSvg(sel, 41, 'en').source;
        const [, r, sw] = /<circle cx="40" cy="48" r="([\d.]+)" stroke-width="([\d.]+)"/.exec(svg).map(Number);
        const fig = texts(svg).find((t) => t.s === '$140.33');
        assert.ok(fig, 'the centre draws $140.33');
        const [l, rt] = span(px, fig);
        assert.ok(rt - l <= 2 * r - sw, `$140.33 is ${rt - l}px at ${fig.size}px, the hole ${2 * r - sw}px`);
    }
});

test('the overview spend legend: each % (6/2/25/67) ends left of the block\'s › and inside the row, right of its dollars', async () => {
    const { px } = await load('pane-svg');
    const svg = (await parts({ tab: 'overview' }, { spend: SPEND })).find((p) => p.id === 'jump-spend').source;
    const W = Number(/width="([\d.]+)"/.exec(svg)[1]);
    const chev = Math.min(...[.../<polyline points="([^"]+)"/.exec(svg)[1].matchAll(/([\d.]+),/g)].map((m) => Number(m[1])));
    const all = texts(svg);
    for (const p of ['6%', '2%', '25%', '67%']) {
        const t = all.find((x) => x.s === p);
        assert.ok(t, p + ' is drawn');
        const [l, r] = span(px, t);
        assert.ok(r < chev, `${p} ends at ${r}, the › starts at ${chev}`);
        assert.ok(r <= W, `${p} ends at ${r}, the row at ${W}`);
        const usd = all.find((x) => x.y === t.y && x.s.startsWith('$'));
        assert.ok(span(px, usd)[1] < l, `${usd.s} ends at ${span(px, usd)[1]}, ${p} starts at ${l}`);
    }
});

test('the spend tab\'s payer list: a $12345.67 payer\'s dollars start right of its % column, never over it', async () => {
    const { px, spendSvg } = await load('pane-svg');
    const who = { main: [], foreground: [], background: [], workflow: [{ title: 'big', usd: 12345.67 }, { title: 'small', usd: 500 }] };
    const svg = spendSvg(Object.assign({}, SPEND, { who }), 41, 'en', { pick: true, sel: 'workflow' }).source;
    const all = texts(svg);
    const usd = all.find((t) => t.s === '$12345.67');
    assert.ok(usd, 'the list draws $12345.67');
    const share = all.find((t) => t.y === usd.y && /%$/.test(t.s));
    assert.ok(share, 'the row draws its %');
    assert.ok(span(px, share)[1] < span(px, usd)[0], `${share.s} ends at ${span(px, share)[1]}, ${usd.s} starts at ${span(px, usd)[0]}`);
});
