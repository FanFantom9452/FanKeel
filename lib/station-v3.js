'use strict';
// Station v3 data (docs/90-agent/plans/2026-11-27-station-v3-design.md §1):
// the small payloads the /v3 pages read, built from the server's shared model
// (scripts/station.js sharedModel, gather() with rowMemo). No page gets the
// full model. The shapes are 2026-11-27-station-v3-index.md's 共用介面:
// change one here and groups B, C, D, F and G read the wrong thing.
const station = require('./station.js');
const detail = require('./detail.js');

// lib/station.js INIT_LABEL: an entry a `/fankeel` prompt wrote and nothing has started yet.
const INIT_LABEL = '初始化中';
const LIMIT = 50;
const LIMIT_MAX = 100;
const STATES = ['live', 'stale', 'down'];
// lib/station.js bareLabel's suffix: option one carries it when it is the recommendation.
const RECOMMENDED = /[(（]\s*(?:Recommended|建議)\s*[)）]\s*$/i;

const toMs = (t) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n) => (Number.isFinite(n) ? n : null);
const str = (v) => (typeof v === 'string' ? v : '');
const round2 = (n) => Math.round(n * 100) / 100;
// The model's own clock, so two requests inside one shared model build one body (group D's ETag).
const clockOf = (model) => fin(Date.parse(model && model.generatedAt)) ?? Date.now();

// Every session the page may show, each carrying the root it came from:
// lib/station.js flatten's rule (hiddenPkeys, pkeyOf), which that file does
// not export. A hidden project is in no row, count or total.
function sessionsIn(model) {
    const hidden = station.hiddenPkeys(model);
    const out = [];
    for (const r of (model && model.registries) || []) {
        for (const s of r.sessions || []) {
            if (hidden.has(station.pkeyOf(r, s))) continue;
            out.push(Object.assign({ root: r.root }, s));
        }
    }
    return out;
}

// A question still out: `gateAt` (hooks/gate.js) on a session that is not
// down. A down session's `gateAt` is a leftover (lib/station.js segmentsFor).
const isWaiting = (s) => Boolean(s) && Number.isFinite(s.gateAt) && s.state !== 'down';

// The ids of live sessions that claim a file another live session claims
// (station-ui Now.tsx clashesOf): the 衝突 mark on a 在跑 row.
function clashesOf(flat) {
    const by = new Map();
    for (const s of flat) {
        if (s.state !== 'live') continue;
        for (const f of new Set(Array.isArray(s.claims) ? s.claims : [])) {
            if (!by.has(f)) by.set(f, []);
            by.get(f).push(s.sessionId);
        }
    }
    const out = new Set();
    for (const ids of by.values()) if (ids.length > 1) for (const x of ids) out.add(x);
    return out;
}

// The parent's and its agents' priced spend added, as serialize's usd +
// agentUsd. null when neither side has a priced model, so the page prints —
// rather than $0.00 for a session the price table does not know.
function usdOf(s) {
    const own = s.cost && Array.isArray(s.cost.priced) && s.cost.priced.length ? s.cost.usd : null;
    const theirs = s.agentCost && Array.isArray(s.agentCost.priced) && s.agentCost.priced.length ? s.agentCost.usd : null;
    return own === null && theirs === null ? null : round2((own || 0) + (theirs || 0));
}

// The newest answered gate question in the detail's replay (lib/replay.js
// `kind: 'gate'`). null without a detail or with no answer in it.
function lastAnswerOf(s) {
    const events = s.detail && Array.isArray(s.detail.events) ? s.detail.events : [];
    for (let i = events.length - 1; i >= 0; i--) {
        const e = events[i];
        if (!e || e.kind !== 'gate' || !Array.isArray(e.qs)) continue;
        for (let j = e.qs.length - 1; j >= 0; j--) {
            const a = e.qs[j] && e.qs[j].a;
            if (typeof a === 'string' && a) return { text: a, at: fin(e.t) ?? fin(e.askedAt) ?? 0 };
        }
    }
    return null;
}

// One session as every v3 list draws it (共用介面 `Row`). `ask` is the entry
// hooks/inject.js:117 writes for a prompt that only asked: no task, stage `ask`.
function rowOf(s, nowMs, clashed) {
    const updatedAt = fin(toMs(s.updated)) ?? fin(toMs(s.started)) ?? 0;
    const waiting = isWaiting(s);
    const endedAt = s.ended && typeof s.ended === 'object' ? fin(toMs(s.ended.at)) : null;
    const last = lastAnswerOf(s);
    const task = str(s.task);
    return {
        id: s.sessionId,
        sid8: String(s.sessionId).slice(0, 8),
        root: str(s.root),
        project: str(s.project),
        task,
        state: STATES.includes(s.state) ? s.state : 'down',
        stage: s.stage === 'init' && !task ? INIT_LABEL : (str(s.stage) || null),
        route: Array.isArray(s.route) ? s.route.filter((x) => typeof x === 'string') : [],
        usd: usdOf(s),
        waitedMs: waiting ? Math.max(0, nowMs - s.gateAt) : null,
        endedAt: s.state === 'down' ? (endedAt ?? updatedAt) : null,
        updatedAt,
        flags: {
            stuck: Array.isArray(s.stuck) && s.stuck.length > 0,
            clash: Boolean(clashed && clashed.has(s.sessionId)),
            gate: waiting,
            ask: !task && s.stage === 'ask',
        },
        lastAnswer: last ? last.text : null,
    };
}

// A waiting gate in full (共用介面 `GateSummary`): the first question the
// gate handed the station (`pending`, lib/handoff.js readPending), the plain
// lines and basis from the stage's report (`gate`, lib/gatereport.js read,
// present only with a detail), and the last answer. `root` is the row's, so
// group E1's postAnswer posts { id, root }. null when nothing waits.
function gateSummaryOf(s) {
    if (!isWaiting(s)) return null;
    const qs = s.pending && Array.isArray(s.pending.questions) ? s.pending.questions : [];
    const q = qs[0] && typeof qs[0] === 'object' ? qs[0] : null;
    const report = s.gate && typeof s.gate === 'object' && !s.gate.error ? s.gate : null;
    const block = report && report.gate && typeof report.gate === 'object' ? report.gate : null;
    const p = block && block.plain && typeof block.plain === 'object' ? block.plain : null;
    const parts = (report && report.parts) || {};
    const basis = [];
    if (report && typeof report.path === 'string' && report.path) basis.push({ label: '報告', path: report.path });
    const spec = str(parts.spec).replace(/`/g, '').trim();
    if (spec && !/\s/.test(spec)) basis.push({ label: 'spec', path: spec });
    if (typeof parts.planPath === 'string' && parts.planPath) basis.push({ label: '計畫', path: parts.planPath });
    if (parts.mockup && typeof parts.mockup.path === 'string') basis.push({ label: 'mockup', path: parts.mockup.path });
    return {
        id: s.sessionId,
        sid8: String(s.sessionId).slice(0, 8),
        root: str(s.root),
        task: str(s.task),
        stage: str(s.stage),
        next: (block && typeof block.next === 'string' && block.next) || (typeof s.next === 'string' && s.next) || null,
        header: q ? str(q.header) : '',
        question: q ? str(q.question) : '',
        options: (q && Array.isArray(q.options) ? q.options : [])
            .filter((o) => o && typeof o.label === 'string')
            .map((o) => ({ label: o.label, description: str(o.description), recommended: RECOMMENDED.test(o.label) })),
        plain: p ? { done: str(p.done), result: str(p.result), decide: str(p.decide), risk: str(p.risk) } : null,
        askedAt: s.gateAt,
        basis,
        lastAnswer: lastAnswerOf(s),
    };
}

function countsOf(rows) {
    const c = { all: rows.length, live: 0, stale: 0, down: 0 };
    for (const r of rows) if (STATES.includes(r.state)) c[r.state]++;
    return c;
}

// Newest `updatedAt` first, the id breaking a tie, so a cursor has one place to resume.
const newestFirst = (a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

// The opaque `next`: the last row's sort key. A page resumes strictly after
// it, so a session that moves between two requests is not shown twice.
const cursorOf = (r) => Buffer.from(r.updatedAt + ':' + r.id, 'utf8').toString('base64url');
function afterOf(cursor) {
    if (typeof cursor !== 'string' || !cursor) return null;
    const text = Buffer.from(cursor, 'base64url').toString('utf8');
    const at = text.indexOf(':');
    const updatedAt = Number(text.slice(0, at));
    return at > 0 && Number.isFinite(updatedAt) && text.length > at + 1 ? { updatedAt, id: text.slice(at + 1) } : null;
}

function limitOf(v) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 1 ? Math.min(LIMIT_MAX, n) : LIMIT;
}

// The task list (共用介面 `sessionsOf`): every session, `limit` a page (50,
// at most 100), newest first, filtered by `state` and by `q` over the task
// name, the session id and the project. `counts` is over every session, the
// tabs' numbers. `total` is over the filtered ones. `waitedMs` is measured
// from `nowMs` (group D's 15 s tick, group C's tickOf), the model's own clock
// when the caller gives none, as nowOf does.
function sessionsOf(model, q, nowMs) {
    q = q || {};
    const t = Number.isFinite(nowMs) ? nowMs : clockOf(model);
    const flat = sessionsIn(model);
    const clashed = clashesOf(flat);
    const all = flat.map((s) => rowOf(s, t, clashed));
    const state = STATES.includes(q.state) ? q.state : 'all';
    const needle = typeof q.q === 'string' ? q.q.trim().toLowerCase() : '';
    const hit = all.filter((r) => (state === 'all' || r.state === state)
        && (!needle || [r.task, r.id, r.project].some((x) => x.toLowerCase().includes(needle))));
    hit.sort(newestFirst);
    const limit = limitOf(q.limit);
    const after = afterOf(q.cursor);
    let start = 0;
    if (after) {
        start = hit.findIndex((r) => newestFirst(r, after) > 0);
        if (start < 0) start = hit.length;
    }
    const rows = hit.slice(start, start + limit);
    return {
        rows,
        next: start + limit < hit.length && rows.length ? cursorOf(rows[rows.length - 1]) : null,
        total: hit.length,
        counts: countsOf(all),
    };
}

// lib/detail.js KINDS: the five token kinds a day row's `cost` is split into.
const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
const SPEND_DAYS = 30;
const WEEK_DAYS = 7;
const RECENT = 5;

// The last `n` local days, oldest first. Each is read at noon, as
// lib/station.js seriesOf does, so a daylight-saving hour cannot skip one.
function lastDays(nowMs, n) {
    const at = new Date(nowMs);
    const out = [];
    for (let k = n - 1; k >= 0; k--) out.push(detail.dayOf(new Date(at.getFullYear(), at.getMonth(), at.getDate() - k, 12).getTime()));
    return out;
}

// A session's spend rows: its detail's `days`, or, for a cache kept from
// before they existed, the whole spend on the local day it started
// (lib/station.js keptDays, which that file does not export).
function dayRowsOf(s) {
    if (!s.detail) return [];
    if (Array.isArray(s.detail.days)) return s.detail.days;
    const started = toMs(s.started);
    return [{ day: Number.isFinite(started) ? detail.dayOf(started) : null, model: s.detail.model || null, cost: null, usd: s.detail.usd }];
}

// The home's 30-day spend bars and their hover split: per local day, the
// total, the five kinds and each model. A row from before `cost` was split
// adds to the total and its model, not to a kind.
function spendByDay(flat, nowMs) {
    const days = lastDays(nowMs, SPEND_DAYS).map((day) => ({ day, usd: 0, kinds: Object.fromEntries(KINDS.map((k) => [k, 0])), models: {} }));
    const slot = new Map(days.map((d, i) => [d.day, i]));
    for (const s of flat) {
        for (const x of dayRowsOf(s)) {
            const i = x && typeof x.usd === 'number' ? slot.get(x.day) : undefined;
            if (i === undefined) continue;
            const d = days[i];
            d.usd += x.usd;
            if (x.cost && typeof x.cost === 'object') for (const k of KINDS) d.kinds[k] += Number(x.cost[k]) || 0;
            const m = typeof x.model === 'string' && x.model ? x.model : '其他';
            d.models[m] = (d.models[m] || 0) + x.usd;
        }
    }
    for (const d of days) {
        d.usd = round2(d.usd);
        for (const k of KINDS) d.kinds[k] = round2(d.kinds[k]);
        for (const m of Object.keys(d.models)) d.models[m] = round2(d.models[m]);
    }
    const sumOf = (list) => round2(list.reduce((n, d) => n + d.usd, 0));
    return { today: days[days.length - 1].usd, week: sumOf(days.slice(-WEEK_DAYS)), total30: sumOf(days), days };
}

// The machine profile's `station.accounts`, `key=name;…` (station-ui
// Now.tsx namesOf). A piece without one `=` or with an empty key names nothing.
function namesOf(model) {
    const values = model && model.machineProfile && model.machineProfile.values;
    const raw = values ? values['station.accounts'] : '';
    return Object.fromEntries(String(raw ?? '').split(';').map((p) => p.split('='))
        .filter((p) => p.length === 2 && p[0].trim()).map(([k, v]) => [k.trim(), v.trim()]));
}

// One quota bar pair per account (lib/station.js accountQuota). 5h reads
// only the window still open, its last step's used percent. 7d reads
// lib/quota.js forecast: used percent, reset, and when it runs out at the
// last day's pace. An unnamed account is 帳號 N, as on today's home.
function quotaRowsOf(accounts, names, nowMs) {
    return (accounts || []).map((a, i) => {
        const w = Array.isArray(a.windows) && a.windows.length ? a.windows[a.windows.length - 1] : null;
        const open = w && w.end > nowMs ? w : null;
        const step = open && Array.isArray(open.steps) && open.steps.length ? open.steps[open.steps.length - 1] : null;
        const f = a.forecast && typeof a.forecast === 'object' ? a.forecast : null;
        return {
            key: a.key,
            name: (names && names[a.key]) || '帳號 ' + (i + 1),
            w5: { pct: step ? fin(step.v) : null, resetAt: open ? fin(open.end) : null, lastReadAt: step ? fin(step.from) : null },
            w7: { pct: f ? fin(f.pct) : null, resetAt: f ? fin(f.resets) : null, runOutAt: f ? fin(f.out) : null },
        };
    });
}

// 今日落地: sessions ended at land (stage `land`, state `down`) whose last
// update is today, local (lib/station.js seriesOf's rule). `usdPer` is over
// the priced ones and null with none.
function landedOf(flat, nowMs) {
    const today = detail.dayOf(nowMs);
    const landed = flat.filter((s) => s.stage === 'land' && s.state === 'down'
        && Number.isFinite(toMs(s.updated)) && detail.dayOf(toMs(s.updated)) === today);
    const priced = landed.map(usdOf).filter((v) => v !== null);
    return { n: landed.length, usdPer: priced.length ? round2(priced.reduce((n, v) => n + v, 0) / priced.length) : null };
}

// 停了沒收: stale sessions with no gate out, and the one quiet longest.
// `oldestMs` is its idle ms, measured from nowMs (group D's 15 s tick), not a timestamp.
function stoppedOf(flat, nowMs) {
    const last = (s) => fin(toMs(s.updated)) ?? fin(toMs(s.started)) ?? 0;
    const list = flat.filter((s) => s.state === 'stale' && !isWaiting(s)).sort((a, b) => last(a) - last(b));
    return list.length
        ? { n: list.length, oldestId: list[0].sessionId, oldestMs: Math.max(0, nowMs - last(list[0])) }
        : { n: 0, oldestId: null, oldestMs: null };
}

// The home payload (共用介面 `nowOf`, design §1): the waiting gates in full,
// longest wait first; the live rows with no gate out; the five most recently
// ended; counts over every session; quota; 30 days of spend; landed today;
// and the stopped count with its oldest.
function nowOf(model, nowMs) {
    const at = Number.isFinite(nowMs) ? nowMs : clockOf(model);
    const flat = sessionsIn(model);
    const clashed = clashesOf(flat);
    const rows = flat.map((s) => rowOf(s, at, clashed));
    const waiting = flat.map((s) => gateSummaryOf(s)).filter(Boolean)
        .sort((a, b) => a.askedAt - b.askedAt || (a.id < b.id ? -1 : 1));
    return {
        at,
        waiting,
        running: rows.filter((r) => r.state === 'live' && !r.flags.gate).sort(newestFirst),
        recent: rows.filter((r) => r.state === 'down').sort((a, b) => b.endedAt - a.endedAt || newestFirst(a, b)).slice(0, RECENT),
        counts: countsOf(rows),
        quota: quotaRowsOf(station.accountQuota(model).accounts, namesOf(model), at),
        spend: spendByDay(flat, at),
        landedToday: landedOf(flat, at),
        stopped: stoppedOf(flat, at),
    };
}

module.exports = {
    nowOf, sessionsOf, rowOf, gateSummaryOf, quotaRowsOf, namesOf,
    sessionsIn, clashesOf, isWaiting, usdOf, countsOf, newestFirst,
    round2, toMs, fin, clockOf, INIT_LABEL,
};
