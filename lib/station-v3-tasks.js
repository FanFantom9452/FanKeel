'use strict';
// PM station §4 (docs/90-agent/plans/2026-11-28-pm-station-design.md R19–R21): the payloads behind the
// 任務 tab, a task's panel and the 需求、Commit、證據 tabs — /station/v3/tasks, /station/v3/s/<id>/thread
// and /station/v3/threads. The shapes are 2026-11-28-pm-station-index.md's 共用介面: change one here and
// groups E and F read the wrong thing. The thread is lib/thread.js (group C); `opts.thread` stands in
// for it in tests.
const station = require('./station.js');
const { stampOf } = require('./phonetodos.js');

// The page R19 and R21 name, and the most a caller may ask for.
const LIMIT = 100;
// lib/detail.js KINDS: the five token kinds a day row's `tokens` is split into.
const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
// The bare stamp (index 共用介面): `20261127T225042`, no `task-`.
const STAMP = /^\d{8}T\d{6}$/;
const bareOf = (started) => stampOf(started).replace(/^task-/, '');

const toMs = (t) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n) => (Number.isFinite(n) ? n : null);
const str = (v) => (typeof v === 'string' ? v : '');
const num = (v) => (Number.isFinite(v) ? v : 0);
const routeOf = (s) => (Array.isArray(s && s.route) ? s.route.filter((x) => typeof x === 'string') : []);
const updatedOf = (s) => fin(toMs(s.updated)) ?? fin(toMs(s.started)) ?? 0;
// lib/station-v3.js isWaiting: a question out on a session that is not down.
const isWaiting = (s) => Boolean(s) && Number.isFinite(s.gateAt) && s.state !== 'down';
const libOf = (o) => (o && o.thread) || require('./thread.js');

// Newest `updatedAt` first, the key breaking a tie, so a cursor has one place to resume.
const newestFirst = (a, b) => b.updatedAt - a.updatedAt || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
const cursorOf = (t) => Buffer.from(t.updatedAt + ':' + t.key, 'utf8').toString('base64url');
function afterOf(cursor) {
    if (typeof cursor !== 'string' || !cursor) return null;
    const text = Buffer.from(cursor, 'base64url').toString('utf8');
    const at = text.indexOf(':');
    const updatedAt = Number(text.slice(0, at));
    return at > 0 && Number.isFinite(updatedAt) && text.length > at + 1 ? { updatedAt, key: text.slice(at + 1) } : null;
}
function limitOf(v) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n >= 1 ? Math.min(LIMIT, n) : LIMIT;
}

// Every task the station may show, one per registry root and bare stamp, its sessions with the one
// holding the open gate first (the one 去批准 answers), else newest first. A session with no task name (an `ask`, an `init` nothing started) or no stamp is in none; a
// hidden project is left out as lib/station-v3.js sessionsIn leaves it.
function tasksIn(model) {
    if (!model || !Array.isArray(model.registries)) return [];
    const hidden = station.hiddenPkeys(model);
    const by = new Map();
    for (const r of model.registries) {
        for (const s of r.sessions || []) {
            if (!s || !str(s.task) || hidden.has(station.pkeyOf(r, s))) continue;
            const stamp = bareOf(s.started);
            if (!STAMP.test(stamp)) continue;
            const key = r.root + '|' + stamp;
            if (!by.has(key)) by.set(key, { key, root: r.root, stamp, sessions: [], updatedAt: 0 });
            by.get(key).sessions.push(s);
        }
    }
    const out = [...by.values()];
    for (const t of out) {
        t.sessions.sort((a, b) => Number(isWaiting(b)) - Number(isWaiting(a)) || updatedOf(b) - updatedOf(a)
            || (a.sessionId < b.sessionId ? -1 : a.sessionId > b.sessionId ? 1 : 0));
        t.updatedAt = Math.max(...t.sessions.map(updatedOf));
    }
    return out.sort(newestFirst);
}

// 等你批准 when any session holds a gate, 進行中 when any runs, 完成 when the newest (sessions[0] once no
// gate is out) is down at its route's last stage, else 停了沒收.
function stateOf(sessions) {
    if (sessions.some(isWaiting)) return 'gate';
    if (sessions.some((s) => s.state === 'live')) return 'running';
    const head = sessions[0];
    const route = routeOf(head);
    return head.state === 'down' && route.length && head.stage === route[route.length - 1] ? 'done' : 'stopped';
}

// Every token a session's day rows counted (lib/detail.js daysOf), all five kinds; 0 with no detail.
function tokensOf(s) {
    const days = s && s.detail && Array.isArray(s.detail.days) ? s.detail.days : [];
    let n = 0;
    for (const d of days) {
        const t = d && d.tokens && typeof d.tokens === 'object' ? d.tokens : null;
        if (t) for (const k of KINDS) n += num(t[k]);
    }
    return n;
}

// One 任務 row (index 共用介面 `GET /station/v3/tasks`). plan n/m and 缺 n are summaryOf's, which reads
// the ledger and the Coverage table and no git; a task it cannot read shows 0/0 and no gap.
function taskRow(t, lib) {
    const head = t.sessions[0];
    const sum = lib.summaryOf(t.root, t.stamp);
    return {
        stamp: t.stamp,
        title: str(head.task),
        project: str(head.project),
        root: str(t.root),
        stage: str(head.stage),
        route: routeOf(head),
        state: stateOf(t.sessions),
        planDone: sum ? num(sum.planDone) : 0,
        planTotal: sum ? num(sum.planTotal) : 0,
        gaps: sum ? num(sum.gaps) : 0,
        tokens: t.sessions.reduce((n, s) => n + tokensOf(s), 0),
        sessions: t.sessions.map((s) => s.sessionId),
    };
}

// The 任務 table's page: `limit` tasks (100, at most 100) newest first, strictly after `cursor`.
// summaryOf runs for the page's rows only.
function tasksOf(model, q, opts) {
    const lib = libOf(opts);
    const all = tasksIn(model);
    const limit = limitOf(q && q.limit);
    const after = afterOf(q && q.cursor);
    let start = 0;
    if (after) {
        start = all.findIndex((t) => newestFirst(t, after) > 0);
        if (start < 0) start = all.length;
    }
    const page = all.slice(start, start + limit);
    return {
        rows: page.map((t) => taskRow(t, lib)),
        next: start + limit < all.length && page.length ? cursorOf(page[page.length - 1]) : null,
    };
}

module.exports = { tasksOf, LIMIT };
