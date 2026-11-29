'use strict';
// PM station §4 (docs/90-agent/plans/2026-11-28-pm-station-design.md R19–R21): the payloads behind the
// 任務 tab, a task's panel and the 需求、Commit、證據 tabs — /station/v3/tasks, /station/v3/s/<id>/thread
// (and its stages' reports, /station/v3/s/<id>/report) and /station/v3/threads. The shapes are 2026-11-28-pm-station-index.md's 共用介面: change one here and
// groups E and F read the wrong thing. The thread is lib/thread.js (group C); `opts.thread` stands in
// for it in tests.
const station = require('./station.js');
const { stampOf } = require('./phonetodos.js');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('./registry.js');
const handoff = require('./handoff.js');
const card = require('./station-v3-card.js');
const spend = require('./spend.js');
const { FILE_MAX } = require('./files.js');

// The page R19 and R21 name, and the most a caller may ask for.
const LIMIT = 100;
// lib/detail.js KINDS: the five token kinds a day row's `tokens` is split into.
const KINDS = ['input', 'output', 'cacheRead', 'cacheWrite5m', 'cacheWrite1h'];
// The bare stamp (index 共用介面): `20261127T225042`, no `task-`.
const STAMP = /^\d{8}T\d{6}$/;
const bareOf = (started) => stampOf(started).replace(/^task-/, '');
// R20's budget for one thread payload, and the room left under it for `more`'s digits.
const THREAD_MAX = 50 * 1024;
const THREAD_ROOM = 1024;
const THREAD_KINDS = ['req', 'commit', 'evidence'];
// The most threads one /station/v3/threads request builds (memo hits are free). threadOf runs `git log`
// per ledger range, synchronously on the server's one thread: with no cap, a page over ~900 tasks whose
// threads are empty read every one of them, and the station stopped answering /healthz.
const THREAD_BUILDS = 10;
// The most entries memoOf leaves in a memo.
const MEMO_CAP = 4000;

const toMs = (t) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
const fin = (n) => (Number.isFinite(n) ? n : null);
const str = (v) => (typeof v === 'string' ? v : '');
const num = (v) => (Number.isFinite(v) ? v : 0);
const routeOf = (s) => (Array.isArray(s && s.route) ? s.route.filter((x) => typeof x === 'string') : []);
const updatedOf = (s) => fin(toMs(s.updated)) ?? fin(toMs(s.started)) ?? 0;
// lib/station-v3.js isWaiting: a question out on a session that is not down.
const isWaiting = (s) => Boolean(s) && Number.isFinite(s.gateAt) && s.state !== 'down';
const libOf = (o) => (o && o.thread) || require('./thread.js');
// station-121: a task with no `project` field is filed under its root's folder name, so the 專案
// cell, the /threads filter and the spend median group single-repo tasks as well.
const folderOf = (root) => str(root).split(/[\\/]+/).filter(Boolean).pop() || '';
const projectOf = (t) => str(t.sessions[0].project) || folderOf(t.root);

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

// A task's value read through the memo: one whose sessions are all down is held under `slot` while its
// newest session's update and its session count stay the same; a live one is read every time.
// heldOf asks without reading, so threadsOf can tell a free task from one its build cap must count.
function heldOf(memo, slot, t) {
    if (!memo || !t.sessions.every((s) => s.state === 'down')) return null;
    const h = memo.get(slot + t.key);
    return h && h.key === t.updatedAt + '|' + t.sessions.length ? h : null;
}
// The memo is the server's focusMemo (scripts/station.js), alive as long as the process: each set past
// MEMO_CAP drops the oldest-set entry, which a Map's insertion order names first.
function memoOf(memo, slot, t, read) {
    const held = heldOf(memo, slot, t);
    if (held) return held.value;
    const value = read();
    if (memo && t.sessions.every((s) => s.state === 'down')) {
        memo.delete(slot + t.key);
        memo.set(slot + t.key, { key: t.updatedAt + '|' + t.sessions.length, value });
        while (memo.size > MEMO_CAP) memo.delete(memo.keys().next().value);
    }
    return value;
}

// One 任務 row (index 共用介面 `GET /station/v3/tasks`). plan n/m and 缺 n are summaryOf's, the same 缺 n
// the panel shows; a task it cannot read shows 0/0 and no gap. summaryOf reads git now, and git that cannot
// run throws: that row shows 0/0 this time and nothing is held, so the next poll reads it again.
// updatedAt is the ms tasksIn sorts by, for the table's 「在跑 N 分前」 (station-123).
function taskRow(t, lib, memo) {
    const head = t.sessions[0];
    let sum = null;
    try {
        sum = memoOf(memo, 'v3:summary|', t, () => lib.summaryOf(t.root, t.stamp));
    } catch (e) {
        sum = null;
    }
    return {
        stamp: t.stamp,
        title: str(head.task),
        project: projectOf(t),
        root: str(t.root),
        stage: str(head.stage),
        route: routeOf(head),
        state: stateOf(t.sessions),
        updatedAt: t.updatedAt,
        planDone: sum ? num(sum.planDone) : 0,
        planTotal: sum ? num(sum.planTotal) : 0,
        gaps: sum ? num(sum.gaps) : 0,
        tokens: t.sessions.reduce((n, s) => n + tokensOf(s), 0),
        sessions: t.sessions.map((s) => s.sessionId),
    };
}

// station-ui-33: the four tabs' counts (index 共用介面 `counts`), keyed by the tab ids
// station-ui/src/v3/pm/Shell.tsx uses. projects is the distinct projectOf over every task shown; reqs,
// commits and evidence are the rows /station/v3/threads gives for that kind, walked to the end — itemsOf
// over each task's thread, so commits and evidence are threadOf's capped lists. A finished task's three
// numbers are held under 'v3:count|' as its summary is; a thread git cannot read counts nothing this
// time and is held nowhere, so the next poll reads it again.
function countsOf(all, lib, memo) {
    const counts = { projects: new Set(all.map(projectOf)).size, reqs: 0, commits: 0, evidence: 0 };
    for (const t of all) {
        let n = null;
        try {
            n = memoOf(memo, 'v3:count|', t, () => {
                const thread = lib.threadOf(t.root, t.stamp);
                return { reqs: itemsOf(thread, 'req').length, commits: itemsOf(thread, 'commit').length, evidence: itemsOf(thread, 'evidence').length };
            });
        } catch (e) {
            n = null;
        }
        if (!n) continue;
        counts.reqs += n.reqs;
        counts.commits += n.commits;
        counts.evidence += n.evidence;
    }
    return counts;
}

// The 任務 table's page: `limit` tasks (100, at most 100) newest first, strictly after `cursor`.
// summaryOf runs for the page's rows only, and a finished task's is held in `opts.memo`.
function tasksOf(model, q, opts) {
    const lib = libOf(opts);
    const memo = opts && opts.memo instanceof Map ? opts.memo : null;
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
        rows: page.map((t) => taskRow(t, lib, memo)),
        next: start + limit < all.length && page.length ? cursorOf(page[page.length - 1]) : null,
        counts: countsOf(all, lib, memo),
    };
}

// Each stage on the route: its newest lap's report file (lib/handoff.js fileFor: `<stage>.md`, then
// `<stage>-<n>.md`) relative to `root` with `/` separators — shown as the report's name; R22's
// full text is reportOf's, by stage — and the four plain lines its gate block filed (handoff.readGate). `path` is
// null for a stage with no report on disk; `plain` is null then too, or for a report with no readable block.
function stagesOf(root, data) {
    return routeOf(data).map((stage) => {
        const file = handoff.handoffPath(root, data, stage, handoff.lapOf(data, stage));
        const there = Boolean(file) && fs.existsSync(file);
        const gate = there ? handoff.readGate(file) : null;
        const p = gate && !gate.invalid && gate.plain && typeof gate.plain === 'object' ? gate.plain : null;
        return {
            stage,
            path: there ? path.relative(root, file).replace(/\\/g, '/') : null,
            plain: p ? { done: str(p.done), result: str(p.result), decide: str(p.decide), risk: str(p.risk) } : null,
        };
    });
}

// The 去批准 box: the question still out and its option labels. A gate is out while the entry is live
// and carries `gateAt` (lib/registry.js gateOpen stamps it, gateClose deletes it); null otherwise.
function gateNow(root, id, data, memo) {
    if (data.active !== true || !Number.isFinite(data.gateAt)) return null;
    const g = card.gateOf(root, id, { memo });
    return g ? { question: g.question, options: g.options.map((o) => o.label) } : null;
}

// One task's tokens per stage, all five kinds, from its sessions' day rows (lib/detail.js daysOf — the
// rows /v3#/review/spend splits by stage, lib/station-v3-spend.js factsOf). A row with no stage counts
// toward none, as the spend page files it under 沒有 stage.
function stageTokens(sessions) {
    const by = new Map();
    for (const s of sessions) {
        const days = s && s.detail && Array.isArray(s.detail.days) ? s.detail.days : [];
        for (const d of days) {
            if (!d || typeof d.stage !== 'string' || !d.stage || !d.tokens || typeof d.tokens !== 'object') continue;
            by.set(d.stage, (by.get(d.stage) || 0) + KINDS.reduce((n, k) => n + num(d.tokens[k]), 0));
        }
    }
    return by;
}

// R13's 花費 by stage: this task's tokens per stage (the route's stages in order, then any other the
// rows name) and, per stage, lib/spend.js median over the same project's done tasks — a done task with
// nothing at a stage counts 0 there. The task is found by session id, not root, so a root spelt
// another way by focusRoot still matches. median is null when the project has no done task.
function spendFor(model, id, data) {
    const all = tasksIn(model);
    const own = all.find((t) => t.sessions.some((s) => s.sessionId === id));
    const route = routeOf(data);
    const mine = stageTokens(own ? own.sessions : []);
    const names = [...route, ...[...mine.keys()].filter((k) => !route.includes(k))];
    const project = own ? projectOf(own) : null;
    const done = all.filter((t) => stateOf(t.sessions) === 'done' && projectOf(t) === project).map((t) => stageTokens(t.sessions));
    let median = null;
    if (done.length) {
        median = {};
        for (const stage of names) median[stage] = spend.median(done.map((m) => m.get(stage) || 0));
    }
    return { stages: names.map((stage) => ({ stage, tokens: mine.get(stage) || 0 })), median };
}

// R20: keep the payload under THREAD_MAX by dropping, one at a time, the last item of the longest
// commits or evidence list, counted into that R's `more` so the panel says 還有 <n>.
function fit(payload) {
    const reqs = Array.isArray(payload.reqs) ? payload.reqs : [];
    for (const r of reqs) {
        if (!r.more || typeof r.more !== 'object') r.more = { commits: 0, evidence: 0 };
        if (!Array.isArray(r.commits)) r.commits = [];
        if (!Array.isArray(r.evidence)) r.evidence = [];
    }
    let size = Buffer.byteLength(JSON.stringify(payload));
    while (size > THREAD_MAX - THREAD_ROOM) {
        let pick = null;
        let kind = null;
        for (const r of reqs) {
            for (const k of ['commits', 'evidence']) if (r[k].length && (!pick || r[k].length > pick[kind].length)) { pick = r; kind = k; }
        }
        if (!pick) break;
        const item = pick[kind].pop();
        pick.more[kind] = num(pick.more[kind]) + 1;
        size -= Buffer.byteLength(JSON.stringify(item)) + 1;
    }
    return payload;
}

// One task's panel (index 共用介面 `GET /station/v3/s/<id>/thread`): `id` is a session id, as every v3
// `s/<id>/…` route takes; threadOf gets the bare stamp of that entry's `started`, then its stages'
// report paths and plain lines, the gate still out and R13's spend by stage (over `opts.model`, the
// server's shared model) are added. null for an id with no entry under `root`.
function threadPayloadOf(root, id, opts) {
    const o = opts || {};
    const data = registry.sessionPath(root, id) ? registry.readSession(root, id) : null;
    if (!data) return null;
    const memo = o.memo instanceof Map ? o.memo : null;
    const thread = libOf(o).threadOf(root, bareOf(data.started));
    return fit(Object.assign({}, thread, { stages: stagesOf(root, data), gate: gateNow(root, id, data, memo), spend: spendFor(o.model || null, id, data) }));
}

// R22: one stage's report for the 看這站的全文 box, as { code, body }. The file is the one stagesOf names —
// handoff.handoffPath at the stage's newest lap — for a stage on this session's own route, never a path the
// client sends: build/ is git-ignored, so /station/files (tracked paths only) cannot serve it. Past
// files.js FILE_MAX it is tooBig with no text, as /station/files/read answers. null for an id with no entry.
function reportOf(root, id, stage) {
    const data = registry.sessionPath(root, id) ? registry.readSession(root, id) : null;
    if (!data) return null;
    const route = routeOf(data);
    if (!route.includes(stage)) return { code: 400, body: { error: 'stage is one of ' + route.join(', ') } };
    const file = handoff.handoffPath(root, data, stage, handoff.lapOf(data, stage));
    let st = null;
    try {
        st = file ? fs.statSync(file) : null;
    } catch (e) {
        st = null;
    }
    if (!st || !st.isFile()) return { code: 404, body: { error: 'no report for ' + stage } };
    if (st.size > FILE_MAX) return { code: 200, body: { text: null, tooBig: true } };
    return { code: 200, body: { text: fs.readFileSync(file, 'utf8'), tooBig: false } };
}

// The rows of one kind a thread gives: each R without its lists, or each commit or evidence row with
// the R it sits under.
function itemsOf(thread, kind) {
    const out = [];
    for (const r of thread && Array.isArray(thread.reqs) ? thread.reqs : []) {
        if (kind === 'req') {
            out.push({ id: r.id, text: r.text, components: r.components, tasks: r.tasks, gaps: r.gaps, more: r.more });
            continue;
        }
        const list = kind === 'commit' ? r.commits : r.evidence;
        for (const x of Array.isArray(list) ? list : []) out.push(Object.assign({ req: r.id }, x));
    }
    return out;
}

// The threads cursor: the task the next row sits in and how many of its rows came before it.
const threadCursorOf = (t, skip) => Buffer.from(t.updatedAt + ':' + skip + ':' + t.key, 'utf8').toString('base64url');
function threadAfterOf(cursor) {
    if (typeof cursor !== 'string' || !cursor) return null;
    const m = /^(\d+):(\d+):(.+)$/s.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
    return m ? { updatedAt: Number(m[1]), skip: Number(m[2]), key: m[3] } : null;
}

// The 需求、Commit、證據 tables (index 共用介面 `GET /station/v3/threads`): tasks newest first, filtered by
// project, each task's rows of `kind` in thread order, `limit` (100) a page. Threads are read only
// until the page fills, and at most THREAD_BUILDS of them outside the memo (a memo hit is free): past
// that the page ends at the first task not read. So a page may be short, or empty with `next` set —
// THREAD_BUILDS tasks with no R give no rows — and a client follows `next` until it is null, not until a page
// comes back short. Each page reads at least one task, so the walk ends.
function threadsOf(model, q, opts) {
    q = q || {};
    const o = opts || {};
    const lib = libOf(o);
    const memo = o.memo instanceof Map ? o.memo : null;
    const kind = THREAD_KINDS.includes(q.kind) ? q.kind : 'req';
    const project = str(q.project);
    const all = tasksIn(model).filter((t) => !project || projectOf(t) === project);
    const limit = limitOf(q.limit);
    const after = threadAfterOf(q.cursor);
    let start = 0;
    if (after) {
        start = all.findIndex((t) => newestFirst(t, after) >= 0);
        if (start < 0) start = all.length;
    }
    const rows = [];
    let next = null;
    let built = 0;
    for (let i = start; i < all.length && next === null; i++) {
        const t = all[i];
        const skip = after && t.key === after.key ? after.skip : 0;
        if (rows.length === limit || (built >= THREAD_BUILDS && !heldOf(memo, 'v3:thread|', t))) {
            next = threadCursorOf(t, skip);
            break;
        }
        const thread = memoOf(memo, 'v3:thread|', t, () => {
            built++;
            return lib.threadOf(t.root, t.stamp);
        });
        const items = itemsOf(thread, kind);
        const head = t.sessions[0];
        for (let j = skip; j < items.length; j++) {
            if (rows.length === limit) {
                next = threadCursorOf(t, j);
                break;
            }
            rows.push(Object.assign({ stamp: t.stamp, project: projectOf(t), title: str(head.task) }, items[j]));
        }
    }
    return { rows, next };
}

module.exports = { tasksOf, threadPayloadOf, threadsOf, reportOf, LIMIT, THREAD_MAX, THREAD_BUILDS, MEMO_CAP };
