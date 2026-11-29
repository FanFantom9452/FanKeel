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
// commits HEAD already has).
// `release`, after the merge, runs the tests in the main checkout, logs the
// run as the land-log's `test` line and drops .fankeel/land.lock only when it
// is green (docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §3).
// `tag` makes an annotated snapshot tag at the
// base branch's HEAD of the project repo and nowhere else
// (docs/03-decisions/2026-11-16-snapshot-tag.md); no other verb tags. It never
// pushes and never forces a branch holding commits HEAD lacks.
// scripts/commit.js is the other layer: it cherry-picks an implementer's
// agent worktree into the task's checkout, and merges nothing.
// docs/99-archive/2026-10-02-worktree-habit-design.md §3;
// docs/99-archive/2026-11-16-branch-gap-design.md §3 and §5.

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const { worktreeOf, awayInForce } = require('../lib/guard.js');
const { classForRoute } = require('../lib/stages.js');
const { formatMiss, taskTrailers } = require('./commit.js');
const { sweep, sweepLines } = require('./residue.js');
const { removeScratch } = require('../lib/scratch.js');
const reap = require('../lib/reap.js');
const { taskScratch, dirFor } = require('../lib/handoff.js');
const landlog = require('../lib/landlog.js');
const { baseOf } = require('../lib/branchgap.js');
const { removeWorktree } = require('../lib/worktree.js');
const live = require('../lib/live.js');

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

// land-21 (docs/90-agent/plans/2026-11-25-todo-patrol-design.md §4): every
// process under the session's claude process is this task's too — a `node
// --test` in the main checkout, the browser under it, a background shell — and
// goes with its tree. Not: land's own ancestors, what claude started in its
// first BOOT_MS (its MCP servers), a station serve, a tune serve not naming
// this task's build dir; those last two are listed. No PID ledger.
const BOOT_MS = () => Number(process.env.FANKEEL_BOOT_MS) || 30000;
const SAME_START_MS = 60000;

// pid, its parent, its parent's parent… as far as the listing goes.
function ancestors(all, pid) {
    const byPid = new Map(all.map((p) => [p.pid, p]));
    const out = [pid];
    const seen = new Set(out);
    for (let p = byPid.get(pid); p && !seen.has(p.ppid) && byPid.has(p.ppid); p = byPid.get(p.ppid)) {
        seen.add(p.ppid);
        out.push(p.ppid);
    }
    return out;
}

// The session's claude process in the listing: Claude Code's own sessions/
// row, else the registry's `pid` (lib/registry.js touch). Alive, and the same
// process — scripts/station.js:1446-1449 checks only alive; a reused pid
// started later than the session was last seen.
function claudeOf(all, data, sessionId) {
    const configDir = data.configDir || live.liveConfigDir();
    const row = (live.runningSessions(configDir) || []).find((r) => r.sessionId === sessionId);
    const pid = row ? row.pid : Number(data.pid);
    if (!live.running(pid)) return { why: 'no live claude process for this session' };
    if (pid === process.pid) return { why: 'the claude pid is land.js itself' };
    const p = all.find((q) => q.pid === pid);
    if (!p) return { why: 'claude pid ' + pid + ' is not in the listing' };
    if (row && Number.isFinite(row.startedAt)) {
        if (Math.abs(p.started - row.startedAt) > SAME_START_MS) return { why: 'pid ' + pid + ' did not start with the session — reused' };
        return { proc: p };
    }
    if (data.key && !live.keyAlive(configDir, pid, data.key)) return { why: 'pid ' + pid + ' has no ' + data.key + ' — reused' };
    if (!(p.started <= Date.parse(data.updated))) return { why: 'pid ' + pid + ' started after the session was last seen — reused' };
    return { proc: p };
}

// { close: pids, left: procs, note } for the tree under the claude process.
function treeOf(all, data, sessionId, build, self) {
    const c = claudeOf(all, data, sessionId);
    if (!c.proc) return { close: [], left: [], note: 'process tree not closed: ' + c.why };
    const claude = c.proc;
    const boot = all.filter((p) => p.ppid === claude.pid && p.started - claude.started < BOOT_MS()).map((p) => p.pid);
    const except = [...self, ...boot];
    const byPid = new Map(all.map((p) => [p.pid, p]));
    const spared = (p) => STATION_SERVE.test(p.cmd) || (TUNE_SERVE.test(p.cmd) && !reap.carrying([p], [build]).length);
    const left = reap.descendants(all, claude.pid, except).map((pid) => byPid.get(pid)).filter(spared);
    return { close: reap.descendants(all, claude.pid, except.concat(left.map((p) => p.pid))), left, note: null };
}

// scripts/station.js:225: taskkill /T /F takes the subtree with its top on
// win32 when `subtree`; elsewhere one pid. True when it is gone or was already.
function close(pid, subtree) {
    if (process.platform === 'win32') {
        const r = spawnSync('taskkill', ['/pid', String(pid)].concat(subtree ? ['/T'] : [], ['/F']), { windowsHide: true, stdio: 'ignore' });
        return r.status === 0 || r.status === 128 || !live.running(pid);
    }
    try {
        process.kill(pid, 'SIGKILL');
        return true;
    } catch (e) {
        return e.code === 'ESRCH';
    }
}

function procLines(root, data, where, sessionId) {
    let why = null;
    const all = reap.processes('*', (w) => { why = w; });
    if (why) return ['could not list processes: ' + why];
    const self = new Set(ancestors(all, process.pid));
    const nodes = all.filter((p) => NODE.includes(p.name) && !self.has(p.pid));
    const build = dirFor(root, data);
    const ours = new Set(reap.carrying(nodes, [where, taskScratch(root, data)]).map((p) => p.pid));
    for (const p of reap.carrying(nodes, [build])) if (TUNE_SERVE.test(p.cmd)) ours.add(p.pid);
    const tree = treeOf(all, data, sessionId, build, self);
    for (const pid of tree.close) ours.add(pid);
    const byPid = new Map(all.map((p) => [p.pid, p]));
    const mine = [...ours].map((pid) => byPid.get(pid)).filter(Boolean);
    const left = reap.carrying(nodes, [root, PLUGIN]).filter((p) => !ours.has(p.pid));
    for (const p of tree.left) if (!left.some((q) => q.pid === p.pid)) left.push(p);
    // /T does not follow the list: a pid with a left process below it closes
    // alone and no climb passes it, or a shared station dies with its shell.
    const holds = new Set(left.flatMap((p) => ancestors(all, p.pid).slice(1)));
    const win = process.platform === 'win32';
    const topOf = (p) => {
        let t = p;
        const seen = new Set([t.pid]);
        while (win && ours.has(t.ppid) && byPid.has(t.ppid) && !seen.has(t.ppid) && !holds.has(t.ppid)) {
            t = byPid.get(t.ppid);
            seen.add(t.pid);
        }
        return t;
    };
    const done = new Map();
    for (const p of mine) {
        const top = topOf(p);
        if (!done.has(top.pid)) done.set(top.pid, close(top.pid, !holds.has(top.pid)));
    }
    const stuck = new Set(mine.filter((p) => !done.get(topOf(p).pid)).map((p) => p.pid));
    const leftLine = (p, note) => 'left ' + p.pid + ' ' + ago(Date.now() - p.started) + ' ' + cut(p.cmd) + note;
    const note = (p) => (STATION_SERVE.test(p.cmd) ? ' (shared station)' : TUNE_SERVE.test(p.cmd) ? ' (tune serve)' : '');
    return mine.filter((p) => !stuck.has(p.pid)).map((p) => 'closed ' + p.pid + ' ' + cut(p.cmd))
        .concat(mine.filter((p) => stuck.has(p.pid)).map((p) => leftLine(p, ' (could not close)')))
        .concat(left.map((p) => leftLine(p, note(p))))
        .concat(tree.note ? [tree.note] : []);
}

// land-21 (docs/90-agent/plans/2026-11-26-todo-patrol-design.md §4): task.js
// down, and task.js land on a task with no worktree — which never runs
// land.js clean — close the same tree with procLines. Nothing is listed while
// this session has no live claude process, nor under node --test unless
// FANKEEL_REAP_UNDER_TEST is 1: a test that writes a sessions/ row for its
// own pid would stand in for claude and lose its own children.
function reapLines(root, data, sessionId) {
    if (!data) return [];
    if (process.env.NODE_TEST_CONTEXT && process.env.FANKEEL_REAP_UNDER_TEST !== '1') return [];
    const configDir = data.configDir || live.liveConfigDir();
    const row = (live.runningSessions(configDir) || []).find((r) => r.sessionId === sessionId);
    if (!live.running(row ? row.pid : Number(data.pid))) return [];
    const wt = worktreeOf(data);
    return procLines(root, data, wt ? path.resolve(root, wt.path) : undefined, sessionId);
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

// profile-priority §3: a refused land says how to wait for the holder — a
// line to type, then the same merge again — instead of "not waiting".
function lockedLine(h, sessionId) {
    const id8 = h.session.slice(0, 8);
    return 'land.js: ' + id8 + ' (' + (h.task || '?') + ', ' + (h.stage || '?') + ') holds .fankeel/land.lock — wait: node '
        + SCRIPTS + '/wait.js --for ' + id8 + ' --session ' + sessionId + ', then run the same land.js merge again';
}

// R16 (land-24; docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): a path
// the branch adds that the main checkout holds untracked stops `git merge` cold
// ("untracked working tree files would be overwritten"), and a handed-over land
// waited 142 minutes on it (docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md).
// Each such file is moved — never deleted, never compared — to
// .fankeel/build/<task>/moved-untracked/<its path>, and named. Ignored files are
// left alone: git overwrites those itself. -z, so a path git would quote reads as written.
const zlist = (r) => (r.status === 0 ? r.stdout.split('\0').filter(Boolean) : null);

function clashingUntracked(main, branch) {
    const added = zlist(run(main, ['diff', '--name-only', '-z', '--no-renames', '--diff-filter=A', 'HEAD...' + branch]));
    if (!added || !added.length) return [];
    const untracked = new Set(zlist(run(main, ['ls-files', '--others', '--exclude-standard', '-z'])) || []);
    return added.filter((p) => untracked.has(p));
}

// Copied, and the original unlinked only once the copy reads back the same size:
// .fankeel/suite.json allows no rename in this file. A name already taken under
// moved-untracked/ gets .2, .3… so an earlier move is never overwritten.
function moveAside(main, rel, into) {
    const from = path.join(main, rel);
    const want = path.join(into, rel);
    let to = want;
    for (let i = 2; fs.existsSync(to); i++) to = want + '.' + i;
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    if (fs.statSync(to).size !== fs.statSync(from).size) throw new Error('the copy at ' + to + ' is not the size of ' + rel);
    fs.unlinkSync(from);
    return to;
}

const movedLines = (moved) => moved.map((m) => 'moved untracked ' + m.path + ' -> ' + m.to.replace(/\\/g, '/'));

// { moved: [{ path, to }] }, or { refused } when a file could not be moved — the
// ones already moved are named in it, and nothing is merged.
function moveClashing(root, at) {
    const clash = clashingUntracked(at.main, at.branch);
    if (!clash.length) return { moved: [] };
    const build = dirFor(root, at.data);
    if (!build) {
        return { refused: 'land.js: untracked in ' + at.main + ' and added by ' + at.branch + ': ' + clash.join(' ')
            + ' — the task has no build directory to move them into; nothing merged' };
    }
    const into = path.join(build, 'moved-untracked');
    const moved = [];
    for (const rel of clash) {
        try {
            moved.push({ path: rel, to: moveAside(at.main, rel, into) });
        } catch (e) {
            const done = moved.length ? '\n' + movedLines(moved).join('\n') : '';
            return { refused: 'land.js: could not move ' + rel + ' out of ' + at.main + ': ' + oneLine(e.message) + ' — nothing merged' + done };
        }
    }
    return { moved };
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
    // §2: one land at a time into this checkout; another live session's lock refuses with the line to wait on it.
    const lock = landlog.takeLock(root, sessionId);
    if (!lock.ok) return { text: lockedLine(lock.holder, sessionId), code: 1 };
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
    // R16: after every refusal above, so a refused merge has moved nothing; before
    // git merge, so git never meets them — and the suite runs only after, in release.
    const aside = moveClashing(root, at);
    if (aside.refused) return { text: aside.refused, code: 1 };
    const said = aside.moved.length ? '\n' + movedLines(aside.moved).join('\n') : '';
    const moved = aside.moved.length ? { moved: aside.moved.map((m) => m.path) } : {};
    const base = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.begin(log, 'merge', { base, ...moved });
    // One `-m` per paragraph: git merge reads no message from stdin.
    const made = run(at.main, ['merge', '--no-ff', '--no-edit', '-m', subject, '-m', trailers, at.branch]);
    if (made.status !== 0) {
        const unmerged = run(at.main, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        run(at.main, ['merge', '--abort']);
        if (clashed.length) return { text: 'conflict ' + clashed.join(' ') + said, code: 1 };
        return { text: 'land.js: git merge failed: ' + oneLine(made.stderr || made.stdout) + said, code: 1 };
    }
    const sha = run(at.main, ['rev-parse', 'HEAD']).stdout.trim();
    landlog.done(log, 'merge', { base, sha, ...moved });
    return { text: base + '..' + sha + said, code: 0 };
}

// docs/99-archive/2026-11-16-branch-gap-design.md §3: a task with no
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
    if (!lock.ok) return { text: lockedLine(lock.holder, sessionId), code: 1 };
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

// The tests of the merged main: --command, else .fankeel/suite.json's daily
// tier, else package.json's `test` — runSuite's shape, or { error }. What to run
// is read from `tree`; it runs in `dir`, a clean checkout of tree's HEAD unless
// suite.json says clean: false (R17, release below).
function runTests(tree, command, dir = tree) {
    const suite = require('../lib/suite.js');
    if (command) return suite.runSuite(dir, command);
    const decl = suite.declared(tree);
    if (decl && decl.error) return { error: decl.error };
    if (decl && decl.daily.length) return suite.runDeclared(dir, 'daily', decl.daily);
    const found = suite.testCommand(tree);
    if (found && found.error) return { error: found.error };
    if (!found) return { error: 'no test command in ' + tree + ' — pass --command "<cmd>"' };
    return suite.runSuite(dir, found);
}

// R17 goal 1 (suite-12; docs/90-agent/records/2026-11-28-land-test-gaps.md class C):
// fn(dir) in a detached worktree of tree at its HEAD, removed after — only what
// git ls-files lists is in it, so a neighbour's untracked test file in the shared
// folder cannot turn the land red. node_modules is linked in as suite.js's clean
// run does (suite-11), and the checkout sits under the temp directory as
// `fankeel-base-*`, the name residue.js --sweep takes when one is left behind.
// Returns fn's value, or { error }.
function inCleanCheckout(tree, fn) {
    const { linkModules, unlinkModules } = require('./suite.js');
    const head = run(tree, ['rev-parse', 'HEAD']);
    if (head.status !== 0) return { error: 'cannot read HEAD in ' + tree + ': ' + oneLine(head.stderr) };
    const sha = head.stdout.trim();
    const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-base-'));
    const dir = path.join(parent, 'tree');
    const made = run(tree, ['worktree', 'add', '--detach', '--quiet', dir, sha]);
    if (made.status !== 0) {
        fs.rmSync(parent, { recursive: true, force: true });
        return { error: 'git worktree add at ' + sha.slice(0, 8) + ' failed: ' + oneLine(made.stderr || made.stdout) };
    }
    let links = [];
    try {
        links = linkModules(tree, dir);
        return fn(dir);
    } finally {
        const stuck = unlinkModules(links);
        if (stuck.length) {
            process.stderr.write('land.js: left the clean checkout ' + dir + ' — ' + stuck.join(', ') + ' would not come off, and removing the tree through a link would empty what it points at; remove the link by hand, then git worktree remove --force ' + dir + '\n');
        } else {
            run(tree, ['worktree', 'remove', '--force', dir]);
            try { fs.rmSync(parent, { recursive: true, force: true }); } catch (e) { /* residue.js --sweep takes a fankeel-base- leftover */ }
        }
    }
}

// profile-priority §3: the land lock covers the land until the merged main is
// green. scripts/suite.js:533 refuses --tree for a task with its own worktree
// (tests/suite-tree-main.test.js), so the run is logged here as the land-log's
// `test` line, which `clean` reads while away. Red keeps the lock.
function release(root, sessionId, command) {
    const data = registry.readSession(root, sessionId);
    if (!data) return { text: 'land.js: no session ' + sessionId + ' under ' + root, code: 1 };
    const log = landlog.fileFor(root, data);
    const merged = landlog.state(log).merge;
    if (!merged || merged.phase !== 'done') return { text: 'land.js: no merge done in the land-log — nothing to release', code: 1 };
    const wt = worktreeOf(data);
    const repo = projectRepo(root, data);
    const tree = (wt && mainCheckout(path.resolve(root, wt.path))) || mainCheckout(repo) || path.resolve(repo);
    // R17 goal 1: the merged main's own commit, not the shared folder; `tree`
    // stays what the land-log names, since awayProof compares it with the main checkout.
    const decl = require('../lib/suite.js').declared(tree);
    const shared = Boolean(decl && decl.clean === false);
    const where = shared ? ' (shared folder: suite.json clean: false)' : ' (tracked files only)';
    const r = shared ? runTests(tree, command) : inCleanCheckout(tree, (dir) => runTests(tree, command, dir));
    if (r.error) return { text: 'land.js: ' + r.error + ' — land.lock kept', code: 1 };
    landlog.done(log, 'test', { sha: r.sha, tree, ok: r.ok === true, pass: r.pass, fail: r.fail, clean: !shared });
    const sha8 = String(r.sha || '').slice(0, 8);
    if (r.ok !== true) return { text: 'land.js: suite red at ' + sha8 + ' in ' + tree + where + ' — land.lock kept; fix it on main, or task.js stuck', code: 1 };
    landlog.dropLock(root, sessionId);
    return { text: 'land.js: released land.lock — suite green at ' + sha8 + ' in ' + tree + where, code: 0 };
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
// Only what changed is said. land-23: a session `task.js land` never recorded still gets its card, marked
// `land: not recorded` (lib/taskcard.js cardMd), and says so first. Never blocking.
function closingLines(root, sessionId, data) {
    if (!data) return [];
    if (!data.land) return ['record: land not recorded — card written without it'].concat(fileLines(root, sessionId, data));
    return fileLines(root, sessionId, data);
}

function fileLines(root, sessionId, data) {
    try {
        const docs = require('../lib/docs.js');
        const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], () => {})[0] || root;
        return require('./record.js').fileClosing({ root, projectRoot, sessionId, data }).filter((l) => !/ unchanged$/.test(l));
    } catch (e) {
        return ['record: card not refiled — ' + oneLine(e.message)];
    }
}

// docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md §3 改動 2:
// handed over or away, nobody sees a worktree go, so four facts come first —
// (a) the land-log's merge is done with a sha, (b) the main checkout is on the
// land branch and holds the task branch, (c) a green land-log `test` line ran
// on that main checkout at a commit holding the merge (land.js release writes
// it), (d) the worktree has nothing uncommitted. { miss } names the first that
// fails; { proved } is the line that says where to look back.
function awayProof(root, at) {
    const log = landlog.fileFor(root, at.data);
    const merged = landlog.state(log).merge;
    if (!merged || merged.phase !== 'done' || !merged.data.sha) return { miss: 'merge not done' };
    const m = merged.data.sha;
    const base = landTarget(at.main);
    const on = run(at.main, ['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
    if (on !== base || run(at.main, ['merge-base', '--is-ancestor', at.branch, 'HEAD']).status !== 0) {
        return { miss: at.branch + ' is not in ' + base };
    }
    const main = path.resolve(at.main);
    const green = landlog.entries(log).filter((r) => r.step === 'test' && r.phase === 'done' && r.data && r.data.ok === true
        && typeof r.data.sha === 'string' && typeof r.data.tree === 'string' && path.resolve(r.data.tree) === main
        && run(at.main, ['merge-base', '--is-ancestor', m, r.data.sha]).status === 0).pop();
    if (!green) return { miss: 'no green test line on ' + at.main + ' after the merge' };
    const status = run(at.where, ['status', '--porcelain']);
    if (status.status !== 0 || status.stdout.trim()) return { miss: at.wt.path + ' has uncommitted files' };
    const tip = run(at.main, ['rev-parse', at.branch]).stdout.trim();
    const m8 = m.slice(0, 8);
    return { proved: 'proved: ' + at.branch + ' ' + tip.slice(0, 8) + ' is in ' + base + ' at ' + m8
        + ', suite green at ' + green.data.sha.slice(0, 8) + '; look back: git log ' + m8 + '^1..' + m8 + '^2' };
}

function clean(root, sessionId) {
    const at = locate(root, sessionId);
    if (at.done && !at.where) return at.done;
    // Before closingLines and procLines, so a refusal has closed nothing.
    const proof = !at.done && at.wt && awayInForce(at.data) ? awayProof(root, at) : null;
    if (proof && proof.miss) {
        const command = 'node ' + SCRIPTS + '/land.js clean --session ' + sessionId;
        registry.setStopped(root, sessionId, 'delete', command, { queued: true, why: 'not cleaning while away — ' + proof.miss });
        return { text: 'land.js: not cleaning while away — ' + proof.miss, code: 1 };
    }
    // A landed task's records are refiled before its processes close (fankeel-land **Processes.**); an unlanded
    // task's card comes after them, so the process lines still follow the first line.
    const procs = procLines(root, at.data, at.where, sessionId);
    const lines = at.data && at.data.land ? closingLines(root, sessionId, at.data).concat(procs) : procs.concat(closingLines(root, sessionId, at.data));
    if (at.done) return { ...at.done, text: [at.done.text].concat(lines).join('\n') };
    const told = (r) => (lines.length ? { ...r, text: r.text + '\n' + lines.join('\n') } : r);
    const withScratch = (r) => { const l = scratchLine(root, at.data); const t = told(r); return l ? { ...t, text: t.text + '\n' + l } : t; };
    if (!at.wt) return withScratch({ text: 'no worktree — nothing to clean', code: 0 });
    // design 2026-11-24-worktree-gc §1: no force, so git still refuses a dirty tree; a
    // directory git unregistered but could not delete (a junction inside) is rmSync'd by
    // removeWorktree, and one that survives even that is said rather than called removed.
    const gone = removeWorktree(at.main, at.where);
    if (gone.refused) return told({ text: 'land.js: ' + gone.refused, code: 1 });
    const deleted = run(at.main, ['branch', '-d', at.branch]);
    if (deleted.status !== 0) return told({ text: 'land.js: ' + oneLine(deleted.stderr || deleted.stdout), code: 1 });
    const said = gone.left
        ? 'unregistered ' + at.wt.path + ' (its directory is still on disk; residue.js --sweep deletes it once quiet)'
        : 'removed ' + at.wt.path;
    return withScratch({ text: said + ', deleted ' + at.branch + (proof ? '\n' + proof.proved : ''), code: 0 });
}

// docs/99-archive/2026-11-14-land-log-design.md §1: where an interrupted land
// stands and what to run next. Reads only; runs nothing.
const SCRIPTS = __dirname.replace(/\\/g, '/');
const NEXT = {
    merge: (id) => 'node ' + SCRIPTS + '/land.js merge --session ' + id,
    version: (id, d) => 'node ' + SCRIPTS + '/version.js ' + (d && d.to ? d.to : '<x.y.z>') + ' --session ' + id,
    record: (id) => 'node ' + SCRIPTS + '/record.js write --session ' + id,
    card: (id) => 'node ' + SCRIPTS + '/task.js land <merge|pr|keep> --session ' + id,
    test: (id) => 'node ' + SCRIPTS + '/land.js release --session ' + id,
};

function shown(step, d) {
    if (step === 'merge') return d.sha || '';
    if (step === 'version') return d.from && d.to ? d.from + ' -> ' + d.to : '';
    if (step === 'record') return d.anchor || '';
    if (step === 'test') return d.sha ? String(d.sha).slice(0, 8) + (d.ok === true ? ' green' : '') : '';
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
        // A red test line is not done: release is still the next thing to run.
        const phase = !s ? 'pending' : s.phase !== 'done' ? 'begun' : step === 'test' && s.data.ok !== true ? 'red' : 'done';
        const extra = s ? shown(step, s.data || {}) : '';
        lines.push(step + ' ' + phase + (extra ? ' ' + extra : ''));
        if (!next && phase !== 'done') next = NEXT[step](sessionId, s && s.data);
    }
    lines.push('next: ' + (next || 'none'));
    return { text: lines.join('\n'), code: 0 };
}

const USAGE = 'land.js: usage: land.js merge [--branch <b>]|clean|release [--command "<cmd>"]|resume|tag [--name <n>] --session <id> [--root <dir>]';

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true,
        options: { session: { type: 'string' }, root: { type: 'string' }, branch: { type: 'string' }, name: { type: 'string' }, command: { type: 'string' } } });
    const verb = positionals[0];
    // strict: false hands back `true` for a string flag given no value.
    const bad = (k) => values[k] !== undefined && typeof values[k] !== 'string';
    if (!['merge', 'clean', 'release', 'resume', 'tag'].includes(verb) || typeof values.session !== 'string' || bad('branch') || bad('name') || bad('command')) {
        return { text: USAGE, code: 2 };
    }
    const root = typeof values.root === 'string' ? path.resolve(values.root) : (registry.findStateRoot(process.cwd()) || process.cwd());
    if (verb === 'merge') return typeof values.branch === 'string' ? mergeBranch(root, values.session, values.branch) : merge(root, values.session);
    if (verb === 'resume') return resume(root, values.session);
    if (verb === 'tag') return tag(root, values.session, values.name);
    if (verb === 'release') return release(root, values.session, values.command);
    const r = clean(root, values.session);
    if (r.code !== 0) return r;
    // profile-priority §3: a clean that succeeded is past the land; the lock goes too, once more.
    landlog.dropLock(root, values.session);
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

module.exports = { main, reapLines };
