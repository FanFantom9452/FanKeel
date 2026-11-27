'use strict';
// lib/station-v3.js (docs/90-agent/plans/2026-11-27-station-v3-design.md §1):
// the Row and GateSummary shapes of 2026-11-27-station-v3-index.md 共用介面,
// sessionsOf's paging, search and state filter, and nowOf's home payload.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const detail = require('../lib/detail.js');
const v3 = require('../lib/station-v3.js');
const tmp = require('./tmp.js');

const NOW = Date.UTC(2026, 10, 27, 4, 0, 0);
const MIN = 60e3;
const DAY = 864e5;
const id = (n) => String(n).padStart(8, '0') + '-0000-4000-8000-000000000000';
// The local day `n` days before NOW, noon-based as lib/station.js seriesOf counts them.
const dayAgo = (n) => { const a = new Date(NOW); return detail.dayOf(new Date(a.getFullYear(), a.getMonth(), a.getDate() - n, 12).getTime()); };

// A gather() row (lib/station.js:722) carrying only what station-v3 reads.
function sess(n, o) {
    return Object.assign({
        sessionId: id(n), task: 'task ' + n, project: 'fankeel', stage: 'build', route: ['plan', 'build', 'verify'],
        state: 'live', updated: NOW - n * MIN, started: new Date(NOW - 3600e3).toISOString(), ended: null,
        cost: null, agentCost: null, gateAt: null, pending: null, gate: null, next: null,
        claims: [], stuck: [], detail: null,
    }, o);
}

function model(sessions, o) {
    o = o || {};
    const root = o.root || tmp('fankeel-v3-now-');
    return {
        generatedAt: new Date(NOW).toISOString(), configDir: '', machineProfile: o.machineProfile || { values: {} },
        registries: [{ root, gone: false, sessions, profiles: o.profiles || {}, list: null }],
    };
}

const bySid = (rows) => Object.fromEntries(rows.map((r) => [r.sid8, r]));

test('rowOf: the Row shape, usd from both priced halves, null when neither', () => {
    const m = model([
        sess(1, { cost: { usd: 1.25, priced: ['opus'] }, agentCost: { usd: 0.5, priced: ['sonnet'] } }),
        sess(2, { cost: { usd: 0, priced: [] } }),
        sess(3, { task: '', stage: 'init', route: [] }),
    ]);
    const r = bySid(v3.sessionsOf(m, {}).rows);
    assert.deepEqual(Object.keys(r['00000001']).sort(), ['endedAt', 'flags', 'id', 'lastAnswer', 'project', 'root', 'route', 'sid8', 'stage', 'state', 'task', 'updatedAt', 'usd', 'waitedMs']);
    assert.equal(r['00000001'].id, id(1));
    assert.equal(r['00000001'].usd, 1.75);
    assert.equal(r['00000002'].usd, null);
    assert.equal(r['00000003'].stage, '初始化中');
    assert.deepEqual(r['00000001'].flags, { stuck: false, clash: false, gate: false, ask: false });
    assert.equal(r['00000001'].updatedAt, NOW - MIN);
    assert.equal(r['00000001'].endedAt, null);
    assert.equal(r['00000001'].lastAnswer, null);
});

test('rowOf: flags for stuck, a claim two live rows share, a waiting gate, an ask-only entry', () => {
    const m = model([
        sess(1, { claims: ['lib/a.js', 'lib/b.js'] }),
        sess(2, { claims: ['lib/a.js'] }),
        sess(3, { claims: ['lib/a.js'], state: 'stale' }),
        sess(4, { stuck: [{ why: 'push refused', run: null }] }),
        sess(5, { gateAt: NOW - 41 * MIN }),
        sess(6, { task: '', stage: 'ask', route: [] }),
        sess(7, { gateAt: NOW - 5 * MIN, state: 'down', ended: { at: new Date(NOW - 2 * MIN).toISOString() } }),
    ]);
    const r = bySid(v3.sessionsOf(m, {}).rows);
    assert.equal(r['00000001'].flags.clash, true);
    assert.equal(r['00000002'].flags.clash, true);
    assert.equal(r['00000003'].flags.clash, false, 'a stale row does not clash');
    assert.equal(r['00000004'].flags.stuck, true);
    assert.equal(r['00000005'].flags.gate, true);
    assert.equal(r['00000005'].waitedMs, 41 * MIN);
    assert.equal(r['00000006'].flags.ask, true);
    assert.equal(r['00000007'].flags.gate, false, 'a down row keeps a leftover gateAt');
    assert.equal(r['00000007'].waitedMs, null);
    assert.equal(r['00000007'].endedAt, NOW - 2 * MIN);
});

test('sessionsOf: waitedMs follows nowMs, the model clock when nowMs is missing', () => {
    const m = model([sess(1, { gateAt: NOW - 41 * MIN })]);
    assert.equal(v3.sessionsOf(m, {}, NOW + 4 * MIN).rows[0].waitedMs, 45 * MIN, 'measured from nowMs');
    assert.equal(v3.sessionsOf(m, {}, NOW + 19 * MIN).rows[0].waitedMs, 60 * MIN, 'a later tick waits longer');
    assert.equal(v3.sessionsOf(m, {}).rows[0].waitedMs, 41 * MIN, 'no nowMs: generatedAt');
    assert.equal(v3.sessionsOf(m, {}, NaN).rows[0].waitedMs, 41 * MIN, 'a non-finite nowMs: generatedAt');
});

test('gateSummaryOf: question, options with recommended, plain, basis, last answer', () => {
    const s = Object.assign(sess(1, {
        gateAt: NOW - 10 * MIN, stage: 'design', next: '看完 spec 再決定進 plan',
        pending: { at: NOW - 10 * MIN, until: NOW + 3600e3, questions: [{ header: 'Design→Plan', question: '照 spec 進 plan？', options: [
            { label: 'Go to Plan (Recommended)', description: '收下 spec' }, { label: 'Stay in Design' }] }] },
        gate: { stage: 'design', path: '.fankeel/build/task-1/design.md', gate: { plain: { done: 'd', result: 'r', decide: 'c', risk: 'k' }, next: 'from block' },
            parts: { spec: '`docs/90-agent/plans/x-design.md`', mockup: { path: '.fankeel/build/x/mockup.html' } } },
        detail: { events: [
            { t: NOW - 90 * MIN, kind: 'gate', askedAt: NOW - 95 * MIN, qs: [{ q: 'Survey？', a: 'Go to Design', labels: ['Go to Design'] }] },
            { t: NOW - 80 * MIN, kind: 'stage', stage: 'design' },
        ] },
    }), { root: 'R' });
    assert.deepEqual(v3.gateSummaryOf(s), {
        id: id(1), sid8: '00000001', root: 'R', task: 'task 1', stage: 'design', next: 'from block',
        header: 'Design→Plan', question: '照 spec 進 plan？',
        options: [
            { label: 'Go to Plan (Recommended)', description: '收下 spec', recommended: true },
            { label: 'Stay in Design', description: '', recommended: false },
        ],
        plain: { done: 'd', result: 'r', decide: 'c', risk: 'k' }, askedAt: NOW - 10 * MIN,
        basis: [
            { label: '報告', path: '.fankeel/build/task-1/design.md' },
            { label: 'spec', path: 'docs/90-agent/plans/x-design.md' },
            { label: 'mockup', path: '.fankeel/build/x/mockup.html' },
        ],
        lastAnswer: { text: 'Go to Design', at: NOW - 90 * MIN },
    });
    assert.equal(v3.gateSummaryOf(sess(2)), null);
    const bare = v3.gateSummaryOf(Object.assign(sess(3, { gateAt: NOW - MIN }), { root: 'F:/other' }));
    assert.equal(bare.root, 'F:/other', 'root from the row, for postAnswer');
    assert.equal(bare.question, '');
    assert.equal(bare.header, '');
    assert.equal(bare.next, null);
    assert.deepEqual(bare.options, []);
    assert.equal(bare.plain, null);
    assert.deepEqual(bare.basis, []);
    assert.equal(bare.lastAnswer, null);
});

test('sessionsOf: 50 a page newest first, the cursor chains, limit capped at 100', () => {
    const m = model(Array.from({ length: 120 }, (_, i) => sess(i + 1, { state: 'down' })));
    const p1 = v3.sessionsOf(m, {});
    assert.equal(p1.rows.length, 50);
    assert.equal(p1.total, 120);
    assert.deepEqual(p1.counts, { all: 120, live: 0, stale: 0, down: 120 });
    assert.equal(p1.rows[0].sid8, '00000001');
    const p2 = v3.sessionsOf(m, { cursor: p1.next });
    assert.equal(p2.rows[0].sid8, '00000051');
    const p3 = v3.sessionsOf(m, { cursor: p2.next });
    assert.equal(p3.rows.length, 20);
    assert.equal(p3.next, null);
    assert.equal(v3.sessionsOf(m, { limit: 500 }).rows.length, 100);
    assert.equal(v3.sessionsOf(m, { limit: '10' }).rows.length, 10);
    assert.equal(v3.sessionsOf(m, { limit: 'x' }).rows.length, 50);
    assert.equal(v3.sessionsOf(m, { cursor: 'not-a-cursor' }).rows[0].sid8, '00000001');
});

test('sessionsOf: state filter, search over task, id and project, a hidden project left out', () => {
    const root = tmp('fankeel-v3-now-');
    const m = model([
        sess(1, { task: 'Station 前端重新設計' }),
        sess(2, { state: 'stale', project: 'Medical' }),
        sess(3, { state: 'down' }),
        sess(4, { project: 'secret', task: 'hidden one' }),
    ], { root, profiles: { [path.join(root, 'secret')]: { values: { 'station.hide': true } } } });
    assert.deepEqual(v3.sessionsOf(m, { state: 'stale' }).rows.map((r) => r.sid8), ['00000002']);
    assert.deepEqual(v3.sessionsOf(m, { q: 'station' }).rows.map((r) => r.sid8), ['00000001']);
    assert.deepEqual(v3.sessionsOf(m, { q: 'medical' }).rows.map((r) => r.sid8), ['00000002']);
    assert.deepEqual(v3.sessionsOf(m, { q: '00000003' }).rows.map((r) => r.sid8), ['00000003']);
    const all = v3.sessionsOf(m, { state: 'all' });
    assert.equal(all.total, 3);
    assert.deepEqual(all.counts, { all: 3, live: 1, stale: 1, down: 1 });
    assert.equal(v3.sessionsOf(m, { q: 'hidden' }).total, 0);
});

test('nowOf: waiting longest first, running live rows only, five recent ended, counts over all', () => {
    const list = [
        sess(1, { gateAt: NOW - 5 * MIN }),
        sess(2, { gateAt: NOW - 50 * MIN, state: 'stale' }),
        sess(3), sess(4), sess(5, { state: 'stale' }),
        ...Array.from({ length: 7 }, (_, i) => sess(10 + i, { state: 'down', ended: { at: new Date(NOW - (10 + i) * MIN).toISOString() } })),
    ];
    const p = v3.nowOf(model(list), NOW);
    assert.equal(p.at, NOW);
    assert.deepEqual(p.waiting.map((g) => g.sid8), ['00000002', '00000001']);
    assert.deepEqual(p.running.map((r) => r.sid8), ['00000003', '00000004']);
    assert.deepEqual(p.recent.map((r) => r.sid8), ['00000010', '00000011', '00000012', '00000013', '00000014']);
    assert.deepEqual(p.counts, { all: 12, live: 3, stale: 2, down: 7 });
    // oldestMs is idle ms, nowMs minus the oldest stale row's last update, not a timestamp.
    assert.deepEqual(p.stopped, { n: 1, oldestId: id(5), oldestMs: 5 * MIN });
    assert.equal(v3.nowOf(model(list), NOW + MIN).stopped.oldestMs, 6 * MIN, 'measured from nowMs');
    assert.deepEqual(Object.keys(p).sort(), ['at', 'counts', 'landedToday', 'quota', 'recent', 'running', 'spend', 'stopped', 'waiting']);
});

test('nowOf: 30 days of spend oldest first, by kind and model, today, week and total', () => {
    const cost = (input, output) => ({ input, output, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });
    const list = [
        sess(1, { detail: { days: [
            { day: dayAgo(0), model: 'claude-opus-4', cost: cost(1, 2), usd: 3 },
            { day: dayAgo(3), model: 'claude-sonnet-4', cost: cost(0.5, 0.5), usd: 1 },
            { day: dayAgo(10), model: 'claude-opus-4', cost: cost(2, 0), usd: 2 },
            { day: dayAgo(40), model: 'claude-opus-4', cost: cost(9, 0), usd: 9 },
            { day: dayAgo(0), model: 'x', cost: null, usd: null },
        ] } }),
        // A cache from before `days`: spent whole on the day it started (lib/station.js keptDays).
        sess(2, { detail: { usd: 4, model: 'claude-haiku-4' }, started: new Date(new Date(NOW).setHours(9, 0, 0, 0)).toISOString() }),
    ];
    const p = v3.nowOf(model(list), NOW);
    assert.equal(p.spend.days.length, 30);
    assert.ok(p.spend.days.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.day)), 'days[].day is local YYYY-MM-DD');
    assert.equal(p.spend.days[0].day, dayAgo(29));
    assert.equal(p.spend.days[29].day, dayAgo(0));
    assert.deepEqual(p.spend.days[29], { day: dayAgo(0), usd: 7, kinds: cost(1, 2), models: { 'claude-opus-4': 3, 'claude-haiku-4': 4 } });
    assert.equal(p.spend.today, 7);
    assert.equal(p.spend.week, 8);
    assert.equal(p.spend.total30, 10);
});

test('nowOf: landed today with its average spend; no quota readings is an empty list', () => {
    const list = [
        sess(1, { stage: 'land', state: 'down', cost: { usd: 2, priced: ['o'] } }),
        sess(2, { stage: 'land', state: 'down', cost: { usd: 4, priced: ['o'] } }),
        sess(3, { stage: 'land', state: 'down', updated: NOW - 2 * DAY }),
        sess(4, { stage: 'land', state: 'live' }),
    ];
    const p = v3.nowOf(model(list), NOW);
    assert.deepEqual(p.landedToday, { n: 2, usdPer: 3 });
    assert.deepEqual(p.quota, []);
    assert.deepEqual(v3.nowOf(model([]), NOW).landedToday, { n: 0, usdPer: null });
    assert.deepEqual(v3.nowOf(model([]), NOW).stopped, { n: 0, oldestId: null, oldestMs: null });
});

test('quotaRowsOf: 5h from the open window, 7d from the forecast, names from station.accounts', () => {
    const accounts = [
        { key: '4 12:00', forecast: { at: NOW - 600e3, pct: 61, resets: NOW + 2 * DAY, out: NOW + DAY }, windows: [
            { start: NOW - 6 * 3600e3, end: NOW - 3600e3, steps: [{ from: NOW - 5 * 3600e3, to: NOW - 3600e3, v: 90 }] },
            { start: NOW - 3600e3, end: NOW + 4 * 3600e3, steps: [{ from: NOW - 3600e3, to: NOW - 600e3, v: 10 }, { from: NOW - 600e3, to: NOW, v: 22 }] },
        ] },
        { key: '1 09:00', forecast: null, windows: [{ start: NOW - 9 * 3600e3, end: NOW - 4 * 3600e3, steps: [{ from: NOW - 8 * 3600e3, to: NOW - 4 * 3600e3, v: 40 }] }] },
    ];
    const names = v3.namesOf({ machineProfile: { values: { 'station.accounts': '4 12:00=工作;bad' } } });
    assert.deepEqual(names, { '4 12:00': '工作' });
    assert.deepEqual(v3.quotaRowsOf(accounts, names, NOW), [
        { key: '4 12:00', name: '工作', w5: { pct: 22, resetAt: NOW + 4 * 3600e3, lastReadAt: NOW - 600e3 }, w7: { pct: 61, resetAt: NOW + 2 * DAY, runOutAt: NOW + DAY } },
        { key: '1 09:00', name: '帳號 2', w5: { pct: null, resetAt: null, lastReadAt: null }, w7: { pct: null, resetAt: null, runOutAt: null } },
    ]);
});

test('nowOf: 987 sessions, 30 running and 3 waiting fit in 50 KB', () => {
    const list = Array.from({ length: 987 }, (_, i) => sess(i + 1, {
        state: i < 30 ? 'live' : 'down', task: '中英混合任務名 Station v3 '.repeat(5),
        route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
        gateAt: i < 3 ? NOW - (i + 1) * MIN : null,
        pending: i < 3 ? { questions: [{ header: 'Plan→Build', question: '問題'.repeat(60), options: [
            { label: 'Go (Recommended)', description: '說明'.repeat(80) }, { label: 'Stay', description: '說明'.repeat(80) }] }] } : null,
        detail: { days: Array.from({ length: 30 }, (_, d) => ({ day: dayAgo(d), model: 'claude-opus-4', cost: null, usd: 0.1 })) },
    }));
    const bytes = Buffer.byteLength(JSON.stringify(v3.nowOf(model(list), NOW)));
    assert.ok(bytes <= 50 * 1024, bytes + ' B > 50 KB');
});
