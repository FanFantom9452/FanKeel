#!/usr/bin/env node
'use strict';
// Run one eval case with `claude -p`, today, on this tree.
//
//   node scripts/eval.js <case dir> --model <m> [--runs <n>] [--plugin-dir <dir>] [--json <path>] [--summary <path>] [--keep-temp] [--max-budget-usd <n>]
//   node scripts/eval.js --all --model <m> --runs <n> [--summary <path>] [--plugin-dir <dir>] [--keep-temp] [--max-budget-usd <n>]
//   node scripts/eval.js compare <baseline.json> <candidate.json>
//
// `claude plugin eval` is the runner these case files are written for, and it
// is early access — on a machine where it answers "currently in early access"
// this is the runner that answers instead. Same files, fewer graders: it grades
// tool_used and regex, and reports an llm grader as skipped.
//
// Each run is one `claude -p` in a fresh temp directory with the case's
// scaffold_script applied, and with only this plugin loaded:
// --setting-sources project keeps the user's own plugins out (measured
// 2026-09-08: without it haiku took another plugin's skill), --plugin-dir
// loads the tree rather than the installed cache. The prompt goes in on stdin,
// which is what keeps a prompt with quotes and CJK out of a Windows shell line.
//
// A case's prompt.md may name `allowed_tools: [Bash, Edit, ...]`, passed as
// --allowedTools; with none named the runner pre-authorises
// DEFAULT_ALLOWED_TOOLS, because a headless run denies whatever it was not
// told it may use. `disallowed_tools` is the key that forbids.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, spawn: spawnChild } = require('node:child_process');
const { parseArgs: parseArgv } = require('node:util');
const ev = require('../lib/eval.js');

const ROOT = path.join(__dirname, '..');

function usage() {
    return [
        'usage: node scripts/eval.js <case dir> --model <m> [--runs <n>] [--plugin-dir <dir>] [--json <path>] [--summary <path>] [--keep-temp] [--max-budget-usd <n>]',
        '       node scripts/eval.js --all --model <m> --runs <n> [--summary <path>] [--plugin-dir <dir>] [--keep-temp] [--max-budget-usd <n>]',
        '       node scripts/eval.js compare <baseline.json> <candidate.json>',
        '',
        '  runs claude -p once per run in a scaffolded temp directory, with only',
        '  --plugin-dir loaded (--setting-sources project), and grades the',
        '  stream-json transcript against <case dir>/graders/*.md.',
        '  --model is required, no default; --runs to the case\'s `runs`, else 1;',
        '  --plugin-dir to this repository; --max-budget-usd passes through to',
        '  claude as-is. Any failed grader exits 1.',
        '  --all runs every case under evals/ whose prompt.md has no exclude:, and',
        '  needs --runs. --summary writes the pass counts compare reads.',
        '  compare exits 0 when no case passes more than ' + ev.MAX_DROP + ' run fewer than the',
        '  baseline, 1 when one does, 2 when the two cannot be compared.',
    ].join('\n');
}

function parseArgs(argv) {
    const { values, positionals } = parseArgv({
        args: argv,
        strict: false,
        allowPositionals: true,
        options: {
            model: { type: 'string' },
            runs: { type: 'string' },
            'plugin-dir': { type: 'string' },
            json: { type: 'string' },
            'keep-temp': { type: 'boolean' },
            'max-budget-usd': { type: 'string' },
            all: { type: 'boolean' },
            summary: { type: 'string' },
            help: { type: 'boolean' },
        },
    });
    return {
        dir: positionals[0] || null,
        // 沒有預設。釘住的 model 是六條污染通道的第四條：沒釘的話一次模型 rollout 讀起來
        // 會像 plugin 回歸，而那是量測本身壞掉、不是被量的東西壞掉。README 與
        // behaviour-eval 計畫裡的用法本來就都帶 --model，所以這改的是契約，不是用法。
        model: typeof values.model === 'string' ? values.model : null,
        runs: typeof values.runs === 'string' ? Number(values.runs) : null,
        pluginDir: typeof values['plugin-dir'] === 'string' ? values['plugin-dir'] : ROOT,
        json: typeof values.json === 'string' ? values.json : null,
        keepTemp: Boolean(values['keep-temp']),
        maxBudgetUsd: typeof values['max-budget-usd'] === 'string' ? values['max-budget-usd'] : null,
        all: Boolean(values.all),
        summary: typeof values.summary === 'string' ? values.summary : null,
        rest: positionals,
        help: Boolean(values.help),
    };
}

function scaffold(dir, script) {
    if (!script) return null;
    const r = spawnSync('bash', ['-c', script], { windowsHide: true, cwd: dir, encoding: 'utf8' });
    return r.status === 0 ? null : 'scaffold_script exited ' + r.status + ': ' + (r.stderr || '').trim();
}

// One argument, quoted for cmd.exe: wrapped in double quotes, with any double
// quote inside escaped. A shell line is built by concatenation, so a path
// with a space or an `&` in it is two arguments or a second command unless
// this happens first.
function cmdQuote(a) {
    // Backslashes count only in front of a double quote, so a run of them
    // before one — or before the closing quote — is doubled and the quote
    // itself escaped; a path ending in `\` would otherwise eat the closing
    // quote and the next argument with it.
    const s = String(a).replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1');
    return '"' + s + '"';
}

// The native build is an .exe and spawns directly, which is the safe path:
// every argument reaches claude as itself. The npm build is a .cmd shim, which
// Node refuses to spawn without a shell (EINVAL), and only then does the shell
// line get built — from quoted arguments.
function spawnClaude(args, opts) {
    const r = spawnSync('claude', args, { windowsHide: true, ...opts });
    if (r.error && r.error.code === 'EINVAL' && process.platform === 'win32') {
        return spawnSync('claude', args.map(cmdQuote), { windowsHide: true, ...opts, shell: true });
    }
    return r;
}

// spawnClaude's asynchronous twin, for scripts/bench.js's parallel runs: the
// same EINVAL retry through cmd.exe with quoted arguments, and a result in
// spawnSync's shape — status, stdout, stderr, error — so callError and
// lastJson read both alike. A run past opts.timeout is killed and resolves
// with status null and an ETIMEDOUT error, as spawnSync's does.
function spawnClaudeAsync(args, opts, spawn = spawnChild, platform = process.platform) {
    const once = (argv, shell) => new Promise((resolve) => {
        let child;
        try {
            child = spawn('claude', argv, { windowsHide: true, cwd: opts.cwd, env: opts.env, shell });
        } catch (e) {
            resolve({ status: null, stdout: '', stderr: '', error: e });
            return;
        }
        const out = [];
        const err = [];
        let error = null;
        let done = false;
        const timer = opts.timeout ? setTimeout(() => {
            error = Object.assign(new Error('spawn claude ETIMEDOUT'), { code: 'ETIMEDOUT' });
            child.kill();
        }, opts.timeout) : null;
        const finish = (code) => {
            if (done) return;
            done = true;
            if (timer) clearTimeout(timer);
            resolve({ status: error ? null : code, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), error });
        };
        child.stdout.on('data', (d) => out.push(Buffer.from(d)));
        child.stderr.on('data', (d) => err.push(Buffer.from(d)));
        child.on('error', (e) => {
            if (!error) error = e;
            if (child.pid === undefined) finish(null);
        });
        child.on('close', finish);
        child.stdin.on('error', () => {});
        child.stdin.end(opts.input || '');
    });
    return once(args, false).then((r) => (r.error && r.error.code === 'EINVAL' && platform === 'win32' ? once(args.map(cmdQuote), true) : r));
}

// What a headless run is allowed to use without asking when the case's
// prompt.md names no `allowed_tools`. `claude -p` has no one to answer a
// permission prompt, so a tool left off is denied and the case then measures
// the denial (permission_denials in the transcript) rather than the skill.
// `--allowedTools` only pre-authorises — it restricts nothing (waiting-probes
// §2) — so listing `Agent`, the tool the dispatch cases watch, makes none of
// them dispatch, and `--disallowedTools` stays the only way to forbid one.
const DEFAULT_ALLOWED_TOOLS = ['Bash', 'Read', 'Edit', 'Write', 'Grep', 'Glob', 'Skill', 'AskUserQuestion', 'Agent'];

// The argument list `runOnce` hands `claude -p`, pulled out on its own so a
// test can check what it builds without spending money on a real run: this is
// the exported name tests/eval.test.js calls instead of runOnce.
function buildArgs(meta, opts) {
    const args = ['-p', '--output-format', 'stream-json', '--verbose', '--setting-sources', 'project',
        '--plugin-dir', opts.pluginDir, '--max-turns', String(meta.max_turns || 10), '--model', opts.model];
    if (opts.maxBudgetUsd) args.push('--max-budget-usd', opts.maxBudgetUsd);
    const allowed = meta.allowed_tools === undefined ? DEFAULT_ALLOWED_TOOLS : ev.listValue(meta.allowed_tools);
    if (allowed.length) args.push('--allowedTools', allowed.join(','));
    const tools = ev.listValue(meta.disallowed_tools);
    if (tools.length) args.push('--disallowedTools', tools.join(','));
    return args;
}

// The case's `claude` may leave a grandchild holding the temp directory for a
// moment after the run returns, and Windows answers a delete of an open
// directory with EPERM. The delete is retried with a growing wait, and when it
// still fails the answer is a line for the report: a cleanup problem must not
// replace the case's own result by throwing out of `finally`.
const CLEAN_TRIES = 5;
const CLEAN_WAIT_MS = 200;

function sleepSync(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function removeDir(dir, rm = fs.rmSync, sleep = sleepSync) {
    let last = null;
    for (let i = 0; i < CLEAN_TRIES; i += 1) {
        try {
            rm(dir, { recursive: true, force: true });
            return null;
        } catch (e) {
            last = e;
            if (i < CLEAN_TRIES - 1) sleep(CLEAN_WAIT_MS * (i + 1));
        }
    }
    return 'could not remove ' + dir + ' after ' + CLEAN_TRIES + ' tries: ' + (last.code || last.message);
}

function runOnce(c, opts) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-eval-'));
    const meta = c.prompt.meta;
    const out = { graders: [], toolCalls: 0, lastMessage: '', exit: null, error: null, cost: null, denials: 0, dir, cleanupError: null };
    try {
        out.error = scaffold(dir, c.scaffold);
        if (out.error) return out;
        const args = buildArgs(meta, opts);
        const r = spawnClaude(args, {
            cwd: dir,
            input: c.prompt.body.trim(),
            encoding: 'utf8',
            timeout: Number(meta.timeout_seconds || 300) * 1000,
            maxBuffer: 64 * 1024 * 1024,
        });
        out.exit = r.status;
        if (r.error) out.error = r.error.code === 'ETIMEDOUT' ? 'timed out after ' + (meta.timeout_seconds || 300) + 's' : String(r.error.message);
        else if (r.status !== 0) out.error = 'claude exited ' + r.status + ': ' + (r.stderr || '').trim().slice(0, 300);
        const lines = String(r.stdout || '').split(/\r?\n/).filter(Boolean);
        out.raw = lines;
        out.cost = ev.costOf(lines);
        out.denials = ev.denialsOf(lines);
        const run = { calls: ev.toolCalls(lines), last: ev.lastMessage(lines), texts: ev.assistantText(lines) };
        out.toolCalls = run.calls.length;
        out.lastMessage = run.last;
        out.graders = c.graders.map((g) => ev.grade(g, run));
        return out;
    } finally {
        if (!opts.keepTemp) out.cleanupError = removeDir(dir);
    }
}

function render(c, runs) {
    const lines = [];
    let passed = 0;
    let graded = 0;
    runs.forEach((r, i) => {
        if (r.error) lines.push(c.name + ' run ' + (i + 1) + ' error — ' + r.error);
        if (r.cost) lines.push(c.name + ' run ' + (i + 1) + ' cost $' + r.cost.costUsd.toFixed(4));
        if (r.denials) lines.push(c.name + ' run ' + (i + 1) + ' denied ' + r.denials + ' tool call' + (r.denials === 1 ? '' : 's'));
        if (r.cleanupError) lines.push(c.name + ' run ' + (i + 1) + ' cleanup — ' + r.cleanupError);
        for (const g of r.graders) {
            const word = g.pass === null ? 'skipped' : g.pass ? 'pass' : 'fail';
            lines.push(c.name + ' run ' + (i + 1) + ' ' + g.name + ' ' + word + ' — ' + g.detail);
            if (g.pass !== null) graded += 1;
            if (g.pass === true) passed += 1;
        }
    });
    lines.push('score ' + passed + '/' + graded);
    return lines.join('\n');
}

function verdict(runs) {
    // No run is no evidence: a `score 0/0` must not read as a pass.
    if (!runs.length) return 1;
    return runs.every(ev.runPassed) ? 0 : 1;
}

const NO_MODEL = 'eval.js: --model is required — an unpinned model would fall back silently, and a model rollout would then read as a plugin regression instead of the model change it is';

function headSha() {
    const r = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8', windowsHide: true });
    return r.status === 0 ? r.stdout.trim() : null;
}

function writeSummary(a, n, cases, excluded) {
    if (!a.summary) return;
    const head = { date: new Date().toISOString().slice(0, 10), sha: headSha(), model: a.model, runs: n, maxBudgetUsd: a.maxBudgetUsd };
    fs.writeFileSync(a.summary, JSON.stringify(ev.summaryDoc(head, cases, excluded), null, 2) + '\n');
}

function readSummary(file) {
    try {
        return { doc: JSON.parse(fs.readFileSync(file, 'utf8')) };
    } catch (e) {
        return { error: 'cannot read ' + file + ': ' + e.message };
    }
}

// Spawns nothing: two summaries in, the per-case lines and the verdict out.
function compareMain(files) {
    if (files.length !== 2) {
        console.log('compare: refused — usage: node scripts/eval.js compare <baseline.json> <candidate.json>');
        return 2;
    }
    const [b, c] = files.map(readSummary);
    if (b.error || c.error) {
        console.log('compare: refused — ' + (b.error || c.error));
        return 2;
    }
    const r = ev.compareSummaries(b.doc, c.doc);
    console.log(r.lines.join('\n'));
    return r.code;
}

// Every refusal comes before ev.listCases: tests/eval-cli-baseline.test.js
// spawns this script with each one, and a refusal moved below the loop
// would run the real claude there.
function allMain(a) {
    if (a.json) { console.error('eval.js: --json holds one case\'s transcripts; with --all write --summary instead'); return 1; }
    if (a.runs === null) { console.error('eval.js: --all needs --runs, so every case runs as often as the baseline it is compared with'); return 1; }
    if (!(a.runs >= 1)) { console.error('eval.js: runs must be at least 1, got ' + a.runs); return 1; }
    if (!a.model) { console.error(NO_MODEL + '\n' + usage()); return 1; }
    const { run, excluded } = ev.listCases(path.join(ROOT, 'evals'));
    for (const x of excluded) console.log(x.case + ' excluded — ' + x.why);
    const rows = [];
    const every = [];
    for (const c of run) {
        const runs = [];
        for (let i = 0; i < a.runs; i += 1) runs.push(runOnce(c, a));
        console.log(render(c, runs));
        rows.push(ev.summarise(c, runs));
        every.push(...runs);
    }
    writeSummary(a, a.runs, rows, excluded);
    return verdict(every);
}

function main(argv) {
    const a = parseArgs(argv);
    if (a.help) { console.log(usage()); return 0; }
    if (a.dir === 'compare') return compareMain(a.rest.slice(1));
    if (a.all) return allMain(a);
    if (!a.dir) { console.error('eval.js: a case dir is required\n' + usage()); return 1; }
    let c;
    try { c = ev.parseCase(path.resolve(a.dir)); } catch (e) { console.error('eval.js: ' + e.message); return 1; }
    const n = a.runs === null ? Number(c.prompt.meta.runs || 1) : a.runs;
    if (!(n >= 1)) { console.error('eval.js: runs must be at least 1, got ' + n); return 1; }
    if (!a.model) {
        console.error(NO_MODEL + '\n' + usage());
        return 1;
    }
    const runs = [];
    for (let i = 0; i < n; i += 1) runs.push(runOnce(c, a));
    console.log(render(c, runs));
    writeSummary(a, n, [ev.summarise(c, runs)], []);
    if (a.json) {
        const doc = { case: c.name, model: a.model, pluginDir: a.pluginDir, runs: runs.map((r) => ({ graders: r.graders, toolCalls: r.toolCalls, lastMessage: r.lastMessage, exit: r.exit, error: r.error, cost: r.cost, denials: r.denials, raw: r.raw || [] })) };
        fs.writeFileSync(a.json, JSON.stringify(doc, null, 2) + '\n');
    }
    return verdict(runs);
}

if (require.main === module) {
    process.exit(main(process.argv.slice(2)));
}

module.exports = { usage, parseArgs, runOnce, render, verdict, main, cmdQuote, buildArgs, spawnClaude, spawnClaudeAsync, removeDir };
