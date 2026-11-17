'use strict';
// lib/suite.js: a suite run's result, recorded where `task.js land` can
// refuse on it. Until 2026-10-09 "red stops everything" was a sentence in
// skills/fankeel-land/SKILL.md and nothing checked it: the 10-08 land commit
// carried a red tests/source.test.js. The record is one JSON file beside the
// task's handoffs, `.fankeel/build/task-<started>/suite.json`:
//   { sha, at, command, pass, fail, failed, ok, ms, runs } plus `tree` under suite.js --tree
// plus fast: true where suite.js --fast ran package.json's test:fast, which land refuses.
// plus retried (test names), retriedFile (the first file), retriedFiles and flaky where the run was red in up to RETRY_FILES files and each passed alone: ok is then true.
// plus retriedFiles, flaky (the names that passed alone) and redFiles (the files still red alone) where some file stayed red; failed and fail then hold only those files' names.
// plus baseline { sha, at, command, pass, fail, failed, ok, ms } where suite.js --baseline ran the same command at the task's base (land-14); later runs keep it.
// plus slowest [{ file, ms }] — the ten longest test files by lib/filetimes.js — on a node --test run, and concurrency where --concurrency or .fankeel/suite.json set it (test-19).
// plus tier ('daily' | 'nightly') and, on a red tier, redAt { dir, run } — the entry that was red — where a .fankeel/suite.json tier ran.
// `sha` is HEAD when it ran (null outside a repository); `pass` and `fail`
// are node --test's TAP totals, null for another runner; `failed` is the leaf names of the
// `not ok` lines, null for another runner; `ok` is exit 0.
// `ms` is the whole milliseconds the command took.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { dirFor } = require('./handoff.js');
const { worktreeOf } = require('./guard.js');
const os = require('node:os');
const { randomUUID } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { taskCheckPath } = require('./ledger.js');

const NODE_TEST = /\bnode\s+--test\b/;

// `failed` is the name on every `not ok` line that is a leaf: node prints a
// parent's result after its children's, so a test point whose previous test
// point sat deeper is a parent. A `# TODO` or `# SKIP` does not fail the run.
// failedLeaves also reads the `location:` line in that point's yaml block —
// the file the test is in, with its :line:col dropped and the yaml's doubled
// backslashes undone — or null where there is none.
function scanLeaves(text) {
    const out = [];
    let prev = -1;
    let open = null;
    for (const line of String(text).split(/\r?\n/)) {
        const point = /^(\s*)(not )?ok \d+ - (.+)$/.exec(line);
        if (point) {
            const indent = point[1].length;
            open = null;
            if (point[2] && indent >= prev && !/\s#\s*(TODO|SKIP)\b/i.test(point[3])) {
                open = { name: point[3], file: null, body: [] };
                out.push(open);
            }
            prev = indent;
            continue;
        }
        if (!open) continue;
        open.body.push(line);
        const loc = !open.file ? /^\s+location: '(.+?)(?::\d+:\d+)?'$/.exec(line) : null;
        if (loc) open.file = loc[1].replace(/\\\\/g, '\\');
    }
    return out;
}

function failedLeaves(text) {
    return scanLeaves(text).map((l) => ({ name: l.name, file: l.file }));
}

// The same leaves with their yaml/error text up to the next test point.
function failedBlocks(text) {
    return scanLeaves(text).map((l) => ({ name: l.name, body: l.body.join('\n') }));
}

// The other sessions that could be running tests now: active entries in `root`
// other than selfId, not stale, and still live (live.isLive says yes where it
// cannot tell). redOwners and the worker halving below share this one answer.
function aliveOthers(root, selfId, now = Date.now()) {
    const registry = require('./registry.js');
    const live = require('./live.js');
    const state = live.readLive(live.liveConfigDir(), selfId);
    return registry.readActive(root).filter((o) => o.sessionId !== selfId
        && !registry.isStale(o.data, now) && live.isLive(state, o.sessionId, o.data && o.data.configDir));
}

// suite-5: with `others` other sessions running, a run takes half the workers
// it would have - n where one was asked, else node's own default of one fewer
// than the cores - and at least 1. No neighbours leaves n as it was, null
// included.
function halveFor(n, others, cpus = os.availableParallelism()) {
    if (!others) return n;
    const base = n === null || n === undefined ? Math.max(1, cpus - 1) : n;
    return Math.max(1, Math.floor(base / 2));
}

// Who owns the code a red run points at: each `path:line` in a failing test's
// block (assertion message, stack frames), made relative to `tree`, matched
// against the effective claims of the other live, non-stale sessions in `root`.
function redOwners(root, tree, text, selfId, now = Date.now()) {
    const { effectiveClaims, covers, relPath } = require('./guard.js');
    const alive = aliveOthers(root, selfId, now);
    if (!alive.length) return [];
    const out = [];
    const seen = new Set();
    for (const block of failedBlocks(text)) {
        const err = /^\s+error: (?:[|>][-+]?\s*\n\s*)?(.*)$/m.exec(block.body);
        const error = err ? err[1].replace(/^'|'$/g, '') : '';
        for (const m of block.body.replace(/node:[^\s'"()<>]*/g, ' ').matchAll(/((?:file:\/\/\/)?(?:[A-Za-z]:)?[^\s'"()<>:*]+\.[A-Za-z]{1,4}):(\d+)/g)) {
            const raw = m[1].replace(/^file:\/\/\//, '').replace(/\\\\/g, '\\');
            if (/node_modules/.test(raw)) continue;
            const rel = relPath(tree, raw);
            if (!rel) continue;
            for (const o of alive) {
                if (!covers(effectiveClaims(o.data, alive), rel)) continue;
                const key = rel + ':' + m[2] + ' ' + o.sessionId;
                if (seen.has(key)) continue;
                seen.add(key);
                out.push({ path: rel, line: Number(m[2]), sessionId: o.sessionId, task: o.data.task || 'untitled', stage: o.data.stage || '?', host: o.data.host || null, test: block.name, error });
            }
        }
    }
    return out;
}

function parseTap(text) {
    const pass = /^# pass (\d+)/m.exec(text);
    const fail = /^# fail (\d+)/m.exec(text);
    return { pass: pass ? Number(pass[1]) : null, fail: fail ? Number(fail[1]) : null, failed: failedLeaves(text).map((l) => l.name) };
}

function headOf(dir) {
    const r = spawnSync('git', ['rev-parse', 'HEAD'], { windowsHide: true, cwd: dir, encoding: 'utf8' });
    return r.status === 0 ? r.stdout.trim() : null;
}

// Two directories are checkouts of one repository when git names the same common dir for both.
function sameRepo(a, b) {
    const common = (dir) => {
        const r = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { windowsHide: true, cwd: dir, encoding: 'utf8' });
        return r.status === 0 ? path.resolve(r.stdout.trim()) : null;
    };
    const x = common(a);
    return x !== null && x === common(b);
}

// Where the suite runs and is judged: the entry's own worktree when it has
// one, as scripts/land.js resolves it, else the project root.
function treeFor(root, data, projectRoot) {
    const wt = worktreeOf(data);
    return wt ? path.resolve(root, wt.path) : projectRoot;
}

// package.json's script `name` — `test` unless asked for `test:fast`; null
// where there is none to run; { error } where package.json exists but does
// not parse, which is not the same as no script.
function testCommand(projectRoot, name = 'test') {
    try {
        const pkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
        const t = pkg.scripts && pkg.scripts[name];
        return typeof t === 'string' && t.trim() ? t.trim() : null;
    } catch (e) {
        return e.code === 'ENOENT' ? null : { error: 'package.json does not parse' };
    }
}

// suite-8 (2026-11-18): a test that reads the live docs tree — a report with
// no sources.md row turns it red whoever's change is running — carries
// DOCS_TAG in its name. suite.js --fast skips it through skipDocs; the whole
// run land makes and .fankeel/suite.json's docs tier still run it.
const DOCS_TAG = '@docs';

function skipDocs(command) {
    return typeof command === 'string' && NODE_TEST.test(command) ? command.replace(NODE_TEST, 'node --test --test-skip-pattern=' + DOCS_TAG) : command;
}

// `.fankeel/suite.json` (spec 2026-11-01 §1): the project's own declaration of
// which directory runs which command, in tiers. { daily, nightly, task, docs }, each an
// array of { dir, run } with run trimmed and a missing tier as []; null where
// there is no file; { error } where it does not parse or has the wrong shape —
// testCommand's convention. Every dir is relative to the tree, inside it, and
// exists, so a typo is refused before anything runs.
const TIERS = ['daily', 'nightly', 'task', 'docs'];

function declared(tree) {
    let raw;
    try {
        raw = JSON.parse(fs.readFileSync(path.join(tree, '.fankeel', 'suite.json'), 'utf8'));
    } catch (e) {
        return e.code === 'ENOENT' ? null : { error: '.fankeel/suite.json does not parse' };
    }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { error: '.fankeel/suite.json is not an object' };
    // `clean: false` keeps land's run in the shared folder (scripts/suite.js); absent means clean.
    const out = raw.clean === false ? { clean: false } : {};
    for (const tier of TIERS) {
        const absent = raw[tier] === undefined;
        const list = absent ? [] : raw[tier];
        if (!Array.isArray(list)) return { error: '.fankeel/suite.json: ' + tier + ' is not an array' };
        for (const [i, e] of list.entries()) {
            const at = '.fankeel/suite.json: ' + tier + '[' + i + ']';
            if (!e || typeof e.dir !== 'string' || typeof e.run !== 'string' || !e.run.trim()) return { error: at + ' needs a string dir and a non-empty run' };
            const rel = path.relative(tree, path.resolve(tree, e.dir));
            if (path.isAbsolute(e.dir) || rel === '..' || rel.startsWith('..' + path.sep)) return { error: at + ' dir ' + e.dir + ' is outside the tree' };
            if (!fs.existsSync(path.join(tree, e.dir))) return { error: at + ' dir ' + e.dir + ' does not exist' };
        }
        const entries = list.map((e) => ({ dir: e.dir, run: e.run.trim() }));
        // The task tier (2026-11-16 task-check design) and the docs tier
        // (suite-8) came after the other two. Unwritten each is still [], but
        // not enumerable, so a caller that compared the whole answer with
        // { daily, nightly } reads the shape it always did.
        if ((tier === 'task' || tier === 'docs') && absent) Object.defineProperty(out, tier, { value: [], enumerable: false });
        else out[tier] = entries;
    }
    return out;
}

// node --test's coverage table as { file: line % }. Files sit under their
// directory rows, one space of indent a level, and a directory row is blank.
// Null when the run printed no table.
function parseCoverage(tap) {
    const lines = String(tap || '').split(/\r?\n/);
    const start = lines.findIndex((l) => l.startsWith('# start of coverage report'));
    if (start === -1) return null;
    const out = {};
    const stack = [];
    for (const l of lines.slice(start + 1)) {
        if (l.startsWith('# end of coverage report')) break;
        const m = /^# ( *)([^|]+?)\s*\|\s*([\d.]*)\s*\|/.exec(l);
        if (!m || m[2] === 'file' || m[2] === 'all files') continue;
        stack.length = m[1].length;
        stack[m[1].length] = m[2];
        if (m[3]) out[stack.join('/')] = Number(m[3]);
    }
    return out;
}

// The flags that make node --test measure these files and only these.
function coverageFlags(files) {
    if (!files || !files.length) return '';
    return ' --experimental-test-coverage' + files.map((f) => ' --test-coverage-include=' + JSON.stringify(f)).join('');
}

// What a task touched that coverage can measure: its JavaScript, not its tests.
function coverageFiles(claims) {
    return (claims || []).filter((p) => /\.[cm]?js$/.test(p) && !p.startsWith('tests/'));
}

// test-19: how many files node --test runs at once. A whole number is that
// many workers; a share between 0 and 1 is that part of
// os.availableParallelism(), rounded down and at least 1, so one share fits
// any machine. null where nothing is asked; { error } for anything else.
function concurrencyFor(value, cpus = os.availableParallelism()) {
    if (value === undefined || value === null) return null;
    const n = Number(value);
    if (Number.isInteger(n) && n >= 1) return { n };
    if (n > 0 && n < 1) return { n: Math.max(1, Math.floor(cpus * n)) };
    return { error: 'concurrency takes a whole number of workers or a share between 0 and 1, not ' + value };
}

// The `concurrency` key of .fankeel/suite.json, read as concurrencyFor reads the flag.
function concurrencyDeclared(tree, cpus = os.availableParallelism()) {
    let raw;
    try {
        raw = JSON.parse(fs.readFileSync(path.join(tree, '.fankeel', 'suite.json'), 'utf8'));
    } catch (e) {
        return e.code === 'ENOENT' ? null : { error: '.fankeel/suite.json does not parse' };
    }
    const got = concurrencyFor(raw && typeof raw === 'object' ? raw.concurrency : null, cpus);
    return got && got.error ? { error: '.fankeel/suite.json: ' + got.error } : got;
}

// lib/filetimes.js as a reporter takes a URL: a Windows path's drive letter reads as a scheme.
const FILETIMES = pathToFileURL(path.join(__dirname, 'filetimes.js')).href;
const SLOWEST_KEPT = 10;

// The flags that keep node --test's TAP on stdout, send lib/filetimes.js's
// per-file sums to `dest`, and set --test-concurrency where one is asked.
function reporterFlags(dest, concurrency) {
    return ' --test-reporter=tap --test-reporter-destination=stdout --test-reporter=' + JSON.stringify(FILETIMES)
        + ' --test-reporter-destination=' + JSON.stringify(dest) + (concurrency ? ' --test-concurrency=' + concurrency : '');
}

// lib/filetimes.js's JSON as the SLOWEST_KEPT longest files, slowest first,
// each { file (relative to tree, with /), ms }; null where it wrote nothing.
function slowestOf(dest, tree) {
    let per;
    try {
        per = JSON.parse(fs.readFileSync(dest, 'utf8'));
    } catch (e) {
        return null;
    } finally {
        fs.rmSync(dest, { force: true });
    }
    return Object.entries(per)
        .map(([f, ms]) => ({ file: path.relative(tree, path.resolve(tree, f)).split(path.sep).join('/'), ms: Math.round(ms) }))
        .sort((a, b) => b.ms - a.ms)
        .slice(0, SLOWEST_KEPT);
}

// node --test runs with the tap reporter so the totals read the same whether
// or not stdout is a terminal; any other command is run as given. extraEnv
// goes to the command — suite.js passes FANKEEL_SUITE_HELD there; lock, { file, pid, at }, is the suite lock this process holds.
function runSuite(projectRoot, command, extraEnv = {}, { lock = null, coverage = null, concurrency = null } = {}) {
    const isNode = NODE_TEST.test(command);
    const dest = isNode ? path.join(os.tmpdir(), 'fankeel-filetimes-' + randomUUID() + '.json') : null;
    const cmd = isNode ? command.replace(NODE_TEST, 'node --test' + reporterFlags(dest, concurrency) + coverageFlags(coverage)) : command;
    // A parent node --test sets NODE_TEST_CONTEXT, which turns a child's reporter into a subtest stream with no totals.
    const env = { ...process.env, ...extraEnv };
    delete env.NODE_TEST_CONTEXT;
    const opts = { windowsHide: true, cwd: projectRoot, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 };
    const started = Date.now();
    // Holding the lock, the command runs under the relay below, which sees its
    // output as it comes and keeps the lock's `out` fresh; spawnSync alone blocks
    // this process until the command exits.
    const r = lock
        ? spawnSync(process.execPath, [__filename, '--relay'], { ...opts, env: { ...env, FANKEEL_RELAY_CMD: cmd, FANKEEL_RELAY_LOCK: JSON.stringify(lock) } })
        : spawnSync(cmd, { ...opts, env, shell: true });
    const ms = Date.now() - started;
    // The relay's stderr is captured with the command's, so its lost-lock line is passed on here.
    const lost = lock && String(r.stderr || '').includes(lostLine(lock.file));
    if (lost) process.stderr.write(lostLine(lock.file) + '\n');
    const totals = isNode ? parseTap(String(r.stdout || '')) : { pass: null, fail: null, failed: null };
    const cov = isNode && coverage && coverage.length ? parseCoverage(String(r.stdout || '')) : null;
    const slowest = isNode ? slowestOf(dest, projectRoot) : null;
    return { sha: headOf(projectRoot), at: new Date().toISOString(), command, pass: totals.pass, fail: totals.fail, failed: totals.failed, ok: r.status === 0, ms, stdout: String(r.stdout || ''), ...(cov ? { coverage: cov } : {}), ...(isNode && concurrency ? { concurrency } : {}), ...(slowest ? { slowest } : {}) };
}

// test-16, widened by suite-6 and suite-7 (2026-11-18): a full run red in up
// to RETRY_FILES test files — every failing leaf has a `location:` inside
// `tree`, and their number is the run's own `fail` (a cancelled file or a
// failing hook makes them differ, and then nothing is retried). One
// { file (relative to tree), names } per file in the order its first leaf
// failed, or null.
const RETRY_FILES = 10;

function retryTargets(result, tree) {
    if (result.ok || !Array.isArray(result.failed) || !result.failed.length) return null;
    const leaves = failedLeaves(result.stdout);
    if (leaves.length !== result.failed.length || leaves.length !== result.fail || leaves.some((l) => !l.file)) return null;
    const byFile = new Map();
    for (const l of leaves) {
        const rel = path.relative(tree, path.resolve(l.file));
        if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
        if (!byFile.has(rel)) byFile.set(rel, []);
        byFile.get(rel).push(l.name);
    }
    if (byFile.size > RETRY_FILES) return null;
    return [...byFile].map(([file, names]) => ({ file, names }));
}

// The one-file answer test-16 gave: retryTargets' only target, or null.
function retryTarget(result, tree) {
    const all = retryTargets(result, tree);
    return all && all.length === 1 ? all[0] : null;
}

// `command` with its trailing quoted globs dropped and `files` appended, each quoted.
function fileCommand(command, files) {
    return command.replace(/(\s+"[^"]*\*[^"]*")+\s*$/, '') + files.map((f) => ' "' + f + '"').join('');
}

// Each of `files` run alone with `command` (fileCommand), one after another,
// with the same env and lock. runSuite's shape summed — pass, fail and failed
// only where every run gave them — plus `files` (with /), `each` (ok per
// file, in order) and stdout the red runs' TAP joined. `run` is runSuite; a
// test passes its own.
function runFiles(tree, command, files, extraEnv = {}, opts = {}, run = runSuite) {
    const results = files.map((f) => run(tree, fileCommand(command, [f]), extraEnv, opts));
    const all = (k) => results.length > 0 && results.every((r) => r[k] != null);
    return {
        sha: results.length ? (results[0].sha == null ? null : results[0].sha) : headOf(tree),
        at: new Date().toISOString(),
        command,
        files: files.map((f) => f.split(path.sep).join('/')),
        pass: all('pass') ? results.reduce((n, r) => n + r.pass, 0) : null,
        fail: all('fail') ? results.reduce((n, r) => n + r.fail, 0) : null,
        failed: all('failed') ? results.flatMap((r) => r.failed) : null,
        ok: results.every((r) => r.ok),
        ms: results.reduce((n, r) => n + r.ms, 0),
        stdout: results.filter((r) => !r.ok).map((r) => r.stdout || '').join('\n'),
        each: results.map((r) => r.ok === true),
    };
}

// test-16 (decided 2026-10-21: accept the relaxation, a real intermittent
// failure can pass this way), widened 2026-11-18 (suite-6, suite-7): a red
// node --test run is run again file by file, each red file alone with the
// same command, env and lock. All green alone: the run is recorded green,
// `retried` and `flaky` holding the test names, `retriedFile` the first file
// and `retriedFiles` all of them. Some still red: the run stays red, failed
// and fail narrowed to those files' names, `flaky` the names that passed,
// `redFiles` the files still red. No target: the first result stands.
// `run` is runSuite; a test passes its own.
function retryOnce(tree, result, extraEnv, opts, run = runSuite) {
    const targets = NODE_TEST.test(result.command) ? retryTargets(result, tree) : null;
    if (!targets) return result;
    const again = runFiles(tree, result.command, targets.map((t) => t.file), extraEnv, opts, run);
    const posix = (f) => f.split(path.sep).join('/');
    const passed = targets.filter((t, i) => again.each[i]);
    const still = targets.filter((t, i) => !again.each[i]);
    const retriedFiles = targets.map((t) => posix(t.file));
    const flaky = passed.flatMap((t) => t.names);
    const ms = result.ms + again.ms;
    if (!still.length) return { ...result, ok: true, retried: flaky, retriedFile: retriedFiles[0], retriedFiles, flaky, ms, stdout: '' };
    const failed = still.flatMap((t) => t.names);
    return { ...result, failed, fail: failed.length, ms, retriedFiles, flaky, redFiles: still.map((t) => posix(t.file)) };
}

// One tier of .fankeel/suite.json run in order, each entry through runSuite
// with cwd tree/dir and the same env and lock; the first red entry stops the
// run (spec §1: no parallel, no timeout). The result has runSuite's shape —
// sha from the first entry, pass and fail summed only where every entry gave
// them, failed joined likewise, ms summed, stdout the red entry's so record
// keeps it as suite.tap — plus tier, and redAt { dir, run } on a red run.
// `run` is runSuite; a test passes its own.
function runDeclared(tree, tier, entries, extraEnv = {}, opts = {}, run = runSuite) {
    const results = [];
    let red = null;
    for (const e of entries) {
        const r = run(path.resolve(tree, e.dir), e.run, extraEnv, opts);
        results.push(r);
        if (!r.ok) { red = { entry: e, result: r }; break; }
    }
    const all = (k) => results.length > 0 && results.every((r) => r[k] != null);
    return {
        sha: results.length ? results[0].sha : headOf(tree),
        at: new Date().toISOString(),
        command: '.fankeel/suite.json ' + tier,
        pass: all('pass') ? results.reduce((n, r) => n + r.pass, 0) : null,
        fail: all('fail') ? results.reduce((n, r) => n + r.fail, 0) : null,
        failed: all('failed') ? results.flatMap((r) => r.failed) : null,
        ok: !red,
        ms: results.reduce((n, r) => n + r.ms, 0),
        stdout: red ? red.result.stdout : '',
        tier,
        ...(red ? { redAt: { dir: red.entry.dir, run: red.entry.run } } : {}),
    };
}

// The task tier (docs/99-archive/2026-11-16-task-check-design.md 做法 3, 4):
// every entry runs to the end — no stop at the first red — under a time limit
// of its own and no lib/suitelock.js lock, since the tier holds no tests.
const TASK_TIMEOUT_MS = 180000;
const TIMEOUT_MARK = 'fankeel-task: timed out';
const TAIL_LINES = 40;
const FIX_AT_CAUSE = '修根本原因，不要關掉檢查';

// FANKEEL_TASK_TIMEOUT_MS, a positive whole number of ms, replaces the limit — tests make it short.
function taskTimeout(env = process.env) {
    const n = Number(env.FANKEEL_TASK_TIMEOUT_MS);
    return Number.isInteger(n) && n > 0 ? n : TASK_TIMEOUT_MS;
}

const nonEmpty = (text) => String(text || '').split(/\r?\n/).filter((l) => l.trim());

// One entry, cwd tree/dir, through the --task-run wrapper at the bottom, which
// kills the command's whole process tree at `timeout` ms: spawnSync's own
// timeout with a shell kills only the shell on Windows, then waits on the
// grandchild's pipes. An Entry — { dir, run, code (null on timeout), lines
// (non-empty lines of stdout and stderr), ms, timeout } — plus `out`, the
// output, which checkTask's tail reads and no record keeps.
function runTaskEntry(tree, entry, timeout = taskTimeout()) {
    const env = { ...process.env, FANKEEL_TASK_CMD: entry.run, FANKEEL_TASK_MS: String(timeout) };
    delete env.NODE_TEST_CONTEXT;
    const started = Date.now();
    const r = spawnSync(process.execPath, [__filename, '--task-run'], { cwd: path.resolve(tree, entry.dir), env, encoding: 'utf8', windowsHide: true, maxBuffer: 256 * 1024 * 1024, timeout: timeout + 30000 });
    const ms = Date.now() - started;
    const err = String(r.stderr || '').split(/\r?\n/);
    const timedOut = err.includes(TIMEOUT_MARK) || Boolean(r.error && r.error.code === 'ETIMEDOUT');
    const out = String(r.stdout || '') + '\n' + err.filter((l) => l !== TIMEOUT_MARK).join('\n');
    return { dir: entry.dir, run: entry.run, code: timedOut ? null : r.status === null ? 1 : r.status, lines: nonEmpty(out).length, ms, timeout: timedOut, out };
}

// Whether an entry applies to a range that changed `files` (git diff
// --name-only, `/`-separated): dir `.` always, else a file at or under dir.
function touches(dir, files) {
    const d = String(dir).replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/\/+$/, '');
    if (d === '' || d === '.') return true;
    return (files || []).some((f) => f === d || f.startsWith(d + '/'));
}

function baseEntry(baseline, e) {
    const list = baseline && Array.isArray(baseline.entries) ? baseline.entries : [];
    return list.find((b) => b.dir === e.dir && b.run === e.run) || null;
}

// 做法 4: green at the base (or no base, or a base that timed out) and red now
// is red; red at the base is judged by its line count.
function verdictOf(e, base) {
    if (e.timeout) return 'timeout';
    if (e.code === 0) return 'green';
    if (!base || base.timeout || base.code === 0) return 'red';
    if (e.lines > base.lines) return 'grew';
    if (e.lines < base.lines) return 'fewer';
    return 'held';
}

// The last TAIL_LINES lines of each red or grew entry, under `--- <dir>: <run>`,
// and the one sentence the implementer gets back with them (video 08:56).
function tailOf(results) {
    const parts = results.filter((r) => r.verdict === 'red' || r.verdict === 'grew')
        .map((r) => '--- ' + r.dir + ': ' + r.run + '\n' + nonEmpty(r.out).slice(-TAIL_LINES).join('\n'));
    return parts.concat([FIX_AT_CAUSE]).join('\n');
}

// One task's check over `range` (<base>..<sha>): the entries the range
// touches run, the rest are `skipped`, each judged against `baseline`
// (readTaskCheck's, or null). `suppressions` is lib/lenses.js suppressionsFor's
// answer, which scripts/suite.js hands in. ok: no red, no grew, no block.
// `run` is runTaskEntry; a test passes its own.
function checkTask(tree, entries, { range, n, files, suppressions, baseline, timeout = taskTimeout(), run = runTaskEntry }) {
    const sup = suppressions || { block: [], list: [] };
    const results = entries.map((e) => {
        const base = baseEntry(baseline, e);
        const baseLines = base ? base.lines : null;
        if (!touches(e.dir, files)) return { dir: e.dir, run: e.run, code: null, lines: 0, ms: 0, timeout: false, verdict: 'skipped', baseLines, out: '' };
        const r = run(tree, e, timeout);
        return { ...r, verdict: verdictOf(r, base), baseLines };
    });
    const ok = !results.some((r) => r.verdict === 'red' || r.verdict === 'grew') && !sup.block.length;
    return {
        range, n, at: new Date().toISOString(), ok,
        entries: results.map(({ out, ...e }) => e),
        suppressions: { block: sup.block, list: sup.list },
        tail: ok ? '' : tailOf(results),
    };
}

// task-check.json beside the plan's ledger (lib/ledger.js taskCheckPath):
// null with no file; { unreadable } where it does not parse; else
// { baseline: { sha, at, entries } | null, runs: { [sha]: Run } }.
function readTaskCheck(root, planFile) {
    const file = taskCheckPath(root, planFile);
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return e.code === 'ENOENT' ? null : { unreadable: file }; }
    let rec;
    try { rec = JSON.parse(text); } catch (e) { return { unreadable: file }; }
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return { unreadable: file };
    const runs = rec.runs && typeof rec.runs === 'object' && !Array.isArray(rec.runs) ? rec.runs : {};
    return { baseline: rec.baseline && typeof rec.baseline === 'object' ? rec.baseline : null, runs };
}

function writeTaskCheck(root, planFile, rec) {
    const file = taskCheckPath(root, planFile);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(rec, null, 2) + '\n');
    return file;
}

// The build's starting point (做法 1), the runs already kept left as they were.
function recordTaskBaseline(root, planFile, base) {
    const prev = readTaskCheck(root, planFile);
    const runs = prev && !prev.unreadable ? prev.runs : {};
    const entries = base.entries.map(({ out, ...e }) => e);
    return writeTaskCheck(root, planFile, { baseline: { sha: base.sha, at: base.at, entries }, runs });
}

// The Run under its full sha; a `fewer` entry's new count becomes the base
// the next task is judged by (做法 4).
function recordTaskRun(root, planFile, sha, run) {
    const prev = readTaskCheck(root, planFile);
    const kept = prev && !prev.unreadable ? prev : { baseline: null, runs: {} };
    let baseline = kept.baseline;
    if (baseline) {
        const fewer = run.entries.filter((e) => e.verdict === 'fewer');
        const entries = (Array.isArray(baseline.entries) ? baseline.entries : []).map((b) => {
            const f = fewer.find((e) => e.dir === b.dir && e.run === b.run);
            return f ? { ...b, code: f.code, lines: f.lines, ms: f.ms } : b;
        });
        baseline = { ...baseline, entries };
    }
    return writeTaskCheck(root, planFile, { baseline, runs: { ...kept.runs, [sha]: run } });
}

function lostLine(file) {
    return 'suite: lock ' + file + ' was taken by another run; results may overlap';
}

function recordPath(root, data) {
    const dir = dirFor(root, data);
    return dir ? dir + '/suite.json' : null;
}

// The top level stays the last run — the fields `blocker` reads — and `runs`
// keeps every run of this task in order, each without a `runs` of its own, the
// last RUNS_KEPT of them. Until 2026-10-10 a green run overwrote the red one
// before it, and the names of the tests that had failed went with it.
const RUNS_KEPT = 20;

// The whole TAP of the last red run, beside suite.json: a name in `failed`
// says which test, never which assertion or number (TODO 紅燈時 suite.js 留下完整 TAP).
function tapPath(file) {
    return path.join(path.dirname(file), 'suite.tap');
}

// test-19: the whole TAP of the last green run, beside suite.json, so
// scripts/slow-tag.js has a run to tag from; suite.tap stays the last red run's.
function greenTapPath(file) {
    return path.join(path.dirname(file), 'suite-green.tap');
}

function record(root, data, result) {
    const file = recordPath(root, data);
    if (!file) return null;
    const prev = readRecord(root, data);
    const run = { ...result };
    delete run.runs;
    delete run.stdout;
    delete run.baseline;
    const runs = (prev && Array.isArray(prev.runs) ? prev.runs : []).concat([run]).slice(-RUNS_KEPT);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!result.ok && result.stdout) fs.writeFileSync(tapPath(file), result.stdout);
    else fs.rmSync(tapPath(file), { force: true });
    if (result.ok && result.stdout) fs.writeFileSync(greenTapPath(file), result.stdout);
    const baseline = prev && prev.baseline ? { baseline: prev.baseline } : {};
    fs.writeFileSync(file, JSON.stringify({ ...run, runs, ...baseline }, null, 2) + '\n');
    return file;
}

function readRecord(root, data) {
    const file = recordPath(root, data);
    if (!file) return null;
    if (!fs.existsSync(file)) return null;
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return { unreadable: file }; }
}

// Every run before the last that was not green, as { run, sha, failed } with
// `run` counted from 1 in `runs`. A record with no `runs` has none to name.
function redBefore(rec) {
    const runs = rec && Array.isArray(rec.runs) ? rec.runs : [];
    const out = [];
    runs.slice(0, -1).forEach((r, i) => {
        if (r.ok !== true) out.push({ run: i + 1, sha: r.sha == null ? null : r.sha, failed: r.failed == null ? null : r.failed });
    });
    return out;
}

// land-14: a red run against the run at the commit the task started from,
// which suite.js --baseline keeps under `baseline`. null where there is
// nothing to judge by — no baseline, a run that is green, a run whose leaf
// names do not add up to its fail count (a cancelled file or a failing hook),
// a .fankeel/suite.json tier (it stops at the first red entry, so later
// entries never ran), another command, or a base that is not an ancestor of
// the run's sha; else { base, inherited, fresh }: the base sha, the red names
// also red at the base and those that are not, each in the run's order.
// Names are matched alone, so two tests of one name in two files are one.
function againstBase(rec, dir) {
    const b = rec && rec.baseline;
    if (!b || typeof b.sha !== 'string' || !Array.isArray(b.failed)) return null;
    if (rec.ok === true || !Array.isArray(rec.failed) || !rec.failed.length || rec.fail !== rec.failed.length) return null;
    if (rec.tier || b.command !== rec.command || typeof rec.sha !== 'string') return null;
    // A mine@ base is HEAD less this session's commits, so it speaks only for the HEAD it ran at.
    if (typeof b.base === 'string' && b.base.startsWith('mine@') && b.sha !== rec.sha) return null;
    const anc = spawnSync('git', ['merge-base', '--is-ancestor', b.sha, rec.sha], { windowsHide: true, cwd: dir, encoding: 'utf8' });
    if (anc.status !== 0) return null;
    const red = new Set(b.failed);
    return { base: b.sha, inherited: rec.failed.filter((n) => red.has(n)), fresh: rec.failed.filter((n) => !red.has(n)) };
}

// The base run, under `baseline` beside the last run, which it leaves as it
// was: { sha, at, command, pass, fail, failed, ok, ms }. A base that went green
// only on retryOnce's second try keeps no names — a test that passed there is
// not one the base was red on.
function recordBaseline(root, data, result) {
    const file = recordPath(root, data);
    if (!file) return null;
    const prev = readRecord(root, data);
    const kept = prev && !prev.unreadable ? prev : {};
    const baseline = { sha: result.sha, at: result.at, command: result.command, pass: result.pass, fail: result.fail, failed: result.retried ? [] : result.failed, ok: result.ok, ms: result.ms };
    if (result.mine) baseline.base = 'mine@' + result.sha;
    // suite-6: a base run of only the files still red here (scripts/suite.js baselineRun) says which.
    if (Array.isArray(result.files)) baseline.files = result.files;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ ...kept, baseline }, null, 2) + '\n');
    return file;
}

// Why `task.js land` must not go on, or null. Refusals, in the order made: a
// worktree that is gone; a package.json that does not parse (it cannot be read
// as "no suite to run"); no record where a suite is runnable; a record that
// does not parse; a red record; a fast record — suite.js --fast skipped the
// tests named @slow, and land runs everything; git unable to read HEAD, or to diff since the
// record's sha; a code change since the record — any changed file that is not
// .md, which lets land's own document edits through. A record that names its own
// tree — suite.js --tree — is checked against that tree while it exists, is a checkout of this project, and the entry has no worktree of its own.
function blocker(root, data, projectRoot) {
    const rec = readRecord(root, data);
    const wt = worktreeOf(data);
    const own = !wt && rec && typeof rec.tree === 'string' && fs.existsSync(rec.tree) && sameRepo(rec.tree, projectRoot) ? rec.tree : null;
    const tree = own || treeFor(root, data, projectRoot);
    if (wt && !fs.existsSync(tree)) return wt.path + ' is not a worktree any more — land stops';
    // A suite.json holding only a baseline is a base run with no run of this tree's yet.
    if (!rec || (!rec.unreadable && !('ok' in rec))) {
        // A daily tier in .fankeel/suite.json is a suite to run, as package.json's test is.
        const decl = declared(tree);
        if (decl && decl.error) return decl.error + ' — fix it, then run suite.js';
        const cmd = testCommand(tree);
        if (cmd && cmd.error) return cmd.error + ' — fix it, then run suite.js';
        return cmd || (decl && decl.daily.length) ? 'no suite record — run `node scripts/suite.js --session <id>` first' : null;
    }
    if (rec.unreadable) return 'suite record at ' + rec.unreadable + ' does not parse — run suite.js again';
    if (rec.ok !== true) {
        const cmp = againstBase(rec, tree);
        if (!cmp || cmp.fresh.length) {
            return 'suite is red at ' + String(rec.sha || '?').slice(0, 8) + (rec.fail != null ? ' (' + rec.fail + ' fail)' : '') + ' — land stops'
                + (cmp ? ' — not red at base ' + cmp.base.slice(0, 8) + ': ' + cmp.fresh.join('; ') : '');
        }
    }
    if (rec.fast === true) {
        return 'suite ran the fast set at ' + String(rec.sha || 'no repo').slice(0, 8) + ' — land runs everything: node scripts/suite.js --session <id>';
    }
    const head = headOf(tree);
    if (rec.sha && !head) return 'suite ran at ' + rec.sha.slice(0, 8) + ' and git cannot read HEAD in ' + tree + ' — run suite.js again';
    if (rec.sha && rec.sha !== head) {
        const r = spawnSync('git', ['diff', '--name-only', rec.sha, head], { windowsHide: true, cwd: tree, encoding: 'utf8' });
        if (r.status !== 0) return 'suite ran at ' + rec.sha.slice(0, 8) + ' and git cannot say what changed since — run suite.js again';
        const code = r.stdout.split(/\r?\n/).filter((f) => f && !/\.md$/i.test(f));
        if (code.length) {
            return 'suite ran at ' + rec.sha.slice(0, 8) + ', and ' + code[0] + (code.length > 1 ? ' and ' + (code.length - 1) + ' more' : '') + ' changed since — run suite.js again';
        }
    }
    return null;
}

module.exports = { concurrencyFor, concurrencyDeclared, aliveOthers, halveFor,greenTapPath, tapPath, parseTap, failedLeaves, redOwners, retryTarget, retryTargets, retryOnce, fileCommand, runFiles, RETRY_FILES, treeFor, sameRepo, testCommand, DOCS_TAG, skipDocs, declared, runSuite, runDeclared, parseCoverage, coverageFlags, coverageFiles, recordPath, record, recordBaseline, againstBase, readRecord, redBefore, blocker, TASK_TIMEOUT_MS, taskTimeout, runTaskEntry, touches, checkTask, readTaskCheck, recordTaskBaseline, recordTaskRun };

// runSuite's relay: the command's stdout and stderr pass through byte for byte,
// plus the one stderr line the relay adds when another run took the lock, so
// the caller's captured stdout and exit status are the command's own, and
// every chunk is a sign of life the lock is touched with, at most once per
// REFRESH_MS (lib/suitelock.js).
function relay(env = process.env) {
    const { spawn } = require('node:child_process');
    const { refresher, REFRESH_MS } = require('./suitelock.js');
    const mine = JSON.parse(env.FANKEEL_RELAY_LOCK);
    const childEnv = { ...env };
    delete childEnv.FANKEEL_RELAY_CMD;
    delete childEnv.FANKEEL_RELAY_LOCK;
    const seen = refresher(mine.file, mine, REFRESH_MS, () => process.stderr.write(lostLine(mine.file) + '\n'));
    const child = spawn(env.FANKEEL_RELAY_CMD, { windowsHide: true, cwd: process.cwd(), env: childEnv, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (b) => { process.stdout.write(b); seen(); });
    child.stderr.on('data', (b) => { process.stderr.write(b); seen(); });
    child.on('error', () => { process.exitCode = 1; });
    child.on('close', (code) => { process.exitCode = code === null ? 1 : code; });
}

// runTaskEntry's wrapper: the entry's command under a shell, its output passed
// through, and at FANKEEL_TASK_MS its whole process tree killed — taskkill /T
// on Windows, the process group elsewhere — then TIMEOUT_MARK on stderr and
// exit 124. Without the tree kill a sleeping grandchild holds the pipes open.
function taskRun(env = process.env) {
    const { spawn } = require('node:child_process');
    const limit = Number(env.FANKEEL_TASK_MS);
    const childEnv = { ...env };
    delete childEnv.FANKEEL_TASK_CMD;
    delete childEnv.FANKEEL_TASK_MS;
    const win = process.platform === 'win32';
    const child = spawn(env.FANKEEL_TASK_CMD, { windowsHide: true, cwd: process.cwd(), env: childEnv, shell: true, detached: !win, stdio: ['ignore', 'pipe', 'pipe'] });
    let late = false;
    const timer = setTimeout(() => {
        late = true;
        if (win) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
        else { try { process.kill(-child.pid, 'SIGKILL'); } catch (e) { child.kill('SIGKILL'); } }
    }, limit);
    child.stdout.on('data', (b) => process.stdout.write(b));
    child.stderr.on('data', (b) => process.stderr.write(b));
    child.on('error', (e) => { clearTimeout(timer); process.stderr.write(String(e.message) + '\n'); process.exitCode = 1; });
    child.on('close', (code) => {
        clearTimeout(timer);
        if (late) { process.stderr.write('\n' + TIMEOUT_MARK + '\n'); process.exitCode = 124; }
        else process.exitCode = code === null ? 1 : code;
    });
}

if (require.main === module && process.argv[2] === '--relay') relay();
if (require.main === module && process.argv[2] === '--task-run') taskRun();
