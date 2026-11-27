'use strict';
// Station v3 回顧・花費 payload (docs/90-agent/plans/2026-11-27-station-v3-design.md §1, spendOf).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const detail = require('../lib/detail.js');
const v3spend = require('../lib/station-v3-spend.js');

const NOW = new Date(2026, 10, 27, 15).getTime();
const dayBack = (n) => detail.dayOf(new Date(2026, 10, 27 - n, 12).getTime());
const TODAY = dayBack(0);
const FIVE = { input: 1, output: 2, cacheRead: 0.5, cacheWrite5m: 0.25, cacheWrite1h: 0.25 };
const row = (day, o) => Object.assign({ day, stage: 'build', model: 'claude-opus-5-5', who: 'main', type: null, tokens: null, cost: { ...FIVE } }, o);
const S1 = '11111111-aaaa-4aaa-8aaa-111111111111';
const S2 = '22222222-bbbb-4bbb-8bbb-222222222222';
const S3 = '33333333-cccc-4ccc-8ccc-333333333333';
const ROOT = path.resolve('v3-spend-root');

// S1 alpha: today main 4 + today agent 2 + ten days ago at plan 4; S2 beta: yesterday 4 on an unpriced id;
// S3 gamma: an older cache with no days, 3 spent whole on the day it started.
function fixture() {
    return {
        generatedAt: new Date(NOW).toISOString(),
        registries: [{
            root: ROOT, profiles: {},
            sessions: [
                { sessionId: S1, task: 'alpha', account: 'aaaaaaaa-0000-4000-8000-000000000001', detail: { days: [
                    row(TODAY),
                    row(TODAY, { who: 'agent', type: 'fankeel-reader', model: 'claude-sonnet-5-5', cost: { input: 1, output: 1, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }),
                    row(dayBack(10), { stage: 'plan' }),
                ] } },
                { sessionId: S2, task: 'beta', account: 'bbbbbbbb-0000-4000-8000-000000000002', detail: { days: [row(dayBack(1), { model: 'gpt-x' })] } },
                { sessionId: S3, task: 'gamma', started: new Date(2026, 10, 25, 9).toISOString(), detail: { usd: 3, model: 'claude-opus-5-5' } },
            ],
        }],
    };
}

test('rangeDays: n local days ending today, oldest first', () => {
    const d = v3spend.rangeDays(7, NOW);
    assert.equal(d.length, 7);
    assert.equal(d[6], TODAY);
    assert.equal(d[0], dayBack(6));
    assert.equal(v3spend.rangeDays(90, NOW).length, 90);
});

test('factsOf: one fact per priced day row, labelled the way v2 labels them', () => {
    const facts = v3spend.factsOf(fixture(), null);
    assert.equal(facts.length, 5);
    assert.deepEqual(facts[0], { day: TODAY, sid: S1, task: 'alpha', sessTask: 'alpha', model: 'claude-opus-5-5', stage: 'build', who: 'main', agent: '主 session', cost: FIVE, usd: 4 });
    assert.equal(facts[1].who, 'agent');
    assert.equal(facts[1].agent, 'fankeel-reader');
    assert.equal(facts[1].usd, 2);
    assert.equal(facts[2].stage, 'plan');
});

test('factsOf: an older cache with no days is spent whole on its start day at no stage', () => {
    const kept = v3spend.factsOf(fixture(), null).find((f) => f.sid === S3);
    assert.deepEqual(kept, { day: dayBack(2), sid: S3, task: 'gamma', sessTask: 'gamma', model: 'claude-opus-5-5', stage: '沒有 stage', who: 'main', agent: '主 session', cost: null, usd: 3 });
});

test('factsOf: unpriced, dayless and detail-less rows are left out; a row task and a workflow are read', () => {
    const m = { registries: [{ root: ROOT, sessions: [
        { sessionId: S1, task: '', detail: { days: [
            row(TODAY, { cost: null, usd: null }),
            row(null),
            row(TODAY, { who: 'workflow', type: null, task: 'sub task', stage: null, model: null }),
        ] } },
        { sessionId: S2, task: 'no detail' },
    ] }] };
    const facts = v3spend.factsOf(m, null);
    assert.equal(facts.length, 1);
    assert.equal(facts[0].task, 'sub task');
    assert.equal(facts[0].sessTask, '未命名的任務');
    assert.equal(facts[0].who, 'agent');
    assert.equal(facts[0].agent, '沒有類型');
    assert.equal(facts[0].stage, '沒有 stage');
    assert.equal(facts[0].model, '不明 model');
});

test('factsOf: a project hidden with station.hide is left out', () => {
    const m = fixture();
    m.registries[0].profiles = { [ROOT]: { values: { 'station.hide': true } } };
    assert.deepEqual(v3spend.factsOf(m, null), []);
});

test('factsOf: account narrows to the sessions under it, by uuid or its first 8', () => {
    assert.deepEqual([...new Set(v3spend.factsOf(fixture(), 'aaaaaaaa').map((f) => f.sid))], [S1]);
    assert.deepEqual([...new Set(v3spend.factsOf(fixture(), 'bbbbbbbb-0000-4000-8000-000000000002').map((f) => f.sid))], [S2]);
    assert.deepEqual(v3spend.factsOf(fixture(), 'cccccccc'), []);
});

test('factsOf: a quota reset key narrows to the sessions accountQuota lists under it, by uuids or bySession', (t) => {
    t.mock.method(require('../lib/station.js'), 'accountQuota', () => ({
        accounts: [{ key: '5 09:00', uuids: ['aaaaaaaa-0000-4000-8000-000000000001'] }],
        bySession: { [S2]: '5 09:00' },
    }));
    assert.deepEqual([...new Set(v3spend.factsOf(fixture(), '5 09:00').map((f) => f.sid))].sort(), [S1, S2]);
});

test('factsOf and spendOf: an accountQuota that throws surfaces when an account is asked for, and is not read otherwise', (t) => {
    t.mock.method(require('../lib/station.js'), 'accountQuota', () => { throw new Error('limits unreadable'); });
    assert.throws(() => v3spend.factsOf(fixture(), 'x'), /limits unreadable/);
    assert.throws(() => v3spend.spendOf(fixture(), { account: 'x' }, NOW), /limits unreadable/);
    assert.equal(v3spend.spendOf(fixture(), {}, NOW).total, 17);
});

const prices = require('../lib/prices.js');
const ALL_KEYS = ['days', 'by', 'account', 'total', 'avgPerDay', 'rows', 'other', 'selected', 'detail'];

test('spendOf: default is 30 days by task, sorted, with pct, main/agent and a sparkline', () => {
    const p = v3spend.spendOf(fixture(), {}, NOW);
    assert.deepEqual(Object.keys(p), ALL_KEYS);
    assert.equal(p.days, 30);
    assert.equal(p.by, 'task');
    assert.equal(p.account, null);
    assert.equal(p.total, 17);
    assert.equal(p.avgPerDay, 0.5667);
    assert.deepEqual(p.rows.map((r) => [r.key, r.label, r.usd]), [['alpha', 'alpha', 10], ['beta', 'beta', 4], ['gamma', 'gamma', 3]]);
    assert.equal(p.rows[0].pct, 0.5882);
    assert.equal(p.rows[0].main, 8);
    assert.equal(p.rows[0].agent, 2);
    assert.equal(p.rows[0].spark.length, 30);
    assert.equal(p.rows[0].spark[29], 6);
    assert.equal(p.rows[0].spark[19], 4);
    assert.equal(p.rows[0].prices, null);
    assert.deepEqual(p.other, { n: 0, usd: 0 });
    assert.equal(p.selected, null);
});

test('spendOf: 7 days leaves out the row ten days back; a bad days or by falls back', () => {
    const p = v3spend.spendOf(fixture(), { days: 7 }, NOW);
    assert.equal(p.total, 13);
    assert.equal(p.rows[0].usd, 6);
    assert.equal(p.rows[0].spark.length, 7);
    const bad = v3spend.spendOf(fixture(), { days: 45, by: 'bogus' }, NOW);
    assert.equal(bad.days, 30);
    assert.equal(bad.by, 'task');
    assert.equal(v3spend.spendOf(fixture(), { days: '90' }, NOW).days, 90);
});

test('spendOf: top 8 rows and the rest folded into other', () => {
    const sessions = Array.from({ length: 10 }, (_, i) => ({ sessionId: 's' + i, task: 't' + i,
        detail: { days: [row(TODAY, { cost: { input: i + 1, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } })] } }));
    const p = v3spend.spendOf({ registries: [{ root: ROOT, sessions }] }, {}, NOW);
    assert.deepEqual(p.rows.map((r) => r.key), ['t9', 't8', 't7', 't6', 't5', 't4', 't3', 't2']);
    assert.deepEqual(p.other, { n: 2, usd: 3 });
    assert.equal(p.total, 55);
});

test('spendOf by kind: the five kinds and 沒有分成分, ties by key', () => {
    const p = v3spend.spendOf(fixture(), { by: 'kind' }, NOW);
    assert.deepEqual(p.rows.map((r) => [r.key, r.label, r.usd]), [
        ['output', 'output', 7], ['input', 'input', 4], ['unsplit', '沒有分成分', 3],
        ['cacheRead', 'cache read', 1.5], ['cacheWrite1h', 'cache write 1h', 0.75], ['cacheWrite5m', 'cache write 5m', 0.75],
    ]);
    const sel = v3spend.spendOf(fixture(), { by: 'kind', row: 'output' }, NOW);
    assert.equal(sel.selected, 'output');
    assert.deepEqual(sel.detail.kinds, { input: 0, output: 7, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });
});

test('spendOf by model: five prices per million from lib/prices.js, null when unpriced', () => {
    const p = v3spend.spendOf(fixture(), { by: 'model' }, NOW);
    assert.deepEqual(p.rows.map((r) => [r.key, r.usd]), [['claude-opus-5-5', 11], ['gpt-x', 4], ['claude-sonnet-5-5', 2]]);
    const r = prices.rateFor('claude-opus-5-5');
    assert.deepEqual(p.rows[0].prices, { input: r.input, output: r.output, cacheRead: r.cacheRead, cacheWrite5m: r.cacheWrite5m, cacheWrite1h: r.cacheWrite1h });
    assert.equal(p.rows[1].prices, null);
});

test('spendOf by agent and by session: 主 session and agent types; task · sid8', () => {
    assert.deepEqual(v3spend.spendOf(fixture(), { by: 'agent' }, NOW).rows.map((r) => [r.key, r.usd]), [['主 session', 15], ['fankeel-reader', 2]]);
    const s = v3spend.spendOf(fixture(), { by: 'session' }, NOW);
    assert.equal(s.rows[0].key, S1);
    assert.equal(s.rows[0].label, 'alpha · 11111111');
});

test('spendOf: the detail of every row, or of the selected one', () => {
    const all = v3spend.spendOf(fixture(), {}, NOW).detail;
    assert.equal(all.label, '全部');
    assert.equal(all.daily.length, 30);
    assert.deepEqual(all.daily[29], { day: TODAY, usd: 6 });
    assert.deepEqual(all.kinds, { input: 4, output: 7, cacheRead: 1.5, cacheWrite5m: 0.75, cacheWrite1h: 0.75 });
    assert.deepEqual(all.models, { 'claude-opus-5-5': 11, 'claude-sonnet-5-5': 2, 'gpt-x': 4 });
    assert.deepEqual(all.heat.stages, ['build', 'plan', '沒有 stage']);
    assert.equal(all.heat.days.length, 30);
    assert.equal(all.heat.cells[0][29], 6);
    assert.equal(all.heat.cells[0][28], 4);
    const one = v3spend.spendOf(fixture(), { row: 'alpha' }, NOW);
    assert.equal(one.selected, 'alpha');
    assert.equal(one.detail.label, 'alpha');
    assert.equal(one.detail.daily[19].usd, 4);
    assert.deepEqual(one.detail.kinds, { input: 3, output: 5, cacheRead: 1, cacheWrite5m: 0.5, cacheWrite1h: 0.5 });
    assert.deepEqual(one.detail.agents, { '主 session': 8, 'fankeel-reader': 2 });
    assert.deepEqual(one.detail.heat.stages, ['build', 'plan']);
    assert.equal(one.detail.heat.cells[1][19], 4);
    const none = v3spend.spendOf(fixture(), { row: 'nobody' }, NOW);
    assert.equal(none.selected, null);
    assert.equal(none.detail.label, '全部');
});

test('spendOf heat: top 7 plus 其他; under by=stage the rows are agent types', () => {
    const days = Array.from({ length: 9 }, (_, i) => row(TODAY, { stage: 's' + (i + 1), cost: { input: 9 - i, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } }));
    const m = { registries: [{ root: ROOT, sessions: [{ sessionId: S1, task: 'alpha', detail: { days } }] }] };
    const heat = v3spend.spendOf(m, { days: 7 }, NOW).detail.heat;
    assert.deepEqual(heat.stages, ['s1', 's2', 's3', 's4', 's5', 's6', 's7', '其他']);
    assert.equal(heat.cells[7][6], 3);
    assert.deepEqual(v3spend.spendOf(m, { days: 7, by: 'stage' }, NOW).detail.heat.stages, ['主 session']);
});

test('spendOf: account is echoed and narrows the sums; all means none', () => {
    const p = v3spend.spendOf(fixture(), { account: 'aaaaaaaa' }, NOW);
    assert.equal(p.account, 'aaaaaaaa');
    assert.equal(p.total, 10);
    assert.equal(v3spend.spendOf(fixture(), { account: 'all' }, NOW).account, null);
});
