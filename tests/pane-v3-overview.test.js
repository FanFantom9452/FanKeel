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
