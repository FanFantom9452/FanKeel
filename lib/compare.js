'use strict';

// Two date ranges of Claude Code use, side by side, read from the transcripts
// under <configDir>/projects — the before and after of installing fankeel on a
// machine whose owner kept its transcripts. Per session, never totals: the two
// ranges did different work, and per-session figures are what can be set side
// by side. Every number is usage.summarise()'s (a session's own lines) or
// usage.agentsOf's (its agents'), so the requestId dedupe and the sidechain
// rule are the station's own; nothing here reads a registry, so the
// weeks before fankeel was installed read the same as the weeks after.

const fs = require('node:fs');
const path = require('node:path');
const usage = require('./usage.js');
const prices = require('./prices.js');

// lib/replay.js:30's set of tools that change a file; not exported there.
const EDITS = new Set(['Edit', 'Write', 'NotebookEdit', 'MultiEdit']);
// The before-after judgement (2026-11-18) §6: a median's bootstrap under 20
// sessions is not to be trusted, so a group short of 20 in either range is
// listed and not compared.
const MIN_GROUP = 20;
const RESAMPLES = 2000;
// Fixed, so the same transcripts print the same interval.
const SEED = 20261118;

// 'YYYY-MM-DD..YYYY-MM-DD', whole days on this machine's clock, the last day
// included: `to` is the midnight after it.
function parseRange(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})\.\.(\d{4})-(\d{2})-(\d{2})$/.exec(String(text || ''));
    if (!m) throw new Error('a range is YYYY-MM-DD..YYYY-MM-DD, got ' + text);
    const from = new Date(+m[1], +m[2] - 1, +m[3]).getTime();
    const to = new Date(+m[4], +m[5] - 1, +m[6] + 1).getTime();
    if (!(from < to)) throw new Error('a range ends on or after the day it starts: ' + text);
    return { label: text, from, to };
}

// Every main-session transcript under projects/. Agent files are reached
// through usage.agentsOf, never listed here, so none is counted twice. A file
// last written before `since` cannot hold a session that starts after it.
function transcripts(configDir, since) {
    const root = path.join(configDir, 'projects');
    let dirs;
    // A projects root that cannot be read is a wrong --config-dir, not an empty
    // history: say so rather than print a table of zeros.
    try {
        dirs = fs.readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory());
    } catch (e) {
        throw new Error('cannot read ' + root + ': ' + e.message);
    }
    const out = [];
    for (const d of dirs) {
        let names;
        try {
            names = fs.readdirSync(path.join(root, d.name));
        } catch (e) {
            if (e.code !== 'ENOENT') throw e;
            continue;
        }
        for (const name of names) {
            if (!name.endsWith('.jsonl')) continue;
            const file = path.join(root, d.name, name);
            try {
                if (fs.statSync(file).mtimeMs < since) continue;
            } catch (e) {
                if (e.code !== 'ENOENT') throw e;
                continue;
            }
            out.push(file);
        }
    }
    return out.sort();
}

// How many distinct files a session changed: every path an Edit, Write,
// MultiEdit or NotebookEdit names, in its own transcript and its agents',
// leaving out anything under .fankeel/. Backslashes read as slashes, so one
// file written both ways counts once. It is the output side the judgement
// groups sessions by: request counts rise with the tool itself.
function editCountOf(file) {
    const seen = new Set();
    const dir = usage.sessionDirOf(file);
    const files = [file].concat(dir ? usage.agentFiles(dir) : []);
    for (const f of files) {
        for (const e of usage.entriesOf(f) || []) {
            if (!e || e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) continue;
            for (const b of e.message.content) {
                if (!b || b.type !== 'tool_use' || !EDITS.has(b.name)) continue;
                const input = b.input && typeof b.input === 'object' ? b.input : {};
                const p = String(input.file_path || input.notebook_path || '').replace(/\\/g, '/');
                if (!p || /(^|\/)\.fankeel\//.test(p)) continue;
                seen.add(p);
            }
        }
    }
    return seen.size;
}

// One session: its own requests and its agents', in tokens and dollars. It
// starts at its transcript's first timestamp; null with none, or with neither
// an assistant line of its own nor an agent.
function sessionOf(file) {
    const span = usage.spanOf(file);
    if (!span) return null;
    const own = usage.summarise(file);
    const agents = usage.agentsOf(file);
    if (!own && !agents) return null;
    const models = {};
    usage.addModels(models, (own && own.usage.models) || {});
    usage.addModels(models, (agents && agents.models) || {});
    return {
        file,
        start: span.first,
        requests: (own ? own.usage.requests : 0) + (agents ? agents.requests : 0),
        tokens: usage.tokensOf(usage.splitOf(models)),
        usd: prices.costOf(models).usd,
        agentUsd: agents ? prices.costOf(agents.models).usd : 0,
        agents: agents ? agents.agents : 0,
        edited: editCountOf(file),
        models,
    };
}

// The q-th quantile, interpolated between the two nearest ranks; at q = 0.5
// it is the middle value, or the mean of the middle two, as median always was.
function quantile(xs, q) {
    if (!xs.length) return 0;
    const s = xs.slice().sort((a, b) => a - b);
    const pos = (s.length - 1) * q;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

function median(xs) {
    return quantile(xs, 0.5);
}

// The line between a small edit and a large one: the median edit count over
// the sessions of both ranges that edited anything, floored, at least 1.
// Worked out once and shared, so both ranges are cut by the same rule.
function cutOf(sessions) {
    const edited = sessions.filter((s) => s.edited > 0).map((s) => s.edited);
    return edited.length ? Math.max(1, Math.floor(quantile(edited, 0.5))) : 1;
}

const GROUPS = ['none', 'small', 'large'];

function groupKey(s, cut) {
    if (!s.edited) return 'none';
    return s.edited <= cut ? 'small' : 'large';
}

// mulberry32: a small seeded generator, so a bootstrap is repeatable.
function rng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// After's median over before's, with a 95% bootstrap interval: resample each
// range with replacement RESAMPLES times, take the 2.5th and 97.5th
// percentiles of the ratios. Null when either range has under MIN_GROUP
// sessions or before's median is zero.
function ratioOf(before, after) {
    if (before.length < MIN_GROUP || after.length < MIN_GROUP) return null;
    const mb = quantile(before, 0.5);
    if (!(mb > 0)) return null;
    const next = rng(SEED);
    const pick = (xs) => {
        const out = new Array(xs.length);
        for (let i = 0; i < xs.length; i++) out[i] = xs[Math.floor(next() * xs.length)];
        return out;
    };
    const draws = [];
    for (let i = 0; i < RESAMPLES; i++) {
        const b = quantile(pick(before), 0.5);
        const a = quantile(pick(after), 0.5);
        if (b > 0) draws.push(a / b);
    }
    return { x: quantile(after, 0.5) / mb, lo: quantile(draws, 0.025), hi: quantile(draws, 0.975) };
}

// One range's figures over the sessions that start inside it, and the same
// sessions in three groups by how many files they edited, `cut` deciding
// small from large.
function summary(range, sessions, cut) {
    const inside = sessions.filter((s) => s.start >= range.from && s.start < range.to);
    const usd = inside.reduce((n, s) => n + s.usd, 0);
    const tokens = inside.reduce((n, s) => n + s.tokens, 0);
    const agentUsd = inside.reduce((n, s) => n + s.agentUsd, 0);
    const models = {};
    for (const s of inside) {
        for (const [id, m] of Object.entries(s.models)) models[id] = (models[id] || 0) + prices.costOf({ [id]: m }).usd;
    }
    // 1h cache write 的美元，用 lib/prices.js 的費率；費率表沒有的 model 不算。spend-6 比的就是這個佔比。
    let write1h = 0;
    for (const s of inside) {
        for (const [id, m] of Object.entries(s.models)) {
            const r = prices.rateFor(id);
            if (r) write1h += m.cacheWrite1h * r.cacheWrite1h / 1e6;
        }
    }
    const groups = GROUPS.map((key) => {
        const usds = inside.filter((s) => groupKey(s, cut) === key).map((s) => s.usd);
        return { key, n: usds.length, p25: quantile(usds, 0.25), median: quantile(usds, 0.5), p75: quantile(usds, 0.75), usds, ratio: null };
    });
    return {
        label: range.label,
        sessions: inside.length,
        usd,
        tokens,
        usdPerSession: inside.length ? usd / inside.length : 0,
        medianUsd: median(inside.map((s) => s.usd)),
        tokensPerSession: inside.length ? tokens / inside.length : 0,
        agentShare: usd ? agentUsd / usd : 0,
        write1hShare: usd ? write1h / usd : 0,
        models,
        cut,
        groups,
    };
}

function compare(configDir, a, b) {
    const sessions = transcripts(configDir, Math.min(a.from, b.from)).map(sessionOf).filter(Boolean);
    const within = (s, r) => s.start >= r.from && s.start < r.to;
    const cut = cutOf(sessions.filter((s) => within(s, a) || within(s, b)));
    const rows = [summary(a, sessions, cut), summary(b, sessions, cut)];
    for (let i = 0; i < GROUPS.length; i++) {
        const ratio = ratioOf(rows[0].groups[i].usds, rows[1].groups[i].usds);
        rows[0].groups[i].ratio = ratio;
        rows[1].groups[i].ratio = ratio;
    }
    return rows;
}

// What a group is called on the table, the shared cut written into it.
function groupLabel(key, cut) {
    if (key === 'none') return 'no files edited';
    if (key === 'small') return cut === 1 ? 'small edit (1 file)' : 'small edit (1-' + cut + ' files)';
    return 'large edit (' + (cut + 1) + '+ files)';
}

// The after-over-before cell: refused under MIN_GROUP in either range, and
// an interval that spans 1 is said to show no clear difference rather than
// read as cheaper or dearer.
function ratioText(ga, gb) {
    if (ga.n < MIN_GROUP || gb.n < MIN_GROUP) {
        return 'too few sessions (' + Math.min(ga.n, gb.n) + '; needs ' + MIN_GROUP + ' in each), not compared';
    }
    const r = ga.ratio;
    if (!r) return 'before median is $0.00, no ratio';
    const x = (n) => n.toFixed(2) + 'x';
    return x(r.x) + ' (95% ' + x(r.lo) + '-' + x(r.hi) + ')' + (r.lo <= 1 && r.hi >= 1 ? ', no clear difference' : '');
}

// The judgement's sentence for the user (§7), printed under every table.
const CAVEAT = 'This table only says what each group\'s sessions usually cost in these two ranges. '
    + 'The two ranges did different work, on different models and plans, so it cannot show that a difference is fankeel\'s.';

// The two summaries as aligned columns. A model's row is its share of that
// range's dollars; a model lib/prices.js cannot price shows 0%. The existing
// rows keep their labels and order; the grouped rows follow them, three to a
// group: how many sessions, the median with p25-p75, and after over before.
function format(rows) {
    const [a, b] = rows;
    const usd = (n) => '$' + n.toFixed(2);
    const pct = (n) => Math.round(n * 100) + '%';
    const share = (r, id) => pct(r.usd ? (r.models[id] || 0) / r.usd : 0);
    const table = [
        ['', a.label, b.label],
        ['sessions', String(a.sessions), String(b.sessions)],
        ['usd per session', usd(a.usdPerSession), usd(b.usdPerSession)],
        ['median usd per session', usd(a.medianUsd), usd(b.medianUsd)],
        ['tokens per session', String(Math.round(a.tokensPerSession)), String(Math.round(b.tokensPerSession))],
        ['subagent share of usd', pct(a.agentShare), pct(b.agentShare)],
        ['1h cache write share of usd', pct(a.write1hShare), pct(b.write1hShare)],
        ['total usd', usd(a.usd), usd(b.usd)],
    ];
    const ids = [...new Set(Object.keys(a.models).concat(Object.keys(b.models)))].sort();
    for (const id of ids) table.push([id, share(a, id), share(b, id)]);
    const span = (g) => (g.n ? usd(g.median) + ' (' + usd(g.p25) + '-' + usd(g.p75) + ')' : '-');
    for (let i = 0; i < a.groups.length; i++) {
        const ga = a.groups[i];
        const gb = b.groups[i];
        const label = groupLabel(ga.key, a.cut);
        table.push([label + ' sessions', String(ga.n), String(gb.n)]);
        table.push([label + ' median usd (p25-p75)', span(ga), span(gb)]);
        table.push([label + ' after / before', '', ratioText(ga, gb)]);
    }
    const widths = [0, 1, 2].map((i) => Math.max(...table.map((r) => r[i].length)));
    return table.map((r) => r.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd()).join('\n') + '\n\n' + CAVEAT;
}

module.exports = { parseRange, sessionOf, compare, format, transcripts, editCountOf, quantile, cutOf, ratioOf };
