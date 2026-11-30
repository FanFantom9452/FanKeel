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
const os = require('node:os');
const { parseArgs: parseArgv } = require('node:util');

const { isRepo, repoRoot } = require('../lib/tracked.js');
const { human, plural, section } = require('../lib/report.js');
const { resolveRoot, findStateRoot, readActive } = require('../lib/registry.js');
const { rootCounts } = require('../lib/scratch.js');
const { removeWorktree } = require('../lib/worktree.js');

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
        } else if (line.startsWith('HEAD ') && current) {
            current.head = line.slice('HEAD '.length);
        } else if (line.startsWith('prunable') && current) {
            current.prunable = true;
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

// R17 goal 1 (suite-12; docs/90-agent/records/2026-11-28-land-test-gaps.md class C):
// a test file git does not list. node --test's glob runs it in whatever folder
// holds it — 206 of them in the shared main checkout turned a land 220 red — so
// it is a defect of its own, by file, even where `undecided` already names it or
// its directory. Ignored files stay off it (--exclude-standard, as `undecided`).
const TEST_FILES = ['*.test.js', '*.test.cjs', '*.test.mjs', '*.test.ts', '*.test.tsx'];

function scan(root) {
    // First, and outside the repository check: this one needs a filesystem and
    // nothing else, and the trees where it finds the most are the ones nobody
    // ever ran `git init` in.
    const orphans = orphanArtifacts(root);
    const empty = emptyDirs(root);

    if (!isRepo(root)) {
        return { repo: false, branch: null, undecided: [], untrackedTests: [], worktrees: [], inUse: [], dirty: [], agentSpent: [], agentUnmerged: [], weight: [], empty, orphans, scratch: rootCounts(root) };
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
    const untrackedTests = (git(root, ['ls-files', '--others', '--exclude-standard', '--', ...TEST_FILES]) || []).sort();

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

    return { repo: true, branch, undecided, untrackedTests, worktrees, inUse, dirty, agentSpent, agentUnmerged, weight, empty, orphans, scratch: rootCounts(root) };
}


// Only these lists fail the run (undecided, untrackedTests, worktrees, agentSpent, orphans). A command that always exits non-zero
// has an exit code that means nothing, and the weight of a build directory is a
// fact about the project rather than a fault in it.
function defects(result) {
    return result.undecided.length + (result.untrackedTests || []).length + result.worktrees.length + result.agentSpent.length + result.orphans.length;
}

function report(result) {
    const lines = [];

    if (result.repo) {
        lines.push('fankeel residue — on ' + result.branch);
        lines.push(...section(plural(result.undecided.length, 'path', 'paths')
            + ' nobody has decided about — not committed, not ignored:', result.undecided));
        lines.push(...section(plural(result.untrackedTests.length, 'test file is', 'test files are')
            + ' not in git — a run in this folder picks them up; land runs only what git lists:', result.untrackedTests));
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
    lines.push('', 'Undecided paths, test files not in git, merged worktrees, spent agent branches and orphaned environments are defects:');
    lines.push('somebody has to commit, ignore, rebuild or delete each one. Weight and empty');
    lines.push('directories are context. Nothing here is deleted by this command — the audit');
    lines.push('gate offers the cleanup.');
    return lines.join('\n');
}

// Every spent worktree is removed: an agent-* or fk/* branch whose commits
// HEAD already has (same patch, or same author, date and subject with the same
// changed lines), a temp tree of this repo whose HEAD commit is over 24 hours
// old, created over 24 hours ago and with no file modified in the last two
// hours, and an orphan directory under .claude/worktrees/ or .fankeel/worktrees/
// that no worktree entry names, or under the temp directory unmodified for 24
// hours. A tree that passed sweepable() is removed with force through
// removeWorktree, so a junction or a locked file does not keep it registered;
// one whose directory stays on disk is said as left. A temp tree has no live
// session entry, uncommitted-file or git cherry check (spec §2); the rest of
// this comment is about the other kinds. Anything holding uncommitted files
// or a commit HEAD lacks is kept and said (TODO agent 分支與 worktree 殘留). A
// worktree in use by a live session, or whose directory or any file under
// it, outside .git and node_modules, was modified within the last two hours,
// may be an agent still running and is kept.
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

// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §2-§3.
const DAY_MS = 24 * 3600000;
const TEMP_TREE = /^fankeel-(ab-pin|base|drive-plugin)-/;
const IDENTITY = '%an <%ae>%x1f%at%x1f%s';

const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
// macOS's /var/folders is /private/var/folders to git.
const real = (p) => { try { return norm(fs.realpathSync.native(p)); } catch (e) { return norm(p); } };

// The added and removed lines of `sha`'s diff, or null when git fails. -U0 has
// no context, so a hunk body holds only `+` and `-` lines; a header line is
// one before a file's first `@@`.
function changedLines(root, sha) {
    const out = git(root, ['show', '--format=', '-U0', sha]);
    if (out === null) return null;
    const lines = { '+': new Set(), '-': new Set() };
    let body = false;
    for (const l of out) {
        if (l.startsWith('diff ')) body = false;
        else if (l.startsWith('@@')) body = true;
        else if (body && lines[l[0]]) lines[l[0]].add(l.slice(1));
    }
    return lines;
}

// True when `ref` may hold work HEAD lacks. A `+` from `git cherry` still counts
// as landed when HEAD's history has a commit with the same author, author date
// and subject whose added and removed lines include every one of the `+`
// commit's: cherry-pick and rebase keep the author date, so a new hash still
// matches (§3), and `--amend` or a squash after landing keeps all three too, so
// the lines are what tell the fix that came later. A re-dispatched implementer
// writes a new date and stays `+`. The lines compare as sets, blind to file and
// count: a repeated line or text moved to another file counts as contained, and
// a binary, mode-only or rename-only commit has no lines and always does — a
// known limit, accepted in §3.
function holdsWork(root, ref, ids) {
    const cherry = git(root, ['cherry', 'HEAD', ref]);
    if (cherry === null) return true;
    for (const line of cherry) {
        if (!line.startsWith('+')) continue;
        const sha = line.slice(2).trim();
        const id = git(root, ['log', '-1', '--format=' + IDENTITY, sha]);
        const same = id && ids().get(id[0]);
        if (!same) return true;
        const mine = changedLines(root, sha);
        if (!mine) return true;
        const within = (h) => {
            const theirs = changedLines(root, h);
            return Boolean(theirs) && ['+', '-'].every((k) => [...mine[k]].every((s) => theirs[k].has(s)));
        };
        if (!same.some(within)) return true;
    }
    return false;
}

// lib/stall.js:314: the temp directory as named and as resolved.
function tempBases() {
    const t = os.tmpdir();
    let resolved = t;
    try { resolved = fs.realpathSync.native(t); } catch (e) { /* keep the name */ }
    return [...new Set([t, resolved])];
}

// The directory right under the temp directory that names a temp tree — the
// tree itself (drive.js) or its parent (ab-pin/wt, base/tree) — or null.
function tempRoot(p, bases) {
    const raw = path.resolve(p);
    const at = norm(raw);
    for (const b of bases) {
        const nb = norm(b);
        if (!at.startsWith(nb + path.sep)) continue;
        const top = at.slice(nb.length + 1).split(path.sep)[0];
        if (TEMP_TREE.test(top)) return raw.slice(0, nb.length + 1 + top.length);
    }
    return null;
}

// Milliseconds since HEAD's commit; the directory's mtime when there is no HEAD
// (a `git worktree add` killed halfway); null when neither can be read.
function headAge(dir, now) {
    const t = git(dir, ['log', '-1', '--format=%ct', 'HEAD']);
    if (t && t[0]) return now - Number(t[0]) * 1000;
    try { return now - fs.statSync(dir).mtimeMs; } catch (e) { return null; }
}

function quietFor(dir, now, ms) {
    try {
        if (now - fs.statSync(dir).mtimeMs < ms) return false;
    } catch (e) { return false; }
    return touchedSince(dir, now - ms) === null;
}

// An unregistered temp directory is this repository's only when a `.git` file in
// it, or one level down, points into this repository's git directory: another
// checkout's suite makes the same names under the same %TEMP%.
function oursTemp(dir, commons) {
    const probe = [dir];
    try {
        for (const d of fs.readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) probe.push(path.join(dir, d.name));
    } catch (e) { return false; }
    return probe.some((p) => {
        let m;
        try { m = /^gitdir:\s*(.+)$/m.exec(fs.readFileSync(path.join(p, '.git'), 'utf8')); } catch (e) { return false; }
        if (!m) return false;
        const target = path.resolve(p, m[1].trim());
        return [norm(target), real(target)].some((t) => commons.some((c) => t.startsWith(c + path.sep)));
    });
}

// `confirm: false` skips the claude/* pass, a git cherry and log per branch,
// for a caller that reads only the counts.
function sweep(root, { now = Date.now(), dryRun = false, confirm: ask = true } = {}) {
    const removed = [];
    const kept = [];
    const gone = new Set();
    let seen = null;
    // Identity to the HEAD commits that carry it.
    const ids = () => {
        if (seen) return seen;
        seen = new Map();
        for (const l of git(root, ['log', '--format=%H%x1f' + IDENTITY, 'HEAD']) || []) {
            const cut = l.indexOf('\x1f');
            const id = l.slice(cut + 1);
            seen.set(id, (seen.get(id) || []).concat(l.slice(0, cut)));
        }
        return seen;
    };
    // Only past sweepable() or the temp tree's day: --force is what takes the
    // ignored node_modules and the junction, and lib/worktree.js deletes the shell.
    const take = (w) => {
        if (dryRun) return null;
        const r = removeWorktree(root, w.path, { force: true });
        if (r.refused) return 'git worktree remove refused: ' + r.refused;
        if (r.left) return 'unregistered, but its directory is still on disk';
        gone.add(norm(w.path));
        return null;
    };
    const all = worktreesOf(root);
    const withTree = checkedOut(root);
    // Invariant 1: another session's entry is read here, never written.
    const live = readActive(findStateRoot(root) || root).map((e) => e.sessionId.toLowerCase());
    const liveFk = (b) => Boolean(b) && /^fk\//.test(b) && live.some((id) => id.startsWith(b.slice(3).toLowerCase()));
    // A registration whose directory is gone: sweepable() cannot stat it and
    // headAge() cannot date it, so no pass below took it and idle counted it for
    // good. Git leaves a locked one off `prunable`; a detached one is kept while
    // its HEAD is the only ref to work HEAD lacks.
    const stale = all.filter((w) => w.prunable && !w.inUse && !liveFk(w.branch) && !fs.existsSync(w.path));
    for (const w of stale) {
        const name = path.normalize(w.path);
        if (!w.branch && (!w.head || holdsWork(root, w.head, ids))) { kept.push({ name, why: 'holds commits HEAD lacks' }); continue; }
        const why = take(w);
        if (why) { kept.push({ name, why }); continue; }
        if (w.branch) withTree.delete(w.branch);
        removed.push(name);
    }
    const listed = all.filter((w) => !stale.includes(w));
    const trees = new Map(listed.filter((w) => w.branch).map((w) => [w.branch, w]));
    const branches = (pattern) => git(root, ['branch', '--list', pattern, '--format=%(refname:short)']);
    const agents = branches('worktree-agent-*');
    if (agents === null) kept.push({ name: root, why: 'git branch --list failed' });
    const fks = (branches('fk/*') || []).map((s) => s.trim()).filter((s) => /^fk\/[0-9a-f]{8}$/i.test(s));
    for (const name of (agents || []).map((s) => s.trim()).filter(Boolean).concat(fks)) {
        const id8 = name.startsWith('fk/') ? name.slice(3).toLowerCase() : null;
        if (id8 && live.some((id) => id.startsWith(id8))) { kept.push({ name, why: 'session ' + id8 + ' 還在' }); continue; }
        const w = trees.get(name);
        if (id8 && !w && withTree.has(name)) { kept.push({ name, why: 'checked out in the main or the current worktree' }); continue; }
        if (holdsWork(root, name, ids)) { kept.push({ name, why: 'holds commits HEAD lacks' }); continue; }
        if (w) {
            const why = sweepable(w, now) || take(w);
            if (why) { kept.push({ name, why }); continue; }
        }
        if (!dryRun && git(root, ['branch', '-D', name]) === null) { kept.push({ name, why: 'git branch -D failed' }); continue; }
        removed.push(name);
    }
    for (const w of listed.filter((t) => !t.branch && path.basename(t.path).startsWith('agent-'))) {
        const name = path.normalize(w.path);
        const head = git(w.path, ['rev-parse', 'HEAD']);
        if (!head || !head[0] || holdsWork(root, head[0], ids)) { kept.push({ name, why: 'holds commits HEAD lacks' }); continue; }
        const why = sweepable(w, now) || take(w);
        if (why) { kept.push({ name, why }); continue; }
        removed.push(name);
    }
    // Temp trees are thrown away by design, so no git cherry. A lock — the
    // `initializing` a killed `git worktree add` leaves — would make --force refuse.
    const bases = tempBases();
    for (const w of listed) {
        const top = tempRoot(w.path, bases);
        if (!top) continue;
        const name = path.normalize(w.path);
        const age = headAge(w.path, now);
        if (age === null) { kept.push({ name, why: 'temp worktree cannot be dated' }); continue; }
        if (age < DAY_MS) { kept.push({ name, why: 'temp worktree HEAD is under 24 hours old' }); continue; }
        // drive.js and suite.js may build a tree from a commit days old, so an
        // old HEAD alone does not say the run that made it has finished.
        let made = null;
        for (const p of [path.join(w.path, '.git'), w.path]) {
            try { made = fs.statSync(p).mtimeMs; break; } catch (e) { /* try the directory */ }
        }
        if (made === null) { kept.push({ name, why: 'cannot stat ' + w.path }); continue; }
        if (now - made < DAY_MS) { kept.push({ name, why: 'temp worktree created under 24 hours ago' }); continue; }
        const recent = touchedSince(w.path, now - SWEEP_QUIET_MS);
        if (recent) { kept.push({ name, why: 'a file in the temp worktree modified in the last two hours: ' + path.relative(w.path, recent).replace(/\\/g, '/') }); continue; }
        if (!dryRun) git(root, ['worktree', 'unlock', w.path]);
        const why = take(w);
        if (why) { kept.push({ name, why }); continue; }
        if (!dryRun && norm(top) !== norm(w.path)) {
            // No later orphan pass retries a parent left here: its tree is gone,
            // so no .git is left in it for oursTemp to tie it to this repository.
            try { fs.rmSync(top, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* checked below */ }
            if (fs.existsSync(top)) kept.push({ name: top, why: 'temp parent could not be deleted' });
        }
        removed.push(name);
    }
    // Directories no `git worktree list` entry points at: Windows unregistered one
    // and a locked file kept it (TODO worktree remove 失敗堆積), or a run was killed.
    // Unfiltered: `listed` drops the main and the current worktree, and is empty
    // when the call fails, which would make every registered directory an orphan.
    const orphans = [];
    const raw = git(root, ['worktree', 'list', '--porcelain']);
    const registered = (raw || []).filter((l) => l.startsWith('worktree ')).map((l) => real(l.slice('worktree '.length)));
    const inUse = worktreesInUse(root).map(real);
    const common = (git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']) || [])[0];
    const commons = common ? [...new Set([norm(common), real(common)])] : [];
    if (raw === null) kept.push({ name: root, why: 'git worktree list failed' });
    const spots = raw === null ? [] : [
        // A desktop session's worktree is .claude/worktrees/<name>: only agent-* here.
        { dir: path.join(root, '.claude', 'worktrees'), match: (n) => n.startsWith('agent-'), quiet: SWEEP_QUIET_MS, what: 'orphaned agent directory', loud: true },
        { dir: path.join(root, '.fankeel', 'worktrees'), match: () => true, quiet: SWEEP_QUIET_MS, what: 'orphaned fankeel worktree directory', loud: true },
        ...bases.map((dir) => ({ dir, match: (n) => TEMP_TREE.test(n), quiet: DAY_MS, what: 'orphaned temp directory', loud: false, own: true })),
    ];
    const done = new Set();
    for (const spot of spots) {
        let entries = [];
        try { entries = fs.readdirSync(spot.dir, { withFileTypes: true }); } catch (e) { /* nothing there */ }
        for (const d of entries) {
            if (!d.isDirectory() || !spot.match(d.name)) continue;
            const where = path.normalize(path.join(spot.dir, d.name));
            const at = real(where);
            if (done.has(at)) continue;
            done.add(at);
            if (registered.some((r) => r === at || r.startsWith(at + path.sep))) continue;
            if (spot.own && !oursTemp(where, commons)) continue;
            if (inUse.includes(at)) { kept.push({ name: where, why: 'in use by a live session' }); continue; }
            if (!quietFor(where, now, spot.quiet)) {
                if (spot.loud) kept.push({ name: where, why: spot.what + ' modified in the last two hours' });
                continue;
            }
            if (!dryRun) {
                try { fs.rmSync(where, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* checked below */ }
                if (fs.existsSync(where)) { kept.push({ name: where, why: spot.what + ' could not be deleted' }); continue; }
            }
            orphans.push(where);
        }
    }
    // §6: claude/* is never deleted here — nothing in the repository says whether
    // that desktop session is still open. Landed, clean and a day quiet is put to
    // the user once, at land.
    const confirm = [];
    for (const name of ask ? (branches('claude/*') || []).map((s) => s.trim()).filter(Boolean) : []) {
        const w = trees.get(name);
        if (!w && withTree.has(name)) continue;
        if (holdsWork(root, name, ids)) continue;
        const tip = git(root, ['log', '-1', '--format=%ct', name]);
        if (!tip || !tip[0] || now - Number(tip[0]) * 1000 < DAY_MS) continue;
        if (w) {
            if (w.inUse || !quietFor(w.path, now, DAY_MS)) continue;
            const status = git(w.path, ['status', '--porcelain']);
            if (status === null || status.length) continue;
        }
        confirm.push({ branch: name, worktree: w ? path.normalize(w.path) : null });
    }
    // §4: build runs dispatch.inflight implementer trees at once, so the limit is
    // compared with the trees no live entry points at, quiet the same two hours
    // sweepable() asks — not with the registered total. A tree whose directory
    // is gone is idle: nobody can be working in it.
    const idle = all.filter((w) => !gone.has(norm(w.path)) && !w.inUse && !liveFk(w.branch)
        && (!fs.existsSync(w.path) || quietFor(w.path, now, SWEEP_QUIET_MS))).length;
    return { removed, kept, orphans, confirm, idle };
}

// design 2026-11-24-todo-patrol-5 §5 (land-19): land's 全部刪 sends each
// confirm line's claude/* tree here, through the removeWorktree take() uses,
// so a junction inside does not leave the directory on disk. Only a path
// worktreesOf lists: it already drops the main tree and the one this runs in,
// and removeWorktree deletes outright a directory git says is not a working tree.
function removeTrees(root, paths) {
    const known = new Map(worktreesOf(root).map((w) => [real(w.path), w]));
    return paths.map((p) => {
        const name = path.normalize(path.resolve(root, p));
        const w = known.get(real(name));
        if (!w) return 'refused ' + name + ' — not a linked worktree of this repository';
        if (w.inUse) return 'refused ' + name + ' — in use by a live session';
        const r = removeWorktree(root, w.path, { force: true });
        if (r.refused) return 'refused ' + name + ' — ' + r.refused;
        if (r.left) return 'left ' + name + ' — unregistered, but its directory is still on disk';
        return 'removed ' + name;
    });
}

const AGENT_SWEPT = /^worktree-agent-|[\\/]agent-[^\\/]+$/;

function sweepLines(result, { dryRun = false } = {}) {
    const lines = [];
    const verb = dryRun ? 'would sweep ' : 'swept ';
    const agent = result.removed.filter((n) => AGENT_SWEPT.test(n));
    const other = result.removed.filter((n) => !AGENT_SWEPT.test(n));
    if (agent.length) lines.push(verb + agent.length + ' spent agent branch(es): ' + agent.join(', '));
    if (other.length) lines.push(verb + other.length + ' spent worktree(s) and branch(es): ' + other.join(', '));
    if (result.orphans && result.orphans.length) lines.push((dryRun ? 'would delete ' : 'deleted ') + result.orphans.length + ' orphaned directory(ies): ' + result.orphans.join(', '));
    for (const k of result.kept) lines.push('kept ' + k.name + ' — ' + k.why);
    for (const c of result.confirm || []) lines.push('confirm ' + c.branch + ' ' + (c.worktree || '-') + ' — 已落地、24 小時沒動，land 時問');
    return lines;
}

// The one line orient and the land report print (§4). Null when nothing is idle
// and nothing can be cleared; `kept` alone is not a reason to speak.
function worktreeLine(result, limit) {
    const clearable = result.removed.length + result.orphans.length;
    if (result.idle === 0 && clearable === 0) return null;
    return 'worktrees: ' + result.idle + ' 閒置 (' + clearable + ' 可清 — residue.js --sweep)'
        + (result.idle > limit ? ' — 超過 worktree.limit ' + limit : '');
}

// A declared flag given no value comes back `true` rather than a string, so the
// default is restored by type; `strict: false` keeps an unknown flag silent.
// `--remove` repeats; a bare `--remove` is kept as `true` so main can refuse it.
function parseArgs(argv) {
    const { values } = parseArgv({ args: argv, strict: false, allowPositionals: true, options: { root: { type: 'string' }, sweep: { type: 'boolean' }, 'dry-run': { type: 'boolean' }, remove: { type: 'string', multiple: true } } });
    const remove = [].concat(values.remove === undefined ? [] : values.remove);
    return { root: resolveRoot(typeof values.root === 'string' ? values.root : undefined), sweep: values.sweep === true, dryRun: values['dry-run'] === true, remove };
}

function main(argv) {
    const { root } = parseArgs(argv);
    return report(scan(root));
}

if (require.main === module) {
    const args = parseArgs(process.argv.slice(2));
    if (args.remove.length) {
        if (args.remove.some((p) => typeof p !== 'string' || !p)) {
            process.stderr.write('residue.js: --remove needs a path\n');
            process.exit(2);
        }
        const lines = removeTrees(args.root, args.remove);
        process.stdout.write(lines.join('\n') + '\n');
        process.exit(lines.some((l) => l.startsWith('refused ')) ? 1 : 0);
    }
    if (args.sweep || args.dryRun) {
        const result = sweep(args.root, { dryRun: args.dryRun });
        process.stdout.write((sweepLines(result, { dryRun: args.dryRun }).join('\n') || 'nothing to sweep') + '\n');
        process.exit(0);
    }
    const { root } = args;
    const result = scan(root);
    process.stdout.write(report(result) + '\n');
    process.exit(defects(result) > 0 ? 1 : 0);
}

module.exports = { scan, report, defects, emptyDirs, sizeOf, parseArgs, sweep, sweepLines, worktreeLine, removeTrees };
