#!/usr/bin/env node
'use strict';

// Lands a task's own worktree. `merge` joins `fk/<id8>` into the branch the
// main checkout is on with `--no-ff`: the first line `merge: <task>`, then
// three trailers, `Fankeel-Task`, `Fankeel-Session` and `Fankeel-Class`. `clean`, run once the
// suite is green on the merged result, removes the worktree and deletes the
// task branch with `-d`, then sweeps spent agent worktrees and branches
// (`residue.js --sweep`, which uses `git branch -D` only on branches whose
// commits HEAD already has). It never tags, never pushes and never forces a
// branch holding commits HEAD lacks.
// scripts/commit.js is the other layer: it cherry-picks an implementer's
// agent worktree into the task's checkout, and merges nothing.
// docs/99-archive/2026-10-02-worktree-habit-design.md §3.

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
const { taskScratch } = require('../lib/handoff.js');

const NODE = [process.platform === 'win32' ? 'node.exe' : 'node'];
const cut = (cmd) => cmd.replace(/\s+/g, ' ').trim().slice(0, 80);
const ago = (ms) => (ms < 3600e3 ? Math.round(ms / 60e3) + 'm' : Math.round(ms / 3600e3) + 'h');

// Judgement 2026-11-10-land-close-agent-residue: a node process whose command
// line names this task's worktree or scratch is this task's and is closed; one
// that names only the repository may be another session's and is listed.
function procLines(root, data, where) {
    let why = null;
    const procs = reap.processes(NODE, (w) => { why = w; }).filter((p) => p.pid !== process.pid);
    const mine = reap.carrying(procs, [where, taskScratch(root, data)]);
    const stuck = new Set();
    for (const p of mine) {
        try { process.kill(p.pid, 'SIGKILL'); } catch (e) { if (e.code !== 'ESRCH') stuck.add(p.pid); }
    }
    const shut = new Set(mine.filter((p) => !stuck.has(p.pid)).map((p) => p.pid));
    const left = reap.carrying(procs, [root]).filter((p) => !shut.has(p.pid) && !stuck.has(p.pid));
    const leftLine = (p, note) => 'left ' + p.pid + ' ' + ago(Date.now() - p.started) + ' ' + cut(p.cmd) + note;
    return (why ? ['could not list processes: ' + why] : []).concat(mine.filter((p) => shut.has(p.pid)).map((p) => 'closed ' + p.pid + ' ' + cut(p.cmd))
        .concat(mine.filter((p) => stuck.has(p.pid)).map((p) => leftLine(p, ' (could not close)')))
        .concat(left.map((p) => leftLine(p, /station\.js"?\s+serve\b/.test(p.cmd) ? ' (shared station)' : ''))));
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

function merge(root, sessionId) {
    const at = locate(root, sessionId);
    if (at.done) return at.done;
    if (!at.wt) return { text: 'no worktree — nothing to merge', code: 0 };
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
    // One `-m` per paragraph: git merge reads no message from stdin.
    const made = run(at.main, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, at.branch]);
    if (made.status !== 0) {
        const unmerged = run(at.main, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        run(at.main, ['merge', '--abort']);
        if (clashed.length) return { text: 'conflict ' + clashed.join(' '), code: 1 };
        return { text: 'land.js: git merge failed: ' + oneLine(made.stderr || made.stdout), code: 1 };
    }
    return { text: base + '..' + run(at.main, ['rev-parse', 'HEAD']).stdout.trim(), code: 0 };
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

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4: land's report and answer may be written after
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

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true,
        options: { session: { type: 'string' }, root: { type: 'string' } } });
    const verb = positionals[0];
    if ((verb !== 'merge' && verb !== 'clean') || typeof values.session !== 'string') {
        return { text: 'land.js: usage: land.js merge|clean --session <id> [--root <dir>]', code: 2 };
    }
    const root = typeof values.root === 'string' ? path.resolve(values.root) : (registry.findStateRoot(process.cwd()) || process.cwd());
    if (verb === 'merge') return merge(root, values.session);
    const r = clean(root, values.session);
    if (r.code !== 0) return r;
    const swept = sweepLines(sweep(root));
    return swept.length ? { ...r, text: r.text + '\n' + swept.join('\n') } : r;
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    if (code) process.exitCode = code;
}

module.exports = { main };
