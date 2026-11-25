#!/usr/bin/env node
'use strict';

// PreToolUse on `Agent|Task`: the profile's `dispatch.inflight` (default eight)
// is how many Agent calls one response may make, and the next and later in the same assistant message are asked
// of the user first, with what they are likely to cost (dispatch-1). Claude
// Code writes one transcript line per content block, so one message's calls
// are the assistant lines sharing `message.id` — the grouping `pendingTool`
// in lib/handoff.js uses. Within the limit it writes nothing, so those calls
// reach the user's own permission rules untouched. Headless the transcript may
// not hold the in-flight message yet, so the position then comes from a marker
// file. Exits 0 on every path. Before both early returns it also reminds,
// once per session and 7-day window, when the newest 7-day reading is at or
// over QUOTA_AT (foreign-model-6) — a systemMessage, never a decision.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { run, parse, intercept } = require('../lib/hook.js');
const registry = require('../lib/registry.js');
const { costOf } = require('../lib/prices.js');
const { sessionDirOf, agentFiles } = require('../lib/usage.js');
const { tailEntries } = require('../lib/handoff.js');
const { readObject } = require('../lib/json.js');
const { readings } = require('../lib/quota.js');

const profileLib = require('../lib/profile.js');

const DEFAULT = 8;
const DISPATCH = new Set(['Agent', 'Task']);
const EVIDENCE = path.join(__dirname, '..', 'docs', '90-agent', 'reports', 'evidence');

// foreign-model-6 (docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md:161-165):
// SRE load shedding — remind before the weekly quota runs out, never block,
// as hooks/stop-failure.js only records and notifies. 7-day readings only:
// November has no 5-hour ones.
const QUOTA_AT = 80;
const pad = (n) => String(n).padStart(2, '0');
const stampOf = (ms) => {
    const d = new Date(ms);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
};

// The reminder for one reading (`readings()` in lib/quota.js: seconds), or
// null when it is under the line, malformed, or from a window already reset.
function quotaNote(reading, nowMs, at) {
    const line = at || QUOTA_AT;
    if (!reading || typeof reading.pct !== 'number' || typeof reading.resetsAt !== 'number') return null;
    if (reading.resetsAt * 1000 <= nowMs || reading.pct < line) return null;
    return 'fankeel: the 7-day quota is at ' + reading.pct + '% (reminder at ' + line + '%), resetting '
        + stampOf(reading.resetsAt * 1000) + '. A reminder only, nothing is blocked: wrap long work up or pace dispatches before it runs out.';
}

// Once per session and 7-day window: the window is the reset rounded to the
// hour, as lib/quota.js span() groups it. A session's subagents share it.
// With no session id, or a marker that cannot be written, it is always the first.
function firstQuota(payload, reading) {
    const sid = payload && typeof payload.session_id === 'string' ? payload.session_id : '';
    if (!sid) return true;
    const key = String(Math.round(reading.resetsAt / 3600));
    const file = path.join(os.tmpdir(), 'fankeel-dispatch-gate', safe(sid) + '-quota.log');
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        let seen = '';
        try { seen = fs.readFileSync(file, 'utf8'); } catch (e) { /* first one */ }
        if (seen.split('\n').includes(key)) return false;
        fs.appendFileSync(file, key + '\n');
        return true;
    } catch (e) { return true; }
}

// The newest 7-day reading under the root, from the three newest limits files
// by mtime: every session writes its own (hooks/pane-limits.ts), and reading
// all of them on every Agent call is the cost avoided.
function newestReading(root) {
    const dir = path.join(root, '.fankeel', 'build', 'limits');
    let names;
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.jsonl')); } catch (e) { return null; }
    const files = names.map((n) => {
        const f = path.join(dir, n);
        try { return { f, t: fs.statSync(f).mtimeMs }; } catch (e) { return null; }
    }).filter(Boolean).sort((a, b) => b.t - a.t).slice(0, 3);
    const text = files.map((x) => { try { return fs.readFileSync(x.f, 'utf8'); } catch (e) { return ''; } }).join('\n');
    const list = readings(text);
    return list.length ? list[list.length - 1] : null;
}

const blocksOf = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
const callsIn = (e) => blocksOf(e).filter((b) => b && b.type === 'tool_use' && DISPATCH.has(b.name));
const sameMessage = (a, b) => a === b || Boolean(a.message && b.message && a.message.id && a.message.id === b.message.id);

// Which Agent call of its assistant message this one is, from 1. Found by
// its own id where the transcript holds it already; otherwise it is the next
// block of the message still being written, or the first of a new message
// when a user line has come after the last assistant line.
function positionOf(entries, toolUseId, mark) {
    const assistant = entries.filter((e) => e && e.type === 'assistant');
    const owner = toolUseId ? assistant.find((e) => callsIn(e).some((b) => b.id === toolUseId)) : null;
    if (owner) {
        const calls = assistant.filter((e) => sameMessage(e, owner)).flatMap(callsIn);
        return calls.findIndex((b) => b.id === toolUseId) + 1;
    }
    let last = -1;
    entries.forEach((e, i) => { if (e && e.type === 'assistant') last = i; });
    if (last < 0 || entries.slice(last + 1).some((e) => e && e.type === 'user')) {
        if (typeof mark === 'function' && toolUseId) {
            const a = anchorOf(entries);
            if (a) return mark(a, toolUseId);
        }
        return 1;
    }
    return assistant.filter((e) => sameMessage(e, entries[last])).flatMap(callsIn).length + 1;
}

// The newest user or assistant line names the response in flight: lines
// appended between two sibling hooks (attachments, api-request) leave it be.
function anchorOf(entries) {
    for (let i = entries.length - 1; i >= 0; i--) {
        const e = entries[i];
        if (!e || (e.type !== 'user' && e.type !== 'assistant')) continue;
        if (typeof e.uuid === 'string') return e.uuid;
        return typeof e.timestamp === 'string' ? e.timestamp : null;
    }
    return null;
}

const safe = (s) => String(s).replace(/[^\w.-]/g, '_');
const markFile = (payload) => path.join(os.tmpdir(), 'fankeel-dispatch-gate',
    safe(payload.session_id) + (payload.agent_id ? '-' + safe(payload.agent_id) : '') + '.log');

// Append first (the race-safe step), then read: the order of ids under one
// anchor is the order the hooks ran in. The append is race-safe; the 64KB
// truncation is not: a wipe mid-response resets that response's count
// (accepted, rare).
function markIn(file) {
    return (anchor, id) => {
        try {
            fs.mkdirSync(path.dirname(file), { recursive: true });
            try { if (fs.statSync(file).size > 65536) fs.writeFileSync(file, ''); } catch (e) { /* not there yet */ }
            fs.appendFileSync(file, anchor + '\t' + id + '\n');
            const ids = [];
            for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
                const [a, i] = line.split('\t');
                if (a === anchor && i && !ids.includes(i)) ids.push(i);
            }
            const at = ids.indexOf(id);
            return at < 0 ? 1 : at + 1;
        } catch (e) { return 1; }
    };
}

// The transcript the calls are in: a subagent's own file when a subagent
// dispatches (`agent_id`, the path hooks/budget.js reads), else the session's.
function transcriptFor(payload) {
    const main = typeof payload.transcript_path === 'string' ? payload.transcript_path : '';
    if (!main) return null;
    if (!payload.agent_id) return main;
    const dir = sessionDirOf(main);
    if (!dir) return null;
    // A workflow's agents write under subagents/workflows/<run>/ (hooks/budget.js
    // walks there too); the direct path first, since the walk reads a directory.
    const name = 'agent-' + payload.agent_id + '.jsonl';
    const direct = path.join(dir, 'subagents', name);
    if (fs.existsSync(direct)) return direct;
    return agentFiles(dir).find((f) => path.basename(f) === name) || direct;
}

// `fankeel:fankeel-reader-high` is the bench's `reader`.
const roleOf = (type) => String(type || '').replace(/^fankeel:/, '').replace(/^fankeel-/, '').replace(/-(high|xhigh)$/, '');

// One dispatch of `role`, from the newest bench summary that ran it:
// `bench.js tally` writes <evidence>/<date>-*/role-<role>-<stamp>/summary.json,
// whose `arms` carry `roleUsd` over `runs` (lib/bench.js roleTally). The arm
// is the dispatch's own `model` where the summary ran one, else all of them.
function benchPerDispatch(evidenceRoot, role, model) {
    const prefix = 'role-' + role + '-';
    let best = null;
    let dates;
    try { dates = fs.readdirSync(evidenceRoot); } catch (e) { return null; }
    for (const d of dates) {
        let batches;
        try { batches = fs.readdirSync(path.join(evidenceRoot, d)); } catch (e) { continue; }
        for (const b of batches) {
            if (!b.startsWith(prefix)) continue;
            if (!best || b > best.batch) best = { batch: b, file: path.join(evidenceRoot, d, b, 'summary.json') };
        }
    }
    if (!best) return null;
    const summary = readObject(best.file);
    const arms = summary && summary.arms;
    if (!Array.isArray(arms)) return null;
    const own = arms.filter((a) => a && a.arm === model);
    const pick = own.length ? own : arms.filter(Boolean);
    const runs = pick.reduce((n, a) => n + (a.runs || 0), 0);
    const usd = pick.reduce((n, a) => n + (a.roleUsd || 0), 0);
    return runs ? { usd: usd / runs, batch: best.batch } : null;
}

// What this task has spent, priced by lib/prices.js from the registry's
// `spend` — written by hooks/leave.js when a session ends, so a resumed
// session is the one that has it — or null when no stage has any.
function spentSoFar(data) {
    const spend = data && data.spend && typeof data.spend === 'object' ? data.spend : null;
    if (!spend) return null;
    let usd = 0;
    let any = false;
    for (const stage of Object.keys(spend)) {
        const s = registry.spendOf(data, stage);
        if (!s) continue;
        any = true;
        usd += costOf(s.models).usd + (s.subagents ? costOf(s.subagents.models).usd : 0);
    }
    return any ? usd : null;
}

function decide(payload, opts) {
    if (!payload || !DISPATCH.has(payload.tool_name)) return null;
    const o = opts || {};
    // Before both early returns: inflight is unlimited here, so the line
    // below is almost never crossed (judgement :165).
    const due = quotaNote(o.quota, o.now || Date.now(), o.quotaAt);
    const note = due && firstQuota(payload, o.quota) ? due : null;
    const quiet = note ? { note } : null;
    const file = transcriptFor(payload);
    if (!file) return quiet;
    const mark = typeof payload.session_id === 'string' && payload.session_id ? markIn(markFile(payload)) : null;
    const n = positionOf(tailEntries(file) || [], payload.tool_use_id, mark);
    const limit = o.limit || DEFAULT;
    if (n <= limit) return quiet;
    const input = payload.tool_input && typeof payload.tool_input === 'object' ? payload.tool_input : {};
    const role = roleOf(input.subagent_type);
    const head = 'fankeel: this is Agent call ' + n + ' in one response, past dispatch.inflight (' + limit + '). ';
    const spent = spentSoFar(opts && opts.data);
    if (spent !== null) return { reason: head + 'This task has spent $' + spent.toFixed(2) + ' so far (registry spend, priced by lib/prices.js).', ...(note ? { note } : {}) };
    const bench = benchPerDispatch(opts && opts.evidenceRoot, role, input.model);
    if (bench) return { reason: head + 'About $' + (bench.usd * n).toFixed(3) + ' for these ' + n + ' dispatches: $' + bench.usd.toFixed(4) + ' each for ' + role + ' in ' + bench.batch + '.', ...(note ? { note } : {}) };
    return { reason: head + 'No figure: no stage has recorded spend and no bench ran ' + role + '.', ...(note ? { note } : {}) };
}

function main(raw) {
    const payload = parse(raw);
    if (!payload || !DISPATCH.has(payload.tool_name)) return;
    let data = null;
    try { data = registry.readSession(registry.rootFor(payload), payload.session_id); } catch (e) { /* no registry: the bench figure */ }
    let limit = DEFAULT;
    try {
        const root = registry.rootFor(payload);
        const values = data ? profileLib.profileFor(root, data).values : profileLib.read(root, profileLib.configDirOf()).values;
        limit = profileLib.inflightOf(values);
    } catch (e) { /* no profile: eight */ }
    let quota = null;
    try { quota = newestReading(registry.rootFor(payload)); } catch (e) { /* no limits: no note */ }
    const out = decide(payload, { data, evidenceRoot: EVIDENCE, limit, quota });
    if (!out) return;
    const hso = { hookEventName: 'PreToolUse' };
    if (out.reason) {
        hso.permissionDecision = 'ask';
        hso.permissionDecisionReason = out.note ? out.reason + ' ' + out.note : out.reason;
    }
    if (out.note) hso.additionalContext = out.note;
    process.stdout.write(JSON.stringify(Object.assign(out.note ? { systemMessage: out.note } : {}, { hookSpecificOutput: hso })));
    if (!out.reason) return;
    const input = payload.tool_input || {};
    intercept('dispatch-inflight', 'ask', { digest: [input.subagent_type, input.description].filter(Boolean).join(' ') });
}

if (require.main === module) run(main);

module.exports = { positionOf, benchPerDispatch, spentSoFar, decide, quotaNote, newestReading, QUOTA_AT };
