#!/usr/bin/env node
'use strict';

// What nobody decided about.
//
// docs-check asks whether a reference still resolves. docs-audit asks whether a
// page is still true. Neither looks at the tree those files live in, and a
// directory whose fate nobody chose stays invisible until somebody notices it is
// 73 GB.
//
// There is no heuristic for "unused" and no list of suspicious filenames. Every
// judgement is a fact somebody could check by hand: a path is undecided because
// nobody committed it and nobody ignored it, and an environment is an orphan
// because the file that rebuilds it is not there or the interpreter it points at
// is not there.
//
// Most of it comes from git, but not all — and the part that does not is the
// part that matters most, because a directory nobody put under version control
// is exactly where this rots. Outside a repository the git sections are absent
// and the rest still answers.
//
// It reports. It never deletes, never moves and never writes a .gitignore — the
// audit gate offers the cleanup and the user chooses, exactly as it does for a
// document.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs: parseArgv } = require('node:util');

const { isRepo, repoRoot } = require('../lib/tracked.js');
const { human, plural, section } = require('../lib/report.js');
const { resolveRoot, findStateRoot, readActive } = require('../lib/registry.js');
const { rootCounts } = require('../lib/scratch.js');

// Best effort, like every other shell-out in this plugin. A git that is missing,
// too old for a flag, or refusing for a reason of its own gives back null, and
// the section it feeds is simply absent from the report.
function git(root, args) {
    try {
        return execFileSync('git', args, { windowsHide: true,
            cwd: root,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            maxBuffer: 32 * 1024 * 1024,
        }).split(/\r?\n/).filter(Boolean);
    } catch (e) {
        return null;
    }
}

// A `release/` directory of 73 GB is the case this exists for, and walking it
// fully to add up bytes would cost more than the answer is worth. The report says
// "at least" where it stopped early, rather than presenting a partial total as a
// whole one.
const MAX_SIZE_ENTRIES = 20000;

// `cap` is here so the stopped-early path can be tested without building a
// directory of twenty thousand files. Callers pass nothing.
function sizeOf(dir, cap) {
    const limit = cap === undefined ? MAX_SIZE_ENTRIES : cap;
    let bytes = 0;
    let seen = 0;
    const stack = [dir];
    while (stack.length && seen < limit) {
        // Held in a binding rather than read back off the entry. It was written
        // before package.json's engine floor (Node 22.13) guaranteed
        // `Dirent.parentPath` (Node 20.12), and the binding still needs nothing
        // of the entry but its name — the wrong parent silently sizes the
        // wrong directory.
        const here = stack.pop();
        let entries;
        try {
            entries = fs.readdirSync(here, { withFileTypes: true });
        } catch (e) {
            continue;
        }
        for (const entry of entries) {
            seen++;
            const full = path.join(here, entry.name);
            if (entry.isDirectory()) stack.push(full);
            else if (entry.isFile()) {
                try {
                    bytes += fs.statSync(full).size;
                } catch (e) { /* vanished mid-walk */ }
            }
        }
    }
    return { bytes, partial: seen >= limit };
}

// Python writes this into every environment it creates, whatever the directory is
// called. Both walks below stop here: an environment is somebody else's tree, and
// neither what is hollow inside one nor what is nested under one is a decision
// anybody here made.
const ENV_MARKER = 'pyvenv.cfg';

function envConfig(dir) {
    try {
        return fs.readFileSync(path.join(dir, ENV_MARKER), 'utf8');
    } catch (e) {
        return null;
    }
}

// Directories holding no files at any depth. Git cannot represent one, so it is
// the one kind of residue no other scanner here can see — and that same fact is
// why it is context rather than a defect: nobody chose it, because there was
// never anything to choose.
function emptyDirs(root) {
    const found = [];
    const walk = (rel) => {
        let entries;
        try {
            entries = fs.readdirSync(rel ? path.join(root, rel) : root, { withFileTypes: true });
        } catch (e) {
            return false;
        }
        let hasFile = false;
        for (const entry of entries) {
            if (entry.name === '.git') continue;
            const sub = rel ? rel + '/' + entry.name : entry.name;
            if (entry.isDirectory()) {
                // `.venv/Include` is Python's own empty directory, and reporting it
                // asks somebody to decide something Python decided. Counting the
                // environment as full also keeps its parent off the list.
                if (envConfig(path.join(root, sub)) !== null) hasFile = true;
                else if (walk(sub)) hasFile = true;
            } else {
                hasFile = true;
            }
        }
        if (!hasFile && rel) found.push(rel);
        return hasFile;
    };
    walk('');
    // Only the topmost empty directory earns a line: reporting `hollow` and
    // `hollow/one/two` separately says the same thing three times. The filter runs
    // after the walk rather than inside it, because depth-first pushes children
    // before their parents — a check made on the way past would be asking whether
    // the child sits under a parent nobody has found yet, and would never match.
    return found.filter((rel) => !found.some((other) => rel.startsWith(other + '/'))).sort();
}

// What rebuilds a Python environment, in the directory the environment sits in.
const PY_MANIFESTS = ['pyproject.toml', 'requirements.txt', 'setup.py', 'setup.cfg', 'Pipfile', 'environment.yml'];

// Python's own marker rather than a list of directory names. One real directory
// holds `.venv-docling`, `.venv-dots`, `.venv-inspector`, `.venv-mineru`,
// `.venv-ocr` and `.venv-struct` side by side and another holds `.venv` beside
// `.venv-uv`: a name list finds two of those eight, and `pyvenv.cfg` finds every
// one without being maintained.
//
// Two ways to be an orphan, and both are checked rather than guessed. Nothing
// beside it to rebuild from, so deleting it loses whatever is in there for good;
// or a `home` naming an interpreter that is not on this machine, which is what a
// tree copied from another computer looks like — gigabytes that cannot be
// activated and cannot be rebuilt.
function orphanArtifacts(root) {
    const found = [];
    const walk = (rel) => {
        let entries;
        try {
            entries = fs.readdirSync(rel ? path.join(root, rel) : root, { withFileTypes: true });
        } catch (e) {
            return;
        }
        const beside = new Set(entries.filter((e) => e.isFile()).map((e) => e.name));
        for (const entry of entries) {
            if (!entry.isDirectory() || entry.name === '.git') continue;
            const sub = rel ? rel + '/' + entry.name : entry.name;

            const cfg = envConfig(path.join(root, sub));
            if (cfg === null) {
                walk(sub);
                continue;
            }

            // Found one, so stop. A vendored interpreter carries thousands of
            // directories belonging to whoever built it. A probe that also
            // matched `__pycache__` stopped at 165 directories on one workspace
            // where the marker alone stops at 15, and 151 of the difference sat
            // under a single bundled Python.
            const why = [];
            if (!PY_MANIFESTS.some((m) => beside.has(m))) why.push('no Python manifest beside it');
            const home = ((cfg.match(/^home\s*=\s*(.*)$/m) || [])[1] || '').trim();
            if (home && !fs.existsSync(home)) why.push('interpreter gone: ' + home);
            if (!why.length) continue;

            const size = sizeOf(path.join(root, sub));
            found.push({ path: sub, why: why.join('; '), bytes: size.bytes, partial: size.partial });
        }
    };
    walk('');
    return found.sort((a, b) => a.path.localeCompare(b.path));
}

// The worktrees an active record points at, absolute. `task.js start` cuts a
// task's `fk/<id8>` from the branch it is on, so until the task's first
// commit that branch is merged into HEAD — spent, by the test in `scan`,
// while somebody is working in it.
function worktreesInUse(root) {
    const reg = findStateRoot(root) || root;
    const out = [];
    for (const e of readActive(reg)) {
        const wt = e.data && e.data.worktree;
        if (wt && typeof wt.path === 'string' && wt.path.trim()) out.push(path.resolve(reg, wt.path.trim()));
    }
    return out;
}

// Every branch checked out in any worktree, the main one and this one included.
function checkedOut(root) {
    const out = new Set();
    for (const line of git(root, ['worktree', 'list', '--porcelain']) || []) {
        if (line.startsWith('branch ')) out.add(line.slice('branch '.length).replace(/^refs\/heads\//, ''));
    }
    return out;
}

function worktreesOf(root) {
    const lines = git(root, ['worktree', 'list', '--porcelain']);
    if (!lines) return [];
    const all = [];
    let current = null;
    for (const line of lines) {
        if (line.startsWith('worktree ')) {
            current = { path: line.slice('worktree '.length), branch: null };
            all.push(current);
        } else if (line.startsWith('branch ') && current) {
            current.branch = line.slice('branch '.length).replace(/^refs\/heads\//, '');
        }
    }
    // Two exclusions, and they are different. The first entry is the main
    // working tree wherever the command was run from, and nobody deletes that.
    // The one you are standing in is the second: run from inside a linked
    // worktree, its own branch is merged into HEAD because HEAD *is* that
    // branch, so without this it reports itself as spent every time.
    const here = repoRoot(root);
    const used = worktreesInUse(root);
    return all.slice(1)
        .filter((w) => !here || path.relative(w.path, here) !== '')
        .map((w) => Object.assign(w, { inUse: used.some((p) => path.relative(p, w.path) === '') }));
}

function scan(root) {
    // First, and outside the repository check: this one needs a filesystem and
    // nothing else, and the trees where it finds the most are the ones nobody
    // ever ran `git init` in.
    const orphans = orphanArtifacts(root);
    const empty = emptyDirs(root);

    if (!isRepo(root)) {
        return { repo: false, branch: null, undecided: [], worktrees: [], inUse: [], dirty: [], agentSpent: [], agentUnmerged: [], weight: [], empty, orphans, scratch: rootCounts(root) };
    }

    const branch = ((git(root, ['rev-parse', '--abbrev-ref', 'HEAD']) || [])[0] || 'HEAD').trim();
    const ignored = git(root, ['ls-files', '--others', '--ignored', '--exclude-standard', '--directory']) || [];

    // The two sections are disjoint, and empty wins. `ls-files --others
    // --directory` does list an empty untracked directory — `git status` does not
    // — so without this subtraction the same path is a defect and a piece of
    // context at once. It belongs in the second: git cannot record an empty
    // directory at all, so "commit it" is not one of the three choices the
    // undecided section is asking somebody to make.
    //
    // The second subtraction is the same argument about a different path. A
    // directory no pattern matches, holding nothing but content that is matched,
    // is answered by git twice: untracked to one question and ignored to the
    // other, both true. `.claude/` here is one — the root ignores
    // `.claude/worktrees/` and that is all it holds. `git add` on it stages
    // nothing, so again the undecided section would be asking for a choice that
    // is not on offer. A parent holding even one unignored file is absent from
    // the ignored list, so it survives this and stays a decision.
    const hollow = new Set(empty);
    const collapsed = new Set(ignored);
    const undecided = (git(root, ['ls-files', '--others', '--exclude-standard', '--directory']) || [])
        .filter((rel) => !hollow.has(rel.replace(/\/$/, '')) && !collapsed.has(rel));

    // Merged into what you are standing on, not into a guessed default. Which
    // branch is "the" branch is a question this cannot answer without inventing
    // an answer, and the report names the one it used.
    const merged = new Set((git(root, ['branch', '--merged', 'HEAD', '--format=%(refname:short)']) || [])
        .map((s) => s.trim()).filter(Boolean));

    const listed = worktreesOf(root);
    const candidates = listed.filter((w) => w.branch && merged.has(w.branch) && !w.inUse);
    // Merged and unused still needs a human call when the tree itself carries
    // uncommitted work: deleting it would lose that work, which is exactly the
    // choice `residue.js` never makes on its own. `git status --porcelain`
    // answers untracked and modified alike, so either keeps a candidate here.
    const dirty = candidates.filter((w) => {
        const status = git(w.path, ['status', '--porcelain']);
        return Boolean(status && status.length);
    }).map((w) => ({ path: w.path, branch: w.branch }));
    const dirtySet = new Set(dirty.map((w) => w.path));
    const worktrees = candidates.filter((w) => !dirtySet.has(w.path)).map((w) => ({ path: w.path, branch: w.branch }));
    const inUse = listed.filter((w) => w.inUse).map((w) => ({ path: w.path, branch: w.branch }));

    // docs/99-archive/2026-10-02-worktree-habit-design.md §5: the
    // branches Agent isolation leaves, `worktree-agent-*`, once their worktree
    // is gone. scripts/commit.js lands one by cherry-pick, so it is never an
    // ancestor of HEAD: spent is an ancestor, or every line of
    // `git cherry HEAD <branch>` starting `-`, its patch already in HEAD. One
    // `+` line and it holds work HEAD lacks — a human call, not a cleanup. A
    // `git cherry` that fails lists the branch as unmerged: it cannot be shown spent.
    // `listed` drops the main checkout and the one we stand in, but
    // `git branch -D` refuses a branch checked out in either, so they count.
    const withTree = checkedOut(root);
    const agentSpent = [];
    const agentUnmerged = [];
    for (const name of (git(root, ['branch', '--list', 'worktree-agent-*', '--format=%(refname:short)']) || []).map((s) => s.trim()).filter(Boolean)) {
        if (withTree.has(name)) continue;
        const cherry = merged.has(name) ? [] : git(root, ['cherry', 'HEAD', name]);
        (cherry !== null && cherry.every((l) => l.startsWith('-')) ? agentSpent : agentUnmerged).push(name);
    }

    // Only the topmost ignored path earns a line, for the reason `emptyDirs` gives
    // and one more. That same collapsed parent is listed beside the pattern that
    // matched inside it — `.claude/` and `.claude/worktrees/` are one directory
    // and one set of bytes — so without this the section reports the same weight
    // twice and a reader adding the column up gets a number too big. Filtered
    // before the sizing rather than after, so the tree is walked once.
    //
    // Only a directory can be a parent, hence the `endsWith`: entries here carry
    // their trailing slash where `emptyDirs` has to add one, and a bare prefix
    // test would read `notes.txt.bak` as sitting under `notes.txt`.
    const weight = ignored
        .filter((rel) => !ignored.some((other) => other !== rel && other.endsWith('/') && rel.startsWith(other)))
        .map((rel) => {
            let stat;
            try {
                stat = fs.statSync(path.join(root, rel));
            } catch (e) {
                return null;
            }
            if (!stat.isDirectory()) return { path: rel, bytes: stat.size, partial: false };
            const size = sizeOf(path.join(root, rel));
            return { path: rel, bytes: size.bytes, partial: size.partial };
        })
        .filter(Boolean)
        .sort((a, b) => b.bytes - a.bytes);

    return { repo: true, branch, undecided, worktrees, inUse, dirty, agentSpent, agentUnmerged, weight, empty, orphans, scratch: rootCounts(root) };
}


// Only the first four lists fail the run (undecided, worktrees, agentSpent, orphans). A command that always exits non-zero
// has an exit code that means nothing, and the weight of a build directory is a
// fact about the project rather than a fault in it.
function defects(result) {
    return result.undecided.length + result.worktrees.length + result.agentSpent.length + result.orphans.length;
}

function report(result) {
    const lines = [];

    if (result.repo) {
        lines.push('fankeel residue — on ' + result.branch);
        lines.push(...section(plural(result.undecided.length, 'path', 'paths')
            + ' nobody has decided about — not committed, not ignored:', result.undecided));
        lines.push(...section(plural(result.worktrees.length, 'worktree is', 'worktrees are')
            + ' already merged into ' + result.branch + ':',
            result.worktrees.map((w) => w.path + '  (' + w.branch + ')')));
        lines.push(...section(plural(result.dirty.length, 'worktree is', 'worktrees are')
            + ' merged into ' + result.branch + ' but not clean — a human call, not a default cleanup:',
            result.dirty.map((w) => w.path + '  (' + w.branch + ')')));
        lines.push(...section(plural(result.inUse.length, 'worktree is', 'worktrees are')
            + ' in use by a live task, merged or not:',
            result.inUse.map((w) => w.path + '  (' + w.branch + ')')));
        lines.push(...section(plural(result.agentSpent.length, 'spent agent branch has', 'spent agent branches have')
            + ' no worktree and nothing ' + result.branch + ' lacks — `git branch -D` clears each:', result.agentSpent));
        lines.push(...section(plural(result.agentUnmerged.length, 'agent branch is', 'agent branches are')
            + ' holding commits HEAD lacks — a human call, not a default cleanup:', result.agentUnmerged));
    } else {
        lines.push('fankeel residue — not a git repository.',
            'What is committed and what is ignored are what seven of the nine sections',
            'compare against, so those are absent. The rest needs only the filesystem.');
    }

    lines.push(...section(plural(result.orphans.length, 'environment', 'environments')
        + ' nothing here can rebuild or run:',
        result.orphans.map((o) => o.path + '  ' + human(o.bytes) + (o.partial ? ' (at least)' : '')
            + '\n      ' + o.why)));

    if (result.repo) {
        lines.push(...section(plural(result.weight.length, 'ignored path carries', 'ignored paths carry')
            + ' weight:',
            result.weight.map((w) => w.path + '  ' + human(w.bytes) + (w.partial ? '  (at least)' : ''))));
    }
    // Judgement 2026-11-10-agent-write-path-rules, step C: ignored, so the
    // undecided list never sees them; context, not a defect. tmp-clean.js lists
    // what of it may go, and --apply removes that.
    const held = (result.scratch || []).filter((r) => r.count > 0);
    lines.push(...section(plural(held.length, 'scratch root holds', 'scratch roots hold')
        + ' entries — node <plugin>/scripts/tmp-clean.js lists what may go:',
        held.map((r) => r.root + '  ' + r.count)));
    lines.push(...section(plural(result.empty.length, 'directory holds', 'directories hold')
        + ' no files at any depth:', result.empty));

    if (!defects(result)) {
        lines.push('', result.repo
            ? 'Nothing undecided and no spent worktrees, and every environment can be rebuilt.'
            : 'Every environment here can be rebuilt and run.');
    }
    lines.push('', 'Undecided paths, merged worktrees, spent agent branches and orphaned environments are defects:');
    lines.push('somebody has to commit, ignore, rebuild or delete each one. Weight and empty');
    lines.push('directories are context. Nothing here is deleted by this command — the audit');
    lines.push('gate offers the cleanup.');
    return lines.join('\n');
}

// Every worktree-agent-* branch whose commits HEAD already has, with its
// worktree when one is checked out and clean, is removed; anything holding
// uncommitted files or a commit HEAD lacks is kept and said, never forced
// (TODO agent 分支與 worktree 殘留). An agent-* directory under
// .claude/worktrees/ that no worktree entry names is deleted under the same
// quiet rule. A worktree in use by a live session, or whose directory or any
// file under it, outside .git and node_modules, was modified within the last
// two hours, may be an agent still running and is kept.
const SWEEP_QUIET_MS = 2 * 3600000;

// The first path under `dir` modified after `after`, `.git` and node_modules
// skipped, or null. Only ENOENT (gone mid-walk) is skipped: a path that cannot
// be read (EACCES, EPERM, a long path) cannot be shown quiet, so it is returned
// and the worktree kept. A directory's own mtime moves only when an entry directly
// in it is added or removed, so an agent editing a file three levels down left
// the root two hours old and the worktree sweepable (test-13).
function touchedSince(dir, after) {
    const stack = [dir];
    while (stack.length) {
        const at = stack.pop();
        let entries;
        try { entries = fs.readdirSync(at, { withFileTypes: true }); } catch (e) {
            if (e.code === 'ENOENT') continue;
            return at;
        }
        for (const e of entries) {
            if (e.name === '.git' || e.name === 'node_modules') continue;
            const full = path.join(at, e.name);
            let st;
            try { st = fs.lstatSync(full); } catch (err) {
                if (err.code === 'ENOENT') continue;
                return full;
            }
            if (st.mtimeMs > after) return full;
            if (e.isDirectory()) stack.push(full);
        }
    }
    return null;
}

function sweepable(w, now) {
    if (w.inUse) return 'in use by a live session';
    try {
        if (now - fs.statSync(w.path).mtimeMs < SWEEP_QUIET_MS) return 'worktree directory modified in the last two hours';
    } catch (e) {
        return 'cannot stat ' + w.path;
    }
    const recent = touchedSince(w.path, now - SWEEP_QUIET_MS);
    if (recent) return 'a file in the worktree modified in the last two hours: ' + path.relative(w.path, recent).replace(/\\/g, '/');
    const status = git(w.path, ['status', '--porcelain']);
    if (status === null || status.length) return 'uncommitted files in ' + w.path;
    return null;
}

function sweep(root, { now = Date.now() } = {}) {
    const removed = [];
    const kept = [];
    const listed = worktreesOf(root);
    const trees = new Map(listed.filter((w) => w.branch).map((w) => [w.branch, w]));
    const names = git(root, ['branch', '--list', 'worktree-agent-*', '--format=%(refname:short)']);
    if (names === null) kept.push({ name: root, why: 'git branch --list failed' });
    for (const name of (names || []).map((s) => s.trim()).filter(Boolean)) {
        const cherry = git(root, ['cherry', 'HEAD', name]);
        if (cherry === null || cherry.some((l) => l.startsWith('+'))) { kept.push({ name, why: 'holds commits HEAD lacks' }); continue; }
        const w = trees.get(name);
        if (w) {
            const why = sweepable(w, now);
            if (why) { kept.push({ name, why }); continue; }
            if (git(root, ['worktree', 'remove', w.path]) === null) { kept.push({ name, why: 'git worktree remove failed for ' + w.path }); continue; }
        }
        if (git(root, ['branch', '-D', name]) === null) { kept.push({ name, why: 'git branch -D failed' }); continue; }
        removed.push(name);
    }
    for (const w of listed.filter((t) => !t.branch && path.basename(t.path).startsWith('agent-'))) {
        const head = git(w.path, ['rev-parse', 'HEAD']);
        const cherry = head && head[0] ? git(root, ['cherry', 'HEAD', head[0]]) : null;
        if (cherry === null || cherry.some((l) => l.startsWith('+'))) { kept.push({ name: path.normalize(w.path), why: 'holds commits HEAD lacks' }); continue; }
        const why = sweepable(w, now);
        if (why) { kept.push({ name: path.normalize(w.path), why }); continue; }
        if (git(root, ['worktree', 'remove', w.path]) === null) { kept.push({ name: path.normalize(w.path), why: 'git worktree remove failed' }); continue; }
        removed.push(path.normalize(w.path));
    }
    // A directory under .claude/worktrees/ named agent-* that no `git worktree list`
    // entry points at: Windows unregistered it and a locked file kept the directory
    // (TODO worktree remove 失敗堆積). Only agent-* — a desktop session's worktree is
    // .claude/worktrees/<name> — and only once quiet for two hours, like the rest.
    const orphans = [];
    const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
    // Unfiltered: `listed` drops the main and the current worktree, and is empty when
    // the call fails, which would make every registered directory an orphan.
    const raw = git(root, ['worktree', 'list', '--porcelain']);
    const registered = new Set((raw || []).filter((l) => l.startsWith('worktree ')).map((l) => norm(l.slice('worktree '.length))));
    const base = path.join(root, '.claude', 'worktrees');
    let names2 = [];
    if (raw === null) kept.push({ name: root, why: 'git worktree list failed' });
    else try { names2 = fs.readdirSync(base, { withFileTypes: true }); } catch (e) { /* no worktrees directory */ }
    for (const d of names2) {
        if (!d.isDirectory() || !d.name.startsWith('agent-')) continue;
        const where = path.normalize(path.join(base, d.name));
        if (registered.has(norm(where))) continue;
        let quiet = null;
        try { quiet = now - fs.statSync(where).mtimeMs >= SWEEP_QUIET_MS ? touchedSince(where, now - SWEEP_QUIET_MS) : where; } catch (e) { quiet = where; }
        if (quiet) { kept.push({ name: where, why: 'orphaned agent directory modified in the last two hours' }); continue; }
        try { fs.rmSync(where, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* checked below */ }
        if (fs.existsSync(where)) { kept.push({ name: where, why: 'orphaned agent directory could not be deleted' }); continue; }
        orphans.push(where);
    }
    return { removed, kept, orphans };
}

function sweepLines(result) {
    const lines = [];
    if (result.removed.length) lines.push('swept ' + result.removed.length + ' spent agent branch(es): ' + result.removed.join(', '));
    if (result.orphans && result.orphans.length) lines.push('deleted ' + result.orphans.length + ' orphaned agent directory(ies): ' + result.orphans.join(', '));
    for (const k of result.kept) lines.push('kept ' + k.name + ' — ' + k.why);
    return lines;
}

// A declared flag given no value comes back `true` rather than a string, so the
// default is restored by type; `strict: false` keeps an unknown flag silent.
function parseArgs(argv) {
    const { values } = parseArgv({ args: argv, strict: false, allowPositionals: true, options: { root: { type: 'string' }, sweep: { type: 'boolean' } } });
    return { root: resolveRoot(typeof values.root === 'string' ? values.root : undefined), sweep: values.sweep === true };
}

function main(argv) {
    const { root } = parseArgs(argv);
    return report(scan(root));
}

if (require.main === module) {
    const args = parseArgs(process.argv.slice(2));
    if (args.sweep) {
        process.stdout.write((sweepLines(sweep(args.root)).join('\n') || 'nothing to sweep') + '\n');
        process.exit(0);
    }
    const { root } = args;
    const result = scan(root);
    process.stdout.write(report(result) + '\n');
    process.exit(defects(result) > 0 ? 1 : 0);
}

module.exports = { scan, report, defects, emptyDirs, sizeOf, parseArgs, sweep, sweepLines };
