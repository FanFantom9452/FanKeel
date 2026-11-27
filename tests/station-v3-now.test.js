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
