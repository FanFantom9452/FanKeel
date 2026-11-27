'use strict';
// Station v3 回顧・花費 (docs/90-agent/plans/2026-11-27-station-v3-design.md §1, mockup-F4.html):
// the server sums every session's `days[]` rows so the page gets one split at a
// time and never the 12.9 MB station-data.js. The rows are lib/detail.js
// `daysOf`'s, priced there by `costSplit`; an older cache with no `days` is
// spent whole on its start day, as lib/station.js `keptDays` (:1001) reads it.
// Labels are station-ui/src/lib/spend.ts `factsOf`'s, so v2 and v3 agree.
const station = require('./station.js');
const detail = require('./detail.js');

const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
const NO_TASK = '未命名的任務';
const NO_MODEL = '不明 model';
const NO_STAGE = '沒有 stage';
const NO_TYPE = '沒有類型';
const MAIN = '主 session';

const sum5 = (x) => KINDS.reduce((n, k) => n + (Number(x[k]) || 0), 0);

// The range's local days, oldest first, the last one today. Noon of each, so
// a daylight-saving day neither repeats nor drops (lib/station.js seriesOf).
function rangeDays(n, nowMs) {
    const at = new Date(nowMs);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
        out.push(detail.dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() - i, 12).getTime()));
    }
    return out;
}

// lib/station.js keptDays, which it does not export.
function keptDays(s) {
    const started = Date.parse(s.started);
    return [{
        day: Number.isFinite(started) ? detail.dayOf(started) : null,
        stage: null, model: s.detail.model, who: 'main', type: null, tokens: null, cost: null,
        usd: typeof s.detail.usd === 'number' ? s.detail.usd : null,
    }];
}

// The session's quota account key the way serialize writes `account:`
// (lib/station.js:1324, `accountKeyOf` :1142), read only when an account is
// asked for: accountQuota opens every root's limits files.
function accountKeys(model) {
    let q = { accounts: [], bySession: {} };
    try {
        q = station.accountQuota(model) || q;
    } catch {
        // No readable quota: the raw uuid match below still answers.
    }
    return (s) => {
        const uuid = typeof s.account === 'string' ? s.account : '';
        const has = (a) => Array.isArray(a.uuids) && a.uuids.includes(uuid);
        const hit = uuid ? ((q.accounts || []).find((a) => has(a) && a.uuids[0] === uuid) || (q.accounts || []).find(has)) : null;
        return hit ? hit.key : (q.bySession || {})[s.sessionId] || null;
    };
}

function accountHit(keyOf, s, account) {
    const uuid = typeof s.account === 'string' ? s.account : '';
    return keyOf(s) === account || (uuid && (uuid === account || uuid.slice(0, 8) === account));
}

// Every visible session's priced day rows as flat facts. A row with no spend
// (unpriced model, or zero) or no day is left out, as v2 factsOf leaves it.
function factsOf(model, account) {
    const hidden = station.hiddenPkeys(model);
    const keyOf = account ? accountKeys(model) : null;
    const out = [];
    for (const r of model.registries || []) {
        for (const s of r.sessions || []) {
            if (!s || !s.detail || hidden.has(station.pkeyOf(r, s))) continue;
            if (account && !accountHit(keyOf, s, account)) continue;
            const rows = Array.isArray(s.detail.days) ? s.detail.days : keptDays(s);
            for (const d of rows) {
                if (!d || !d.day) continue;
                const cost = d.cost && typeof d.cost === 'object' ? d.cost : null;
                const usd = cost ? sum5(cost) : typeof d.usd === 'number' ? d.usd : 0;
                if (!(usd > 0)) continue;
                const main = d.who === 'main';
                out.push({
                    day: d.day, sid: s.sessionId, task: d.task || s.task || NO_TASK, sessTask: s.task || NO_TASK,
                    model: d.model || NO_MODEL, stage: d.stage || NO_STAGE, who: main ? 'main' : 'agent',
                    agent: main ? MAIN : d.type || NO_TYPE, cost, usd,
                });
            }
        }
    }
    return out;
}

const prices = require('./prices.js');

const BYS = ['task', 'kind', 'model', 'session', 'stage', 'agent'];
const RANGES = [7, 30, 90];
const TOP = 8;
const HEAT = 7;
const OTHER = '其他';
const UNSPLIT = 'unsplit';
const KIND_LABEL = { input: 'input', output: 'output', cacheRead: 'cache read', cacheWrite5m: 'cache write 5m', cacheWrite1h: 'cache write 1h', unsplit: '沒有分成分' };

const r4 = (x) => Math.round(x * 1e4) / 1e4;
const zero5 = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });
const keyFor = (f, by) => (by === 'task' ? f.task : by === 'model' ? f.model : by === 'session' ? f.sid : by === 'stage' ? f.stage : f.agent);
const labelFor = (key, by, f) => (by === 'session' ? f.sessTask + ' · ' + String(key).slice(0, 8) : by === 'kind' ? KIND_LABEL[key] || key : key);
const ranked = (m) => [...m.keys()].sort((a, b) => m.get(b) - m.get(a) || (a < b ? -1 : a > b ? 1 : 0));
const roundMap = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, r4(v)]));

// One fact as the parts a split counts. By kind a fact is one part per kind
// it spent on, or one 沒有分成分 part when it carries no split; otherwise it
// is one part under its key.
function partsOf(f, by) {
    if (by !== 'kind') return [{ key: keyFor(f, by), f, usd: f.usd, kinds: f.cost }];
    if (!f.cost) return [{ key: UNSPLIT, f, usd: f.usd, kinds: null }];
    return KINDS.filter((k) => f.cost[k] > 0).map((k) => ({ key: k, f, usd: f.cost[k], kinds: { [k]: f.cost[k] } }));
}

// The five rates of lib/prices.js, USD per million tokens; null when unpriced.
function priceOf(id) {
    const r = prices.rateFor(id);
    return r ? { input: r.input, output: r.output, cacheRead: r.cacheRead, cacheWrite5m: r.cacheWrite5m, cacheWrite1h: r.cacheWrite1h } : null;
}

// The detail panel over some parts: daily bars, kinds, models, agent types
// and the day × stage heat grid. Under the stage split the grid's rows are
// agent types (mockup-review-F4.md:8), since stage is already the table.
function detailOf(parts, days, label, by) {
    const at = new Map(days.map((d, i) => [d, i]));
    const daily = days.map(() => 0);
    const kinds = zero5();
    const models = {};
    const agents = {};
    const rowOf = by === 'stage' ? (f) => f.agent : (f) => f.stage;
    const heatSum = new Map();
    for (const p of parts) {
        daily[at.get(p.f.day)] += p.usd;
        if (p.kinds) for (const k of KINDS) kinds[k] += p.kinds[k] || 0;
        models[p.f.model] = (models[p.f.model] || 0) + p.usd;
        agents[p.f.agent] = (agents[p.f.agent] || 0) + p.usd;
        heatSum.set(rowOf(p.f), (heatSum.get(rowOf(p.f)) || 0) + p.usd);
    }
    const order = ranked(heatSum);
    const stages = order.length > HEAT ? [...order.slice(0, HEAT), OTHER] : order;
    const index = new Map(stages.map((s, i) => [s, i]));
    const cells = stages.map(() => days.map(() => 0));
    for (const p of parts) {
        const i = index.has(rowOf(p.f)) ? index.get(rowOf(p.f)) : index.get(OTHER);
        cells[i][at.get(p.f.day)] += p.usd;
    }
    return {
        label,
        daily: days.map((day, i) => ({ day, usd: r4(daily[i]) })),
        kinds: roundMap(kinds), models: roundMap(models), agents: roundMap(agents),
        heat: { stages, days, cells: cells.map((c) => c.map(r4)) },
    };
}

function spendOf(model, q, nowMs) {
    const query = q || {};
    const n = RANGES.includes(Number(query.days)) ? Number(query.days) : 30;
    const by = BYS.includes(query.by) ? query.by : 'task';
    const account = typeof query.account === 'string' && query.account && query.account !== 'all' ? query.account : null;
    const days = rangeDays(n, Number.isFinite(nowMs) ? nowMs : Date.now());
    const at = new Map(days.map((d, i) => [d, i]));
    const parts = [];
    for (const f of factsOf(model, account)) {
        if (at.has(f.day)) parts.push(...partsOf(f, by));
    }
    const groups = new Map();
    for (const p of parts) {
        let g = groups.get(p.key);
        if (!g) {
            g = { key: p.key, label: labelFor(p.key, by, p.f), usd: 0, main: 0, agent: 0, spark: days.map(() => 0), parts: [] };
            groups.set(p.key, g);
        }
        g.usd += p.usd;
        g[p.f.who] += p.usd;
        g.spark[at.get(p.f.day)] += p.usd;
        g.parts.push(p);
    }
    const order = ranked(new Map([...groups].map(([k, g]) => [k, g.usd]))).map((k) => groups.get(k));
    const total = order.reduce((s, g) => s + g.usd, 0);
    const rest = order.slice(TOP);
    const sel = typeof query.row === 'string' && groups.has(query.row) ? groups.get(query.row) : null;
    return {
        days: n, by, account, total: r4(total), avgPerDay: r4(total / n),
        rows: order.slice(0, TOP).map((g) => ({
            key: g.key, label: g.label, usd: r4(g.usd), pct: total > 0 ? r4(g.usd / total) : 0,
            main: r4(g.main), agent: r4(g.agent), spark: g.spark.map(r4),
            prices: by === 'model' ? priceOf(g.key) : null,
        })),
        other: { n: rest.length, usd: r4(rest.reduce((s, g) => s + g.usd, 0)) },
        selected: sel ? sel.key : null,
        detail: detailOf(sel ? sel.parts : parts, days, sel ? sel.label : '全部', by),
    };
}

module.exports = { KINDS, rangeDays, factsOf, spendOf };
