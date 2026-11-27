'use strict';
// lib/review.js：回顧頁的任務彙總、發版日期與指標定義（station 版面重新設計 spec §5 後兩點、§6 第二點）。
// 每個 fixture 都在 tests/tmp.js 給的暫存目錄裡，不碰本機真的 registry。
const test = require('node:test');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const registry = require('../lib/registry.js');
const review = require('../lib/review.js');
const tmp = require('./tmp.js');

function git(dir, args, env) {
    return cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false'].concat(args), {
        cwd: dir, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
        env: Object.assign({}, process.env, env || {}),
    });
}

function commitAt(dir, subject, sec) {
    const when = sec + ' +0000';
    git(dir, ['commit', '--allow-empty', '-q', '-m', subject], { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when });
}

test('versionsFrom keeps only chore: 0.x.0 - commits, oldest first, dated by committer time', () => {
    const dir = tmp('fankeel-review-git-');
    git(dir, ['init', '-q']);
    commitAt(dir, 'chore: 0.1.0 - first', 1700001000);
    commitAt(dir, 'fix: something', 1700002000);
    commitAt(dir, 'chore: 0.1.1 - a patch is not a version date', 1700003000);
    commitAt(dir, 'chore: 0.2.0 - second', 1700004000);
    commitAt(dir, 'docs: chore: 0.3.0 - not at the start', 1700005000);
    assert.deepEqual(review.versionsFrom(dir), [
        { version: '0.1.0', date: 1700001000 * 1000 },
        { version: '0.2.0', date: 1700004000 * 1000 },
    ]);
});

test('versionsFrom takes the earliest commit when one version was released twice', () => {
    const dir = tmp('fankeel-review-git-');
    git(dir, ['init', '-q']);
    commitAt(dir, 'chore: 0.5.0 - first try', 1700001000);
    commitAt(dir, 'chore: 0.5.0 - again', 1700002000);
    assert.deepEqual(review.versionsFrom(dir), [{ version: '0.5.0', date: 1700001000 * 1000 }]);
});

test('versionsFrom returns an empty list outside a repository', () => {
    assert.deepEqual(review.versionsFrom(tmp('fankeel-review-nogit-')), []);
});

const S = Date.parse('2026-11-01T00:00:00.000Z');
const iso = (ms) => new Date(ms).toISOString();
const A = 'bbbbbbbb-1111-1111-1111-111111111111';
const B = 'bbbbbbbb-2222-1111-1111-111111111111';
const C = 'bbbbbbbb-3333-1111-1111-111111111111';
const D = 'bbbbbbbb-4444-1111-1111-111111111111';
const SONNET_1M_IN = { 'claude-sonnet-5': { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } };
const SONNET_100K_OUT = { 'claude-sonnet-5': { output: 100_000 } };
// A 組 `types[t].models` 的形狀：快取寫入合成一欄 `cacheWrite`（token 數）。
// 故意放一筆大的 cacheWrite：照 models 重算會和 `usd: 1` 對不上，證明只抄 `usd`。
const TYPE_MODELS = { 'claude-sonnet-5': { input: 0, output: 100_000, cacheRead: 0, cacheWrite: 400_000 } };

// A 是原本的 session，B 接手（adopt）：同一 started、同一 task；B 的 clock 已含 A 的 build 距離。
function adoptedPair(r) {
    registry.writeSession(r, A, {
        task: 't1', project: 'Waypoint', stage: 'build', route: ['design', 'build', 'verify'],
        active: false, started: iso(S), updated: iso(S + 100_000), ended: { at: iso(S + 110_000), reason: 'clear' },
        version: '0.245.0', measure: { tier: 'bounded', tierFrom: 'route' },
        clock: { build: [S, S + 60_000] },
        spend: { build: { requests: 1, models: SONNET_1M_IN } },
    });
    registry.writeSession(r, B, {
        task: 't1', project: 'Waypoint', stage: 'verify', route: ['design', 'build', 'verify'],
        active: true, started: iso(S), updated: iso(S + 500_000),
        version: '0.246.0', measure: { tier: 'bounded', tierFrom: 'route' },
        clock: { build: [S + 240_000, S + 300_000], verify: [S + 300_000, S + 400_000] },
        waited: { build: 1000, verify: 500 },
        moves: [['design', S], ['build', S + 1], ['verify', S + 2], ['build', S + 3], ['verify', S + 4]],
        spend: { verify: { requests: 0, models: {}, subagents: { requests: 1, models: SONNET_100K_OUT,
            types: { reader: { usd: 1, n: 1, models: TYPE_MODELS } },
            dispatches: [{ type: 'reader', model: 'claude-sonnet-5', usd: 1, ms: 5000 }] } } },
    });
}

test('sessions of one task (same started and task) become one ReviewTask', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    const { tasks } = review.reviewData([r], { now: S + 600_000 });
    assert.equal(tasks.length, 1);
    const t = tasks[0];
    assert.equal(t.task, 't1');
    assert.equal(t.project, 'Waypoint');
    assert.equal(t.tier, 'bounded');
    assert.deepEqual(t.route, ['design', 'build', 'verify']);
    assert.equal(t.version, '0.246.0');
    assert.equal(t.started, S);
    assert.deepEqual(t.sessions, [A, B]);
});

test('spend adds across sessions; clock, waited and moves come from the newest session only', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    const t = review.reviewData([r], { now: S + 600_000 }).tasks[0];
    // sonnet：input 每百萬 $2、output 每百萬 $10。
    assert.equal(t.usd, 3);
    assert.equal(t.priced, true);
    // B 的 build 60s + verify 100s；A 的 build 不再加一次。
    assert.equal(t.ms, 160_000);
    assert.equal(t.gateWaitMs, 1500);
    // verify → build 一次。
    assert.equal(t.backs, 1);
    // types 照抄 A 組算好的 usd，不拿合併 cacheWrite 的 models 重算；dispatches 不進 ReviewTask。
    assert.deepEqual(t.stages, [
        { stage: 'build', ms: 60_000, usd: 2, mainUsd: 2, agentUsd: 0, types: {} },
        { stage: 'verify', ms: 100_000, usd: 1, mainUsd: 0, agentUsd: 1, types: { reader: 1 } },
    ]);
    assert.equal('dispatches' in t, false);
});

test('ended is null while the newest session is active and not ended, else its ended.at', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    assert.equal(review.reviewData([r], { now: S + 600_000 }).tasks[0].ended, null);
    const r2 = tmp('fankeel-review-');
    registry.writeSession(r2, C, {
        task: 't2', stage: 'land', route: ['build'], active: false,
        started: iso(S), updated: iso(S + 9000), ended: { at: iso(S + 8000), reason: 'clear' },
    });
    assert.equal(review.reviewData([r2], { now: S + 600_000 }).tasks[0].ended, S + 8000);
});

test('landed is the home 今日落地 rule: ended at land; a task that stopped at build or is still open at land is not landed', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, A, { task: 'shipped', stage: 'land', route: ['build', 'land'], active: false, started: iso(S), updated: iso(S + 9000) });
    registry.writeSession(r, B, { task: 'eval stopped at build', stage: 'build', route: ['build', 'verify'], active: false, started: iso(S + 1), updated: iso(S + 9000) });
    registry.writeSession(r, C, { task: 'landing now', stage: 'land', route: ['build', 'land'], active: true, started: iso(S + 2), updated: iso(S + 9000) });
    const by = Object.fromEntries(review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => [t.task, [t.landed, t.ended !== null]]));
    assert.deepEqual(by, { shipped: [true, true], 'eval stopped at build': [false, true], 'landing now': [false, false] });
});

test('the payload carries at, the server clock it was read at, for the page to count its period from', () => {
    assert.equal(review.reviewData([tmp('fankeel-review-')], { now: S + 5000 }).at, S + 5000);
});

test('a renamed task (same started, another task) is its own row; an entry with no task is skipped', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'old name', stage: 'build', route: ['build'], active: false, started: iso(S), updated: iso(S + 10) });
    registry.writeSession(r, D, { task: 'new name', stage: 'build', route: ['build'], active: true, started: iso(S), updated: iso(S + 20) });
    registry.writeSession(r, A, { active: true, stage: 'init', updated: iso(S) });
    const names = review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => t.task).sort();
    assert.deepEqual(names, ['new name', 'old name']);
});

test('missing fields read as defaults: no project falls back to the root name, no measure is a null tier', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, {
        task: 't3', stage: 'build', active: true, started: iso(S), updated: iso(S),
        spend: { build: { requests: 1, models: {}, subagents: { requests: 1, models: SONNET_100K_OUT } } },
    });
    const t = review.reviewData([r], { now: S + 600_000 }).tasks[0];
    assert.equal(t.project, require('node:path').basename(r));
    assert.equal(t.tier, null);
    assert.equal(t.version, null);
    assert.deepEqual(t.route, []);
    assert.equal(t.priced, true);
    assert.deepEqual(t.stages, [{ stage: 'build', ms: 0, usd: 1, mainUsd: 0, agentUsd: 1, types: {} }]);
});

test('a task with no spend, or only models with no price, is unpriced: usd 0 and priced false', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'no spend', stage: 'build', route: ['build'], active: true, started: iso(S), updated: iso(S) });
    registry.writeSession(r, D, {
        task: 'no price', stage: 'build', route: ['build'], active: false, started: iso(S), updated: iso(S),
        spend: { build: { requests: 1, models: { 'mystery-model': { input: 1_000_000 } } } },
    });
    const byName = new Map(review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => [t.task, t]));
    for (const name of ['no spend', 'no price']) {
        assert.equal(byName.get(name).usd, 0, name);
        assert.equal(byName.get(name).priced, false, name);
    }
});

test('ended comes from the newest session when every session in the task has ended', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, A, {
        task: 't4', stage: 'build', route: ['build'], active: false,
        started: iso(S), updated: iso(S + 100_000), ended: { at: iso(S + 110_000), reason: 'clear' },
    });
    registry.writeSession(r, B, {
        task: 't4', stage: 'build', route: ['build'], active: false,
        started: iso(S), updated: iso(S + 500_000), ended: { at: iso(S + 400_000), reason: 'clear' },
    });
    assert.equal(review.reviewData([r], { now: S + 600_000 }).tasks[0].ended, S + 400_000);
});

test('a task with one unpriced session and one priced session is priced at the priced cost', () => {
    const r = tmp('fankeel-review-');
    const UNPRICED = { 'mystery-model': { input: 1_000_000 } };
    // 兩種順序各一件：不論 readAll 先讀到哪一筆，沒價的 session 都會有一次排在後面。
    const pairs = [['mixed 1', [A, UNPRICED], [B, SONNET_1M_IN]], ['mixed 2', [C, SONNET_1M_IN], [D, UNPRICED]]];
    for (const [task, ...sessions] of pairs) {
        for (const [id, models] of sessions) {
            registry.writeSession(r, id, {
                task, stage: 'build', route: ['build'], active: false, started: iso(S), updated: iso(S),
                spend: { build: { requests: 1, models } },
            });
        }
    }
    const byName = new Map(review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => [t.task, t]));
    for (const name of ['mixed 1', 'mixed 2']) {
        assert.equal(byName.get(name).priced, true, name);
        assert.equal(byName.get(name).usd, 2, name);
    }
});

test('gateWaitMs is null when the newest session has no waited record, 0 when it has one with no wait', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'never measured', stage: 'build', active: false, started: iso(S), updated: iso(S) });
    registry.writeSession(r, D, { task: 'no wait', stage: 'build', active: false, started: iso(S), updated: iso(S), waited: { build: 0 } });
    const byName = new Map(review.reviewData([r], { now: S + 600_000 }).tasks.map((t) => [t.task, t]));
    assert.equal(byName.get('never measured').gateWaitMs, null);
    assert.equal(byName.get('no wait').gateWaitMs, 0);
});

test('opts.now leaves out a task that started after it', () => {
    const r = tmp('fankeel-review-');
    registry.writeSession(r, C, { task: 'early', stage: 'build', active: false, started: iso(S), updated: iso(S) });
    registry.writeSession(r, D, { task: 'late', stage: 'build', active: false, started: iso(S + 10_000), updated: iso(S + 10_000) });
    assert.deepEqual(review.reviewData([r], { now: S + 5000 }).tasks.map((t) => t.task), ['early']);
});

test('metrics name a numeric ReviewTask field each, one agg each; missing lists the uncollected three', () => {
    const r = tmp('fankeel-review-');
    adoptedPair(r);
    registry.writeSession(r, C, { task: 'bare', stage: 'build', active: false, started: iso(S), updated: iso(S) });
    const data = review.reviewData([r], { now: S + 600_000 });
    const keys = data.metrics.map((m) => m.key);
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(keys.includes('count'), false, 'the task count is tasks.length, not a metric');
    for (const m of data.metrics) {
        for (const t of data.tasks) {
            // 數字欄位；沒量到的只會是 null（gateWaitMs），不是缺欄或別的型別。
            assert.ok(typeof t[m.key] === 'number' || t[m.key] === null, m.key + ' on ' + t.task);
        }
        assert.ok(['median', 'mean', 'sum'].includes(m.agg), m.key);
        assert.ok(['usd', 'ms', 'n'].includes(m.unit), m.key);
        assert.ok(m.label.length > 0, m.key);
    }
    assert.deepEqual(data.missing, ['verify 失敗', '審查退回重做', '改了幾行']);
    assert.ok(Array.isArray(data.versions));
});

test('a root that does not exist yields no tasks rather than an error', () => {
    const data = review.reviewData([require('node:path').join(tmp('fankeel-review-'), 'nope')], { now: S });
    assert.deepEqual(data.tasks, []);
});
