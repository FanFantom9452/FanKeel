'use strict';

// docs/90-agent/plans/2026-11-11-plan-handover-design.md §1: every time a hook
// stops a tool call, one JSON line in `.fankeel/build/intercepts/<UTC day>.jsonl`
// (ignored by `.fankeel/.gitignore`'s `build/`). Written by lib/hook.js after
// the hook's own output; read by scripts/sessions.js --intercepts and
// lib/station.js. Nothing here may throw, and nothing here changes a decision.

const fs = require('node:fs');
const path = require('node:path');

const DECISIONS = ['deny', 'ask', 'block', 'queued', 'answered'];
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

// The day files from `since` to `until` (YYYY-MM-DD, both inclusive, either left out). ENOENT is "no log yet"; any
// other failure is reported, never thrown, so a page can tell the two apart.
function summary(root, opts) {
    const o = opts || {};
    let names;
    try {
        names = fs.readdirSync(dirFor(root)).filter((n) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(n)).sort();
    } catch (e) {
        if (e && e.code === 'ENOENT') return { total: 0, byRule: [], recent: [] };
        return { total: 0, byRule: [], recent: [], error: String((e && e.message) || e) };
    }
    const rows = [];
    try {
        for (const n of names) {
            if (o.since && n.slice(0, 10) < o.since) continue;
            if (o.until && n.slice(0, 10) > o.until) continue;
            rows.push(...parseLines(fs.readFileSync(path.join(dirFor(root), n), 'utf8')));
        }
    } catch (e) {
        return { total: 0, byRule: [], recent: [], error: String((e && e.message) || e) };
    }
    // An omitted session or task (null or undefined) is no filter; task '' is the rows with no task.
    const kept = rows.filter((r) => (o.session == null || r.session === o.session) && (o.task == null || r.task === o.task));
    const groups = new Map();
    for (const r of kept) {
        const key = r.hook + '\0' + r.rule;
        const g = groups.get(key) || { hook: r.hook, rule: r.rule, n: 0, decisions: {} };
        g.n += 1;
        g.decisions[r.decision] = (g.decisions[r.decision] || 0) + 1;
        groups.set(key, g);
    }
    const byRule = [...groups.values()].sort((a, b) => b.n - a.n || a.hook.localeCompare(b.hook) || a.rule.localeCompare(b.rule));
    const recent = kept.slice().sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, RECENT);
    return { total: kept.length, byRule, recent };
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

function rowOf(o) {
    const payload = o.payload || {};
    const data = o.data || null;
    return {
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
