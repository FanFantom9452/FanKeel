'use strict';
// Where a transcript wrote its whole context into the cache again, and what
// it had been waiting on just before. The ratio is the pane's ♻×N
// (hooks/pane-agents.ts spendLabel): every request's cache writes over the
// largest single request's context, read off the same lines — an assistant
// line with a non-empty `message.usage`, one per `requestId` with the last
// line winning, a line with none counted on its own. A rewrite is a request
// after the first that wrote more than it read from the cache, the test
// lib/conversation.js spendOf uses for its hour-away breaks.
const { notificationOf, textOf } = require('./usage.js');

// hooks/pane-agents.ts keeps its own copy — a mod imports only its
// siblings — and tests/rewrite.test.js holds the two equal.
const REWRITE_AT = 1.5;
const TTL_MS = { '5m': 5 * 60e3, '1h': 3600e3 };
const AGENT_TOOLS = new Set(['Agent', 'Task', 'Workflow']);
const BACKGROUND_TOOLS = new Set(['BashOutput', 'Monitor']);
const CAUSES = { agent: '等子 agent', background: '等背景指令', user: '等使用者答關卡', other: '其他' };

const record = (v) => (v && typeof v === 'object' ? v : {});
const count = (u, k) => (typeof u[k] === 'number' && Number.isFinite(u[k]) ? u[k] : 0);

function rewriteTimes(written, peak) {
    return peak > 0 ? written / peak : 0;
}

// One row per request in the order first met: the index of its first and
// last line, their timestamps, its last usage and every tool_use it made.
function requestsOf(entries, sidechain) {
    const by = new Map();
    entries.forEach((e, i) => {
        if (!e || e.type !== 'assistant') return;
        if (!sidechain && e.isSidechain === true) return;
        const message = record(e.message);
        const u = record(message.usage);
        if (!Object.keys(u).length) return;
        const key = typeof e.requestId === 'string' && e.requestId ? e.requestId : 'line-' + i;
        const at = typeof e.timestamp === 'string' ? Date.parse(e.timestamp) : NaN;
        let r = by.get(key);
        if (!r) {
            r = { first: i, last: i, firstAt: at, lastAt: at, usage: u, tools: [] };
            by.set(key, r);
        }
        r.last = i;
        r.usage = u;
        if (Number.isFinite(at)) {
            if (!Number.isFinite(r.firstAt)) r.firstAt = at;
            r.lastAt = at;
        }
        for (const b of Array.isArray(message.content) ? message.content : []) {
            if (b && b.type === 'tool_use' && typeof b.name === 'string') {
                r.tools.push({ id: typeof b.id === 'string' ? b.id : '', name: b.name, input: record(b.input) });
            }
        }
    });
    return [...by.values()];
}

// What the transcript waited on between `prev` and `cur`: a task-notification
// in between names the tool_use it answers; else the tools `prev` called; else
// a line the user typed; else other.
function causeOf(entries, prev, cur, uses) {
    for (let i = prev.last + 1; i < cur.first; i++) {
        const note = notificationOf(entries[i]);
        if (!note) continue;
        const use = uses.get(note.toolUseId);
        if (!use) return 'other';
        return AGENT_TOOLS.has(use.name) ? 'agent' : 'background';
    }
    if (prev.tools.some((t) => t.name === 'AskUserQuestion')) return 'user';
    if (prev.tools.some((t) => AGENT_TOOLS.has(t.name))) return 'agent';
    if (prev.tools.some((t) => BACKGROUND_TOOLS.has(t.name) || (t.name === 'Bash' && t.input.run_in_background === true))) return 'background';
    for (let i = prev.last + 1; i < cur.first; i++) {
        const e = entries[i];
        if (!e || e.type !== 'user' || !e.message) continue;
        const c = e.message.content;
        const typed = typeof c === 'string' ? c
            : Array.isArray(c) && !c.some((b) => b && b.type === 'tool_result') ? textOf(c) : '';
        if (typed.trim()) return 'user';
    }
    return 'other';
}

function rewritesOf(entries, opts) {
    const list = Array.isArray(entries) ? entries : [];
    const reqs = requestsOf(list, Boolean(opts && opts.sidechain));
    if (!reqs.length) return null;
    const uses = new Map();
    for (const r of reqs) for (const t of r.tools) if (t.id) uses.set(t.id, t);
    let peak = 0;
    let written = 0;
    const events = [];
    reqs.forEach((r, k) => {
        const write = count(r.usage, 'cache_creation_input_tokens');
        const read = count(r.usage, 'cache_read_input_tokens');
        peak = Math.max(peak, count(r.usage, 'input_tokens') + read + write);
        written += write;
        if (k === 0 || !(write > read)) return;
        const prev = reqs[k - 1];
        const gapMs = Number.isFinite(r.firstAt) && Number.isFinite(prev.lastAt) ? r.firstAt - prev.lastAt : null;
        const ttl = count(record(r.usage.cache_creation), 'ephemeral_1h_input_tokens') > 0 ? '1h' : '5m';
        const cause = causeOf(list, prev, r, uses);
        events.push({
            turn: k + 1, at: r.firstAt, write, read, gapMs, ttl,
            expired: gapMs !== null && gapMs > TTL_MS[ttl],
            cause, label: CAUSES[cause], tools: prev.tools.map((t) => t.name),
        });
    });
    const times = rewriteTimes(written, peak);
    return { requests: reqs.length, peak, written, times, flagged: times >= REWRITE_AT, events };
}

function gapLabel(ms) {
    if (ms === null || !Number.isFinite(ms)) return '?';
    const s = Math.floor(ms / 1000);
    return s < 60 ? s + 's' : Math.floor(s / 60) + 'm' + String(s % 60).padStart(2, '0') + 's';
}

// The lines `conversation.js --rewrites` prints and the retro copies: the
// transcripts read, then each one at REWRITE_AT or more, highest first, with
// every rewrite under it.
function reportOf(rows) {
    const read = (Array.isArray(rows) ? rows : []).filter((x) => x && x.r);
    const high = read.filter((x) => x.r.flagged).sort((a, b) => b.r.times - a.r.times);
    const out = ['rewrites: ' + read.length + ' transcripts read, ' + high.length + ' at ×' + REWRITE_AT + ' or more'];
    for (const { name, r } of high) {
        out.push(name + ' ×' + r.times.toFixed(1) + ' — peak ' + r.peak + ', written ' + r.written + ', ' + r.events.length + ' rewrites');
        for (const e of r.events) {
            out.push('  request ' + e.turn + ' — gap ' + gapLabel(e.gapMs) + ' — ' + e.label
                + (e.tools.length ? ' (' + e.tools.join(', ') + ')' : '')
                + ' — ' + e.ttl + ' cache ' + (e.expired ? 'expired' : 'still live'));
        }
    }
    return out.join('\n') + '\n';
}

module.exports = { REWRITE_AT, CAUSES, rewriteTimes, rewritesOf, gapLabel, reportOf };
