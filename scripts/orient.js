#!/usr/bin/env node
'use strict';

// What is here, before anybody is asked to describe it.
//
// The entry skill used to open by asking for a task with nothing on screen but
// the question. That works in a repository the user just opened and fails
// everywhere else: asked which project while sitting in a directory that holds
// five of them, the honest answer is another question, and the exchange costs
// two turns before any work starts.
//
// So this runs first and puts the answer in front of the question. The list of
// projects under the root is where `Which project?` gets its options, and the
// breakdown of a single target is what a reader needs in order to say what the
// task is — not to name a file list, because nothing declares one.
//
// It never writes anything. Orientation that changes what it is describing is
// not orientation.

const fs = require('node:fs');
const path = require('node:path');
const { readObject } = require('../lib/json.js');
const { parseArgs: parseArgv } = require('node:util');

const { trackedFiles, isRepo } = require('../lib/tracked.js');
const { isSubtree } = require('./survey.js');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { todoHolders } = require('../lib/todoholders.js');
const { firstTable, mapBehindLines } = require('../lib/map.js');
const { git, orderByEdit } = require('../lib/blame.js');
const { human } = require('../lib/report.js');
// `require.main === module` guards its CLI body, so requiring it here does not
// run `todo-check`'s own report — only `entries` gets used.
const todoCheck = require('./todo-check.js');
const todoFiles = require('../lib/todo.js');

// Which of this session's stages already have a competing "how to do this
// step" skill installed from another plugin, so this can name the collision
// once instead of every run finding out the hard way. Moved in from
// `lib/skill-overlap.js`, which had exactly one production caller — this file.
//
// `OVERLAPS` is the table N27 asks for: known collisions between a
// superpowers skill and a fankeel stage, kept here rather than duplicated in
// `docs/pipeline.md`, which points at this module as the one to trust.
const OVERLAPS = [
    { plugin: 'superpowers', skill: 'brainstorming', stage: 'design' },
    { plugin: 'superpowers', skill: 'writing-plans', stage: 'plan' },
    { plugin: 'superpowers', skill: 'executing-plans', stage: 'build' },
    { plugin: 'superpowers', skill: 'subagent-driven-development', stage: 'build' },
    { plugin: 'superpowers', skill: 'verification-before-completion', stage: 'verify' },
    { plugin: 'superpowers', skill: 'finishing-a-development-branch', stage: 'land' },
];

// The rows whose plugin is actually installed under `configDir` and whose
// skill file is really there — not every row the table lists. A plugin's
// installs are keyed `<name>@<marketplace>`, so the name is read off the
// part before the `@` rather than matched against the whole key, and every
// scope (user, project, ...) that name is installed under is checked in
// turn: the first one whose `installPath` holds the skill file is enough
// to report the row.
//
// A missing or unparsable `installed_plugins.json` is not an error — most
// machines running this plugin have never heard of the other one — so it
// answers `[]` the same way `docs.read()` answers an empty tree for a
// repository with no `docs.json`.
function overlapsIn(configDir) {
    const file = path.join(String(configDir == null ? '' : configDir), 'plugins', 'installed_plugins.json');
    const data = readObject(file);
    if (!data) return [];
    const plugins = data && typeof data === 'object' ? data.plugins : null;
    if (!plugins || typeof plugins !== 'object') return [];

    const installsByName = new Map();
    for (const key of Object.keys(plugins)) {
        const name = String(key).split('@')[0];
        const list = Array.isArray(plugins[key]) ? plugins[key] : [];
        if (!installsByName.has(name)) installsByName.set(name, []);
        installsByName.get(name).push(...list);
    }

    return OVERLAPS.filter((row) => {
        const installs = installsByName.get(row.plugin) || [];
        return installs.some((inst) => {
            const installPath = inst && typeof inst.installPath === 'string' ? inst.installPath : '';
            if (!installPath) return false;
            try {
                return fs.statSync(path.join(installPath, 'skills', row.skill, 'SKILL.md')).isFile();
            } catch (e) {
                return false;
            }
        });
    });
}

// A workspace with more children than this is not being read row by row, and a
// listing nobody finishes is a listing nobody acts on. The count of what was
// dropped still gets said — a silent cap reads as "that is all there is".
const MAX_ROWS = 40;

// Directories that are never a project of their own. Kept short deliberately:
// survey.js owns the real skip list, and the two lists answer different
// questions. This one is about what a person would call a project.
const NOT_PROJECTS = new Set([
    'node_modules', 'venv', 'env', '__pycache__', 'site-packages',
    'dist', 'build', 'out', 'target', 'coverage', 'vendor',
    'bin', 'obj', 'Debug', 'Release',
]);

// Branch and how dirty, or null for anything that is not a repository. A
// detached HEAD reports as `HEAD`, which is what git calls it and what the user
// will see in their own prompt.
function gitState(dir) {
    if (!isRepo(dir)) return null;
    // `rev-parse` fails on an unborn branch — a repository initialised and not
    // yet committed to — and `symbolic-ref` is the one that answers there. The
    // fallback order matters: rev-parse is what reports a detached HEAD as
    // `HEAD`, and symbolic-ref would fail on that instead.
    const branch = git(dir, ['rev-parse', '--abbrev-ref', 'HEAD'])
        || git(dir, ['symbolic-ref', '--short', 'HEAD']);
    const status = git(dir, ['status', '--porcelain']);
    if (branch === null) return null;

    const lines = String(status || '').split('\n').filter(Boolean);
    let untracked = 0;
    let changed = 0;
    for (const line of lines) {
        if (line.startsWith('??')) untracked++;
        else changed++;
    }
    return { branch: branch.trim() || 'HEAD', untracked, changed };
}

function stateText(state) {
    if (!state) return 'no git';
    const bits = ['git ' + state.branch];
    if (state.changed) bits.push(state.changed + ' uncommitted');
    if (state.untracked) bits.push(state.untracked + ' untracked');
    if (!state.changed && !state.untracked) bits.push('clean');
    return bits.join(', ');
}

// Called through the module object, never destructured: a test preload
// replaces `sweep` on it.
const residue = require('./residue.js');
const profileLib = require('../lib/profile.js');

// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: how many
// registered worktrees sit idle and how many `residue.js --sweep` would clear,
// from sweep's dryRun — this file deletes nothing. The line, or null outside a
// repository or when there is nothing to say; a sweep or profile that throws is
// said in the line scripts/task.js land prints for the same failure.
function worktreeState(dir, configDir) {
    if (!isRepo(dir)) return null;
    try {
        const result = residue.sweep(dir, { dryRun: true, confirm: false });
        const limit = profileLib.worktreeLimit(profileLib.read(dir, configDir).values);
        return residue.worktreeLine(result, limit);
    } catch (e) {
        return 'worktrees: not read — ' + (String((e && e.message) || e).trim().split(/\r?\n/)[0] || 'no message');
    }
}

// The last few commits, which say what the project is in the middle of. Two runs
// of the entry skill both reached for `git log` by hand within a minute of
// starting, which is the signal that it belongs in the script rather than in
// whatever the model happens to think of typing.
function recent(dir, n) {
    if (!isRepo(dir)) return [];
    const out = git(dir, ['log', '--oneline', '--no-decorate', '-n', String(n)]);
    return String(out || '').split('\n').filter(Boolean);
}

// When this project was last committed to, as milliseconds, or null. It is one
// git call per project, which is what buys the listing an order worth reading:
// in a directory of five, the one touched this morning is almost always the one
// being asked about, and alphabetical puts it wherever its name falls.
function lastCommit(dir) {
    if (!isRepo(dir)) return null;
    const out = git(dir, ['log', '-1', '--format=%cI']);
    const t = Date.parse(String(out || '').trim());
    return Number.isNaN(t) ? null : t;
}

function ageText(then, now) {
    if (then === null) return '';
    const days = Math.floor(Math.max(0, now - then) / 86400e3);
    if (days < 1) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return days + 'd ago';
    if (days < 365) return Math.floor(days / 30) + 'mo ago';
    return Math.floor(days / 365) + 'y ago';
}

// Files that say how this project expects to be worked on. Reading CLAUDE.md
// before touching anything is not optional, and it is the one thing a listing of
// directories does not make obvious — so its absence is worth saying as plainly
// as its presence.
const SIGNPOSTS = ['CLAUDE.md', 'AGENTS.md', 'README.md', 'TODO.md', 'CONTRIBUTING.md'];

// How much of a named project's CLAUDE.md to bring back, and why any of it.
//
// Claude Code loads the CLAUDE.md of the directory it was opened in. Opened on a
// workspace holding five projects, that is the workspace's — and the one inside
// the project about to be worked on is the one nobody has read. Naming it in a
// listing does not help; a listing is not a map.
//
// What gets taken is the first table, because a CLAUDE.md that has a table at the
// top almost always has the same table: where to find what. Failing that, the
// opening prose, which is the next most likely place for it. Bounded either way —
// this is a pointer at the map, not the map.
const MAP_LINES = 18;
const MAP_WIDTH = 160;

function signposts(dir) {
    return SIGNPOSTS.filter((name) => {
        try {
            return fs.statSync(path.join(dir, name)).isFile();
        } catch (e) {
            return false;
        }
    });
}

// The first markdown table in a document, or its opening prose if it has none.
// Never throws: a project with no CLAUDE.md, an unreadable one, or one that is
// pure prose all return an empty list, and the caller prints nothing.
function mapFrom(dir, name) {
    let text;
    try {
        text = fs.readFileSync(path.join(dir, name), 'utf8');
    } catch (e) {
        return [];
    }
    const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+$/, ''));

    // Shared with lib/map.js rather than copied: two extractors would be two
    // answers to "what is this project's map", and they would drift apart.
    const table = firstTable(lines, MAP_LINES, MAP_WIDTH);
    if (table.length) return table;

    const out = [];
    for (const line of lines) {
        if (out.length >= MAP_LINES) break;
        if (!line.trim()) {
            if (out.length) break;      // one paragraph, not the whole file
            continue;
        }
        if (/^#{1,6}\s/.test(line) && !out.length) continue;
        out.push(line.slice(0, MAP_WIDTH));
    }
    return out;
}

// The CLAUDE.md Claude Code has already loaded for this session — the one
// at wherever it opened, and the one at its own config directory — named
// with its size rather than read, because getting bigger is the only fact
// about it this report can add without re-reading a file Claude Code
// already has. Two, never compared: N24 asks for nothing past naming what
// is there.
function claudeMdFiles(root, configDir) {
    const out = [];
    for (const dir of [root, configDir]) {
        const full = path.join(dir, 'CLAUDE.md');
        try {
            const st = fs.statSync(full);
            if (st.isFile()) out.push({ path: full, size: st.size });
        } catch (e) {
            // Not there, or not readable. Same as not there.
        }
    }
    return out;
}

// Step 1 of a stage whose step 4 is `survey`, over the same root, so the two
// count the same thing: `survey`'s header excludes subtrees — a submodule is one
// entry standing for a repository, not one file — and counting entries here had
// orient say `11 files` where survey said `9`. Same predicate, imported rather
// than repeated, because two answers to "is this a subtree" is how the last pair
// drifted.
//
// `unlistable` comes back through `stats`: `trackedFiles` returns `null` for a
// root it could read nothing under, which is the contract `docs-check` and
// `docs-audit` gate on, and this is the caller that wants to say why.
function countFiles(dir) {
    const stats = {};
    let result;
    try {
        result = trackedFiles(dir, { stats });
    } catch (e) {
        return null;
    }
    if (!result && !stats.unlistable && !stats.skippedExt) return null;
    // `known` holds the entries the walk read a dirent for, so asking the disk
    // again is asking a question already answered. What is left is the git
    // output — the root's own list, and each nested repository's — where a
    // gitlink and a file without an extension are the same string, and only the
    // stat inside `isSubtree` tells them apart.
    const known = result ? result.known : null;
    const list = result ? result.files.filter((f) => (known && known.has(f)) || !isSubtree(dir, f)) : [];
    return {
        files: list.length,
        truncated: result ? result.truncated : false,
        list,
        unlistable: stats.unlistable || 0,
        skippedExt: result ? result.skippedExt : stats.skippedExt || 0,
    };
}

// Immediate subdirectories worth calling a project. Dot-directories are out for
// the same reason a walk skips them, and so is anything on the short list above.
function children(root) {
    let entries;
    try {
        entries = fs.readdirSync(root, { withFileTypes: true });
    } catch (e) {
        return [];
    }
    return entries
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .filter((name) => !name.startsWith('.') && !NOT_PROJECTS.has(name))
        .sort();
}

// The first path segment of every file, counted. It is the shape of a project on
// one screen — `web/`, `api/`, `docs/` with a file count each — which is what a
// reader needs in order to say what the task is.
function topLevel(files) {
    const counts = new Map();
    for (const f of files) {
        const slash = f.indexOf('/');
        const key = slash === -1 ? f : f.slice(0, slash) + '/';
        counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

const files = (n) => n + (n === 1 ? ' file' : ' files');

// A directory that could not be listed holds no files this can see, which is not
// the same fact as holding none — and `0 files` said the second. survey, step 4
// of the same stage, reports "1 directory that could not be listed" over the
// same root; step 1 calling it empty is the two disagreeing inside one stage.
const unlisted = (count) => Boolean(count && !count.files && count.unlistable);

function countText(count) {
    if (!count) return 'nothing readable';
    if (unlisted(count)) return 'could not be listed';
    return files(count.files)
        + (count.truncated ? '+ (capped)' : '')
        + (count.unlistable ? ', ' + count.unlistable + ' not listed' : '')
        + (count.skippedExt ? ', ' + count.skippedExt + ' skipped' : '');
}

// Every column padded to its widest, not just the first. Five projects with
// ragged branch and file-count columns is harder to read than a paragraph, and
// this listing exists to be scanned down rather than read across.
function table(rows) {
    if (!rows.length) return [];
    const columns = Math.max(...rows.map((r) => r.length));
    const widths = [];
    for (let i = 0; i < columns; i++) {
        widths.push(Math.max(...rows.map((r) => String(r[i] == null ? '' : r[i]).length)));
    }
    return rows.map((r) => {
        let line = '  ';
        for (let i = 0; i < columns; i++) {
            line += String(r[i] == null ? '' : r[i]).padEnd(widths[i]) + '  ';
        }
        return line.replace(/\s+$/, '');
    });
}

function scan(root, named) {
    const resolved = path.resolve(root);
    const stateRoot = registry.findStateRoot(resolved);
    const active = stateRoot ? registry.readActive(stateRoot) : [];
    // `readActive` answers what the record says; `lib/live.js` answers whether
    // anybody is behind it. Printing one number without saying which it was is
    // what made orient and `task.js show` read as contradicting each other.
    //
    // `runningIds` rather than `readLive`, because the self-check there needs the
    // caller's own session id and a CLI has none: every entry would come back
    // live and the count would equal the active count in every case.
    const configDir = live.liveConfigDir();
    const ids = live.runningIds(configDir);
    const alive = ids ? active.filter((e) => ids.has(e.sessionId)).length : null;

    // A named path wins over everything. That is the whole point of naming one:
    // the user has already answered the question this script exists to ask.
    let targets;
    let mode;
    if (named.length) {
        targets = named;
        mode = 'named';
    } else if (isRepo(resolved) || !children(resolved).length) {
        targets = ['.'];
        mode = 'single';
    } else {
        targets = children(resolved);
        mode = 'workspace';
    }

    // The cap goes after the existence check rather than in front of it.
    // `existsSync` is cheap; the git state, the file count and the log behind
    // every row are not, and those still run forty times at most. Capping first
    // cut targets before anyone had asked whether they were there, so a mistyped
    // name past the fortieth reached neither list — the `not found:` line is the
    // report of exactly that, and it cannot report what was already gone. It also
    // left the truncation count measuring `targets` while printing under a table
    // of what exists, which is two different lists sharing one number.
    const seen = targets.map((rel) => {
        const full = path.resolve(resolved, rel);
        return { rel, full, exists: fs.existsSync(full) };
    });
    const present = seen.filter((t) => t.exists);
    const absent = seen.filter((t) => !t.exists);

    const dropped = Math.max(0, present.length - MAX_ROWS);
    const shown = present.slice(0, MAX_ROWS);

    // The inventory below is gathered for one target only. Five projects would be
    // five git logs and a screen nobody reads, and a workspace listing is still a
    // question about which project rather than an inventory of one.
    //
    // Counted over `present`, because that is the count the report already
    // uses: every deep section below prints under `found.length === 1`, and
    // `found` is this list. Deciding the gathering by `targets` made two gates
    // out of one question, and they disagreed in exactly one shape — a path
    // that is there named beside one that is not, where the report went on to
    // print `read first: nothing` over a project holding a README.
    //
    // The case the old count was defending needs no defending: a single named
    // path that is not there leaves `t.exists` false, and `row()` gathers
    // nothing whichever way this reads.
    const deep = present.length === 1;

    const row = (t) => ({
        rel: t.rel === '.' ? path.basename(resolved) : t.rel.replace(/\\/g, '/').replace(/\/+$/, ''),
        base: t.rel,
        exists: t.exists,
        state: t.exists ? gitState(t.full) : null,
        count: t.exists ? countFiles(t.full) : null,
        touched: t.exists ? lastCommit(t.full) : null,
        recent: t.exists && deep ? recent(t.full, 5) : [],
        signposts: t.exists && deep ? signposts(t.full) : [],
        map: t.exists && deep ? mapFrom(t.full, 'CLAUDE.md') : [],
        worktrees: t.exists && deep ? worktreeState(t.full, configDir) : null,
    });

    const entries = [...shown.map(row), ...absent.map(row)];

    // Most recently committed first. The order still comes entirely from data on
    // screen — the age is printed on every row — so it is explicable rather than
    // just different each run. Anything with no commit date keeps its alphabetical
    // place at the end, which is where a directory nobody has touched belongs.
    if (mode === 'workspace') {
        entries.sort((a, b) => {
            if (a.touched === b.touched) return a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0;
            if (a.touched === null) return 1;
            if (b.touched === null) return -1;
            return b.touched - a.touched;
        });
    }

    return { root: resolved, stateRoot, active, alive, mode, entries, dropped, now: Date.now(), configDir };
}

// Two numbers, because they answer two questions and one of them was being read
// as the answer to both. `alive` is null when Claude Code's session directory
// could not be read at all, and saying so is better than printing a zero that
// looks like a measurement.
function countLine(result) {
    const n = result.active.length + ' active';
    return result.alive === null ? n + ', liveness unknown' : n + ', ' + result.alive + ' live';
}

// How much of a `## Needs a decision` entry's text the `todo:` block shows per
// line. Long enough to still read as the entry, short enough that several of
// them do not become the wall of text the whole block exists to avoid — the
// same reasoning as `MAP_WIDTH` above, for a different listing.
const TODO_ENTRY_WIDTH = 100;

// What `/fankeel init` can actually offer. `AskUserQuestion` holds at most
// four options and `## Needs a decision` routinely holds far more than that,
// so this is not a listing of the section — it is the subset init can turn
// into options, ordered by which entry was touched most recently, plus the
// count of what got left out rather than a silent drop of it.
// Blocked and Watch are listed in full, one line per timing, and the patrol,
// `TODO 全表盤點`, is always the last option while there is an entry, and it builds `## Ready`.
//
// null when there is nothing to say: no TODO folder or TODO.md at `dir`, or it could not be
// read. The `readFileSync` below is the only check that needs to exist for
// that — a second, earlier one reading the same path could only ever agree
// with it or be wrong.
// `/fankeel-audit` stamps `.fankeel/audit.json` (`docs-audit.js --record`).
// Past AUDIT_DAYS the todo: block says so, riding a prompt the user already
// opens; up to it, and with no stamp at all, it says nothing.
const AUDIT_DAYS = 14;
function auditLine(dir, now) {
    const rec = readObject(path.join(dir, '.fankeel', 'audit.json'));
    if (!rec) return null;
    const last = rec.last;
    const at = Date.parse(last);
    if (!Number.isFinite(at)) return null;
    const days = Math.floor((now - at) / 86400000);
    return days > AUDIT_DAYS ? '  audit: ' + days + ' 天未跑' : null;
}

// One entry of the full list the todo: block ends on: what the /fankeel
// opening shows before it asks, so an entry nobody offers is still on screen.
// Folder mode names it as `[id] title`, the id `task.js start --todo` takes; a
// Blocked or Watch entry carries the timing it waits under.
function entryLine(e, folder, timingTitle) {
    const head = folder ? '[' + e.id + '] ' + (e.title || e.text) : e.text;
    const t = (head + (timingTitle ? ' — ' + timingTitle : '')).replace(/\s+/g, ' ').trim();
    return '      ' + (t.length > TODO_ENTRY_WIDTH ? t.slice(0, TODO_ENTRY_WIDTH - 1) + '…' : t);
}

function todoBlock(dir, now, holders) {
    const held = holders || {};
    const mark = (e) => {
        const h = e.id && held[e.id];
        return h ? ' — ' + (h.handoff ? '交棒 ' : '在做 ') + h.sessionId.slice(0, 8) : '';
    };
    let loaded;
    try {
        loaded = todoFiles.load(dir, now);
    } catch (e) {
        let name = 'TODO.md';
        try {
            const f = todoFiles.folderOf(dir);
            if (f) name = f + '/';
        } catch (x) { /* the load error below is the one to show */ }
        return ['todo: ' + name, '  unreadable — ' + String((e && e.message) || e)];
    }
    if (!loaded) return null;
    // Folder mode prints each offered entry's id, which is what
    // `task.js start --todo <id>` takes.
    const folder = loaded.mode === 'folder';
    const all = loaded.entries;
    const needs = all.filter((e) => e.section === 'Needs a decision');
    // A decision another live session has taken is not offered; it stays in
    // the full list below, marked.
    const ordered = orderByEdit(dir, 'TODO.md', needs).filter((e) => !(e.id && held[e.id]));
    const timings = loaded.timings;

    const blocked = timings.filter((t) => t.section === 'Blocked');
    const watch = timings.filter((t) => t.section === 'Watch');
    const ready = all.filter((e) => e.section === 'Ready');
    const readyCount = ready.length;
    const readyHeld = ready.filter((e) => e.id && held[e.id]);
    const freeReady = ready.filter((e) => !(e.id && held[e.id]));
    const blockedCount = all.filter((e) => e.section === 'Blocked').length;
    const watchCount = all.filter((e) => e.section === 'Watch').length;
    const dueCount = blocked.filter((t) => t.due).length;
    const staleCount = watch.filter((t) => t.stale).length;
    // The patrol is the standing last option, `TODO 全表盤點`: it walks every
    // entry and builds `## Ready`, so it is offered whenever there is one, due
    // or stale or neither.
    const patrol = all.length > 0;
    const needsCount = needs.length;
    // AskUserQuestion takes four. `## Ready` is no option of its own — the
    // patrol builds it — and the patrol is always the last one while the TODO
    // has any.
    const limit = 4 - (patrol ? 1 : 0);
    const shown = ordered.slice(0, limit);

    const lines = ['todo: ' + (folder ? loaded.folder + '/' : 'TODO.md'),
        '  Ready ' + readyCount + (readyHeld.length ? ' — ' + readyHeld.length + ' 在做（別的 session），' + freeReady.length + ' 可拿' : '')];
    if (folder) for (const e of ready) lines.push('    [' + e.id + ']' + (e.title ? ' ' + e.title : '') + mark(e));
    if (needsCount === 0) {
        lines.push('  Needs a decision 0');
    } else {
        lines.push('  Needs a decision ' + needsCount + ' — newest ' + shown.length
            + ' by last edit, offer these:');
        for (const e of shown) {
            // Folder mode names an entry the way Ready does, `[id] title`; the
            // title is the 對象｜狀態 line written to be read here (todo-gap §3).
            const t = (folder ? '[' + e.id + '] ' + (e.title || e.text) : e.text).replace(/\s+/g, ' ').trim();
            lines.push('    ' + (t.length > TODO_ENTRY_WIDTH ? t.slice(0, TODO_ENTRY_WIDTH - 1) + '…' : t));
        }
        const more = ordered.length - shown.length;
        if (more > 0) lines.push('    and ' + more + ' more, not listed — Other takes one by name');
    }
    // Every timing, every time: what is waiting is on screen whether or not
    // it is offered, the way a skill's description is. Due and stale first.
    const tally = (name, ts, n, tail) => '  ' + name + ' ' + ts.length
        + (ts.length === 1 ? ' timing, ' : ' timings, ') + n + (n === 1 ? ' entry' : ' entries') + ' — ' + tail;
    lines.push(tally('Blocked', blocked, blockedCount, dueCount + ' due'));
    for (const t of blocked.filter((x) => x.due).concat(blocked.filter((x) => !x.due))) {
        const col = t.due ? 'due' : t.date !== null ? todoCheck.mmdd(t.date) : '';
        lines.push('    ' + col.padEnd(7) + t.title + ' (' + t.items.length + ')');
    }
    lines.push(tally('Watch', watch, watchCount, staleCount + ' stale'));
    for (const t of watch.filter((x) => x.stale).concat(watch.filter((x) => !x.stale))) {
        lines.push('    ' + (t.stale ? 'stale' : '').padEnd(7) + t.title + ' (' + t.items.length + ')');
    }
    // An entry under the retired heading is counted by nothing above and offered
    // by nothing: say so once, with the command that moves it.
    const waitingCount = all.filter((e) => e.section === 'Waiting').length;
    if (waitingCount > 0) {
        lines.push('  Waiting ' + waitingCount + (waitingCount === 1 ? ' entry' : ' entries')
            + ' — retired heading, not offered; run todo-check --migrate');
    }
    lines.push('  patrol: ' + (patrol ? 'always offered last as "TODO 全表盤點", builds Ready — ' + dueCount + ' due + ' + staleCount + ' stale'
        + (readyHeld.length ? ', starts only the ' + freeReady.length + ' unheld Ready' : '')
        : (folder ? loaded.folder + '/' : 'TODO.md') + ' has no entries, not offered'));
    if (folder) {
        lines.push('  start: `task.js start --todo <id>` for each entry the picked option covers — the one entry,'
            + (readyHeld.length ? ' or every unheld Ready id (' + freeReady.length + ') when the patrol is picked'
                : ' or every Ready id when the patrol is picked'));
    }
    // Every entry, every heading, last: the lines above offer at most three
    // and print Blocked and Watch as timings, and the opening asks from what is
    // on screen. Folder mode's Ready is already listed in full under its count.
    const titleAt = new Map(timings.map((t) => [t.line, t.title]));
    const listed = ['Ready', 'Needs a decision', 'Blocked', 'Watch']
        .filter((s) => !(folder && s === 'Ready'))
        .map((s) => [s, all.filter((e) => e.section === s)])
        .filter(([, es]) => es.length > 0);
    if (listed.length) {
        lines.push('  every entry, by heading:');
        for (const [s, es] of listed) {
            lines.push('    ' + s + ' ' + es.length);
            for (const e of es) lines.push(entryLine(e, folder, titleAt.get(e.timing)) + mark(e));
        }
    }
    const audit = auditLine(dir, now);
    if (audit) lines.push(audit);
    return lines;
}

function holdersOf(result) {
    if (!result.stateRoot) return {};
    return todoHolders(result.stateRoot, live.envSession(result.configDir, process.env), result.configDir);
}

function report(result) {
    const lines = ['fankeel orient — ' + result.root, ''];

    // Where the paths on the record are measured from, said before any path is
    // printed. Claims are relative to the registry, and a user reading a listing
    // of `Waypoint/...` while the registry sits somewhere else would misread
    // every path the injected block shows them.
    if (!result.stateRoot) {
        lines.push('registry: none at or above here. Starting a task creates one at ' + result.root + '.');
    } else if (path.resolve(result.stateRoot) === result.root) {
        lines.push('registry: here, ' + countLine(result));
    } else {
        lines.push('registry: ' + result.stateRoot + ', ' + countLine(result));
        lines.push('  registry paths are relative to that directory, not this one.');
    }
    lines.push('');

    const claudeFiles = claudeMdFiles(result.root, result.configDir);
    if (claudeFiles.length) {
        lines.push('claude.md:');
        lines.push(...table(claudeFiles.map((f) => [f.path, human(f.size)])));
        lines.push('');
    }

    const overlaps = overlapsIn(result.configDir);
    if (overlaps.length) {
        lines.push('overlap:');
        for (const o of overlaps) lines.push('  ' + o.plugin + ':' + o.skill + ' → ' + o.stage);
        lines.push('');
    }

    const missing = result.entries.filter((e) => !e.exists);
    const found = result.entries.filter((e) => e.exists);

    if (result.mode === 'workspace') {
        lines.push(found.length + ' under it:');
    } else if (result.mode === 'named') {
        // A heading for a table, so no table means no heading. With every named
        // path missing this stood alone over nothing, and `not found:` below
        // already lists exactly what the caller typed — the answer is whole
        // without a line introducing an empty one.
        if (found.length) lines.push('named:');
    } else {
        lines.push('one project:');
    }

    const stamp = result.now;
    lines.push(...table(found.map((e) => [
        e.rel,
        stateText(e.state),
        countText(e.count),
        ageText(e.touched, stamp),
    ])));

    // Indented into the table it truncates, and in the sentence `lib/report.js`
    // prints for every other capped list. It stood on its own below `not found:`
    // in a spelling of its own, two blocks from the rows it was counting; the
    // refactor that unified that sentence across the scanners reached the four
    // holding a copy of `section`, and this one builds its own tables.
    if (result.dropped) {
        lines.push('  ... and ' + result.dropped + ' more, not listed');
    }

    // Named but absent is the one thing here that is an error rather than a
    // finding, because the user typed it. That is also the reason this is the
    // one list here safe to cut: `present` is what the scan found, so a name
    // dropped from it is gone, while `missing` is a subset of what the caller
    // typed a moment ago and they still hold all of it. A glob missing two
    // hundred times printed one line thousands of characters long, measured
    // 2026-08-31 — rounded on purpose, because the figure moves with how long
    // the names happen to be and an exact one here would be read as current
    // long after it stopped being. The count is the answer there; the names
    // are the noise.
    //
    // The same MAX_ROWS and the same sentence as the table above. A second
    // number for a second list in one report is a number somebody has to
    // justify, and the reason beside MAX_ROWS — a listing nobody finishes is a
    // listing nobody acts on — is already about this line word for word.
    if (missing.length) {
        // Not a second blank where the heading above declined to print: the one
        // pushed ahead of it is still the last line, and two in a row read as a
        // section boundary that is not there.
        if (lines[lines.length - 1] !== '') lines.push('');
        lines.push('not found: ' + missing.slice(0, MAX_ROWS).map((e) => e.rel).join(', '));
        if (missing.length > MAX_ROWS) {
            lines.push('  ... and ' + (missing.length - MAX_ROWS) + ' more, not listed');
        }
    }

    // One target, so there is room to say what it is made of. Two or more and
    // this would be a wall of directories with no question attached.
    //
    // `insideBreakdown` records whether that happened, because it decides
    // which TODO.md the block below reads: this project's own, once there was
    // room to break it into directories, or the scan root's otherwise.
    let insideBreakdown = false;
    if (found.length === 1 && found[0].count && found[0].count.list.length) {
        const rows = topLevel(found[0].count.list);

        // Directories only. A README and a lockfile each getting a row of their
        // own buried the eight directories that are the actual answer.
        const dirs = rows.filter(([name]) => name.endsWith('/'));
        const loose = rows.length - dirs.length;

        if (dirs.length) {
            insideBreakdown = true;
            lines.push('');
            lines.push('inside it:');
            const prefix = result.mode === 'single' ? '' : found[0].rel + '/';
            lines.push(...table(dirs.slice(0, MAX_ROWS).map(([name, n]) => [prefix + name, files(n)])));
            if (loose) lines.push('  (and ' + files(loose) + ' loose at the top)');
        }
    }

    if (found.length === 1) {
        const one = found[0];

        if (one.signposts.length) {
            lines.push('');
            lines.push('read first: ' + one.signposts.join(', '));
            // Claude Code has already loaded the CLAUDE.md where it was opened.
            // In a workspace of several projects that is not this one's.
            if (one.map.length) {
                lines.push('');
                lines.push('from ' + one.base + '/CLAUDE.md:');
                for (const l of one.map) lines.push('  ' + l);
            }
        } else if (one.count && !unlisted(one.count)) {
            lines.push('');
            lines.push('read first: nothing — no CLAUDE.md, AGENTS.md or README.md here.');
        }
        // Not when the row one line above says `could not be listed`. Absence
        // read off a directory that would not open is the confident wrong answer
        // this whole report exists to stop.

        // What `/fankeel init` can offer as menu options. The project's own
        // TODO.md once this was broken down into directories of its own —
        // that breakdown is what said this is a project and not just a
        // container for one — and the scan root's otherwise, because there is
        // no more specific TODO.md this could mean.
        const todoDir = insideBreakdown ? path.resolve(result.root, one.base) : result.root;
        const todo = todoBlock(todoDir, result.now, holdersOf(result));
        if (todo) {
            lines.push('');
            lines.push(...todo);
        }
        if (one.worktrees) {
            lines.push('');
            lines.push(one.worktrees);
        }

        // What the project is in the middle of. A task started without this gets
        // designed against the branch as it was described rather than as it is.
        // The map names the commit it was written at. orient never rewrites it
        // (this file writes nothing); it says how stale the map is and survey,
        // which does write it, rebuilds past MAP_BEHIND_MAX.
        const behind = mapBehindLines(path.resolve(result.root, one.base));
        if (behind.length) {
            lines.push('');
            lines.push(...behind);
        }
        if (one.recent.length) {
            lines.push('');
            lines.push('last ' + one.recent.length + ' commits:');
            for (const line of one.recent) lines.push('  ' + line);
        }
    }

    lines.push('');
    lines.push('Pick the project from this when more than one is listed, then ask what');
    lines.push('the task is. Nothing else is declared: the files a task touches are');
    lines.push('recorded as they are edited.');

    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// A declared flag given no value comes back `true` rather than a string, so the
// default is restored by type; `strict: false` keeps an unknown flag silent,
// which is what lets `--quiet a a b` still name a, b rather than swallowing one.
function parseArgs(argv) {
    const { values, positionals } = parseArgv({
        args: argv,
        strict: false,
        allowPositionals: true,
        options: { root: { type: 'string' } },
    });
    const named = [];
    for (const raw of positionals) {
        const p = String(raw).trim();
        if (p && !named.includes(p)) named.push(p);
    }
    return { root: registry.resolveRoot(typeof values.root === 'string' ? values.root : undefined), named };
}

function main(argv) {
    const { root, named } = parseArgs(argv);
    return report(scan(root, named));
}

if (require.main === module) {
    process.stdout.write(main(process.argv.slice(2)) + '\n');
}

module.exports = { scan, report, main, parseArgs, stateText, topLevel, recent, signposts, ageText, OVERLAPS };
