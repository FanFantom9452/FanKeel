'use strict';
// Station v3 data (docs/90-agent/plans/2026-11-27-station-v3-design.md §1):
// the small payloads the /v3 pages read, built from the server's shared model
// (scripts/station.js sharedModel, gather() with rowMemo). No page gets the
// full model. The shapes are 2026-11-27-station-v3-index.md's 共用介面:
// change one here and groups B, C, D, F and G read the wrong thing.
const station = require('./station.js');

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

module.exports = {
    sessionsOf, rowOf, gateSummaryOf, sessionsIn, clashesOf, isWaiting, usdOf, countsOf, newestFirst,
    round2, toMs, fin, clockOf, INIT_LABEL,
};
