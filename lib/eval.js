'use strict';
// One eval case, read and graded, with nothing that spends money in it.
//
// `evals/<case>/` is the layout `claude plugin eval` reads — case.yaml,
// prompt.md, graders/*.md — and this reads the same files so a case written
// for that runner needs no second copy to be run by scripts/eval.js. What it
// grades is a `--output-format stream-json` transcript: every tool call with
// its input, and the last message. `tool_used` and `regex` are enough for the
// one case that exists; `llm` needs a judge and is reported as skipped.

const fs = require('node:fs');
const path = require('node:path');
const { frontmatter } = require('./docs.js');

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---\r?(?:\n|$)/;

// eval-4 (docs/90-agent/todo/eval-4.md; judgement
// 2026-11-25-claude-cookbook-borrow.md:109): the agent that has just used
// fankeel's scripts is asked which command or flag it had to guess. Kept per
// run, never graded: every grader reads the text with the block cut out.
const FEEDBACK_ASK = 'When you have finished, end your last message with one <feedback>…</feedback> block naming each fankeel command, flag or instruction you had to guess at, and why; write <feedback>none</feedback> if there was none.';
const FEEDBACK = /<feedback>([\s\S]*?)<\/feedback>/gi;

// Text with no block is returned as it is, so a run that ignores the ask is
// graded on exactly the text it was graded on before the ask existed.
function unfed(s) {
    const t = String(s);
    return /<feedback>/i.test(t) ? t.replace(FEEDBACK, '').trimEnd() : t;
}

// `[Read, Edit]`, `Read`, `` → an array. Enough YAML for a flow list.
function listValue(v) {
    const s = String(v == null ? '' : v).trim().replace(/^\[|\]$/g, '');
    return s.split(',').map((x) => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
}

// case.yaml holds one nested key worth reading: context.scaffold_script. A
// real YAML parser is a dependency, and the plugin has none.
function scaffoldOf(text) {
    const m = /^\s*scaffold_script\s*:\s*(.+)$/m.exec(String(text || ''));
    if (!m) return null;
    return m[1].trim().replace(/^["']|["']$/g, '');
}

function readDoc(file) {
    const text = fs.readFileSync(file, 'utf8');
    return { meta: frontmatter(text) || {}, body: text.replace(FRONTMATTER, '') };
}

function parseCase(dir) {
    const promptFile = path.join(dir, 'prompt.md');
    if (!fs.existsSync(promptFile)) throw new Error('no prompt.md in ' + dir);
    const prompt = readDoc(promptFile);
    const yaml = path.join(dir, 'case.yaml');
    const scaffold = fs.existsSync(yaml) ? scaffoldOf(fs.readFileSync(yaml, 'utf8')) : null;
    const gdir = path.join(dir, 'graders');
    const graders = (fs.existsSync(gdir) ? fs.readdirSync(gdir) : [])
        .filter((f) => f.endsWith('.md'))
        .sort()
        .map((f) => ({ name: f.replace(/\.md$/, ''), ...readDoc(path.join(gdir, f)) }));
    const name = prompt.meta.name || path.basename(dir);
    return { name, dir, prompt, scaffold, graders };
}

// What one run is sent on stdin: the case prompt, then the feedback ask.
function inputOf(c) {
    return c.prompt.body.trim() + '\n\n' + FEEDBACK_ASK;
}

function parseLines(lines) {
    const out = [];
    for (const line of lines) {
        try { out.push(JSON.parse(line)); } catch (e) { /* a non-JSON line is noise, not a message */ }
    }
    return out;
}

function blocksOf(msg) {
    const c = msg && msg.message && msg.message.content;
    return Array.isArray(c) ? c : [];
}

function toolCalls(lines) {
    const calls = [];
    for (const msg of parseLines(lines)) {
        if (msg.type !== 'assistant') continue;
        for (const b of blocksOf(msg)) {
            if (b.type === 'tool_use') calls.push({ name: String(b.name || ''), input: b.input == null ? {} : b.input });
        }
    }
    return calls;
}

function lastMessage(lines) {
    const msgs = parseLines(lines);
    const res = msgs.find((m) => m.type === 'result');
    if (res && typeof res.result === 'string' && (unfed(res.result) || !/<feedback>/i.test(res.result))) return unfed(res.result);
    let last = '';
    for (const msg of msgs) {
        if (msg.type !== 'assistant') continue;
        for (const b of blocksOf(msg)) {
            if (b.type !== 'text' || typeof b.text !== 'string') continue;
            const t = unfed(b.text);
            if (t || !/<feedback>/i.test(b.text)) last = t;
        }
    }
    return last;
}

// The last <feedback> block anywhere in the run, the result message last.
function feedbackOf(lines) {
    const msgs = parseLines(lines);
    const texts = [];
    for (const msg of msgs) {
        if (msg.type !== 'assistant') continue;
        for (const b of blocksOf(msg)) if (b.type === 'text' && typeof b.text === 'string') texts.push(b.text);
    }
    const res = msgs.find((m) => m.type === 'result');
    if (res && typeof res.result === 'string') texts.push(res.result);
    let found = '';
    for (const t of texts) for (const m of t.matchAll(FEEDBACK)) found = m[1].trim();
    return found;
}

// The same `type: 'result'` message lastMessage() reads carries the run's
// cost and token usage — contamination control 5 (docs/improvement-brief.md
// §5.3): reporting cost is what a runner with no budget check leaves out. A
// crash mid-run, or a transcript with no result line, has nothing to report.
function costOf(lines) {
    const res = parseLines(lines).find((m) => m.type === 'result');
    if (!res || typeof res.total_cost_usd !== 'number') return null;
    return { costUsd: res.total_cost_usd, usage: res.usage == null ? null : res.usage };
}

function toolUsed(g, run) {
    const tool = String(g.meta.tool || '');
    const re = g.meta.input_match ? new RegExp(g.meta.input_match) : null;
    const hits = run.calls.filter((c) => c.name === tool && (!re || re.test(JSON.stringify(c.input)))).length;
    const min = g.meta.min != null ? Number(g.meta.min) : (g.meta.max != null ? 0 : 1);
    const max = g.meta.max == null ? Infinity : Number(g.meta.max);
    const pass = hits >= min && hits <= max;
    const bound = hits < min ? hits + ' of min ' + min : hits > max ? hits + ' over max ' + max : hits + ' call' + (hits === 1 ? '' : 's');
    return { pass, detail: tool + (re ? ' matching ' + g.meta.input_match : '') + ': ' + bound };
}

// Every assistant text block, in order, one string. `target: trace` reads
// this: what the model said anywhere in the run, where `last_message` is only
// its final turn — and a route said out loud at the start is not in the final
// turn, which is what the first measured run showed.
function assistantText(lines) {
    const out = [];
    for (const msg of parseLines(lines)) {
        if (msg.type !== 'assistant') continue;
        for (const b of blocksOf(msg)) if (b.type === 'text' && typeof b.text === 'string') out.push(unfed(b.text));
    }
    return out.join('\n');
}

function regex(g, run) {
    const target = g.meta.target || 'last_message';
    let haystack;
    if (target === 'last_message') haystack = run.last;
    else if (target === 'trace') haystack = run.texts == null ? '' : run.texts;
    else return { pass: false, detail: 'regex target ' + target + ' is not supported here; only last_message and trace' };
    const re = new RegExp(String(g.meta.pattern || ''), String(g.meta.flags || ''));
    const found = re.test(haystack);
    const want = (g.meta.match || 'contains') === 'not_contains' ? !found : found;
    const where = target === 'trace' ? 'the trace' : 'the last message';
    return { pass: want, detail: (found ? 'found' : 'did not find') + ' /' + g.meta.pattern + '/ in ' + where };
}

function grade(g, run) {
    const type = String(g.meta.type || '');
    let r;
    if (type === 'tool_used') r = toolUsed(g, run);
    else if (type === 'regex') r = regex(g, run);
    else if (type === 'llm') r = { pass: null, detail: 'skipped: an llm grader needs claude plugin eval' };
    else r = { pass: false, detail: 'grader type ' + type + ' is not supported here' };
    return { name: g.name, type, pass: r.pass, detail: r.detail };
}

// The same result message costOf() reads lists every call a headless run
// was refused, `permission_denials`. A case whose runs are refused measures
// the permission, not the skill (eval-2), so the summary carries the count
// and a reader of a baseline can see which rows not to trust.
function denialsOf(lines) {
    const res = parseLines(lines).find((m) => m.type === 'result');
    return res && Array.isArray(res.permission_denials) ? res.permission_denials.length : 0;
}

// One run passes when it finished without an error and no grader failed; a
// skipped llm grader is not a failure. scripts/eval.js's verdict is this
// over every run.
function runPassed(r) {
    return !r.error && !r.graders.some((g) => g.pass === false);
}

// 「一樣或更好」的判準：基準與候選以同一個 model、同樣的 runs 各跑一次全部案例，
// 沒有任何一案的通過次數比基準少超過 MAX_DROP。單次 claude -p 有雜訊——
// 2026-11-05 init-scout-claudemd 什麼都沒改，四次裡兩過兩敗——所以三次裡掉一次
// 仍算同一個行為，掉兩次以上才算回歸。
const MAX_DROP = 1;

const SUMMARY_KIND = 'fankeel-eval-summary';

function summarise(c, runs) {
    const failed = {};
    for (const g of c.graders) failed[g.name] = 0;
    let cost = 0;
    for (const r of runs) {
        for (const g of r.graders) if (g.pass === false) failed[g.name] = (failed[g.name] || 0) + 1;
        if (r.cost) cost += r.cost.costUsd;
    }
    const row = {
        case: c.name,
        runs: runs.length,
        passed: runs.filter(runPassed).length,
        errors: runs.filter((r) => r.error).length,
        denials: runs.reduce((n, r) => n + (r.denials || 0), 0),
        costUsd: Number(cost.toFixed(4)),
        failed,
    };
    // scripts/eval.js runOnce keeps a run's transcript as `raw`; a run whose
    // scaffold failed never reached claude and has none to read.
    if (runs.some((r) => Array.isArray(r.raw))) row.feedback = runs.map((r) => (Array.isArray(r.raw) ? feedbackOf(r.raw) : ''));
    return row;
}

// Every case directory under `dir`, sorted, split by the `exclude:` key a
// case's prompt.md may carry; its value is the reason, printed and pinned in
// the summary. A directory with no prompt.md is not a case.
function listCases(dir) {
    const run = [];
    const excluded = [];
    for (const name of fs.readdirSync(dir).sort()) {
        const sub = path.join(dir, name);
        if (!fs.existsSync(path.join(sub, 'prompt.md'))) continue;
        const c = parseCase(sub);
        if (c.prompt.meta.exclude) excluded.push({ case: c.name, why: c.prompt.meta.exclude });
        else run.push(c);
    }
    return { run, excluded };
}

function summaryDoc(head, cases, excluded) {
    const total = cases.reduce((s, r) => s + r.costUsd, 0);
    return {
        kind: SUMMARY_KIND,
        date: head.date,
        sha: head.sha,
        model: head.model,
        runs: head.runs,
        maxBudgetUsd: head.maxBudgetUsd,
        totalCostUsd: Number(total.toFixed(4)),
        excluded,
        cases,
    };
}

function signed(d) {
    return d > 0 ? '+' + d : d < 0 ? String(d) : '±0';
}

// A case in the baseline and gone from the candidate is a regression: a
// case leaves the gate only when the baseline is pinned again. A case only
// the candidate has is printed and not counted.
function compareSummaries(base, cand) {
    const refuse = (why) => ({ code: 2, lines: ['compare: refused — ' + why] });
    if (!base || base.kind !== SUMMARY_KIND) return refuse('the baseline is not a ' + SUMMARY_KIND);
    if (!cand || cand.kind !== SUMMARY_KIND) return refuse('the candidate is not a ' + SUMMARY_KIND);
    if (base.model !== cand.model) return refuse('model ' + base.model + ' vs ' + cand.model);
    if (base.runs !== cand.runs) return refuse('runs ' + base.runs + ' vs ' + cand.runs);
    const n = base.runs;
    const byName = new Map(cand.cases.map((r) => [r.case, r]));
    const lines = [];
    const regressed = [];
    for (const b of base.cases) {
        const c = byName.get(b.case);
        if (!c) {
            regressed.push(b.case);
            lines.push(b.case + ' ' + b.passed + '/' + n + ' → missing  REGRESSION');
            continue;
        }
        const d = c.passed - b.passed;
        const bad = -d > MAX_DROP;
        if (bad) regressed.push(b.case);
        lines.push(b.case + ' ' + b.passed + '/' + n + ' → ' + c.passed + '/' + n + ' (' + signed(d) + ')' + (bad ? '  REGRESSION' : ''));
    }
    const known = new Set(base.cases.map((r) => r.case));
    for (const c of cand.cases) if (!known.has(c.case)) lines.push(c.case + ' new ' + c.passed + '/' + n);
    if (regressed.length) {
        lines.push('compare: regression — ' + regressed.join(', ') + ' — more than ' + MAX_DROP + ' of ' + n + ' runs lost, or the case is missing');
        return { code: 1, lines };
    }
    lines.push('compare: same-or-better — ' + base.cases.length + ' cases, none dropped more than ' + MAX_DROP + ' of ' + n);
    return { code: 0, lines };
}

module.exports = { parseCase, inputOf, FEEDBACK_ASK, feedbackOf, listValue, toolCalls, lastMessage, costOf, assistantText, grade, denialsOf, runPassed, MAX_DROP, summarise, listCases, summaryDoc, compareSummaries };
