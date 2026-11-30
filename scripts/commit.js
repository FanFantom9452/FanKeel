#!/usr/bin/env node
'use strict';

// Commits one task, or a batch of them, for a stage agent that is refused git writes. The agent
// writes a commit file — the paths it owns one per line, a blank line, then the
// message — and the controller runs this and messages the agent what it printed:
// `<base>..<sha>`, the range that task's reviewer is pinned to.
// Several tasks' blocks, separated by a `---` line, print one `<paths>: <base>..<sha>` each, in order.
// Once every block has committed, the file is renamed to `<name>.done.md`.
// A block whose first line is `worktree <path>` is committed in that worktree
// and cherry-picked here; a conflict prints `conflict <paths>` and exits 1.
// A first line `into <path>` above every block commits the whole file in that
// worktree of this repository instead of the one it was started in.
// `git commit -o`
// takes only the listed paths, so whatever else is staged or dirty stays as it
// was. It runs `git` from the top of the repository the current directory is
// in, so the paths are relative to that, and leaves a path outside it, or one
// that is not a path, for git to refuse.
// `--req R1,R3` (before or after the file) adds `Fankeel-Req: R1,R3` to every block's
// message, right after `Fankeel-Task`; an id that is not R<n> refuses the run, exit 1.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const sensitive = require('../lib/sensitive.js');
const profile = require('../lib/profile.js');
const { repoRoot } = require('../lib/tracked.js');
const registry = require('../lib/registry.js');
const { envSession } = require('../lib/live.js');
const { awayInForce } = require('../lib/guard.js');
const { removeWorktree } = require('../lib/worktree.js');

function parseBlock(text) {
    const at = text.search(/\r?\n[ \t]*\r?\n/);
    if (at < 0) return { error: 'no blank line between the paths and the message' };
    let paths = text.slice(0, at).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const message = text.slice(at).trim();
    if (!message) return { error: 'no message' };
    // A first line `worktree <path>`: the implementer built in a worktree of
    // this repository, and that is where these paths are committed.
    const head = /^worktree\s+(\S.*)$/.exec(paths[0] || '');
    if (!head) return { paths, message };
    paths = paths.slice(1);
    if (!paths.length) return { error: 'no paths after the worktree line' };
    return { paths, message, worktree: head[1].trim() };
}

// Blocks are separated by a line that is `---` and nothing else, so a brain
// that dispatched several tasks together commits them in one round trip. A
// block that does not parse refuses the whole file before anything commits.
function parse(text) {
    const chunks = text.split(/^[ \t]*---[ \t]*\r?$/m).map((c) => c.trimStart()).filter((c) => c.trim());
    if (!chunks.length) return { error: 'no blank line between the paths and the message' };
    const blocks = [];
    for (let i = 0; i < chunks.length; i++) {
        const b = parseBlock(chunks[i]);
        if (b.error) return { error: (chunks.length > 1 ? 'block ' + (i + 1) + ': ' : '') + b.error };
        blocks.push(b);
    }
    return { blocks };
}

// `git diff --cached -M --name-status` lines, folded onto `paths`: a rename's
// old side rides along with its new side, once, so `git commit -o` sees the
// whole rename rather than half of it — `git add` on the new path alone
// leaves the old path's deletion staged on its own, and `commit -o <new
// path>` only ever touches the paths it is given.
function foldRenames(paths, statusLines) {
    const out = paths.slice();
    for (const line of statusLines) {
        const m = /^R\d*\t([^\t]+)\t([^\t]+)$/.exec(line);
        if (m && paths.includes(m[2]) && !out.includes(m[1])) out.push(m[1]);
    }
    return out;
}

// `git diff --cached -M --name-status` lines again: the paths left out of
// `git add` (a rename's old side and a staged deletion: not in the index), so where the working tree lacks them too `add` matches nothing and
// fails the whole block; `commit -o` still takes them, and has to.
function stagedGone(statusLines) {
    const gone = new Set();
    for (const line of statusLines) {
        const m = /^(?:D|R\d*)\t([^\t]+)/.exec(line);
        if (m) gone.add(m[1]);
    }
    return gone;
}

// The directory every worktree of one repository shares, or null.
function commonDir(run, dir) {
    const r = run(dir, ['rev-parse', '--git-common-dir']);
    if (r.status !== 0) return null;
    try {
        return fs.realpathSync.native(path.resolve(dir, r.stdout.trim()));
    } catch (e) {
        return null;
    }
}

// commit-3: the modes staged for `paths` that differ from HEAD — a mode change,
// or a new file staged executable — as path to mode. `git commit -o` rebuilds
// the commit from HEAD and the working tree, and with core.fileMode=false it
// reads no executable bit off the working tree, so these are what it drops.
// `--no-renames`: with rename detection on, a renamed file's mode change prints
// as ` mode change 100644 => 100755` with no path after it, so the mode would
// be dropped; without it the line is `create mode <mode> <path>`, which the
// second pattern reads.
function stagedModes(git, paths) {
    const r = git(['-c', 'core.quotePath=false', 'diff', '--cached', '--summary', '--no-renames', '--'].concat(paths));
    if (r.status !== 0) return r;
    const out = new Map();
    for (const line of r.stdout.split(/\r?\n/)) {
        // Only the two file modes update-index --chmod can set; a typechange or gitlink commits as before.
        const m = /^ mode change 100(?:644|755) => (100(?:644|755)) (.+)$/.exec(line) || /^ create mode (100755) (.+)$/.exec(line);
        if (m) out.set(m[2], m[1]);
    }
    return out;
}

// One block's commit. `-o` takes only the listed paths, so whatever else is
// staged stays staged; but where a staged mode would be dropped (station.sh on
// 2026-10-02 committed nothing) the block is committed from a scratch index
// instead: HEAD, the paths added, the staged modes set again. The real index
// keeps what it had, which for these paths now matches HEAD.
function commitPaths(git, dir, paths, message) {
    const modes = stagedModes(git, paths);
    if (modes.status !== undefined) return modes;
    if (!modes.size) return git(['commit', '-o', '-F', '-', '--'].concat(paths), message + '\n');
    const where = git(['rev-parse', '--git-path', 'fankeel-commit-index']);
    if (where.status !== 0) return where;
    const env = { GIT_INDEX_FILE: path.resolve(dir, where.stdout.trim()) };
    try {
        const steps = [['read-tree', 'HEAD'], ['add', '--'].concat(paths)]
            .concat([...modes].map(([file, mode]) => ['update-index', '--chmod=' + (mode === '100755' ? '+x' : '-x'), '--', file]));
        for (const args of steps) {
            const r = git(args, undefined, env);
            if (r.status !== 0) return r;
        }
        return git(['commit', '-F', '-'], message + '\n', env);
    } finally {
        try { fs.unlinkSync(env.GIT_INDEX_FILE); } catch (e) { /* never written */ }
    }
}

// design 2026-11-16-branch-gap §5: an implementer that detached HEAD leaves symbolic-ref no
// name, and its `worktree-agent-<x>` branch stayed behind every landed block. Agent isolation
// puts that branch in `.claude/worktrees/agent-<x>` — observed, not promised — so the branch
// is deleted only when it exists and `git cherry HEAD` in `top` (the tree the block was just
// picked onto; scripts/residue.js sweep's test) prints no `+` line. Null: nothing to say.
function agentBranch(top, wt, run, oneLine) {
    const m = /^agent-(.+)$/.exec(path.basename(wt));
    if (!m) return null;
    const name = 'worktree-agent-' + m[1];
    if (run(top, ['rev-parse', '--verify', '--quiet', 'refs/heads/' + name]).status !== 0) return null;
    const cherry = run(top, ['cherry', 'HEAD', name]);
    if (cherry.status !== 0 || cherry.stdout.split(/\r?\n/).some((l) => l.startsWith('+'))) {
        return name + ' — holds commits HEAD lacks';
    }
    const gone = run(top, ['branch', '-D', name]);
    if (gone.status !== 0) return name + ' — git branch -D failed: ' + oneLine(gone.stderr);
    return null;
}
// A `worktree <path>` block: commit its paths in that worktree with `commit -o`,
// then cherry-pick the commit onto this repository's HEAD. A conflict is
// aborted, so HEAD and the working tree are as they were, and the worktree is
// kept for the task's re-dispatch. On success the worktree and its branch go (a detached one's branch through agentBranch);
// untracked scratch is cleaned first, so only a tracked edit outside the block —
// or a remove Windows refuses twice — keeps the worktree, and that is said.
// `lockRetry` is main's (r, again, g, dir) → { r, note }: a stale index.lock in the worktree's
// own git dir is decided there with this worktree's runner, so the right file is looked at.
function landWorktree(top, block, run, oneLine, lockRetry = (r) => ({ r, note: '' })) {
    const wt = path.resolve(top, block.worktree);
    let real = null;
    try { real = fs.realpathSync.native(wt); } catch (e) { /* not there */ }
    const mine = commonDir(run, top);
    if (!real || real === fs.realpathSync.native(top) || !mine || commonDir(run, wt) !== mine) {
        return { error: 'not a worktree of this repository: ' + block.worktree };
    }
    const here = (args, input, env) => run(wt, args, input, env);
    const branch = here(['symbolic-ref', '--quiet', '--short', 'HEAD']);
    const renamed = here(['-c', 'core.quotePath=false', 'diff', '--cached', '-M', '--name-status']);
    const staged = renamed.status === 0 ? renamed.stdout.split(/\r?\n/) : [];
    const gone = stagedGone(staged);
    const toAdd = block.paths.filter((p) => !gone.has(p));
    const addOnce = () => (toAdd.length ? here(['add', '--'].concat(toAdd)) : { status: 0 });
    const added = lockRetry(addOnce(), addOnce, here, wt);
    const add = added.r;
    if (add.status !== 0) return { error: 'git add failed: ' + oneLine(add.stderr) + added.note };
    if (here(['diff', '--cached', '--quiet', '--'].concat(block.paths)).status === 0) return { error: 'nothing to commit in ' + block.paths.join(', ') };
    const withOld = foldRenames(block.paths, staged);
    const commitOnce = () => commitPaths(here, wt, withOld, block.message);
    const committed = lockRetry(commitOnce(), commitOnce, here, wt);
    const made = committed.r;
    if (made.status !== 0) return { error: 'git commit failed: ' + oneLine(made.stderr || made.stdout) + committed.note };
    const sha = here(['rev-parse', 'HEAD']).stdout.trim();
    // core.autocrlf off for this one call: cherry-pick writes the paths into
    // the working tree fresh, and a global autocrlf=true would checkout what
    // the worktree committed with the line endings converted, which a
    // repository with no .gitattributes of its own does not ask for.
    const pick = run(top, ['-c', 'core.autocrlf=false', 'cherry-pick', sha]);
    if (pick.status !== 0) {
        const unmerged = run(top, ['diff', '--name-only', '--diff-filter=U']);
        const clashed = unmerged.status === 0 ? unmerged.stdout.split(/\r?\n/).filter(Boolean) : [];
        // No unmerged paths but the pick still failed: the worktree's change is
        // already on HEAD (a resend), and git refuses the now-empty patch
        // rather than reporting a real conflict. That is a conflict for the
        // build skill's resend protocol too, just one with no unmerged file to
        // read paths from, so it is reported on the block's own paths.
        const empty = !clashed.length && /empty/i.test(pick.stderr || pick.stdout || '');
        run(top, ['cherry-pick', '--abort']);
        if (clashed.length) return { conflict: clashed };
        if (empty) return { conflict: block.paths };
        return { error: 'git cherry-pick failed: ' + oneLine(pick.stderr || pick.stdout) };
    }
    // The block has landed, so untracked files left in the worktree are an agent's
    // scratch — but only when no tracked file is edited: that is someone's work, and
    // the worktree is kept whole for it. Ignored files are left; they do not block
    // the remove.
    const tracked = run(wt, ['status', '--porcelain', '--untracked-files=no']);
    if (tracked.status === 0 && !tracked.stdout.trim()) run(wt, ['clean', '-fdq']);
    // design 2026-11-24-worktree-gc §1: no force — git still refuses a tracked edit, and
    // removeWorktree deletes a directory git unregistered but left (a junction, a locked file).
    const taken = removeWorktree(top, wt);
    if (taken.refused) return { kept: block.worktree + ' — ' + taken.refused };
    const named = branch.status === 0 ? branch.stdout.trim() : '';
    if (named) run(top, ['branch', '-D', named]);
    const branchKept = named ? null : agentBranch(top, wt, run, oneLine);
    const res = branchKept ? { branchKept } : {};
    if (taken.left) return Object.assign(res, { kept: block.worktree + ' — unregistered, but its directory is still on disk' });
    return res;
}

// commit-2's check, shared with scripts/land.js: null when `commit.format` is
// unset or `subject` matches it, else the sentence that refuses it.
// lib/profile.js stores only a pattern that compiles.
function formatMiss(values, subject) {
    const format = values && values['commit.format'];
    if (!format || new RegExp(format).test(subject)) return null;
    return 'the subject "' + subject + '" does not match commit.format ' + format;
}

// commit-5: a 0-byte .git/index.lock left behind (no git running, nothing to finish) stops every
// add and commit, and the controller's guard will not let it delete the file. A lock that is empty
// and older than STALE_LOCK_MS is stale. While a handover is in force (lib/guard.js awayInForce)
// and no git process is running (gitRunning), unlockStale removes it and says so in one line;
// otherwise the PowerShell line that removes it is said, and the user runs it. Both conditions,
// because a live git on another worktree or an editor's git integration can hold a young lock and
// Windows cannot tell cheaply — commit 4e9d85d80 answered "never"; the process list is the half
// it lacked (docs/99-archive/2026-11-16-away-stuck-design.md §4).
const STALE_LOCK_MS = 5 * 60 * 1000;

// The stale lock git would take in `dir`, as { lock, minutes, mtimeMs }, or null.
function staleLockAt(git, dir, now) {
    const where = git(['rev-parse', '--git-path', 'index.lock']);
    if (where.status !== 0) return null;
    const lock = path.resolve(dir, where.stdout.trim());
    let stat;
    try { stat = fs.statSync(lock); } catch (e) { return null; }
    if (stat.size !== 0 || now - stat.mtimeMs < STALE_LOCK_MS) return null;
    return { lock, minutes: Math.floor((now - stat.mtimeMs) / 60000), mtimeMs: stat.mtimeMs };
}

function lockHintText(found) {
    return 'commit.js: ' + found.lock + ' is 0 bytes and ' + found.minutes + ' min old; if no git is running, remove it yourself (PowerShell): Remove-Item -Force \'' + found.lock.replace(/'/g, "''") + '\' — commit.js removes it itself only during a handover with no git running';
}

// The hint alone, for a failure whose text names index.lock. It never deletes.
function staleLockHint(git, dir, text, now = Date.now()) {
    if (!/index\.lock/.test(text || '')) return null;
    const found = staleLockAt(git, dir, now);
    return found ? lockHintText(found) : null;
}

// True when a git process is running now, or when that cannot be told: the process list is the
// only evidence that a stale lock is nobody's live one. `spawn` has spawnSync's shape; tests pass
// their own and never run the real tasklist or pgrep.
function gitRunning(spawn = spawnSync, platform = process.platform) {
    let r;
    try {
        r = platform === 'win32'
            ? spawn('tasklist', ['/FI', 'IMAGENAME eq git.exe', '/NH'], { windowsHide: true, encoding: 'utf8' })
            : spawn('pgrep', ['-x', 'git'], { windowsHide: true, encoding: 'utf8' });
    } catch (e) {
        return true;
    }
    if (!r || r.error) return true;
    // tasklist exits 0 with or without a match and words the no-match line in the system's
    // language and code page; only the image name is ASCII, so only that is read.
    if (platform === 'win32') return r.status !== 0 || /\bgit\.exe\b/i.test(String(r.stdout || ''));
    // pgrep: 0 matched, 1 matched nothing, anything else could not look.
    return r.status !== 1;
}

// One stale-lock decision for `dir`: { removed: false, text: null } with no stale lock;
// { removed: true, text: <the removed line> } when `away` holds and `running()` says no git runs;
// otherwise { removed: false, text: <the hint> }.
function unlockStale(git, dir, { away = false, running = gitRunning, now = Date.now() } = {}) {
    const found = staleLockAt(git, dir, now);
    if (!found) return { removed: false, text: null };
    const hint = { removed: false, text: lockHintText(found) };
    if (!away || running()) return hint;
    // Looked at again just before the unlink: a git that took the lock since has written it or touched it.
    let again;
    try { again = fs.statSync(found.lock); } catch (e) { return { removed: false, text: null }; }
    if (again.size !== 0 || again.mtimeMs !== found.mtimeMs) return hint;
    try { fs.unlinkSync(found.lock); } catch (e) { return hint; }
    return { removed: true, text: 'commit.js: removed stale ' + found.lock + ' (0 bytes, ' + found.minutes + ' min, no git running)' };
}

// The session this run is for: opts.sessionId when a caller (a test) passes one, else the
// environment's own (lib/live.js envSession). commit.js takes no --session flag.
function sessionOf(opts) {
    return opts && opts.sessionId !== undefined ? opts.sessionId : envSession(profile.configDirOf(), process.env);
}

// design §4: only a handover may remove a stale lock; a user who is here gets the hint.
function awayFor(home, sessionId) {
    const entry = sessionId ? registry.readSession(home, sessionId) : null;
    return Boolean(entry && entry.active === true && awayInForce(entry));
}

// --unlock: the same decision a failed add or commit gets, for a git command commit.js did not
// run (a cherry-pick, a rebase). Exit 0 inside a repository whatever it found, 1 outside one.
function unlockMain(cwd, opts) {
    const home = repoRoot(cwd);
    if (!home) return { text: 'commit.js: not inside a git repository — run --unlock from the repository whose index.lock is stuck', code: 1 };
    const git = (args) => spawnSync('git', args, { windowsHide: true, cwd: home, encoding: 'utf8' });
    const u = unlockStale(git, home, { away: awayFor(home, sessionOf(opts)), running: opts.gitRunning, now: opts.now });
    return { text: u.text || 'commit.js: no stale index.lock' };
}

// commit-6: `Fankeel-Task` is the key `.fankeel/build/task-*/` and a bundle are filed under, which
// survives an adopt (a new session id); the session that made the commit gets its own line.
function taskTrailers(data, sessionId, reqs = []) {
    const stamp = String((data && data.started) || '').replace(/[-:]/g, '').slice(0, 15);
    const lines = /^\d{8}T\d{6}$/.test(stamp) ? ['Fankeel-Task: task-' + stamp] : [];
    if (reqs.length) lines.push('Fankeel-Req: ' + reqs.join(','));
    return lines.concat('Fankeel-Session: ' + sessionId).join('\n');
}

// A message that already ends in a trailer block is extended rather than given a second one,
// and a trailer whose key the message already carries (a commit file run again) is not added again.
function withTrailers(message, trailers) {
    const fresh = trailers.split('\n').filter((l) => !new RegExp('^' + l.split(':')[0] + ':', 'm').test(message)).join('\n');
    if (!fresh) return message;
    const last = message.split(/\r?\n\r?\n/).pop();
    const inBlock = message.includes('\n\n') && last.split(/\r?\n/).every((l) => /^[A-Za-z0-9-]+: \S/.test(l));
    return message + (inBlock ? '\n' : '\n\n') + fresh;
}

// pm-station §1: `--req R1,R3` names the plan task's requirement ids, which ride on every block's
// commit as `Fankeel-Req: R1,R3` (lib/thread.js reads them back). Checked before the
// commit file is read, so a bad id commits nothing. { rest, reqs } once parsed; { bad } for an id
// that is not R<n>; { usage: true } for a flag with no value.
function reqArg(argv) {
    const at = argv.indexOf('--req');
    if (at < 0) return { rest: argv, reqs: [] };
    const value = argv[at + 1];
    if (value === undefined || value.startsWith('--')) return { usage: true };
    const reqs = value.split(',').map((s) => s.trim()).filter(Boolean);
    if (!reqs.length) return { bad: value };
    const bad = reqs.find((r) => !/^R\d+$/.test(r));
    if (bad !== undefined) return { bad };
    return { rest: argv.slice(0, at).concat(argv.slice(at + 2)), reqs: [...new Set(reqs)] };
}

function main(argv, cwd, opts = {}) {
    if (argv.length === 1 && argv[0] === '--unlock') return unlockMain(cwd, opts);
    const usage = { text: 'commit.js: usage: commit.js <commit file> [--req R1,R3] | commit.js --unlock', code: 2 };
    const req = reqArg(argv);
    if (req.usage) return usage;
    if (req.bad !== undefined) return { text: 'commit: --req ' + req.bad + ' is not R<n>', code: 1 };
    argv = req.rest;
    if (argv.length !== 1) return usage;
    let raw;
    try {
        raw = fs.readFileSync(argv[0], 'utf8');
    } catch (e) {
        return { text: 'commit.js: cannot read ' + argv[0], code: 1 };
    }
    // A first line `into <path>` belongs to the whole file, not to one block.
    const body = raw.trimStart();
    const into = /^into[ \t]+(\S[^\r\n]*?)[ \t]*(?:\r?\n|$)/.exec(body);
    const after = into ? body.slice(into[0].length) : body;
    // A blank line straight after `into` leaves no paths: the first message paragraph would be read as them.
    if (into && /^\r?\n/.test(after)) return { text: 'commit.js: no paths after the into line', code: 1 };
    const parsed = parse(into ? after.trimStart() : body);
    if (parsed.error) return { text: 'commit.js: ' + parsed.error, code: 1 };

    const run = (dir, args, input, env) => spawnSync('git', args, { windowsHide: true, cwd: dir, encoding: 'utf8', input, env: env ? Object.assign({}, process.env, env) : process.env });
    const home = repoRoot(cwd);
    if (!home) return { text: 'commit.js: not inside a git repository — run it from the repository that owns the listed paths, with paths relative to its root', code: 1 };
    // Where the profile and .fankeel/sensitive.txt are read: the checkout this
    // was started in, which is the main one when the controller runs it.
    // `into <path>`: every block lands in that worktree of this repository
    // rather than here. The controller runs this from the main checkout with
    // no cd (lib/stages.js COMMIT_RULE), so without the line a task with its
    // own worktree had its cherry-pick land on main.
    // docs/99-archive/2026-10-02-worktree-habit-design.md §1.
    let topDir = home;
    if (into) {
        const want = path.resolve(home, into[1]);
        const there = fs.existsSync(want) ? repoRoot(want) : null;
        const mine = commonDir(run, home);
        if (!there || !mine || commonDir(run, want) !== mine) {
            return { text: 'commit.js: into names no worktree of this repository: ' + into[1], code: 1 };
        }
        topDir = there;
    }
    const git = (args, input, env) => run(topDir, args, input, env);
    if (git(['rev-parse', 'HEAD']).status !== 0) return { text: 'commit.js: the repository has no commit yet', code: 1 };
    // docs/90-agent/plans/2026-09-30-init-design.md §2c: the same scan the
    // shell hook runs, over the paths this file names, before they are staged.
    let values = {};
    // commit-3: a profile layer that does not parse is skipped, as every other
    // reader of the profile skips it, but said on its own line after the
    // ranges, so a malformed profile.json cannot switch commit.format and
    // sensitive.mode off without a trace. A warning, not a refusal: the paths
    // are the agent's work, and the profile is the user's to fix.
    let notice = [];
    try {
        const read = profile.read(home, profile.configDirOf());
        values = read.values;
        notice = read.unreadable.map((file) => 'profile: ' + file + ' does not parse — its values were skipped');
    } catch (e) { /* the builtins */ }
    const mode = values['sensitive.mode'] || 'warn';
    // commit-2: a project that sets `commit.format` has every block's subject
    // checked before any block is staged, so one bad block in a batch commits
    // nothing; unset, nothing is checked. lib/profile.js stores only a
    // pattern that compiles.
    for (let i = 0; i < parsed.blocks.length; i++) {
        const miss = formatMiss(values, parsed.blocks[i].message.split(/\r?\n/)[0]);
        if (miss) {
            return {
                text: ['commit.js: ' + (parsed.blocks.length > 1 ? 'block ' + (i + 1) + ': ' : '') + miss].concat(notice).join('\n'),
                code: 1,
            };
        }
    }
    // What the controller relays is one bounded line, whatever git printed.
    const oneLine = (text) => text.trim().replace(/\s+/g, ' ').slice(0, 300);
    // On the parsed blocks, so a `worktree <path>` block's cherry-pick carries them too.
    const sessionId = sessionOf(opts);
    const entry = sessionId ? registry.readSession(home, sessionId) : null;
    // No active entry: no task or session line, but the ids the caller named still ride.
    const active = Boolean(entry && entry.active === true);
    if (active || req.reqs.length) {
        const trailers = active ? taskTrailers(entry, sessionId, req.reqs) : 'Fankeel-Req: ' + req.reqs.join(',');
        for (const b of parsed.blocks) b.message = withTrailers(b.message, trailers);
    }
    const away = awayFor(home, sessionId);

    // Each block's base is HEAD before that block, so the ranges chain: the
    // second task's reviewer is pinned to the first task's commit, not to where
    // the batch started. A failure stops the run and keeps what already landed.
    const out = [];
    const many = parsed.blocks.length > 1;
    for (let i = 0; i < parsed.blocks.length; i++) {
        const { paths, message } = parsed.blocks[i];
        // One stale-lock removal per block (design §4). Once it happened it is said whatever
        // follows: after the range when the block lands, after the failure line when it does not.
        let removedLine = null;
        const fail = (why) => ({ text: out.concat('commit.js: ' + (many ? 'block ' + (i + 1) + ': ' : '') + why, removedLine || [], notice).join('\n'), code: 1 });
        // A failure naming index.lock: unlockStale decides, in `dir` with runner `g` (a worktree
        // block passes its own). Removed, the same step runs once more; kept, its hint ends the
        // failure line as before. A second lock in the same block only gets the hint.
        const lockRetry = (r, again, g = git, dir = topDir) => {
            const said = (r.stderr || '') + (r.stdout || '');
            if (r.status === 0 || !/index\.lock/.test(said)) return { r, note: '' };
            if (removedLine) {
                const hint = staleLockHint(g, dir, said, opts.now);
                return { r, note: hint ? '\n' + hint : '' };
            }
            const u = unlockStale(g, dir, { away, running: opts.gitRunning, now: opts.now });
            if (!u.removed) return { r, note: u.text ? '\n' + u.text : '' };
            removedLine = u.text;
            return { r: again(), note: '' };
        };
        const base = git(['rev-parse', 'HEAD']).stdout.trim();
        if (parsed.blocks[i].worktree) {
            const label = many ? paths.join(', ') + ': ' : '';
            // The paths sit in the worktree; the word list stays in the main checkout.
            const seen = sensitive.scan(path.resolve(topDir, parsed.blocks[i].worktree), paths, home);
            if (seen.length && mode === 'block') {
                return fail('sensitive: ' + sensitive.listed(seen) + ' — words from .fankeel/sensitive.txt, and sensitive.mode is block');
            }
            const r = landWorktree(topDir, parsed.blocks[i], run, oneLine, lockRetry);
            if (r.error) return fail(r.error);
            if (r.conflict) return { text: out.concat(label + 'conflict ' + r.conflict.join(' '), removedLine || [], notice).join('\n'), code: 1 };
            out.push(label + base + '..' + git(['rev-parse', 'HEAD']).stdout.trim());
            if (removedLine) out.push(removedLine);
            if (seen.length) out.push('sensitive: ' + sensitive.listed(seen));
            if (r.kept) out.push('kept ' + r.kept);
            if (r.branchKept) out.push('kept ' + r.branchKept);
            continue;
        }
        // Read before `add`: `add` restages `paths` at their current working-tree content, which
        // can outweigh a `git mv`'s untouched blob and cost the rename its similarity match.
        const hits = sensitive.scan(topDir, paths, home);
        if (hits.length && mode === 'block') {
            return fail('sensitive: ' + sensitive.listed(hits) + ' — words from .fankeel/sensitive.txt, and sensitive.mode is block');
        }
        const renamed = git(['-c', 'core.quotePath=false', 'diff', '--cached', '-M', '--name-status']);
        const staged = renamed.status === 0 ? renamed.stdout.split(/\r?\n/) : [];
        const gone = stagedGone(staged);
        // A path recreated on disk needs no add either: commitPaths takes it from the working tree.
        const toAdd = paths.filter((p) => !gone.has(p));
        const addOnce = () => (toAdd.length ? git(['add', '--'].concat(toAdd)) : { status: 0 });
        const added = lockRetry(addOnce(), addOnce);
        const add = added.r;
        if (add.status !== 0) return fail('git add failed: ' + oneLine(add.stderr) + added.note);
        const withOld = foldRenames(paths, staged);
        // Said here rather than left to `git commit`, whose text for this case depends on the rest of the tree.
        if (git(['diff', '--cached', '--quiet', '--'].concat(paths)).status === 0) return fail('nothing to commit in ' + paths.join(', '));
        const commitOnce = () => commitPaths(git, topDir, withOld, message);
        const committed = lockRetry(commitOnce(), commitOnce);
        const made = committed.r;
        if (made.status !== 0) return fail('git commit failed: ' + oneLine(made.stderr || made.stdout) + committed.note);
        out.push((many ? paths.join(', ') + ': ' : '') + base + '..' + git(['rev-parse', 'HEAD']).stdout.trim());
        if (removedLine) out.push(removedLine);
        if (hits.length) out.push('sensitive: ' + sensitive.listed(hits));
    }
    // Every block landed, so the file is renamed out of the way: a
    // `-commit.md` still on disk always means a commit nobody has made, which
    // is how scripts/await.js reads it. A failure returned above and left the
    // file for the agent to fix. The rename replaces the last batch's
    // `.done.md`; if it fails, the commits stand and only the marker stays.
    try {
        fs.renameSync(argv[0], argv[0].replace(/(\.md)?$/, '.done.md'));
    } catch (e) { /* the commits are made; the next await reports the file again */ }
    return { text: out.concat(notice).join('\n') };
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    // commit-9: the exit is said here and nowhere else: 0 once every block has
    // landed, whatever a required module or the run left in process.exitCode;
    // 1 for a refusal, 2 for the usage line.
    process.exitCode = code || 0;
}

module.exports = { main, taskTrailers, foldRenames, formatMiss, stagedGone, stagedModes, staleLockHint, gitRunning, unlockStale };
