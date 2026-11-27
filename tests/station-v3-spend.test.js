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
