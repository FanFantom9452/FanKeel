'use strict';

// docs/99-archive/2026-11-11-plan-handover-design.md §1: every time a hook
// stops a tool call, one JSON line in `.fankeel/build/intercepts/<UTC day>.jsonl`
// (ignored by `.fankeel/.gitignore`'s `build/`). Written by lib/hook.js after
// the hook's own output; read by scripts/sessions.js --intercepts and
// lib/station.js. Nothing here may throw, and nothing here changes a decision.

const fs = require('node:fs');
const path = require('node:path');

// `pass` is a stage gate let out (design 2026-11-13 gate-first-try §4): it is
// logged so summary() can count first tries, and is never an intercept.
const DECISIONS = ['deny', 'ask', 'block', 'queued', 'answered', 'pass'];
const DIGEST_MAX = 200;
const RECENT = 10;

function dirFor(root) {
    return path.join(root, '.fankeel', 'build', 'intercepts');
}

// `at` is an ISO 8601 string (the station page reads it with Date.parse).
function dayOf(at) {
    return new Date(Date.parse(at)).toISOString().slice(0, 10);
}

function record(root, row) {
    try {
        if (!fs.existsSync(path.join(root, '.fankeel'))) return false;
        const dir = dirFor(root);
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(path.join(dir, dayOf(row.at) + '.jsonl'), JSON.stringify(row) + '\n');
        return true;
    } catch (e) {
        return false;
    }
}

function parseLines(text) {
    const rows = [];
    for (const line of text.split('\n')) {
        if (!line) continue;
        try {
            const r = JSON.parse(line);
            if (r && typeof r.at === 'string' && typeof r.hook === 'string') rows.push(r);
        } catch (e) { /* a torn line is not a row */ }
    }
    return rows;
}

function read(root, day) {
    try {
        return parseLines(fs.readFileSync(path.join(dirFor(root), day + '.jsonl'), 'utf8'));
    } catch (e) {
        return [];
    }
}

const noGates = () => ({ n: 0, firstTry: 0 });

// design 2026-11-13 gate-first-try §4: every pass row is a stage gate let out;
// it is a first try when, walking back over the rows of its own session and
// stage to the pass before it, none is gate.js's deny.
function gatesOf(rows) {
    const sorted = rows.slice().sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0));
    let n = 0;
    let firstTry = 0;
    const fixed = {};
    sorted.forEach((r, i) => {
        if (r.decision !== 'pass') return;
        n += 1;
        tally(fixed, r.fields);
        let denied = false;
        for (let j = i - 1; j >= 0; j--) {
            const p = sorted[j];
            if (p.session !== r.session || p.stage !== r.stage) continue;
            if (p.decision === 'pass') break;
            if (p.hook === 'gate' && p.decision === 'deny') { denied = true; break; }
        }
        if (!denied) firstTry += 1;
    });
    return Object.keys(fixed).length ? { n, firstTry, fixed } : { n, firstTry };
}

// The day files from `since` to `until` (YYYY-MM-DD, both inclusive, either left out). ENOENT is "no log yet"; any
// other failure is reported, never thrown, so a page can tell the two apart.
// A pass row is left out of total, byRule and recent — the station and the
// task card read total as the number of intercepts — and counted in `gates`.
function summary(root, opts) {
    const o = opts || {};
    let names;
    try {
        names = fs.readdirSync(dirFor(root)).filter((n) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(n)).sort();
    } catch (e) {
        if (e && e.code === 'ENOENT') return { total: 0, byRule: [], recent: [], gates: noGates() };
        return { total: 0, byRule: [], recent: [], gates: noGates(), error: String((e && e.message) || e) };
    }
    const rows = [];
    try {
        for (const n of names) {
            if (o.since && n.slice(0, 10) < o.since) continue;
            if (o.until && n.slice(0, 10) > o.until) continue;
            rows.push(...parseLines(fs.readFileSync(path.join(dirFor(root), n), 'utf8')));
        }
    } catch (e) {
        return { total: 0, byRule: [], recent: [], gates: noGates(), error: String((e && e.message) || e) };
    }
    // An omitted session or task (null or undefined) is no filter; task '' is the rows with no task.
    const kept = rows.filter((r) => (o.session == null || r.session === o.session) && (o.task == null || r.task === o.task));
    const counted = kept.filter((r) => r.decision !== 'pass');
    const groups = new Map();
    for (const r of counted) {
        const key = r.hook + '\0' + r.rule;
        const g = groups.get(key) || { hook: r.hook, rule: r.rule, n: 0, decisions: {} };
        g.n += 1;
        g.decisions[r.decision] = (g.decisions[r.decision] || 0) + 1;
        if (fieldsOf(r.fields)) tally(g.fields || (g.fields = {}), r.fields);
        groups.set(key, g);
    }
    const byRule = [...groups.values()].sort((a, b) => b.n - a.n || a.hook.localeCompare(b.hook) || a.rule.localeCompare(b.rule));
    const recent = counted.slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, RECENT);
    return { total: counted.length, byRule, recent, gates: gatesOf(kept) };
}

function taskOf(data) {
    const started = data && typeof data.started === 'string' ? data.started : '';
    return started ? 'task-' + started.replace(/[-:]/g, '').slice(0, 15) : '';
}

function modeOf(data) {
    if (data && Number.isFinite(data.leavingAt)) return 'away';
    if (data && typeof data.handoverAt === 'string' && data.handoverAt) return 'handover';
    if (data && data.preanswer && typeof data.preanswer === 'object' && data.preanswer.answers) return 'preanswer';
    return 'present';
}

function digestOf(payload, given) {
    const input = (payload && payload.tool_input) || {};
    const q = Array.isArray(input.questions) && input.questions[0] ? input.questions[0].question : '';
    const raw = given != null ? given : (input.command || q || input.file_path || '');
    return String(raw).replace(/\s+/g, ' ').trim().slice(0, DIGEST_MAX);
}

// judgement 2026-11-18-ask-refusal-casing-normalize: the gate fields a row
// was refused or mended on, kept only as a non-empty list of strings.
function fieldsOf(v) {
    return Array.isArray(v) && v.length && v.every((f) => typeof f === 'string') ? v.slice() : null;
}

function tally(into, fields) {
    for (const f of fieldsOf(fields) || []) into[f] = (into[f] || 0) + 1;
}

// `fixed` is there only when the hook mended or substituted the gate it let
// out (design 2026-11-13 gate-first-try §4); every other row has no such field.
function rowOf(o) {
    const payload = o.payload || {};
    const data = o.data || null;
    const row = {
        at: o.at || new Date().toISOString(),
        session: typeof payload.session_id === 'string' ? payload.session_id : '',
        task: taskOf(data),
        agent: typeof payload.agent_type === 'string' ? payload.agent_type : '',
        stage: data && typeof data.stage === 'string' ? data.stage : '',
        hook: String(o.hook || ''),
        rule: String(o.rule || 'other'),
        decision: String(o.decision || ''),
        digest: digestOf(payload, o.digest),
        mode: modeOf(data),
    };
    if (o.fixed === true) row.fixed = true;
    const fields = fieldsOf(o.fields);
    if (fields) row.fields = fields;
    return row;
}

// The refusals lib/hook.js refuse() prints, named by their opening words.
const RULES = [
    [/read-only agent_type/, 'read-only-agent'],
    [/fankeel-brain .*git|git .*fankeel-brain/i, 'brain-git'],
    [/already awaiting/, 'one-await'],
    [/is a controlled stage/, 'controlled-stage'],
    [/handoff file/i, 'handoff-write'],
    [/fankeel-brain.*Write|Write.*fankeel-brain/, 'brain-write'],
    [/is not on stage\.agents/, 'stage-agents'],
    [/plain explanation/, 'plain-unprinted'],
    [/"plain"|`plain`/, 'plain-shape'],
    [/no report|holds no `json gate` block|does not exist/, 'no-report'],
    [/gate-19|header .* must be/, 'gate19-format'],
    [/patrol/i, 'patrol-report'],
    [/not the judgement waiting/, 'judgement-mismatch'],
    [/errors? in (?:the )?gate|gate-check/, 'gate-errors'],
    [/word for word/, 'not-word-for-word'],
    [/already answered/, 'already-answered'],
    [/unchanged/, 'unchanged'],
    [/away|holding/i, 'away-hold'],
];
function ruleOf(reason) {
    const text = String(reason || '');
    const hit = RULES.find(([re]) => re.test(text));
    return hit ? hit[1] : 'other';
}

module.exports = { DECISIONS, dirFor, record, read, summary, rowOf, ruleOf };
