#!/usr/bin/env node
'use strict';

// Lands a task's own worktree. `merge` joins `fk/<id8>` into the branch the
// main checkout is on with `--no-ff`: the first line `merge: <task>`, then
// three trailers, `Fankeel-Task`, `Fankeel-Session` and `Fankeel-Class`.
// `merge --branch <b>`, for a task with no worktree, joins branch <b> of the
// project repo (the record's `project`, not the state root) into its base
// branch (lib/branchgap.js baseOf) the same way, and on a conflict aborts and
// switches back to <b>. `clean`, run once the suite is green on the merged
// result, removes the worktree and deletes the task branch with `-d`, then
// sweeps spent agent worktrees and branches in the project repo
// (`residue.js --sweep`, which uses `git branch -D` only on branches whose
// commits HEAD already has). `tag` makes an annotated snapshot tag at the
// base branch's HEAD of the project repo and nowhere else
// (docs/03-decisions/2026-11-16-snapshot-tag.md); no other verb tags. It never
// pushes and never forces a branch holding commits HEAD lacks.
// scripts/commit.js is the other layer: it cherry-picks an implementer's
// agent worktree into the task's checkout, and merges nothing.
// docs/99-archive/2026-10-02-worktree-habit-design.md §3;
// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3 and §5.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const { worktreeOf } = require('../lib/guard.js');
const { classForRoute } = require('../lib/stages.js');
const { formatMiss, taskTrailers } = require('./commit.js');
const { sweep, sweepLines } = require('./residue.js');
const { removeScratch } = require('../lib/scratch.js');
const reap = require('../lib/reap.js');
const { taskScratch, dirFor } = require('../lib/handoff.js');
const landlog = require('../lib/landlog.js');
const { baseOf } = require('../lib/branchgap.js');

const NODE = [process.platform === 'win32' ? 'node.exe' : 'node'];
const cut = (cmd) => cmd.replace(/\s+/g, ' ').trim().slice(0, 80);
const ago = (ms) => (ms < 3600e3 ? Math.round(ms / 60e3) + 'm' : Math.round(ms / 3600e3) + 'h');

// Judgement 2026-11-10-land-close-agent-residue: a node process whose command
// line names this task's worktree or scratch is this task's and is closed; one
// that names only the repository may be another session's and is listed.
// docs/99-archive/2026-11-15-stall-watch-design.md §3: a `tune.js serve`
// naming this task's build dir is this task's too and is closed. One naming
// the plugin root is listed, never closed — the shared station runs from there
// (docs/03-decisions/2026-11-11-land-close-residue.md).
const PLUGIN = path.join(__dirname, '..');
const TUNE_SERVE = /tune\.js"?\s+serve\b/;
const STATION_SERVE = /station\.js"?\s+serve\b/;

function procLines(root, data, where) {
    let why = null;
    const procs = reap.processes(NODE, (w) => { why = w; }).filter((p) => p.pid !== process.pid);
    const ours = new Set(reap.carrying(procs, [where, taskScratch(root, data)]).map((p) => p.pid));
    for (const p of reap.carrying(procs, [dirFor(root, data)])) {
        if (TUNE_SERVE.test(p.cmd)) ours.add(p.pid);
    }
    const mine = procs.filter((p) => ours.has(p.pid));
    const stuck = new Set();
    for (const p of mine) {
        try { process.kill(p.pid, 'SIGKILL'); } catch (e) { if (e.code !== 'ESRCH') stuck.add(p.pid); }
    }
    const shut = new Set(mine.filter((p) => !stuck.has(p.pid)).map((p) => p.pid));
    const left = reap.carrying(procs, [root, PLUGIN]).filter((p) => !shut.has(p.pid) && !stuck.has(p.pid));
    const leftLine = (p, note) => 'left ' + p.pid + ' ' + ago(Date.now() - p.started) + ' ' + cut(p.cmd) + note;
    return (why ? ['could not list processes: ' + why] : []).concat(mine.filter((p) => shut.has(p.pid)).map((p) => 'closed ' + p.pid + ' ' + cut(p.cmd))
        .concat(mine.filter((p) => stuck.has(p.pid)).map((p) => leftLine(p, ' (could not close)')))
        .concat(left.map((p) => leftLine(p, STATION_SERVE.test(p.cmd) ? ' (shared station)' : ''))));
}

const run = (dir, args) => spawnSync('git', args, { windowsHide: true, cwd: dir, encoding: 'utf8' });
const oneLine = (text) => String(text || '').trim().replace(/\s+/g, ' ').slice(0, 300);

// The main working tree: the first entry `git worktree list` prints,
// wherever it is run from. Null when `dir` is no worktree any more.
function mainCheckout(dir) {
    const r = run(dir, ['worktree', 'list', '--porcelain']);
    if (r.status !== 0) return null;
    const first = r.stdout.split(/\r?\n/).find((l) => l.startsWith('worktree '));
    return first ? path.resolve(first.slice('worktree '.length)) : null;
}

// The record, its worktree and the main checkout, or the line that refuses.
function locate(root, sessionId) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { done: { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 } };
    const wt = worktreeOf(data);
    if (!wt) return { data };
    const where = path.resolve(root, wt.path);
    const main = mainCheckout(where);
    if (!main) return { done: { text: 'land.js: ' + wt.path + ' is not a worktree any more', code: 1 }, data, where };
    return { data, wt, where, main, branch: wt.branch || 'fk/' + sessionId.slice(0, 8) };
}

// The branch a land goes into: main, or master where the repository has no main.
// docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md:78, second half.
function landTarget(dir) {
    const has = (b) => run(dir, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + b]).status === 0;
    return !has('main') && has('master') ? 'master' : 'main';
}

// The repository a task's work lives in: the record's `project` under the
// registry root, found the way closingLines finds it; the registry root itself
// when the record names none. TODO land-18: the state root may not be a repo.
function projectRepo(root, data) {
    const docs = require('../lib/docs.js');
    return docs.projectRootsFor(root, data && data.project ? [data.project] : [], () => {})[0] || root;
}

function merge(root, sessionId) {
    const at = locate(root, sessionId);
    if (at.done) return at.done;
    if (!at.wt) return { text: 'no worktree — nothing to merge', code: 0 };
    // docs/99-archive/2026-11-14-land-log-design.md §1: a merge logged done is not made twice.
    const log = landlog.fileFor(root, at.data);
    const was = landlog.state(log).merge;
    if (was && was.phase === 'done') return { text: 'already done: merge ' + (was.data.sha || ''), code: 0 };
    const on = run(at.main, ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
    const target = landTarget(at.main);
    if (on !== target) return { text: 'land.js: the main checkout is on ' + (on || '(unknown)') + ', not ' + target + ' — nothing merged', code: 1 };
    // §2: one land at a time into this checkout; another live session's lock refuses, never waits.
    const lock = landlog.takeLock(root, sessionId);
    if (!lock.ok) {
        const h = lock.holder;
        return { text: 'land.js: land is locked by ' + h.session.slice(0, 8) + ' (' + (h.task || '?') + ', stage ' + (h.stage || '?') + ') — not waiting', code: 1 };
    }
    // Begun and never logged done: stopped mid-merge. HEAD holding the branch means the merge went in.
    if (was && was.phase === 'begin' && run(at.main, ['merge-base', '--is-ancestor', at.branch, 'HEAD']).status === 0) {
        const sha = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
        landlog.done(log, 'merge', { base: was.data.base || null, sha });
        return { text: (was.data.base || '') + '..' + sha, code: 0 };
    }
    const status = run(at.where, ['status', '--porcelain']);
    if (status.status !== 0) return { text: 'land.js: cannot read ' + at.wt.path + ': ' + oneLine(status.stderr), code: 1 };
    const left = status.stdout.split(/\r?\n/).filter(Boolean).map((l) => l.slice(3));
    if (left.length) return { text: 'land.js: uncommitted in ' + at.wt.path + ': ' + left.join(' '), code: 1 };
    const subject = 'merge: ' + at.data.task;
    const miss = formatMiss(profile.profileFor(root, at.data).values, subject);
    if (miss) return { text: 'land.js: ' + miss, code: 1 };
    const cls = at.data.class || classForRoute(at.data.route || []) || 'unknown';
    const trailers = taskTrailers(at.data, sessionId) + '\nFankeel-Class: ' + cls;
    const base = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.begin(log, 'merge', { base });
    // One `-m` per paragraph: git merge reads no message from stdin.
    const made = run(at.main, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, at.branch]);
    if (made.status !== 0) {
        const unmerged = run(at.main, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        run(at.main, ['merge', '--abort']);
        if (clashed.length) return { text: 'conflict ' + clashed.join(' '), code: 1 };
        return { text: 'land.js: git merge failed: ' + oneLine(made.stderr || made.stdout), code: 1 };
    }
    const sha = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.done(log, 'merge', { base, sha });
    return { text: base + '..' + sha, code: 0 };
}

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3: a task with no
// worktree that worked on branch <b> of the project repo. Everything that
// refuses does so before git is moved; on a conflict the merge is aborted and
// the checkout goes back to <b>.
function mergeBranch(root, sessionId, branch) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
    const repo = projectRepo(root, data);
    const status = run(repo, ['status', '--porcelain']);
    if (status.status !== 0) return { text: 'land.js: cannot read ' + repo + ': ' + oneLine(status.stderr), code: 1 };
    const left = status.stdout.split(/\r?\n/).filter(Boolean);
    if (left.length) return { text: 'land.js: uncommitted in ' + repo + ': ' + left.length + ' files — nothing merged', code: 1 };
    const base = baseOf(repo);
    if (!base) return { text: 'land.js: no base branch in ' + repo, code: 1 };
    if (branch === base) return { text: 'land.js: ' + branch + ' is the base branch — nothing to merge', code: 1 };
    if (run(repo, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + branch]).status !== 0) {
        return { text: 'land.js: no branch ' + branch + ' in ' + repo, code: 1 };
    }
    const subject = 'merge: ' + data.task;
    const miss = formatMiss(profile.profileFor(root, data).values, subject);
    if (miss) return { text: 'land.js: ' + miss, code: 1 };
    const lock = landlog.takeLock(root, sessionId);
    if (!lock.ok) {
        const h = lock.holder;
        return { text: 'land.js: land is locked by ' + h.session.slice(0, 8) + ' (' + (h.task || '?') + ', stage ' + (h.stage || '?') + ') — not waiting', code: 1 };
    }
    const switched = run(repo, ['switch', base]);
    if (switched.status !== 0) return { text: 'land.js: git switch ' + base + ' failed: ' + oneLine(switched.stderr || switched.stdout), code: 1 };
    const cls = data.class || classForRoute(data.route || []) || 'unknown';
    const trailers = taskTrailers(data, sessionId) + '\nFankeel-Class: ' + cls;
    const before = run(repo, ['rev-parse', 'HEAD']).stdout.trim();
    // One `-m` per paragraph, as the fk/<id8> merge above.
    const made = run(repo, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, branch]);
    if (made.status !== 0) {
        const unmerged = run(repo, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        const aborted = run(repo, ['merge', '--abort']);
        const returned = aborted.status === 0 ? run(repo, ['switch', branch]) : aborted;
        const back = returned.status === 0 ? 'land.js: merge aborted, back on ' + branch
            : 'land.js: not back on ' + branch + ': ' + oneLine(returned.stderr || returned.stdout);
        if (clashed.length) return { text: 'conflict ' + clashed.join(' ') + '\n' + back, code: 1 };
        return { text: 'land.js: git merge failed: ' + oneLine(made.stderr || made.stdout) + '\n' + back, code: 1 };
    }
    const sha = run(repo, ['rev-parse', 'HEAD']).stdout.trim();
    return { text: before + '..' + sha, code: 0 };
}

// docs/03-decisions/2026-11-16-snapshot-tag.md: an annotated tag at the base
// branch's HEAD, `snap-YYYY-MM-DD` by local date unless named; a taken default
// gets -2, -3…, a taken given name refuses. Local only: nothing is pushed.
const pad2 = (n) => String(n).padStart(2, '0');
const localDay = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());

function tag(root, sessionId, name) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
    const repo = projectRepo(root, data);
    const base = baseOf(repo);
    const on = run(repo, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    const branch = on.status === 0 ? on.stdout.trim() : '';
    if (!base || branch !== base) return { text: 'land.js: tag only from ' + (base || '?') + '; now on ' + (branch || '(detached)'), code: 1 };
    const taken = (n) => run(repo, ['rev-parse', '--verify', '--quiet', 'refs/tags/' + n]).status === 0;
    let n;
    if (typeof name === 'string') {
        if (taken(name)) return { text: 'land.js: tag ' + name + ' already exists', code: 1 };
        n = name;
    } else {
        const day = 'snap-' + localDay(new Date());
        n = day;
        for (let i = 2; taken(n); i++) n = day + '-' + i;
    }
    const made = run(repo, ['tag', '-a', n, '-m', 'snapshot ' + n]);
    if (made.status !== 0) return { text: 'land.js: git tag failed: ' + oneLine(made.stderr || made.stdout), code: 1 };
    const sha = run(repo, ['rev-parse', 'HEAD']).stdout.trim();
    return { text: 'land.js: tagged ' + n + ' at ' + sha.slice(0, 8), code: 0 };
}

// After a green suite on the merged result. `-d`, never `-D`: a branch git
// says is not merged stays, and git's own words are what is printed.
// Judgement 76, step C: the task's `scratch/` (lib/handoff.js scratchDir)
// goes with it; its reports beside it stay. A worktree task's usually went
// with the worktree already, and then this says nothing.
function scratchLine(root, data) {
    let gone = null;
    try { gone = removeScratch(root, data); } catch (e) { return 'land.js: could not remove scratch: ' + oneLine(e.message); }
    return gone ? 'removed scratch ' + gone.dir + ' (' + gone.files + ' files)' : null;
}

// docs/99-archive/2026-11-12-todo-batch-design.md §4: land's report and answer may be written after
// `task.js land` filed the card, so they are filed again here, while the worktree holding them still exists.
// Only what changed is said. The card is a land product: a session `task.js land` never recorded files none.
function closingLines(root, sessionId, data) {
    if (!data || !data.land) return [];
    try {
        const docs = require('../lib/docs.js');
        const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], () => {})[0] || root;
        return require('./record.js').fileClosing({ root, projectRoot, sessionId, data }).filter((l) => !/ unchanged$/.test(l));
    } catch (e) {
        return ['record: card not refiled — ' + oneLine(e.message)];
    }
}

function clean(root, sessionId) {
    const at = locate(root, sessionId);
    if (at.done && !at.where) return at.done;
    const lines = closingLines(root, sessionId, at.data).concat(procLines(root, at.data, at.where));
    if (at.done) return { ...at.done, text: [at.done.text].concat(lines).join('\n') };
    const told = (r) => (lines.length ? { ...r, text: r.text + '\n' + lines.join('\n') } : r);
    const withScratch = (r) => { const l = scratchLine(root, at.data); const t = told(r); return l ? { ...t, text: t.text + '\n' + l } : t; };
    if (!at.wt) return withScratch({ text: 'no worktree — nothing to clean', code: 0 });
    const removed = run(at.main, ['worktree', 'remove', at.where]);
    if (removed.status !== 0) return told({ text: 'land.js: ' + oneLine(removed.stderr || removed.stdout), code: 1 });
    const deleted = run(at.main, ['branch', '-d', at.branch]);
    if (deleted.status !== 0) return told({ text: 'land.js: ' + oneLine(deleted.stderr || deleted.stdout), code: 1 });
    return withScratch({ text: 'removed ' + at.wt.path + ', deleted ' + at.branch, code: 0 });
}

// docs/99-archive/2026-11-14-land-log-design.md §1: where an interrupted land
// stands and what to run next. Reads only; runs nothing.
const SCRIPTS = __dirname.replace(/\\/g, '/');
const NEXT = {
    merge: (id) => 'node ' + SCRIPTS + '/land.js merge --session ' + id,
    version: (id, d) => 'node ' + SCRIPTS + '/version.js ' + (d && d.to ? d.to : '<x.y.z>') + ' --session ' + id,
    record: (id) => 'node ' + SCRIPTS + '/record.js write --session ' + id,
    card: (id) => 'node ' + SCRIPTS + '/task.js land <merge|pr|keep> --session ' + id,
};

function shown(step, d) {
    if (step === 'merge') return d.sha || '';
    if (step === 'version') return d.from && d.to ? d.from + ' -> ' + d.to : '';
    if (step === 'record') return d.anchor || '';
    return '';
}

function resume(root, sessionId) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
    const log = landlog.fileFor(root, data);
    if (!log || !fs.existsSync(log)) {
        const stamp = String(data.started || '').replace(/[-:]/g, '').slice(0, 15);
        return { text: 'no land-log for task-' + stamp, code: 0 };
    }
    const st = landlog.state(log);
    // fankeel-land §2.0 files the record before the merge opens this log; the registry entry carries it.
    if (!st.record && data.record && data.record.anchor) st.record = { phase: 'done', data: { anchor: data.record.anchor } };
    const lines = [];
    let next = null;
    for (const step of landlog.STEPS) {
        const s = st[step];
        const phase = !s ? 'pending' : s.phase === 'done' ? 'done' : 'begun';
        const extra = s ? shown(step, s.data || {}) : '';
        lines.push(step + ' ' + phase + (extra ? ' ' + extra : ''));
        if (!next && phase !== 'done') next = NEXT[step](sessionId, s && s.data);
    }
    lines.push('next: ' + (next || 'none'));
    return { text: lines.join('\n'), code: 0 };
}

const USAGE = 'land.js: usage: land.js merge [--branch <b>]|clean|resume|tag [--name <n>] --session <id> [--root <dir>]';

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true,
        options: { session: { type: 'string' }, root: { type: 'string' }, branch: { type: 'string' }, name: { type: 'string' } } });
    const verb = positionals[0];
    // strict: false hands back `true` for a string flag given no value.
    const bad = (k) => values[k] !== undefined && typeof values[k] !== 'string';
    if (!['merge', 'clean', 'resume', 'tag'].includes(verb) || typeof values.session !== 'string' || bad('branch') || bad('name')) {
        return { text: USAGE, code: 2 };
    }
    const root = typeof values.root === 'string' ? path.resolve(values.root) : (registry.findStateRoot(process.cwd()) || process.cwd());
    if (verb === 'merge') return typeof values.branch === 'string' ? mergeBranch(root, values.session, values.branch) : merge(root, values.session);
    if (verb === 'resume') return resume(root, values.session);
    if (verb === 'tag') return tag(root, values.session, values.name);
    const r = clean(root, values.session);
    if (r.code !== 0) return r;
    // TODO land-18: the sweep runs in the project repo, not the state root.
    const swept = sweepLines(sweep(projectRepo(root, registry.readSession(root, values.session))));
    return swept.length ? { ...r, text: r.text + '\n' + swept.join('\n') } : r;
}

if (require.main === module) {
    let r;
    try { r = main(process.argv.slice(2)); } catch (e) {
        if (!e || !e.landlog) throw e;
        r = { text: 'land.js: cannot read the land-log ' + e.landlog + ' ('+ (e.code || e.message) + ') — nothing more done', code: 1 };
    }
    process.stdout.write(r.text + '\n');
    if (r.code) process.exitCode = r.code;
}

module.exports = { main };
