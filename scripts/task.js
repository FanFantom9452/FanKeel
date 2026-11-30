#!/usr/bin/env node
'use strict';

// Writing the entry, which is the one operation that was never a script.
//
// Everything else in this plugin is: orient, survey, todo-check, style. Start
// was the model hand-writing JSON at a path it computed, under a session id it
// read out of a transcript path, with two timestamps it formatted itself — the
// most failure-prone step in the whole thing and the only one with no support.
// It failed the way unsupported steps fail: quietly, leaving no registry at all,
// and the first anybody knew was that the badge never appeared.
//
// It also took `.fankeel/.gitignore` with it. The comment on `ensureLayout` says
// that file must not depend on being remembered — and then nothing on the path a
// user actually takes called it, so `sessions/` was one `git add -A` away from
// being committed.
//
// The invariants from the skill are enforced here rather than described. A rule
// that lives only in prose is a rule that holds until the context is long.

const fs = require('node:fs');
const path = require('node:path');
const { readObject } = require('../lib/json.js');
const { posix } = require('../lib/tracked.js');
const { parseArgs: parseArgv } = require('node:util');
const { execFileSync } = require('node:child_process');

const registry = require('../lib/registry.js');
const todoFiles = require('../lib/todo.js');
const live = require('../lib/live.js');
const badge = require('../lib/badge.js');
const station = require('../lib/station.js');
const { clearEntry } = require('../lib/clear.js');
const { tokens } = require('../lib/context.js');
const { guardMode, sharedWith, worktreeOf, effectiveClaims, relPath, WORKTREE_SEGMENT, AGENT_WORKTREE_SEGMENT } = require('../lib/guard.js');
const { overlapPaths } = require('../lib/overlap.js');
const { splitAroundVerb } = require('../lib/argv.js');
const { LIST_RULE, byName: stageByName, NAMES: STAGE_NAMES, FULL_ROUTE, CLASSES, normaliseRoute, positionIn, routeForClass, classForRoute } = require('../lib/stages.js');
const profile = require('../lib/profile.js');
const { effectiveLines: preanswerRuleLines } = require('../lib/preanswer-rules.js');
const compactWindow = require('./compact-window.js');
const docs = require('../lib/docs.js');
const suite = require('../lib/suite.js');
const branchgap = require('../lib/branchgap.js');
const { handoffPath, readGate, lapsUsed, contextPath, checkoutFor, baseFor } = require('../lib/handoff.js');
const { controlRulesFor, rulesLines, SCRIPTS, PLUGIN_MARK, PLUGIN_ROOT, newestPlan, blockSizes, BLOCK_CAP } = require('../lib/render.js');
const { estimateTokens } = require('./input-check.js');
const plantasks = require('../lib/plantasks.js');
const { nearestTargets, pagesReached, renderScope, realPath, renderFileRefusal, verdictRefusal } = require('../lib/shots.js');
const { rateFor } = require('../lib/prices.js');

const PLUGIN = path.resolve(__dirname, '..');

// The plugin's own package.json version — not a commit sha, because the
// installed cache has no .git and scripts/version.js does not bake one in at
// release time.
function pluginVersion() {
    const pkg = readObject(path.join(PLUGIN, 'package.json'));
    return pkg ? pkg.version : undefined;
}

// Minutes, rounded, with hours above sixty of them. Seconds are not offered: a
// stage that took forty seconds is one nobody is asking the cost of, and a
// second-precision figure invites reading noise as signal.
const mins = (ms) => {
    const m = Math.round(ms / 60000);
    if (m < 60) return m + 'm';
    const h = Math.floor(m / 60);
    return h + 'h' + (m % 60 ? (m % 60) + 'm' : '');
};

const GUARDS = ['ask', 'deny', 'off'];

// `stay`: the work stays on the branch it was done on and nothing reaches the
// base — docs/99-archive/2026-11-16-branch-gap-design.md §3.
const LAND_VERBS = ['merge', 'pr', 'keep', 'direct', 'stay'];

// A refusal is often two sentences: what was wrong, and what to do instead.
// Named because it is built into message strings all through this file.
const NL = String.fromCharCode(10);

// A route this long is real spend on the controller alone: four or more
// stages of dispatching, relaying and asking, on whatever model the session
// happens to be running. `sonnet` is cheap enough that the difference is
// worth a line, and the ratio is computed from `lib/prices.js` at call time
// rather than written down here, so a rate change does not leave a stale
// number in this file.
const LONG_ROUTE = 4;
function modelHint(route) {
    if (!Array.isArray(route) || route.length < LONG_ROUTE) return null;
    const sonnet = rateFor('claude-sonnet-5');
    const opus = rateFor('claude-opus-5');
    const ratio = sonnet && opus && opus.input ? sonnet.input / opus.input : null;
    return route.length + ' stages: /model sonnet for the controller'
        + (ratio ? ' — sonnet runs at ' + ratio + 'x opus, per token' : '');
}

// The main session's effort, suggested per stage. Printed on `start` and
// `stage` only — never injected, so it costs the 2400-character block nothing,
// and it is advice: the plugin cannot set a session's effort. Architectural
// design and plan reason about structure; everything else is medium.
function effortHint(cls, stage) {
    const heavy = cls === 'architectural' && (stage === 'design' || stage === 'plan');
    return 'effort: ' + (heavy ? 'xhigh' : 'medium') + ' suggested for the main session at ' + stage + ' — the plugin cannot set it';
}

// The badge is written here as well as by the hook, and the reason is a full
// prompt of latency otherwise.
//
// The hook runs on UserPromptSubmit, which is *before* the turn that creates the
// entry. So starting a task wrote nothing to the statusline: the flag only
// appeared when the user submitted their next prompt, and until then turning the
// mode on looked exactly like failing to turn it on. Someone watching for the
// badge concludes it is broken, and they are not being unreasonable.
//
// The hook still owns the badge from then on, because only the hook knows about
// a collision that appeared after this ran. This is the first value, not the
// authority.
function claudeDir(opts) {
    if (opts && opts.claudeDir) return opts.claudeDir;
    return profile.configDirOf();
}

function showBadge(opts, sessionId, word, data, root, refresh) {
    const dir = claudeDir(opts);
    if (!dir) return;
    try {
        badge.writeBadge(dir, sessionId, word);
    } catch (e) { /* housekeeping; never worth failing a write that succeeded */ }
    if (!data) return;
    // The lead line carries what a one-word badge cannot: which task, how far
    // along its own route, and who else is in the way. Written from the same
    // place so the two can never disagree about the stage.
    try {
        const at = positionIn(data.route, data.stage) || {};
        badge.writeLead(dir, sessionId, {
            // Not the word above. That one is whatever a shared line has room
            // for, and on a collision it is `clash` — which here would repeat
            // what `others` already says while destroying the one fact with
            // nowhere else on this line to live. `hooks/inject.js` computes it
            // the same way and for the same reason, and TokenBar agrees: both
            // ports take the rail's alarm from `others`, never from this.
            word: badge.badgeWord(data.stage, false),
            step: at.step,
            steps: at.steps,
            title: data.task,
            where: registry.claimsOf(data).join(' '),
            // The mode rather than the field, for the reason `hooks/inject.js`
            // writes the same thing: since the default became `ask` the field is
            // empty on exactly the sessions the guard is loudest on.
            guard: guardMode(data) || '',
            others: data.others > 0 ? data.others : '',
            root,
        });
    } catch (e) { /* housekeeping */ }
    if (refresh !== false) refreshStation(dir, root);
}

function hideBadge(opts, sessionId, root, refresh) {
    const dir = claudeDir(opts);
    if (!dir) return;
    try {
        badge.clearBadge(dir, sessionId);
        badge.clearLead(dir, sessionId);
    } catch (e) { /* housekeeping */ }
    if (refresh !== false) refreshStation(dir, root);
}

// The page is rewritten wherever the entry changes — every verb goes through
// one of the two badge writers above — so it is current when the user opens
// it, not only when a session ends. `note` and `next` move no row the summary
// shows and go through neither; the next verb catches the page up.
function refreshStation(dir, root) {
    try {
        station.write({ configDir: dir, root, plugin: PLUGIN });
    } catch (e) { /* housekeeping; never worth failing a write that succeeded */ }
}

function fail(message) {
    process.stdout.write(message + '\n');
    process.exit(1);
}

// Comma or newline separated, whichever the caller found easier to pass through
// a shell. Empty pieces are dropped rather than stored as blank entries that
// would match nothing and read as a declared path.
function splitScope(raw) {
    return String(raw || '')
        .split(/[,\n]/)
        .map((s) => s.trim().replace(/\\/g, '/').replace(/\/+$/, ''))
        .filter(Boolean);
}

// Every string flag, and the key it lands on. Only `--claude-dir` differs from
// its own name, which is why this is a table rather than `arg.slice(2)`.
const STRING_FLAGS = {
    session: 'session',
    root: 'root',
    task: 'task',
    project: 'project',
    class: 'class',
    route: 'route',
    'claude-dir': 'claudeDir',
    todo: 'todo',
    drop: 'drop',
    render: 'render',
    run: 'run',
    // `land merge --from <branch>`: the branch land.js merge --branch merged.
    from: 'from',
    // `down --reason "<words>"`: why the task stopped, kept on the entry as downReason (group F2 shows it on the card).
    reason: 'reason',
};

// `strict: false` keeps an unknown flag silent. A declared flag given no value
// comes back `true` rather than a string, and that is the refusal below: a flag
// typed with nothing after it is a mistake worth naming, not a default worth
// guessing at.
//
// It is given the flags alone, never the whole argv — which is what stops a note
// from being read as one. `--force` and `--all` are the exceptions and stay on
// the whole argv: both are boolean, so neither spends a token nor can swallow
// the word this split exists to keep, and the peel may have left one among the
// user's words on purpose. `note --force` records `--force`; `clear <id>
// --force` still forces, and `show --all` still lists the whole registry.
function parseArgs(head, whole) {
    const options = {};
    for (const flag of Object.keys(STRING_FLAGS)) options[flag] = { type: 'string' };
    // The one repeatable flag: `start --todo a-1 --todo a-2` links both entries.
    options.todo = { type: 'string', multiple: true };

    const { values } = parseArgv({ args: head, strict: false, allowPositionals: true, options });
    const opts = {};
    for (const [flag, key] of Object.entries(STRING_FLAGS)) {
        if (values[flag] === undefined) continue;
        if (flag === 'todo') {
            if (values.todo.some((v) => typeof v !== 'string' || !v.trim())) fail('--todo needs an entry id.');
            opts.todo = [...new Set(values.todo.map((v) => v.trim()))];
            continue;
        }
        if (typeof values[flag] !== 'string') fail('--' + flag + ' needs a value.');
        opts[key] = values[flag];
    }
    if (whole.includes('--force')) opts.force = true;
    if (whole.includes('--all')) opts.all = true;
    if (whole.includes('--default')) opts.default = true;
    if (whole.includes('--confirm')) opts.confirm = true;
    if (whole.includes('--push')) opts.push = true;
    if (whole.includes('--no-push')) opts.push = false;
    if (whole.includes('--from-gate')) opts.fromGate = true;
    if (whole.includes('--handoff')) opts.handoff = true;
    return opts;
}

// The root the hooks would resolve, resolved the same way. Two answers here
// would be two registries, and the one the user is shown would not be the one
// the badge reads.
function rootOf(opts) {
    if (opts.root) return registry.resolveRoot(opts.root);
    return registry.rootFor({ cwd: process.cwd(), session: opts.session });
}

// The one chokepoint every subcommand passes through, and the only way a wrong id
// ever reaches the registry: somebody typed it here.
//
// An entry written under an id no hook reads is invisible in the direction that
// costs most. Every hook goes quiet on a miss, correctly — a miss is what a
// session that never used the plugin looks like, which is nearly always what it
// is. One real session spent two hours that way, its id taken off a background
// task's output directory, which carries a session id in exactly this shape and
// not always this session's.
//
// `runningSessions` returning null is the directory being unreadable, and that
// allows: a refusal must never come from a failed measurement, which is the rule
// `isLive` already keeps.
//
// An empty list allows too, and that took a second reading to see. The id being
// checked is this session's own, so a scan that found nobody found nobody
// *including the caller* — and this session is demonstrably running, because it
// is the one asking. `lib/live.js:124` states the same rule for the same
// directory: `readLive` returns `known: false` when the scan cannot see the
// session doing the scanning, and draws no conclusion from it. This drew one,
// and it gates every command, so the cost of being wrong was the whole plugin
// refusing to run with a message saying the id does not exist.
//
// What is fatal is a scan that found somebody else and not this id. That is the
// failure it was built for — an id off a background task's output directory,
// while real sessions were listed beside it.
//
// `adopt`, `take`, `clear` and `release` take the other session's id positionally
// rather than through `--session`, so a dead neighbour is still reachable — which
// is the whole point of those commands.
function requireSession(opts) {
    const id = opts.session;
    if (!id) fail('--session <id> is required. The /fankeel prompt makes the hook say it; use that one.');
    if (!registry.sessionPath(process.cwd(), id)) fail('Not a session id: ' + id);
    const rows = live.runningSessions(live.liveConfigDir());
    if (rows && rows.length && !rows.some((row) => row.sessionId === id) && live.envSession(live.liveConfigDir(), process.env) !== id) {
        const lines = ['No running Claude Code session has the id ' + id + '.' + (process.env.CLAUDE_CODE_SESSION_ID ? ' This shell belongs to ' + process.env.CLAUDE_CODE_SESSION_ID + '.' : ''), ''];
        lines.push('  running now:');
        for (const row of rows) lines.push('    ' + row.sessionId + (row.cwd ? '   ' + row.cwd : ''));
        lines.push('');
        lines.push('An entry written under that id is one no hook would ever read, and every');
        lines.push('hook is silent about a miss — so the mode would look on and do nothing.');
        lines.push('A path on screen carries a session id in the same shape and it is not');
        lines.push('always this one. The /fankeel prompt makes the hook say which it is.');
        fail(lines.join('\n'));
    }
    return id;
}

const now = () => new Date().toISOString();

// A record is a file anything can have written to, so a field expected to be a
// map of stages may be a string, a list or missing. An empty object reads the
// same as an empty map everywhere it is used, which is what makes the caller a
// loop rather than a loop inside a guard.
const plainMap = (v) => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};

// `id：title` for each entry id, where the project keeps entry files; null in
// TODO.md mode, which has no ids to title. An id whose file is gone prints bare,
// and so does every id when the folder cannot be read: a title is a courtesy, and
// `start` and `stage land` have work to do whether or not it can be printed.
function titledIds(dir, ids) {
    if (!todoFiles.folderOf(dir)) return null;
    let loaded;
    try {
        loaded = todoFiles.load(dir);
    } catch (e) {
        return ids.slice();
    }
    const titles = new Map(loaded.entries.concat(loaded.done).map((e) => [e.id, e.title]));
    return ids.map((t) => (titles.get(t) ? t + '：' + titles.get(t) : t));
}

function describe(root, sessionId, data) {
    const lines = [];
    lines.push('task:  ' + (data.task || 'untitled'));
    const route = normaliseRoute(data.route) || FULL_ROUTE;
    const at = positionIn(route, data.stage);
    lines.push('stage: ' + (data.stage || '?') + (at ? '  (' + at.step + ' of ' + at.steps + ')' : '')
        + (data.active === true ? '' : '  (stood down)'));
    lines.push('route: ' + route.map((r) => (r === data.stage ? '[' + r + ']' : r)).join(' → '));
    const project = registry.projectOf(data);
    if (project) lines.push('project: ' + project);
    const todo = registry.todosOf(data);
    if (todo.length) {
        const named = titledIds(projectRootFor(root, { project: data.project }), todo);
        if (named) lines.push('todo:', ...named.map((t) => '  ' + t));
        else lines.push('todo: ' + todo.join(', '));
    }
    const claims = registry.claimsOf(data);
    if (claims.length) lines.push('touched: ' + claims.join(', '));
    const wt = worktreeOf(data);
    if (wt) lines.push('worktree: ' + wt.path + ' (' + wt.branch + ')');
    // Only the stages this route holds, in the order it runs them, and only the
    // ones sampled more than once. A stage with one sighting has no distance to
    // report and is left out rather than shown as zero.
    const burn = route.map((r) => [r, registry.burnOf(data, r)]).filter((pair) => pair[1]);
    if (burn.length) lines.push('burn:  ' + burn.map((pair) => pair[0] + ' ' + tokens(pair[1])).join(', '));
    // Same rule as the burn line above: only the stages this route holds, in the
    // order it runs them, and only the ones with a distance to report. The wait
    // is shown inside the total rather than beside it, because it is part of that
    // number and not another one.
    const clock = route.map((r) => [r, registry.clockOf(data, r), registry.waitedOf(data, r)])
        .filter((row) => row[1]);
    if (clock.length) {
        lines.push('time:  ' + clock.map((row) => row[0] + ' ' + mins(row[1])
            + (row[2] ? ' (' + mins(row[2]) + ' waiting)' : '')).join(', '));
    }
    // Always, not only when the field is set. It was a line that appeared when
    // somebody opted in; the same test now hides it on every session running the
    // default, which is the one state worth confirming out loud.
    lines.push('guard: ' + (guardMode(data) || 'off'));
    if (data.next) lines.push('next:  ' + data.next);
    const notes = registry.notesOf(data);
    if (notes.length) {
        lines.push('notes:');
        for (const n of notes) lines.push('  - ' + n);
    }
    lines.push('file:  ' + registry.sessionPath(root, sessionId));
    return lines;
}

// Other live sessions holding a file this one has touched. Said as the badge is
// written rather than waiting for the next prompt, because the statusline is
// where anybody looks for it and the hook only runs on the next one.
//
// Liveness is measured here for the same reason the hook measures it. This is
// the second badge writer, and an unfiltered count paints `clash` off a session
// whose process has already exited — which the next prompt then silently takes
// back. Two writers disagreeing about one neighbour is the contradiction this
// design exists to end, not to relocate.
function collisions(root, sessionId, data) {
    const out = [];
    const liveState = live.readLive(live.liveConfigDir(), sessionId);
    const now = Date.now();
    const alive = registry.readActive(root).filter((o) => o.sessionId !== sessionId
        && live.isLive(liveState, o.sessionId, o.data && o.data.configDir)
        && !live.presumedGone(liveState, o.sessionId, o.data && o.data.configDir, o.data, now));
    for (const other of alive) {
        const shared = sharedWith(data, other, alive).clash;
        if (shared.length) out.push({ task: other.data.task || 'untitled', shared });
    }
    return out;
}

// `updated` rather than `started`, because it is written on every prompt and so
// says when the task was last worked on, which is what a person scanning a month
// of them is looking for. An absent or unparseable one sorts to the bottom
// instead of throwing: an entry with no timestamp is one nothing ever touched.
const stampOf = (data) => Date.parse(data && data.updated) || 0;

// Where a row stops. The other axis of the cap `--all` removed: the rows are
// uncapped because a flag named `--all` promising every entry and printing 25 was
// the bug, and it never promised every character. The task is the last column and
// the only one with no width of its own, so it is the only one that can push a
// row past the terminal — and a wrapped row's second line starts at column 0,
// where it reads as a row of its own and the date column stops being scannable.
// Measured on this repository: 32 of 56 rows over 100 characters, the widest 189,
// while the median task ran 68.
//
// The bound is on the line rather than on the task, because the columns ahead of
// the task may yet change width and `room` is measured off the ones actually
// rendered rather than counted here.
//
// 120 and not 100. The head measures 34 characters, so 100 left the task 62 —
// and the median task on this registry is 68, which put more than half the rows
// through the ellipsis. The 80-column argument that picked 100 does not survive
// the arithmetic: a 100-character row already wraps at 80, so widening it gives
// up nothing that was being held.
const LINE_MAX = 120;

// One line, because there are fifty of these. Date, the stage it reached, what
// it cost, then the task — the task last so the columns before it stay aligned,
// which is also what makes it the one column a bound can be spent on.
//
// The two figures are sums over the route rather than the per-stage breakdown
// `describe` prints. A breakdown is what you want for the one entry a session
// owns; a listing wants the number you can compare between two rows. Both are
// null for a stage sampled once, so a task too short to be sampled twice shows a
// dash — which is the honest answer where a zero would not be.
function entryLine(data) {
    const route = normaliseRoute(data.route) || FULL_ROUTE;
    const sum = (of) => route.reduce((total, r) => total + (of(data, r) || 0), 0);
    const burned = sum(registry.burnOf);
    const spent = sum(registry.clockOf);
    const head = [
        String(data.updated || '').slice(0, 10).padEnd(10),
        String(data.stage || '?').padEnd(7),
        (burned ? tokens(burned) : '—').padStart(6),
        (spent ? mins(spent) : '—').padStart(5),
    ].join('  ');
    // Two for the indent `cmdShow` adds as it pushes the line, two for the
    // separator this function adds before the task.
    //
    // Floored, and at 1 rather than 0. `padEnd` widens a short `stage` and never
    // narrows a long one, so an entry written by hand can render a head wider
    // than the whole bound — and a negative `room` reaching `slice` below would
    // count from the far end of the task and print all but the last few
    // characters of it, which is the opposite of what the arithmetic asked for.
    // A floor of 0 has the same fault one step later, at `room - 1`.
    const room = Math.max(LINE_MAX - 2 - head.length - 2, 1);
    const task = data.task || 'untitled';
    // `trimEnd` because a cut that lands on a space would otherwise render as a
    // word floating clear of its own ellipsis.
    return head + '  '
        + (task.length > room ? task.slice(0, room - 1).trimEnd() + '…' : task);
}

function cmdShow(root, opts) {
    const lines = ['fankeel — registry at ' + root];
    const active = registry.readActive(root);
    // `--session` is optional here: without one this is a listing of the whole
    // registry, and there is nothing to be wrong about. With one it is a claim to
    // *be* that session, and a claim no running process backs is exactly what
    // `requireSession` refuses. It is checked here rather than left out because
    // `show` was the first command carrying the wrong id in the session this was
    // built for — a whole command before the entry was written under it.
    const id = opts.session ? requireSession(opts) : null;

    if (!fs.existsSync(registry.stateDir(root))) {
        lines.push('');
        lines.push('No registry here yet. `start` creates one.');
        return lines.join('\n');
    }

    const mine = id ? registry.readSession(root, id) : null;
    lines.push('');
    if (mine && mine.active === true) {
        lines.push('this session:');
        for (const line of describe(root, id, mine)) lines.push('  ' + line);
    } else if (mine) {
        lines.push('this session: an entry that was stood down.');
    } else {
        lines.push('this session: no entry — not in the mode.');
    }

    // A hand-off first, live or not: the user asked for the move, and the
    // window it came from may well still be open. /fankeel offers Adopt for
    // it as option one, and the user still confirms.
    const handed = active.filter((e) => e.sessionId !== id && registry.handoffOf(e.data));
    if (handed.length) {
        lines.push('');
        lines.push('handed off — offer Adopt first, naming the task:');
        for (const h of handed) {
            const age = registry.ageText({ updated: h.data.handoff }, Date.now());
            lines.push('  - ' + (h.data.task || 'untitled') + ' @ ' + (h.data.stage || '?')
                + (age ? '  (handed off ' + age + ' ago)' : ''));
            lines.push('    next:  ' + registry.nextOf(h.data));
            lines.push('    ' + h.sessionId);
        }
    }
    const shown = new Set(handed.map((e) => e.sessionId));

    // The header says live, so the list has to mean it. With no --session there
    // is no id to self-check against, `readLive` reports unknown, and unknown is
    // every entry — the same loud side every other reader of this falls back to.
    //
    // Except for an entry recording a config dir of its own: that one is measured
    // against its own directory, where the self-check here has nothing to say
    // either way. A session in another config dir is the case this list was
    // silently wrong about, so a real answer beats the fallback.
    const liveState = live.readLive(live.liveConfigDir(), id);
    const others = active.filter((e) => e.sessionId !== id && !shown.has(e.sessionId)
        && live.isLive(liveState, e.sessionId, e.data && e.data.configDir)
        && !live.presumedGone(liveState, e.sessionId, e.data && e.data.configDir, e.data, Date.now()));
    if (others.length) {
        lines.push('');
        lines.push('other live sessions:');
        for (const other of others) {
            const claims = registry.claimsOf(other.data).join(', ');
            const stale = registry.isStale(other.data, Date.now())
                ? '  (last seen ' + registry.ageText(other.data, Date.now()) + ' ago)'
                : '';
            lines.push('  - ' + (other.data.task || 'untitled') + ' @ ' + (other.data.stage || '?')
                + (claims ? '  (touched: ' + claims + ')' : '') + stale);
            lines.push('    ' + other.sessionId);
        }
    }
    // Everything above filters on `active === true`, and nothing in this file
    // ever deletes an entry — `down` and `clear` both deactivate. So a task
    // stood down last month sits in this directory with its route, the stage it
    // reached and what it cost, and until this flag it had no reader anywhere:
    // not `show`, not `/fankeel`, not the injected block.
    //
    // Newest first, which is deliberately not the read order. `readAll` sorts by
    // session id so two runs render the same lines; a person scanning a month of
    // finished tasks wants the recent end, and the id says nothing about when.
    if (opts.all === true) {
        const { entries, unreadable } = registry.readAll(root, { shelf: true });
        // Not named `live`: that is the module holding `isLive`, and shadowing it
        // inside a function that measures liveness twenty lines above is a trap
        // for whoever edits this next. These are active entries, which is a
        // different claim — `--all` never asks the operating system anything.
        const open = entries.filter((e) => e.data.active === true).length;
        lines.push('');
        lines.push('every entry:  ' + (entries.length + unreadable) + ' total — '
            + open + ' active, ' + (entries.length - open) + ' stood down, '
            + unreadable + ' unreadable');
        // Uncapped on purpose. This was 25, borrowed from `scripts/survey.js` —
        // but 25 is that script's DEFAULT_MAX, what it prints with no flag, and
        // its own `--all` sets the cap to Infinity. Borrow the other half if you
        // come back to this. Why the header line is the bound instead:
        // docs/registry.md.
        //
        // The rows are what is uncapped. Each one is still bounded at `LINE_MAX`,
        // which is the axis uncapping this exposed rather than a cap creeping
        // back: thirty more rows arrived on a column that wraps.
        const rows = entries.slice().sort((a, b) => stampOf(b.data) - stampOf(a.data));
        for (const row of rows) lines.push('  ' + entryLine(row.data));
    }
    return lines.join('\n');
}

// docs/90-agent/plans/2026-09-30-init-design.md §2: the task's own project,
// checked once here rather than on every prompt, and never the workspace root
// above it unless that root is the project. Null when it passes, when the
// profile says `init.skip`, or when the check itself fails to run.
function onboardLine(projectRoot, configDir) {
    let r;
    try {
        r = require('../lib/onboard.js').cheap(projectRoot, configDir);
    } catch (e) {
        return null;
    }
    if (!r || r.skipped || !r.failing.length) return null;
    const where = posix(projectRoot);
    return 'onboard: ' + where + ' — ' + r.failing.join('; ') + '; Skill fankeel-init --root ' + where + ' before survey';
}

// A project whose open TODO entries predate the current format, named at
// start so the next session does not find out by a refused close. Null when
// nothing is pending or when the check cannot run: start never fails on it.
function upgradeLine(projectRoot) {
    try {
        const found = require('./upgrade.js').steps(projectRoot, path.join(__dirname, '..'));
        if (!found.length) return null;
        return 'upgrade: ' + posix(projectRoot) + ' — ' + found.map((s) => s.what).join('; ')
            + '; run node <plugin>/scripts/upgrade.js';
    } catch (e) {
        return null;
    }
}

// ask-2: an entry with no task on it — the `/fankeel` prompt's init entry or
// judge.js open's ask entry (lib/stages.js ASK) — is a placeholder that
// `start` and `adopt` take over rather than a task to stand down.
function placeholder(entry) {
    return Boolean(entry) && !entry.task && (entry.stage === 'init' || entry.stage === 'ask');
}

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §1: how hard a
// task is, for analysis only. A class someone said (--class, class.default,
// or a preset route) is the tier; a task started on a TODO list is a patrol,
// its own bucket; anything else is read off the heaviest stage on the route.
// Never written into `class`: lib/render.js dispatchFor reads that to raise
// the implementer's floor, and a derived tier there would change dispatch.
function tierFor({ cls, todo, route }) {
    const said = String(cls || '').trim().toLowerCase();
    if (said && CLASSES[said]) return { tier: said, tierFrom: 'class' };
    if (Array.isArray(todo) && todo.length) return { tier: 'patrol', tierFrom: 'todo' };
    const stages = normaliseRoute(route) || FULL_ROUTE;
    if (stages.includes('plan') || stages.includes('audit')) return { tier: 'architectural', tierFrom: 'route' };
    if (stages.includes('design')) return { tier: 'bounded', tierFrom: 'route' };
    return { tier: 'spike', tierFrom: 'route' };
}

function cmdStart(root, opts) {
    const id = requireSession(opts);
    const existing = registry.readSession(root, id);
    // This session's own placeholder — the init entry the `/fankeel` prompt
    // writes, or the ask entry judge.js open writes — is what `start` waits for.
    const initOnly = placeholder(existing);
    if (existing && existing.active === true && !initOnly) {
        fail('This session already owns an active task: ' + (existing.task || 'untitled')
            + '\nCarry on, or stand it down first. Starting again would overwrite it.');
    }
    if (!opts.task || !String(opts.task).trim()) fail('--task "<one line>" is required.');

    // Optional, and coarse: it names the repository, which is all `lib/docs.js`
    // ever read out of the field it replaces. The registry root is a legitimate
    // answer and a session opened inside a project already implies one, so an
    // absent project is not a refusal.
    const project = splitScope(opts.project)[0];
    // record-6: with a project list beside the registry (lib/projects.js),
    // a name neither on it nor a directory under the root is refused, with
    // the closest name. No list, no refusal: the default stays the
    // warn-and-fall-back lib/docs.js projectRootsFor has always done.
    const projectList = require('../lib/projects.js');
    const listed = projectList.readProjects(root);
    if (project && listed && !projectList.rowFor(listed, project) && !fs.existsSync(path.resolve(root, project))) {
        const near = projectList.closest(project, listed.map((r) => r.name).concat(projectList.diskNames(root)));
        fail('--project ' + project + ': not on ' + posix(projectList.listPath(root)) + ' and no such directory under ' + posix(root)
            + (near ? NL + 'closest: ' + near : ''));
    }

    // The route this task will take. Not every task is six stages: a typo fix is
    // `build,verify` and a documentation sweep is `survey,audit,land`. A fixed
    // six makes the progress indicator lie in both directions, so it is chosen
    // per task and only checked for being a route at all.
    // A class is the route said out loud. Both at once is refused rather than
    // ranked: whichever one lost would be a decision the user made and cannot
    // see, and this is the field the progress indicator is drawn from.
    if (opts.class && opts.route) {
        fail('--class or --route, not both. A class already names a route.');
    }
    // Read early: the class default lives in the same profile as guard, and
    // the class decides the route before anything else below needs one.
    const prof = profile.read(projectRootFor(root, opts), claudeDir(opts));
    let cls = opts.class;
    let classFromProfile = false;
    if (!cls && !opts.route && prof.values['class.default']) {
        cls = prof.values['class.default'];
        classFromProfile = true;
    }
    let route;
    if (cls) {
        route = routeForClass(cls);
        if (!route) {
            fail('Not a class: ' + cls + NL
                + Object.keys(CLASSES).map((c) => '  ' + c + '  ' + CLASSES[c].means).join(NL));
        }
    } else {
        route = opts.route ? normaliseRoute(splitScope(opts.route)) : FULL_ROUTE.slice();
    }
    if (!route) {
        fail('--route must be stages from: ' + STAGE_NAMES.join(', ')
            + NL + 'No repeats, and land last if it is there at all.');
    }

    // A TODO id another live (or handed-off) session already linked is refused
    // here, before any entry or worktree exists; every held id is named at once
    // so a patrol can rerun with the rest. Two starts in the same instant both
    // pass: accepted, no lock.
    if (opts.todo && opts.todo.length && opts.force !== true) {
        // task-6: a neighbour whose entry names no configDir is looked for
        // under the config dir this command was given — --claude-dir, else
        // the environment's (claudeDir) — not CLAUDE_CONFIG_DIR alone, or a
        // --claude-dir run never sees the session that holds the id.
        const held = require('../lib/todoholders.js').todoHolders(root, id, claudeDir(opts));
        const byHolder = new Map();
        for (const t of opts.todo) {
            if (!held[t]) continue;
            if (!byHolder.has(held[t].sessionId)) byHolder.set(held[t].sessionId, { task: held[t].task, ids: [] });
            byHolder.get(held[t].sessionId).ids.push(t);
        }
        if (byHolder.size) {
            fail('refused: ' + [...byHolder].map(([sid, h]) => h.ids.join(', ') + ' held by live session '
                + sid.slice(0, 8) + ' (' + h.task + ')').join('; ') + '. Drop them, or --force.');
        }
    }

    const stamp = now();
    const data = {
        task: String(opts.task).replace(/\s+/g, ' ').trim(),
        // Dropped from the JSON when undefined, the same way `class` is. No
        // `claims` key at all: nothing has been edited yet, and an empty list
        // written here would be the declaration this replaced under a new name.
        project,
        // The TODO entries this task means to close, by id; `stage land`
        // prints the `todo.js done` line for each.
        todo: opts.todo && opts.todo.length ? opts.todo : undefined,
        route,
        class: cls ? String(cls).trim().toLowerCase() : undefined,
        // The class said on this command line, and only that one: the floor a
        // later `route` may add to and never drop below. A profile default or a
        // hand-written route is not a decision anyone said, so it sets none.
        floor: opts.class ? String(opts.class).trim().toLowerCase() : undefined,
        // §1: every task has a tier, however it started; `class` above is
        // left exactly as it was.
        measure: tierFor({ cls, todo: opts.todo, route }),
        // Which registry answers "is that session still running". Only this
        // session knows, and a reader under a different CLAUDE_CONFIG_DIR has no
        // way to guess it — without this it judged a running neighbour dead.
        //
        // `liveConfigDir`, not `claudeDir`: this names where the liveness file
        // is, and liveness is read from CLAUDE_CONFIG_DIR. `--claude-dir` moves
        // the badge and nothing else.
        configDir: live.liveConfigDir() || undefined, host: live.liveHostId() || undefined,
        // The Claude Desktop worktree this session runs in, relative to the
        // root: its stage agents write their handoffs there (lib/handoff.js).
        checkout: checkoutFor(root, registry.launchRoot()) || undefined,
        // The plugin's own package.json version at the moment this ran. Only
        // the version number: the installed cache has no .git for a commit
        // sha, and scripts/version.js does not bake one in at release time.
        version: pluginVersion(),
        stage: route[0],
        active: true,
        started: stamp,
        updated: stamp,
    };

    // The profile is the user's standing answer, written once with
    // `profile set guard`; applying it here is executing that instruction,
    // not the script choosing a mode — which is what invariant 6 forbids.
    if (prof.sources.guard && prof.sources.guard !== 'builtin') data.guard = prof.values.guard;

    // Every other profile key whose source is not `builtin`, snapshotted the
    // same way `guard` is above but into its own field: `guard` stays where
    // existing readers expect it, and this is additive rather than a
    // replacement for it.
    const profileSnapshot = {};
    for (const key of Object.keys(profile.KEYS)) {
        if (key === 'guard') continue;
        if (prof.sources[key] && prof.sources[key] !== 'builtin') profileSnapshot[key] = prof.values[key];
    }
    if (Object.keys(profileSnapshot).length) data.profile = profileSnapshot;

    // Its own checkout, where the profile asks for one. A git that refuses
    // leaves the task on the main tree and says why, rather than refusing it.
    let worktreeNote = null;
    let sweepNote = null;
    // docs/99-archive/2026-10-02-worktree-habit-design.md §2: `true`
    // always, `bounded` / `architectural` from that class up, decided once
    // here from the class the task starts at.
    if (profile.wantsWorktree(prof.values.worktree, cls || classForRoute(route))) {
        // worktree-2: already in a Claude Desktop worktree, handoffs live in data.checkout
        // (lib/handoff.js baseFor); a second fk/ tree would put survey.md where hooks/gate.js does not look.
        if (data.checkout) worktreeNote = 'worktree: not opened — already in ' + data.checkout;
        else {
            const made = openWorktree(root, projectRootFor(root, opts), id);
            sweepNote = made.sweepNote;
            if (made.worktree) data.worktree = made.worktree;
            else worktreeNote = 'worktree: not opened — ' + made.error;
        }
    }

    // §4 of docs/99-archive/2026-11-16-branch-gap-design.md: a task on the
    // main tree starts knowing which branch it is on and how far that is from
    // base. A branch declared in branch.theme is a theme line on purpose, so it
    // gets the distance line and no question.
    const branchLines = [];
    if (!data.worktree) {
        const branchgap = require('../lib/branchgap.js');
        const g = branchgap.gap(projectRootFor(root, opts));
        if (g) {
            data.branch = { name: g.branch, base: g.base, ahead: g.ahead, behind: g.behind };
            branchLines.push(branchgap.line(g));
            const themes = profile.parseBranchTheme(prof.values['branch.theme'] == null ? null : String(prof.values['branch.theme'])) || [];
            if (g.branch && g.base && g.branch !== g.base && !themes.some((t) => t.branch === g.branch)) {
                branchLines.push('ask: 切回 ' + g.base + ' 或疊在 ' + g.branch + ' 上');
            }
        }
    }

    // `replace` rather than `update`: this record was built from scratch a few
    // lines up, so there is nothing of anyone else's in the file to preserve.
    // What the lock buys is that a hook firing on the prompt that ran this
    // command waits rather than being overwritten.
    //
    // The already-active check above still sits outside it, so two `start`s for
    // one session id could both pass it. That is a different race and a rarer
    // one — a session cannot run two commands at once — and closing it would
    // mean refusing from inside the lock, where `fail` exits without releasing.
    // The first stage gets the same stamp every later one does, taken from the
    // record's own `started` rather than a fresh reading: `windowsFrom` runs the
    // first window from -Infinity so bucketing does not need it, but `clockOf`
    // does, and without it the opening stage's duration was the gap between two
    // hook sightings rather than how long the stage ran.
    registry.stampEntry(data, route[0], Date.parse(stamp));

    if (!registry.replace(root, id, data)) fail('Could not write the entry under ' + root);
    // Override files `profile set agent.<name>.*` wrote carry the plugin
    // version they were copied from; one from another version has a stale
    // body, so it is rewritten here, once, from the plugin's current file.
    const agentfile = require('../lib/agentfile.js');
    const cfgDir = claudeDir(opts);
    const refreshed = agentfile.refresh({
        pluginRoot: PLUGIN,
        version: pluginVersion(),
        targets: [
            { profileFile: profile.projectFile(projectRootFor(root, opts)), agentsDir: path.join(projectRootFor(root, opts), '.claude', 'agents') },
            cfgDir ? { profileFile: profile.machineFile(cfgDir), agentsDir: path.join(cfgDir, 'agents') } : null,
        ],
    });

    // No collision check here, because there is nothing yet to collide. A task
    // holding no file overlaps no file, and the first edit is where the question
    // gets asked — by the guard, before the write, over a path both sides hold.
    showBadge(opts, id, badge.badgeWord(data.stage, false), data, root);

    const lines = ['fankeel — started, at ' + data.stage
        + (data.class ? '   class: ' + data.class + (classFromProfile ? ' (profile)' : '') : '')
        + '   route: ' + route.join(' → ')];
    const skippedStages = FULL_ROUTE.filter((s) => !route.includes(s));
    if (skippedStages.length) lines.push('skipping: ' + skippedStages.join(', ') + ' — say which and why');
    const hint = modelHint(route);
    if (hint) lines.push(hint);
    lines.push(effortHint(data.class || classForRoute(route), data.stage));
    for (const l of branchLines) lines.push(l);
    lines.push('');
    for (const line of describe(root, id, data)) lines.push('  ' + line);
    if (worktreeNote) lines.push('  ' + worktreeNote);
    if (sweepNote) lines.push('  ' + sweepNote);
    // docs-17: the project keeps a registry of its own under this one; the
    // two never see each other's sessions (lib/projects.js twoRegistries).
    const twoBooks = projectList.twoRegistries(root, projectRootFor(root, opts));
    if (twoBooks) lines.push('  ' + twoBooks);
    for (const f of refreshed) lines.push('  agent file: rewritten for ' + pluginVersion() + ' → ' + f);
    if (prof.sources.guard && prof.sources.guard !== 'builtin') lines[lines.findIndex((l) => l.startsWith('  guard:'))] += ' (profile)';

    // Only when the project has never answered anything — a project with a
    // file that merely lacks `class.default` already made a choice about
    // something, and this is not a nag for the fields it left out.
    if (!fs.existsSync(profile.projectFile(projectRootFor(root, opts)))) {
        const { values: suggested, evidence } = profile.suggest(projectRootFor(root, opts), root);
        lines.push('');
        lines.push('No profile.json for this project yet — suggested from its history:');
        for (const e of evidence) lines.push('  ' + e);
        const keys = Object.keys(suggested);
        if (keys.length) {
            for (const k of keys) {
                lines.push('  node ' + __filename + ' profile set ' + k + ' ' + profile.shellWord(suggested[k])
                    + (opts.project ? ' --project ' + opts.project : ''));
            }
        } else {
            lines.push('  nothing the history answers');
        }
    }

    lines.push('');
    const onboard = onboardLine(projectRootFor(root, opts), claudeDir(opts));
    if (onboard) lines.push(onboard);
    const upgrade = upgradeLine(projectRootFor(root, opts));
    if (upgrade) lines.push(upgrade);
    // Not before the profile is read, and never a reason to refuse a start.
    const cfgForWindow = claudeDir(opts);
    // An explicit project or machine choice overwrites the window; the built-in tier only fills one in where the key is absent.
    const builtinAt = !prof.sources['compact.at'] || prof.sources['compact.at'] === 'builtin';
    const win = cfgForWindow && prof.values['compact.at']
        ? compactWindow.sync(cfgForWindow, prof.values['compact.at'], { keep: builtinAt })
        : { state: 'off' };
    if (win.state === 'changed') {
        lines.push('compact window: ' + win.to + ' written to ' + win.file
            + ' — ask the user to restart Claude Desktop; sessions already open keep the old window.');
    } else if (win.state === 'failed') {
        lines.push('compact window: not synced — ' + win.reason);
    }
    for (const line of openingLines(root, id, data, prof.values)) lines.push(line);
    return lines.join('\n');
}

// The turn `start` or `task` prints in carries no injection at all — that
// rides `hooks/inject.js` on the *next* prompt — so `openingLines` below is the
// controller's only instruction until then. Where `stage.agents` is on for
// the stage just entered, this is what it prints in place of the stage's
// ordinary rules.
// docs/archive/2026-09-19-survey-brain-design.md's nested bullet under §2.
function controllerLines(root, id, data, values) {
    const control = controlRulesFor(data, { values }, { root, sessionId: id });
    if (!control) return null;
    const lines = ['Now ' + data.stage + ', through its stage agent. You are its controller:'];
    const listRule = LIST_RULE.replace('{{LEDGER}}', SCRIPTS.ledger);
    if ([...control.rules, listRule].some((rule) => rule.includes(PLUGIN_MARK))) lines.push(PLUGIN_MARK + ' = ' + PLUGIN_ROOT);
    for (const rule of control.rules) lines.push('  - ' + rule);
    lines.push('  - ' + listRule);
    return lines;
}

// What a session reads the moment it enters a stage: the controller block where
// `stage.agents` names the stage, else the rules and shape inject would send,
// then build's hands and land's closing lines, then the line that keeps the
// turn going. `start`, `task` and `stage` print the same block, because none of
// them has an injection behind it until the next prompt.
function openingLines(root, id, data, values) {
    const controller = controllerLines(root, id, data, values);
    // docs/03-decisions/2026-11-03-preanswered-gate.md: at plan (design, with
    // no plan) preanswerRule returns the handover labels and asks no question;
    // elsewhere, how a pre-answered gate passes. First, so an output cut short
    // (`| head -30`, judgement 2026-11-23-cli-plan-gate-no-handover) keeps it.
    const pre = require('../lib/stages.js').preanswerRule(data);
    const lines = pre ? ['preanswer: ' + pre] : [];
    lines.push(...(controller || rulesLines(data, { values }, { root, sessionId: id })));
    // §6: the report a stage run in this session owes the station's gate
    // page (lib/stages.js gateReportRule), said once here because the
    // per-prompt block has no room for it.
    const report = handoffPath(root, data, data.stage);
    const owed = require('../lib/stages.js').gateReportRule(data.stage, values, report ? posix(path.relative(baseFor(root, data), report)) : null);
    if (owed) lines.push('', 'gate report: ' + owed);
    lines.push('', 'away: ' + require('../lib/stages.js').awayRule(__filename, id));
    if (data.stage === 'build') {
        const hands = handsLines(root, data);
        if (hands) lines.push(...hands);
    }
    lines.push('', 'context: record each fact you read that a later stage needs again: `node ' + PLUGIN_ROOT + '/scripts/context.js add "<fact>" --at <path:line> --session ' + id + '`');
    lines.push('', '進到這一站後在同一回合開工，不要先收回合。');
    return lines;
}

// The plan tasks the user does with their own hands: `**Dispatch:** user — …`.
// Said the moment build opens, to whichever session is running it — the
// controller when `stage.agents` names build, the session itself otherwise —
// because that is the one holding AskUserQuestion. A stage agent has no way to
// ask, and a gate in its handoff cannot carry this: option one of every such
// gate moves the stage. The answer goes into `note`, which rides every prompt
// until build's gate. docs/plans/2026-09-24-todo-clear.md, Task 2.
function handsLines(root, data) {
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const plan = newestPlan(projectRoot, data.started);
    if (!plan || plan.endsWith('-design.md')) return null;
    let text;
    try { text = fs.readFileSync(plan, 'utf8'); } catch (e) { return null; }
    const mine = plantasks.parseTasks(text).filter((t) => t.dispatch === 'user');
    if (!mine.length) return null;
    return ['hands — ' + posix(path.relative(projectRoot, plan)) + ':']
        .concat(mine.map((t) => '  Task ' + t.n + ' — ' + (t.dispatchNote || t.name)))
        .concat(['Ask the user now, before the first dispatch: after the other tasks and before build\'s gate, in this session with them; they do it first and say when; or 晚點做，記到收工清單 (Recommended), and on that answer alone each task gets a TODO entry (`todo.js new`) and a `task.js note "later: Task <n> — <what>"`, listed on the 收工清單 when land opens. Then `task.js note "hands: <the answer>"`.']);
}

// Leaving build on a route with no plan there is no ledger, so the render
// check `ledger.js complete` makes runs here
// (docs/90-agent/plans/2026-10-15-render-gate-design.md §1). The refusal, or
// null. It reads the entry's claims and what git says the task changed — in
// its own checkout (a recorded worktree, or the `.claude/worktrees` one the
// process runs in): commits since `started`, and what is uncommitted or
// untracked — since claims are capped and the oldest evicted. In a shared
// main tree the log and status hold neighbour sessions' work, so the claims
// alone are the record of where this task went.
// Each path is read against the nearest render.json above it
// (`pagesReached`, after `mainTreeFile`); one that cannot be read or parsed
// refuses, and so does a git listing too large to read. A tree that is no
// repository, or a log with no commits yet, leaves the claims to stand
// alone. A given `--render` was checked before this.
// True when the stage before this build in `moves` lies after build on the
// route: a fix round a later stage sent back.
function cameBack(data, route) {
    const moves = (Array.isArray(data.moves) ? data.moves : []).filter((m) => Array.isArray(m) && typeof m[0] === 'string');
    for (let i = moves.length - 1; i >= 0; i--) {
        if (moves[i][0] !== data.stage) return route.indexOf(moves[i][0]) > route.indexOf(data.stage);
    }
    return false;
}

function renderRefusal(root, data, opts, next) {
    const wt = worktreeOf(data);
    const cwdWt = wt ? null : cwdWorktree(root);
    const ownCheckout = !!(wt || cwdWt);
    const tree = wt ? path.resolve(root, wt.path) : cwdWt || docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    // The default 1 MiB overflowed on a large tree, and the overflow read as
    // "git failed", so the page fell back to the claims unseen.
    const { base, git, top, stop } = renderScope(root, tree, { maxBuffer: 256 * 1024 * 1024 });
    const tooBig = (e, what) => (e && e.code === 'ENOBUFS'
        ? 'fankeel — ' + what + ' in ' + tree + ' printed more than 256 MiB, so the render check cannot list what this task changed.'
        : null);
    const files = new Set(registry.claimsOf(data).map((c) => path.resolve(base, c)));
    if (top && ownCheckout) {
        // -z: without it git quotes a non-ASCII path, which no glob matches.
        // --no-renames: a file renamed out of a `src` glob lists its old side too.
        try {
            if (data.started) {
                for (const f of git(['log', '-z', '--no-renames', '--name-only', '--format=', '--since=' + data.started, 'HEAD']).split('\0')) {
                    if (f) files.add(path.resolve(top, f));
                }
            }
        } catch (e) {
            // A HEAD with no commits yet fails here; only an overflow refuses.
            const why = tooBig(e, 'git log');
            if (why) return why;
        }
        try {
            for (const e of git(['status', '--porcelain', '-z', '--no-renames', '--untracked-files=all']).split('\0')) {
                if (e.length > 3) files.add(path.resolve(top, e.slice(3)));
            }
        } catch (e) {
            // Anything but an overflow (a held index lock, a broken index)
            // leaves the claims and the log to stand alone.
            const why = tooBig(e, 'git status');
            if (why) return why;
        }
    }
    const reached = pagesReached([...files].map((f) => mainTreeFile(base, f)), stop);
    if (reached.refusal) return reached.refusal;
    if (opts.render !== undefined) return null;
    return verdictRefusal(reached, '`stage ' + next + ' --render <file>`');
}

// A session opened inside a `.claude/worktrees/<name>` checkout records no
// worktree, so its commits and edits are in that checkout, not the main tree
// (which holds other sessions' page commits): the process's own checkout when
// it is one, else null.
function cwdWorktree(root) {
    let top;
    try {
        top = execFileSync('git', ['rev-parse', '--show-toplevel'], { windowsHide: true, cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch (e) {
        return null;
    }
    const rel = top && relPath(realPath(root), realPath(top));
    return rel && /^\.claude\/worktrees\/[^/]+$/.test(rel) ? top : null;
}

// A file in a `.fankeel/worktrees/<id8>/` or `.claude/worktrees/agent-<hex>/`
// checkout with no render.json inside that checkout — cut before render.json
// was committed, or written in the main tree and never committed — is read
// where it sits in the main tree; otherwise the walk reached the root's
// render.json with the worktree's path in front, which no `src` matches.
function mainTreeFile(base, file) {
    const rel = relPath(base, file);
    if (!rel) return file;
    for (const seg of [WORKTREE_SEGMENT, AGENT_WORKTREE_SEGMENT]) {
        const m = seg.exec(rel);
        if (!m) continue;
        const end = m.index + m[0].length;
        if (nearestTargets(path.dirname(file), path.resolve(base, rel.slice(0, end - 1)), new Map())) return file;
        return path.resolve(base, rel.slice(0, m.index + m[1].length) + rel.slice(end));
    }
    return file;
}

// R16 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): where a task's TODO entries can be.
// The project root, and — while the task's worktree is on disk — the same project inside that checkout,
// where todo.js wrote the entries it filed mid-stage. The worktree path is relative to the registry root.
function todoRoots(root, data, projectRoot) {
    const wt = worktreeOf(data);
    if (!wt) return [projectRoot];
    const tree = path.resolve(root, wt.path);
    if (!fs.existsSync(tree)) return [projectRoot];
    const rel = path.relative(root, projectRoot);
    const inside = rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? path.join(tree, rel) : tree;
    return [projectRoot, inside];
}

// todo-10: the stage being left may end its report with a `found:` block —
// problems seen on the way. Each item names the TODO entry it was filed as
// before the stage changes, so nothing seen mid-stage lives only in a report
// (task-20261116T202620 lost five that way). Null when the report has no
// such block, every item names an entry, or there is no report yet.
function foundRefusal(root, data, next) {
    const report = handoffPath(root, data, data.stage);
    if (!report) return null;
    let text = '';
    try { text = fs.readFileSync(report, 'utf8'); } catch (e) {
        if (e && e.code === 'ENOENT') return null;
        throw e;
    }
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const { todoIds } = require('../lib/plain.js');
    const reads = todoRoots(root, data, projectRoot).map((r) => todoIds(r));
    const read = reads.filter((k) => !k.warning);
    // With no readable ids every item would read as unfiled: skip the check, say so.
    if (!read.length) {
        console.error('fankeel — found: items not checked: ' + reads[0].warning);
        return null;
    }
    const known = [...new Set(read.flatMap((k) => k.ids))];
    const loose = require('./record.js').foundGaps(text, known);
    if (!loose.length) return null;
    return ['fankeel — ' + data.stage + ' not left: ' + loose.length + ' found: item' + (loose.length === 1 ? ' names' : 's name') + ' no TODO entry']
        .concat(loose.map((item) => '  - ' + item))
        .concat(['File each with `fankeel:fankeel-todo-writer` (or `todo.js new`), put the id it returns on the item in '
            + posix(report) + ', then run `stage ' + next + '` again.'])
        .join(NL);
}

// handoff-5 (docs/99-archive/2026-11-24-handoff-upstream-design.md §5-§7):
// when the task's TODO cites judgements, survey, design and verify are left only
// once their report shows the upstream was read (survey's `reads:` names every
// judgement), compared (design's `upstream:` line, and the reply file it names)
// or checked row by row (verify's `| 上游 path:行 | 證據 |` table). Null for every
// other stage, a task naming no TODO, and a TODO citing no judgement. A report
// not written yet misses all of it, as an empty one would.
const UPSTREAM_STAGES = ['survey', 'design', 'verify'];
const UPSTREAM_TABLE = /^\|\s*上游 path:行\s*\|\s*證據\s*\|\s*$/m;
const COLD_READ = /cold read: \d+ MISSING, \d+ CHANGED/;

// A `reads:` line's path: the part before ` — `, backticks and a trailing
// `:<line>` or `:<from>-<to>` taken off.
const readPath = (r) => String(r).split(' — ')[0].replace(/`/g, '').trim()
    .replace(/\\/g, '/').replace(/:\d+(?:-\d+)?$/, '');

// The last `upstream: ` line outside a ``` or ~~~ fence, read as lib/handoff.js
// lastMarked reads `fanout:` (await-27: a fenced line is quoted evidence).
function lastUpstreamLine(text) {
    let fence = null;
    let found = null;
    for (const line of String(text).split(/\r?\n/)) {
        const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (f) {
            if (!fence) fence = f[1];
            else if (f[1][0] === fence[0] && f[1].length >= fence.length && !line.trim().slice(f[1].length).trim()) fence = null;
            continue;
        }
        if (!fence && line.startsWith('upstream: ')) found = line.trim();
    }
    return found;
}

const UPSTREAM_HINT = {
    survey: 'List each judgement under the `reads:` block of',
    design: 'Run the upstream cold read (scripts/upstream.js brief, then tally) and put `upstream: <its cold read: line> — <reply path>` above the gate block of',
    verify: 'Add the `| 上游 path:行 | 證據 |` table, one row per judgement rule and per line of the user\'s words, to',
};

function upstreamRefusal(root, data, next) {
    if (!UPSTREAM_STAGES.includes(data.stage)) return null;
    const ids = registry.todosOf(data);
    if (!ids.length) return null;
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const up = require('../lib/upstream.js').sources(projectRoot, ids);
    if (!up.judgements.length && !up.words.length) return null;
    const report = handoffPath(root, data, data.stage);
    if (!report) return null;
    const base = baseFor(root, data);
    let text = '';
    try { text = fs.readFileSync(report, 'utf8'); } catch (e) {
        if (!e || e.code !== 'ENOENT') throw e;
    }
    const gaps = [];
    if (data.stage === 'survey') {
        const read = require('../lib/handoff.js').readsOf(report).map(readPath);
        for (const j of up.judgements) {
            if (!read.some((p) => p === j.file || p.endsWith('/' + j.file))) gaps.push('reads: misses ' + j.file);
        }
    } else if (data.stage === 'design') {
        const line = lastUpstreamLine(text);
        const cut = line ? line.lastIndexOf(' — ') : -1;
        const reply = cut === -1 ? '' : line.slice(cut + 3).replace(/`/g, '').trim();
        if (!line || !COLD_READ.test(line) || !reply) gaps.push('no upstream: line');
        else {
            const at = path.isAbsolute(reply) ? [reply] : [base, projectRoot, root].map((r) => path.resolve(r, reply));
            const file = at.find((f) => fs.existsSync(f));
            if (!file) gaps.push('upstream: reply ' + reply + ' not found');
            else {
                const replyText = fs.readFileSync(file, 'utf8');
                const own = (rel) => fs.readFileSync(path.join(projectRoot, rel), 'utf8');
                const ups = up.judgements.map((j) => ({ file: j.file, text: own(j.file) }))
                    .concat(up.words.map((w) => ({ file: w.file, text: own(w.file), from: w.from, to: w.to })));
                const t = require('../lib/upstream.js').tally(replyText, ups);
                const said = /cold read: (\d+) MISSING, (\d+) CHANGED/.exec(line);
                if (!t.missing && !t.changed && !/^\s*clean\s*$/m.test(replyText) && !/^\s*(?:[-*]\s+)?OK:/m.test(replyText)) gaps.push('upstream: reply ' + reply + ' has no verdict (OK:, MISSING: or CHANGED: lines)');
                if (Number(said[1]) !== t.missing || Number(said[2]) !== t.changed) {
                    gaps.push('upstream: line says ' + said[1] + ' MISSING, ' + said[2] + ' CHANGED; the reply has ' + t.missing + ' MISSING, ' + t.changed + ' CHANGED');
                }
                if (t.badCite.length) gaps.push('upstream: reply cites ' + t.badCite.length + ' line(s) that are not in the upstream: ' + t.badCite[0].trim());
            }
        }
    } else if (!UPSTREAM_TABLE.test(text)) {
        gaps.push('no upstream table');
    }
    if (!gaps.length) return null;
    return gaps.map((g) => 'fankeel — ' + data.stage + ' not left: ' + g)
        .concat([UPSTREAM_HINT[data.stage] + ' ' + posix(path.relative(base, report)) + ', then run `stage ' + next + '` again.'])
        .join(NL);
}

// todo-patrol §2 (docs/99-archive/2026-11-29-todo-patrol-design.md): the
// commands a stage's rules only told the session to run are run here, on
// `task.js stage <name>`, and each prints `ran: <command>` with the first
// line it printed under it, so the rule keeps only how to use the result.
// survey.js is not here: its terms are the session's judgement
// (docs/90-agent/judgements/2026-11-29-inject-verdicts.md:65). `start` runs
// none of these: only a `stage` move does (the index's 共用介面, `ran:` lines).
// The design a plan's `**Spec:**` line names — a bare path or a markdown
// link, relative to the plan's own directory, as ledger.js lint reads it.
function specOf(file, text) {
    const m = /^\*\*Spec:\*\*\s*(?:\[[^\]]*\]\(([^)\s]+)\)|`?([^\s`]+)`?)/m.exec(String(text || ''));
    const rel = m ? (m[1] || m[2]) : null;
    return rel ? path.resolve(path.dirname(file), rel) : null;
}

// What plan's intends and lint run on, or null before any plan is written.
// A split plan is linted as its index and records intends from the design
// (skills/fankeel-plan/SKILL.md, `task.js intends` once, on the design);
// newestPlan returns its newest group plan, so the index is the one in the
// same directory whose group table links that file.
function planFileFor(projectRoot, started) {
    const { isIndex, parseIndex } = require('../lib/planindex.js');
    const plan = newestPlan(projectRoot, started);
    if (!plan || plan.endsWith('-design.md')) return null;
    const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; } };
    const text = read(plan);
    if (text !== null && isIndex(text)) return { lint: plan, intends: specOf(plan, text) || plan };
    const dir = path.dirname(plan);
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('-index.md')); } catch (e) { /* no directory, no index */ }
    for (const n of names) {
        const file = path.join(dir, n);
        const t = read(file);
        if (t === null || !isIndex(t)) continue;
        if (parseIndex(t).groups.some((g) => g.plan && path.resolve(dir, g.plan) === path.resolve(plan))) {
            return { lint: file, intends: specOf(file, t) || file };
        }
    }
    return { lint: plan, intends: plan };
}

const RUN_TIMEOUT = 120000;
const mapRun = (ctx) => ({ script: 'map.js', args: ['--root', ctx.projectRoot], shown: '' });
const STAGE_RUNS = {
    survey: (ctx) => [mapRun(ctx)],
    // map.js on entry; intends and lint once a plan is on disk, so running
    // `stage plan` again before the gate records intends and lints it.
    plan: (ctx) => {
        const runs = [mapRun(ctx)];
        const f = planFileFor(ctx.projectRoot, ctx.data.started);
        if (!f) return runs;
        const rel = (p) => posix(path.relative(ctx.projectRoot, p));
        runs.push({ script: 'task.js', args: ['intends', f.intends, '--session', ctx.id, '--root', ctx.root], shown: 'intends ' + rel(f.intends) + ' --session ' + ctx.id });
        runs.push({ script: 'ledger.js', args: ['--plan', rel(f.lint), 'lint', '--root', ctx.projectRoot, '--session', ctx.id], shown: '--plan ' + rel(f.lint) + ' lint' });
        return runs;
    },
    audit: (ctx) => [
        { script: 'docs-check.js', args: ['--root', ctx.projectRoot], shown: '' },
        { script: 'residue.js', args: ['--root', ctx.projectRoot], shown: '' },
    ],
};

function firstLine(text) {
    const line = String(text || '').split(/\r?\n/).find((l) => l.trim());
    return line ? line.trim() : null;
}

// The first non-blank line the command printed: stdout, else stderr. A
// non-zero exit is still a result to show (docs-check and residue exit 1 on
// a finding), so it is read, never thrown.
function runFixed(script, args, cwd) {
    let out = '';
    let err = '';
    try {
        out = execFileSync(process.execPath, [path.join(PLUGIN, 'scripts', script), ...args],
            { cwd, encoding: 'utf8', timeout: RUN_TIMEOUT, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    } catch (e) {
        if (e.code === 'ETIMEDOUT' || e.signal === 'SIGTERM') return 'timed out after ' + (RUN_TIMEOUT / 1000) + 's — run it yourself';
        out = String(e.stdout || '');
        err = String(e.stderr || e.message || '');
    }
    return firstLine(out) || firstLine(err) || '(no output)';
}

function ranLines(root, id, data) {
    const runs = STAGE_RUNS[data && data.stage];
    if (!runs) return [];
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const lines = [];
    for (const r of runs({ root, id, data, projectRoot })) {
        lines.push('ran: node ' + PLUGIN_MARK + '/scripts/' + r.script + (r.shown ? ' ' + r.shown : ''));
        lines.push('  ' + runFixed(r.script, r.args, projectRoot));
    }
    return lines;
}

function cmdStage(root, opts) {
    const id = requireSession(opts);
    const name = String(opts.positional[0] || '').toLowerCase();
    if (!stageByName(name)) fail('Not a stage: ' + (name || '(none)') + '. One of: ' + STAGE_NAMES.join(', '));
    // Checked whenever it is given, as the ledger checks it: a `fix` verdict
    // passed on a task that touched no page is still not a review that passed.
    if (opts.render !== undefined) {
        const bad = renderFileRefusal(opts.render);
        if (bad) fail(bad);
    }

    // todo-10: read outside the lock, which `fail` cannot leave held; one
    // session runs one command at a time, so the stage read here is current.
    // Forward moves only, on the same normalised route the gate check uses
    // below (`forward`): going back is never held, by either check.
    const pre = registry.readSession(root, id);
    const preRoute = pre ? (normaliseRoute(pre.route) || FULL_ROUTE) : [];
    if (pre && pre.active === true && pre.stage && preRoute.includes(pre.stage)
        && preRoute.indexOf(name) > preRoute.indexOf(pre.stage)) {
        const loose = foundRefusal(root, pre, name) || upstreamRefusal(root, pre, name);
        if (loose) fail(loose);
    }

    // Read, checked and written inside the lock, because a claim landing between
    // the read and the write used to be put back the way it was. `refuse` rather
    // than `fail` in there: `fail` exits the process, `process.exit` does not run
    // a `finally`, and the lock directory would outlive the command by the five
    // seconds it takes the next writer to judge it abandoned.
    let refuse = null;
    let data = null;
    let from = null;
    let route = null;
    let leaving = null;
    let leavingAnswer = null;
    const wrote = registry.update(root, id, (d) => {
        if (d.active !== true) { refuse = 'No active entry for this session under ' + root; return false; }

        // A stage off the route is refused rather than silently added. The route
        // was agreed at Start, and a task that quietly grew two stages is a task
        // whose progress nobody can read.
        route = normaliseRoute(d.route) || FULL_ROUTE;
        if (!route.includes(name)) {
            refuse = '`' + name + '` is not on the route for this task: ' + route.join(' → ')
                + NL + 'Re-route with `route` if the task really changed shape.';
            return false;
        }

        from = d.stage;
        // docs/99-archive/2026-11-11-plan-handover-design.md §3: a move
        // forward waits for this stage's gate (registry.gateClose writes
        // gateAnswered from hooks/resume.js). Back to and down are free.
        const forward = from && route.includes(from) && route.indexOf(name) > route.indexOf(from);
        if (forward && !(d.gateAnswered && d.gateAnswered.stage === from)) {
            refuse = '`' + from + '` gate has no answer on record — ask its gate with AskUserQuestion, then run `stage ' + name + '` after the user answers.'
                + NL + 'Going back (`stage <earlier>`) and `down` are not held.';
            return false;
        }
        // A route with plan was checked by the ledger already; not twice —
        // unless this build is a fix round a later stage sent back, which
        // runs no ledger complete (2026-11-30-why-paused-unstable judgement).
        if (from === 'build' && name !== 'build' && (!route.includes('plan') || cameBack(d, route))) {
            const why = renderRefusal(root, d, opts, name);
            if (why) { refuse = why; return false; }
        }
        // The stamp goes down here, inside the callback that just cleared the
        // route and liveness checks, so the change and its timestamp are one
        // write. Leaving it to the hook put the boundary at the next prompt
        // instead — minutes later, and the per-stage cost split with it.
        // The report the stage being left wrote, named before the stamp:
        // its lap is counted from `moves`, which the stamp extends.
        if (d.stage && d.stage !== name) {
            leaving = handoffPath(root, d, d.stage);
            leavingAnswer = require('../lib/handoff.js').answerPath(root, d, d.stage);
        }
        registry.stampEntry(d, name);
        if (from !== name) delete d.gateAnswered;
        // A record from before `checkout`: the worktree this runs in.
        if (!d.checkout) {
            const checkout = checkoutFor(root, registry.launchRoot());
            if (checkout) d.checkout = checkout;
        }
        data = d;
        return true;
    });
    if (refuse) fail(refuse);
    if (!data) fail('No active entry for this session under ' + root);
    if (!wrote) fail('Could not write the entry.');
    const clash = collisions(root, id, data);
    showBadge(opts, id, badge.badgeWord(name, clash.length > 0), Object.assign({ others: clash.length }, data), root);

    // What the stage just left cost, said at the one moment it is a finished
    // number. It goes here rather than into the injected block because `build`
    // already renders at 2254 characters against a cap of 2400, and a figure
    // nobody can read is worse than one printed where the move is announced.
    const at = positionIn(route, name);
    const spent = registry.burnOf(data, from);
    const took = registry.clockOf(data, from);
    const held = registry.waitedOf(data, from);
    let line = 'fankeel — ' + from + ' to ' + name + (at ? '   ' + at.step + ' of ' + at.steps : '')
        + (spent ? '   ' + from + ' burned ' + tokens(spent) : '')
        + (took ? '   ' + from + ' took ' + mins(took)
            + (held ? ', ' + mins(held) + ' of it at the gate' : '') : '');
    // 只在「已經有一次」之後才說，因為第一次 verify→build 就是這條 pipeline
    // 本來的走法。只是 script 輸出，不佔注入——build 自己的區塊已經是 2254 / 2400。
    // `> 1`, not `> 0`: `stampEntry` above appended this very move before the
    // count is read, so the return being announced is now inside it. One counted
    // pair is the first return — the pipeline working as written — and two is the
    // one worth saying something about.
    if (name === 'build' && from === 'verify' && registry.returnsTo(data, 'verify', 'build') > 1) {
        line += NL + 'second return to build from verify — name what verify caught that build\'s'
            + NL + 'review did not, and add that check to the review';
    }
    // §5, widened by stage-2: leaving any stage with nothing recorded means
    // the next stage re-derives every fact this one already had open —
    // warned, never blocked, the same shape as the return-to-build line above.
    if (from) {
        const ctxFile = contextPath(root, data);
        let text = '';
        if (ctxFile) {
            try { text = fs.readFileSync(ctxFile, 'utf8'); } catch (e) { /* none written yet */ }
        }
        if (!text.trim()) {
            line += NL + 'context.md has no facts recorded from ' + from + ' — a later stage would '
                + 're-derive them. `node ' + PLUGIN_ROOT + '/scripts/context.js add` records one.';
        }
    }
    // A design run in the session leaves its file table in chat, which a build
    // in the session loses at the first compaction. Where a controlled build
    // follows, design's own rule already wrote the file (lib/stages.js's
    // DESIGN_TO_BUILD); every other design → build move with no plan between
    // them is told here. Warned, never blocked, like the two lines above.
    if (from === 'design' && name === 'build' && !route.includes('plan')) {
        const shape = handoffPath(root, data, 'design');
        if (shape && !fs.existsSync(shape)) {
            line += NL + 'design.md is missing — Write the approved file table to ' + posix(path.relative(baseFor(root, data), shape))
                + ' before building; build reads its denominator there after a compaction.';
        }
    }
    // §7: the stage just left files its conclusion in the records bucket and
    // commits the report together with the stage's gate answer file (scripts/record.js fileStageReport). Said, never
    // blocking: no git, no repo, a hook that refuses — the stage still changes.
    if (leaving) {
        try {
            const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
            const filed = require('./record.js').fileStageReport({ projectRoot, report: leaving, answer: leavingAnswer, slug: path.basename(path.dirname(leaving)), stage: from });
            if (filed) line += NL + filed;
        } catch (e) { /* housekeeping: the stage has changed */ }
    }
    // docs/99-archive/2026-11-11-plan-handover-design.md §3: the 收工清單
    // goes down before land's gate, beside hooks/inject.js's queued.sh.
    if (name === 'land') {
        try {
            const dir = require('../lib/handoff.js').dirFor(root, data);
            if (!dir) throw new Error('the record has no task directory');
            const queuedLib = require('../lib/queued.js');
            const file = path.join(dir, 'queued.sh');
            line += NL + queuedLib.landLines(file, queuedLib.writeLandList(file, data, require('../lib/guard.js').headAt));
        } catch (e) {
            // The stage has changed; land's report must still say the list is missing.
            line += NL + '收工清單 could not be written (' + e.message + ')';
        }
    }
    line += NL + effortHint(data.class || classForRoute(route), name);
    // todo-patrol §2: the stage's fixed commands, run now, before its rules.
    const ran = ranLines(root, id, Object.assign({}, data, { stage: name }));
    if (ran.length) line += NL + ran.join(NL);
    // The answer that sent the session here fired `resume.js` while the old stage
    // was still current, so nothing has injected the new stage's rules yet. Print
    // them now — the controller's block where `stage.agents` names the stage just
    // entered, as `start` and `task` do, else the rules and shape inject would
    // send — or nothing on screen names the new stage and the session ends its turn.
    line += NL + openingLines(root, id, data, valuesOfRecord(root, data, opts)).join(NL);
    return line;
}

// Packs the conversation in a detached child; never changes a command's output or exit.
function packQuietly(root, id) {
    try { require('../lib/autopack.js').autoPack(root, id); } catch (e) { /* autoPack never throws; this is the belt */ }
}

// A new task on a session that already has one. `down` then `start` was the only
// reset and it worked by accident of `start` building a fresh object — so a task
// renamed in place kept notes about work that finished, a `next` nobody would
// take, and claims on files the new task never opens.
//
// `started` is kept. It is the collision tie-break, and the question it answers —
// which of two sessions reached this repository first — is not re-opened by
// renaming what that session is doing there.
function cmdTask(root, opts) {
    const id = requireSession(opts);
    const text = opts.positional.join(' ').replace(/\s+/g, ' ').trim();
    if (!text) fail('Give the new task, in one line.');
    const stamp = now();

    // Under the lock, and this is the command with the most to lose to a claim
    // arriving mid-write: it is clearing the claim list on purpose, so an
    // unlocked read-modify-write here could keep exactly the one path the clear
    // was meant to drop.
    let data = null;
    let active = false;
    const wrote = registry.update(root, id, (d) => {
        if (d.active !== true) return false;
        active = true;

        d.task = text;
        delete d.claims;
        delete d.seen;
        delete d.intends;
        delete d.todo;
        // `claims` falls back to `scope` on a record written before the split, so
        // a clear that dropped only the new key would leave the old list holding.
        delete d.scope;
        delete d.notes;
        delete d.later;
        delete d.next;
        delete d.takes;
        // The stage names come round again, so a burn left here would give the
        // new task the old one's first sighting and report the difference
        // between two tasks as the cost of one stage.
        delete d.burn;
        // The same argument, and the same failure if they are left: a clock here
        // dates the new task's stage from the old one's, and a `gateAt` left open
        // bills the rename to whatever stage the next answer lands in.
        delete d.clock;
        delete d.waited;
        // The handoff directory is keyed by `started`, which a rename keeps, so the new
        // task's files land beside the old task's. `lapped` is how many laps the old
        // task used, and `lib/handoff.js` numbers this task's laps from there: its first
        // lap of any stage is a file nothing wrote, so `readGate` finds no old gate.
        // It reads `moves`, so it comes before the `delete d.moves` below.
        d.lapped = lapsUsed(d);
        // The order of stages, for the same reason: the names come round again,
        // and a move left here draws the old task's visits into the new one.
        delete d.moves;
        // The same field class, and the same argument: a per-stage cost left
        // here bills the new task for what the old one spent. Latent as this
        // file stands — `spend` is written by `hooks/leave.js` at session end
        // and a rename only reaches a session still running — but a rename is
        // the moment every other per-stage record is dropped, and leaving one
        // of them behind is how the set quietly stops agreeing.
        delete d.spend;
        delete d.gateAt;
        // A pre-answer is this task's, never the next one's
        // (docs/03-decisions/2026-11-03-preanswered-gate.md).
        delete d.preanswer;
        delete d.preanswered;
        delete d.stopped; delete d.leavingAt; delete d.awayAt; delete d.handoverAt; delete d.gateAnswered;
        // Where the last task got stuck is that task's (lib/registry.js addStuck).
        delete d.stuck;
        delete d.nudge;
        const route = normaliseRoute(d.route) || FULL_ROUTE.slice();
        d.route = route;
        // §1: a new task gets a new measure, not a merge — the old task's
        // planTasks and files are not this one's, and `d.todo` was dropped
        // above, so a patrol tier from it would be stale. `class` is kept,
        // so a said class stays the tier; otherwise the kept route decides.
        d.measure = tierFor({ cls: d.class, todo: undefined, route });
        d.stage = route[0];
        registry.stampEntry(d, route[0], Date.parse(stamp));
        data = d;
        return true;
    });
    if (!active) {
        fail('No active entry for this session under ' + root
            + NL + '`start --task "<one line>"` begins one.');
    }
    if (!wrote) fail('Could not write the entry.');
    packQuietly(root, id);

    // Holding nothing, so overlapping nothing.
    showBadge(opts, id, badge.badgeWord(data.stage, false), data, root);

    const tail = openingLines(root, id, data, valuesOfRecord(root, data, opts)).join(NL);

    return 'fankeel — task: ' + text
        + NL + '           at ' + data.stage + ', holding nothing.'
        + NL + tail;
}

function cmdNote(root, opts) {
    const id = requireSession(opts);
    const text = opts.positional.join(' ');
    if (!text.trim()) fail('Give the note.');
    if (!registry.addNote(root, id, text)) fail('No active entry for this session under ' + root);
    const data = registry.readSession(root, id);
    // A `later: ` note went to `later` (lib/registry.js addNote), so the count of five says nothing about it.
    if (/^later:\s*/.test(text.trim())) return 'fankeel — noted for land. ' + registry.laterOf(data).length + ' in later.';
    return 'fankeel — noted. ' + registry.notesOf(data).length + ' of ' + registry.MAX_NOTES + ' kept.';
}

// Writes this session's own record only; the session taken from is read to
// confirm it exists and is never touched.
function cmdTake(root, opts) {
    const id = requireSession(opts);
    const from = opts.positional[0];
    const part = opts.positional.slice(1).join(' ');
    if (!from) fail('Give the session id the part was taken from.');
    if (from === id) fail('That is this session.');
    if (!part.trim()) fail('Give the part taken over, in a few words.');
    if (!registry.readSession(root, from)) fail('No entry for ' + from + ' under ' + root);
    if (!registry.addTake(root, id, from, part)) fail('No active entry for this session under ' + root);
    return 'fankeel — recorded: took over from ' + from + ': ' + part;
}

// handoff-6 §3: the gate a `--from-gate` line is read from. The stage now open
// first; then the stage the gate's answer just moved the task off. `stage`
// drops gateAnswered on the move (cmdStage), so `moves` names it: the entry
// before the current one, judged at the lap it had before the move.
function fromGateFiles(root, data) {
    const files = [handoffPath(root, data, data.stage)];
    const answered = data.gateAnswered && typeof data.gateAnswered.stage === 'string' ? data.gateAnswered.stage : null;
    if (answered && answered !== data.stage) files.push(handoffPath(root, data, answered));
    const moves = (Array.isArray(data.moves) ? data.moves : []).filter((m) => Array.isArray(m) && typeof m[0] === 'string');
    const cur = moves.length && moves[moves.length - 1][0] === data.stage ? moves.length - 1 : moves.length;
    const prev = cur - 1;
    if (prev >= 0 && moves[prev][0] !== data.stage) {
        files.push(handoffPath(root, Object.assign({}, data, { moves: moves.slice(0, prev + 1) }), moves[prev][0]));
    }
    return files.filter((f, i) => f && files.indexOf(f) === i);
}

function cmdNext(root, opts) {
    const id = requireSession(opts);
    // Both flags are booleans the argv split may leave among the words when
    // one comes first after the verb; neither is part of the line.
    let text = opts.positional.filter((w) => w !== '--handoff' && w !== '--from-gate').join(' ');
    // `--from-gate`: the line a stage agent wrote for a pause, read from its
    // handoff rather than retyped by the controller.
    if (opts.fromGate === true) {
        const data = registry.readSession(root, id);
        const files = data ? fromGateFiles(root, data) : [];
        const gate = files.map((f) => readGate(f)).find((g) => g && typeof g.next === 'string' && g.next.trim()) || null;
        if (!gate) {
            fail('No gate block with a next line in ' + (files.length ? files.join(' or ') : 'this task\'s handoff')
                + NL + 'Give the line yourself: `next "<line>" --handoff`.');
        }
        text = gate.next;
    }
    // `--handoff`: the user picked hand off at a gate. The stamp is what lets
    // `show` and a new window tell this entry from an abandoned one.
    const handoff = opts.handoff === true;
    if (handoff && !text.trim()) fail('A hand-off needs a next line: give it, or --from-gate.');
    // HEAD at hand-off, so adopt can say which claims moved since; null when git cannot say.
    let sha = null;
    if (handoff) {
        try {
            sha = execFileSync('git', ['rev-parse', 'HEAD'], { windowsHide: true, cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
        } catch (e) { sha = null; }
    }
    if (!registry.setNext(root, id, text, handoff ? now() : undefined, sha)) fail('No entry for this session under ' + root);
    if (!text.trim()) return 'fankeel — next cleared.';
    packQuietly(root, id);
    const saved = registry.nextOf(registry.readSession(root, id));
    let out = 'fankeel — next: ' + saved;
    // neighbour-notify §A: a pause that waits on a live neighbour (`等 <id8>`)
    // names the wait.js line to run in the background. It is not spawned here:
    // the harness wakes the session when a background Bash job ends, and a
    // process task.js started would end with nobody woken.
    try {
        const full = registry.neighbourIn(root, id, saved, live.readLive(live.liveConfigDir(), id));
        if (full) out += NL + registry.waitLine(full, saved, id);
    } catch (e) { out += NL + 'fankeel — next is written; the neighbour wait line could not be built: ' + (e && e.message); }
    return handoff ? out + NL + 'handed off: in a new terminal, /fankeel offers Adopt first.' : out;
}

// The values the hooks see for a session: its record's project and config dir,
// not the `--project` or `--claude-dir` this command was run with. `stage` and
// `task` are run by the controller as `<verb> --session <id>`, with neither flag.
function valuesOfRecord(root, data, opts) {
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    return profile.read(projectRoot, data.configDir || claudeDir(opts)).values;
}

// The project a profile belongs to: the directory `--project` names under the
// registry root, resolved the way the docs lookup resolves it; with no
// `--project`, the repository the working directory is in when that repository
// sits under the root and already has a profile (§7 of
// docs/99-archive/2026-11-16-branch-gap-design.md); else the root itself.
function projectRootFor(root, opts) {
    if (!opts.project) {
        const here = cwdRepo(root);
        if (here) return here;
    }
    const roots = docs.projectRootsFor(root, opts.project ? [opts.project] : [], docs.warnOnce);
    return roots[0] || root;
}

// The cwd's repository, or null: a linked worktree answers with its main
// checkout (the directory holding its common `.git`), so a Claude worktree
// under the root never reads the tracked copy of profile.json inside it. Only
// a repository strictly under `root` with `.fankeel/profile.json` counts; the
// root itself is null, so the old answer stands there. Measured once per process.
const cwdRepoSeen = new Map();
function cwdRepo(root) {
    if (cwdRepoSeen.has(root)) return cwdRepoSeen.get(root);
    const git = (args) => {
        try { return execFileSync('git', args, { windowsHide: true, cwd: process.cwd(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return null; }
    };
    let found = null;
    const top = git(['rev-parse', '--show-toplevel']);
    if (top) {
        const common = git(['rev-parse', '--git-common-dir']);
        const abs = common ? path.resolve(process.cwd(), common) : null;
        const repo = abs && path.basename(abs) === '.git' ? path.dirname(abs) : top;
        try {
            const dir = fs.realpathSync.native(repo);
            const rel = path.relative(fs.realpathSync.native(root), dir);
            if (rel && !rel.startsWith('..') && !path.isAbsolute(rel) && fs.existsSync(profile.projectFile(dir))) found = dir;
        } catch (e) { found = null; }
    }
    cwdRepoSeen.set(root, found);
    return found;
}

// `git worktree add -b fk/<id8> .fankeel/worktrees/<id8>` in the project's
// repository, with `worktrees/` in its `.fankeel/.gitignore` first so the main
// tree's `git status` and a Grep never see the checkout. `path` is kept
// relative to the registry root, forward slashes, the way every claim is.
// A refusal comes back as git's first line, never as a throw.
//
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §5: residue.js sweep
// runs first, so what earlier tasks left behind goes before another tree is
// added. A sweep that throws is said in `sweepNote` and never stops the start.
function openWorktree(root, repo, id) {
    const id8 = id.slice(0, 8);
    const rel = '.fankeel/worktrees/' + id8;
    const branch = 'fk/' + id8;
    let sweepNote = null;
    try {
        require('./residue.js').sweep(repo);
    } catch (e) {
        sweepNote = 'worktree: sweep failed — ' + (String((e && e.message) || e).trim().split(/\r?\n/)[0] || 'no message');
    }
    try {
        registry.ensureIgnored(repo, ['worktrees/']);
        execFileSync('git', ['worktree', 'add', '-b', branch, rel], { windowsHide: true, cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
        const said = String((e && e.stderr) || (e && e.message) || '').trim().split(/\r?\n/)[0];
        return { error: said || 'git worktree add failed', sweepNote };
    }
    return { worktree: { path: posix(path.relative(root, path.join(repo, rel))), branch }, sweepNote };
}

// Nothing here touches a session entry: a profile is the project's, not the
// task's, so `--session` is not required and no badge is written.
function cmdProfile(root, opts) {
    const verb = String(opts.positional[0] || '');
    const projectRoot = projectRootFor(root, opts);
    // profile-3: `docs.projectRootsFor` drops a value it cannot resolve to a
    // directory under root (missing, absolute, `..`, a file), and the fallback
    // to root then wrote the registry root's profile. It also checks only the
    // first segment, so `app/missing` resolved to `app`; the full path must exist.
    if (opts.project && (projectRoot === root || !fs.existsSync(path.resolve(root, String(opts.project))))) fail('--project ' + opts.project + ': no such project under ' + root);
    const cfg = claudeDir(opts);
    if (verb === 'show') {
        const { values, sources, unreadable } = profile.read(projectRoot, cfg);
        const lines = ['fankeel — profile for ' + projectRoot].concat(profile.showLines(values, sources), preanswerRuleLines(values['preanswer.rules']));
        for (const f of unreadable) lines.push('  unreadable: ' + f);
        return lines.join('\n');
    }
    if (verb === 'set') {
        const key = opts.positional[1];
        const value = opts.positional[2];
        if (!key || value === undefined) fail('profile set <key> <value>');
        // station.remote true opens the station to the tailnet. It is an advanced
        // feature, so the session must ask the user before it writes it; the
        // station page asks in its own modal, and writes through profile.write.
        if (key === 'station.remote' && !opts.confirm && profile.parseValue(key, value).value === true) {
            fail('Tailscale 遠端是進階功能：不熟 Tailscale 的人不該開，開之前要先在這台電腦與手機裝好 Tailscale，並在 admin console 打開 MagicDNS 與 HTTPS 憑證。請先用 AskUserQuestion 問使用者，同意後加 --confirm 再執行一次。設定步驟見 ' + path.join(__dirname, '..', 'docs/01-guide/tailscale-setup.md').replace(/\\/g, '/') + '。');
        }
        const file = opts.default ? profile.machineFile(cfg) : profile.projectFile(projectRoot);
        if (!file) fail('No config directory to write the machine default to.');
        // profile.write confirm (group E): a non-local foreign.url is written only
        // after the user agreed, which the session says with --confirm, as
        // station.remote above.
        const out = profile.write(file, key, value, { confirm: opts.confirm });
        if (!out.ok) fail(out.reason);
        const head = 'fankeel — profile: ' + key + ' = ' + out.value + '  → ' + file;
        const agentfile = require('../lib/agentfile.js');
        const agent = agentfile.agentKey(key);
        if (agent) {
            const agentsDir = opts.default ? path.join(cfg, 'agents') : path.join(projectRoot, '.claude', 'agents');
            return head + '\n' + agentfile.syncLine(agentfile.syncAgent({ pluginRoot: PLUGIN, profileFile: file, agentsDir, name: agent.name, version: pluginVersion() }))
                + '\nClaude Code reads agent files when a session starts: a session already running keeps sending fankeel:' + agent.name + ' — open a new terminal for this to take effect.';
        }
        if (key === 'prose.style') {
            // What the chosen rules cost each brief they join, said when set; a
            // custom text over the suggestion is a warning, never a refusal.
            return [head].concat(require('../lib/prose.js').costLines(projectRoot, out.value, estimateTokens)).join('\n');
        }
        if (key.startsWith('prompt.')) {
            // What a `prompt.*` sentence costs, said when it is set: the tokens its
            // injected line adds to every prompt, by input-check.js's own estimate, and
            // each stage's block against the cap with the profile as it now reads. A
            // warning, never a refusal — the cap is the tests', and the sentence is the
            // user's.
            const n = estimateTokens('\n  - ' + out.value);
            const sizes = blockSizes(profile.read(projectRoot, cfg), root);
            const over = FULL_ROUTE.filter((s) => sizes[s] >= BLOCK_CAP);
            return [
                head,
                '+~' + n + ' tok/輪 — the injected line, by input-check.js estimateTokens',
                'room under ' + BLOCK_CAP + ': ' + FULL_ROUTE.map((s) => s + ' ' + (BLOCK_CAP - sizes[s])).join(' · '),
                over.length ? 'over the cap: ' + over.join(', ') + ' — set anyway; this is a warning, not a refusal' : 'every stage stays under the cap',
            ].join('\n');
        }
        return head;
    }
    if (verb === 'unset') {
        const key = opts.positional[1];
        if (!key) fail('profile unset <key>');
        const file = opts.default ? profile.machineFile(cfg) : profile.projectFile(projectRoot);
        if (!file) fail('No config directory to clear the machine default from.');
        const out = profile.unset(file, key);
        if (!out.ok) fail(out.reason);
        const head = 'fankeel — profile: ' + key + ' cleared  → ' + file;
        const agentfile = require('../lib/agentfile.js');
        const agent = agentfile.agentKey(key);
        if (!agent) return head;
        const agentsDir = opts.default ? path.join(cfg, 'agents') : path.join(projectRoot, '.claude', 'agents');
        return head + '\n' + agentfile.syncLine(agentfile.syncAgent({ pluginRoot: PLUGIN, profileFile: file, agentsDir, name: agent.name, version: pluginVersion() }));
    }
    if (verb === 'suggest') {
        const { values, evidence } = profile.suggest(projectRoot, root);
        const lines = ['fankeel — profile suggested from ' + projectRoot + ' (nothing written)'];
        for (const e of evidence) lines.push('  ' + e);
        const keys = Object.keys(values);
        if (!keys.length) { lines.push('  nothing the history answers'); return lines.join('\n'); }
        lines.push('', JSON.stringify(values, null, 2), '');
        for (const k of keys) lines.push('node ' + posix(path.relative(process.cwd(), __filename)) + ' profile set ' + k + ' ' + profile.shellWord(values[k]) + (opts.project ? ' --project ' + opts.project : ''));
        return lines.join('\n');
    }
    if (verb === 'preset') {
        const name = String(opts.positional[1] || '');
        const file = opts.default ? profile.machineFile(cfg) : profile.projectFile(projectRoot);
        if (!file) fail('No config directory to write the machine default to.');
        // A machine default is no one repository's habit, so only a project
        // file takes balanced's land answers from this repository's history.
        const history = name === 'balanced' && !opts.default ? profile.suggest(projectRoot, root) : null;
        const out = profile.applyPreset(file, name, history ? history.values : null);
        if (!out.ok) fail(out.reason);
        const lines = ['fankeel — profile preset ' + name + '  → ' + file];
        for (const r of out.rows) {
            lines.push('  ' + r.key + ' = ' + (r.value === null ? '(cleared)' : profile.display(r.value)) + (r.from === 'history' ? '  (from history)' : ''));
        }
        if (out.rows.some((r) => r.from === 'history')) for (const e of history.evidence) lines.push('  history: ' + e);
        return lines.join('\n');
    }
    fail('profile is one of: show, set <key> <value> [--default] [--confirm], unset <key> [--default], suggest, preset <manual|balanced|lean> [--default]');
}

// Invariant 7: never on this script's own initiative, so the value is always
// something the caller passed.
//
// `off` used to delete the field rather than store a third value the guard would
// have to interpret. That was right while the field's absence meant off and
// deleting it said the same thing twice. Since 2026-08-30 absence means `ask`,
// so off is the one mode that has nothing else to be written as, and the write
// is what carries it.
function cmdGuard(root, opts) {
    const id = requireSession(opts);
    const mode = String(opts.positional[0] || '').toLowerCase();
    if (!GUARDS.includes(mode)) fail('Guard is one of: ' + GUARDS.join(', '));

    let data = null;
    const wrote = registry.update(root, id, (d) => {
        if (d.active !== true) return false;
        d.guard = mode;
        data = d;
        return true;
    });
    if (!data) fail('No active entry for this session under ' + root);
    if (!wrote) fail('Could not write the entry.');

    // The mode is a field on the lead line, so this is the one command whose own
    // change the statusline shows — and it was the one command that did not
    // write it. The refresh rode the next `stage` or the next prompt, and until
    // one came the line named the mode that had just been replaced.
    //
    // The collision count is asked for rather than passed as `false`: `start`
    // and `task` may hardcode it because a task holding nothing overlaps
    // nothing, but this runs mid-task over files already claimed. Skipping it
    // would take a live `clash` off the statusline as a side effect of setting
    // the mode that exists to make collisions louder.
    const clash = collisions(root, id, data);
    showBadge(opts, id, badge.badgeWord(data.stage, clash.length > 0), Object.assign({ others: clash.length }, data), root);

    return 'fankeel — guard: ' + (data.guard === 'off' ? 'off (warning only)' : data.guard);
}

// Invariant 5: standing down sets a flag, it never deletes. The entry is the
// only record that this task existed, and a task nobody can look back at is how
// the same dead end gets walked into twice.
function cmdDown(root, opts) {
    const id = requireSession(opts);
    // neighbour-waiter: a holder that stands down mid-fix releases its waiters
    // onto the same red, so standing down while one waits takes --force.
    const before = registry.readSession(root, id);
    let waiters = [];
    if (before && before.active === true) {
        if (opts.force !== true) {
            const found = registry.waitersOn(root, id, live.readLive(live.liveConfigDir(), id));
            if (found.length) {
                fail('fankeel — not stood down. ' + registry.waitersLine(found) + NL
                    + 'Finish the fix they wait on, or pass --force to stand down anyway.');
            }
        } else {
            // neighbour-notify §B: forced past its waiters, it tells each one.
            try { waiters = registry.waitersOn(root, id, live.readLive(live.liveConfigDir(), id)); } catch (e) { waiters = []; }
        }
    }
    // down-land-1: at land on a route that has land, an entry with no `land`
    // field never ran `task.js land`, and after `down` it cannot (cmdLand
    // needs an active entry). Said once, never refused.
    const unlanded = Boolean(before) && before.active === true && before.stage === 'land'
        && (normaliseRoute(before.route) || FULL_ROUTE).includes('land') && !before.land;
    // R9 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3): the words given to --reason are kept,
    // trimmed; an empty or missing one writes no key, and group F2 shows the card's no-reason line.
    const reason = typeof opts.reason === 'string' ? opts.reason.trim() : '';
    let data = null;
    let already = false;
    const wrote = registry.update(root, id, (d) => {
        data = d;
        if (d.active !== true) { already = true; return false; }
        d.active = false;
        if (reason) d.downReason = reason;
        // R13: the card's last stage row runs to here, not to whenever the card is written again.
        d.downAt = new Date().toISOString();
        delete d.preanswer;
        delete d.stopped; delete d.leavingAt; delete d.awayAt; delete d.handoverAt; delete d.gateAnswered;
        return true;
    });
    if (!data) fail('No entry for this session under ' + root);
    if (already) return 'fankeel — already stood down.';
    if (!wrote) fail('Could not write the entry.');
    packQuietly(root, id);
    hideBadge(opts, id, root);

    const lines = ['fankeel — stood down: ' + (data.task || 'untitled')];
    if (unlanded) {
        lines.push('land: not recorded — task.js land never ran, so nothing says the branch was merged or pushed;'
            + ' check git status and git log before you leave');
    }
    // R13: every stand-down writes the card, wherever the task stopped, and files the land.md there is now
    // beside it (record.js fileClosing). land-23's `狀態：收尾沒記錄` mark stays (lib/taskcard.js cardMd). Said, never blocking.
    try {
        const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
        for (const l of require('./record.js').fileClosing({ root, projectRoot, sessionId: id, data })) lines.push(l);
    } catch (e) { lines.push('record: card not written — ' + e.message); }
    // land-21: the processes this session started go with the task (land.js reapLines). Said, never blocking.
    try {
        const { reapLines } = require('./land.js');
        for (const l of reapLines(root, data, id)) lines.push(l);
    } catch (e) { lines.push('processes: not closed — ' + e.message); }
    if (waiters.length) {
        lines.push(registry.waitersLine(waiters));
        for (const l of registry.notifyLines(waiters, { sessionId: id, task: data.task }, 'stand down')) lines.push(l);
    }
    const notes = registry.notesOf(data);
    if (notes.length) {
        lines.push('');
        lines.push('These die with the task. Anything still true belongs in CLAUDE.md, a commit message or a TODO entry:');
        for (const n of notes) lines.push('  - ' + n);
    }
    return lines.join('\n');
}

// The one place another session's file is written, and it is deactivated in the
// same run rather than left for a second step that might not happen.
function cmdAdopt(root, opts) {
    const id = requireSession(opts);
    const from = opts.positional[0];
    if (!from) fail('Give the session id to adopt from.');
    if (from === id) fail('That is this session.');

    let source = registry.readSession(root, from);
    // An ended entry may be on the shelf (lib/shelf.js); bring it and its build
    // directory back first, so the rest of adopt reads and writes it where it
    // always did.
    if (!source && require('../lib/shelf.js').restore(root, from)) source = registry.readSession(root, from);
    if (!source) fail('No entry for ' + from + ' under ' + root);

    if (placeholder(source)) fail(from + ' is still at ' + source.stage + ': it has no task to adopt.');

    const mine = registry.readSession(root, id);
    const mineInit = placeholder(mine);
    if (mine && mine.active === true && !mineInit) fail('This session already owns an active task. Stand it down first.');

    const stamp = now();
    const claims = registry.claimsOf(source);
    const adoptedRoute = normaliseRoute(source.route) || FULL_ROUTE.slice();
    const data = {
        task: source.task,
        project: registry.projectOf(source) || undefined,
        claims: claims.length ? claims : undefined,
        route: adoptedRoute,
        // Derived rather than copied from `source.class`: a class copied across
        // can name a route the record does not have, which is this defect one
        // session sideways.
        class: classForRoute(adoptedRoute) || undefined,
        // §1: the source's measure crosses over whole, planTasks with it; a
        // source written before measure existed gets one derived here. A class
        // still matching the route counts as said, as start counts class.default.
        measure: plainMap(source.measure).tier ? Object.assign({}, source.measure)
            : tierFor({ cls: source.floor || (classForRoute(adoptedRoute) === source.class ? source.class : null),
                todo: registry.todosOf(source), route: adoptedRoute }),
        stage: source.stage || 'survey',
        // This session's, not the source's. The task moves between sessions and
        // the directory belongs to the session — the one giving it up may
        // already have exited.
        configDir: live.liveConfigDir() || undefined, host: live.liveHostId() || undefined,
        // This session's own, matching `configDir` above — not copied from
        // `source`, because the version records which process wrote the
        // record and a fresh session may be running a different one.
        version: pluginVersion(),
        active: true,
        // The source's, not this stamp. `started` is the tie-break, and adopting
        // transfers the work rather than re-answering which session reached these
        // files first: re-stamping it lost that answer permanently, so a session
        // inheriting three days of work yielded to a task opened a minute ago.
        started: source.started || stamp,
        // Every session this task passed through, oldest first, so land's
        // export (`record.js session`) can bundle all of them.
        sessions: (Array.isArray(source.sessions) ? source.sessions : []).concat(from),
        updated: stamp,
    };
    if (source.notes) data.notes = source.notes;
    if (registry.laterOf(source).length) data.later = registry.laterOf(source);
    if (source.next) data.next = source.next;
    if (source.guard) data.guard = source.guard;
    if (source.floor) data.floor = source.floor;
    // docs/90-agent/plans/2026-11-24-worktree-gc-design.md §2: residue.js sweep
    // may have removed a stood-down task's checkout and writes no entry
    // (Invariant 1), so the field crosses only while the directory is there.
    let worktreeGone = null;
    if (source.worktree) {
        const wt = typeof source.worktree.path === 'string' ? source.worktree.path : '';
        if (wt && fs.existsSync(path.resolve(root, wt))) data.worktree = source.worktree;
        else worktreeGone = 'worktree: ' + (wt || '(no path)') + ' 已不在，沒接';
    }
    if (registry.todosOf(source).length) data.todo = registry.todosOf(source);
    // The rename's lap base goes with the task. `moves` crosses over below, and without
    // this a renamed task adopted here would number its laps from the old task's again.
    if (Number.isInteger(source.lapped) && source.lapped > 0) data.lapped = source.lapped;

    // The cost history splits by what it measures, and only one half survives a
    // change of session. `clock` and `waited` are wall-clock, which does not
    // care who read it. `burn` is two sightings of *this session's* context, so
    // carrying a pair across subtracts the source's ruler from the new
    // session's: a negative that disappears into `null`, or a positive holding
    // the whole of the new session's baseline. Left behind rather than guessed.
    //
    // The clock carries its distance and not its timestamps. Between the source
    // going quiet and this adopt there may be a fortnight, and that fortnight is
    // already reported twice — by `updated`, and by the `(last seen 16d ago)`
    // line. Letting it into `clock` as well bills a stage for the days nobody
    // was on it.
    //
    // `gateAt` is absent from this record for the same reason it is absent from
    // the field list above: it is an interval with one end, and the next answer
    // in this session would close it against a stamp from another one.
    const at = Date.parse(stamp);
    const clocked = plainMap(source.clock);
    const clock = {};
    for (const stage of Object.keys(clocked)) {
        const held = registry.clockOf(source, stage);
        if (held) clock[stage] = [at - held, at];
    }
    if (Object.keys(clock).length) data.clock = clock;
    // Copied rather than read through `waitedOf`, which hides a zero. A gate
    // that took no measurable time still happened, and the record is where that
    // is kept; the hiding belongs to the display.
    const waitedIn = plainMap(source.waited);
    const waited = {};
    for (const stage of Object.keys(waitedIn)) {
        const ms = waitedIn[stage];
        if (Number.isFinite(ms) && ms >= 0) waited[stage] = ms;
    }
    if (Object.keys(waited).length) data.waited = waited;
    // `moves` is wall-clock too, and goes over the way `clock` does: shifted by
    // the gap between the source's last sighting and this adopt, so the order
    // and the spacing survive and the fortnight nobody was on it does not. A
    // third element is a context reading, not a timestamp, and crosses over
    // unshifted rather than being dropped with the rest of the entry.
    const quietAt = Date.parse(source.updated);
    if (Array.isArray(source.moves) && Number.isFinite(quietAt)) {
        const moves = source.moves
            .filter((m) => Array.isArray(m) && (m.length === 2 || m.length === 3)
                && typeof m[0] === 'string' && Number.isFinite(m[1]))
            .map((m) => (Number.isFinite(m[2]) ? [m[0], m[1] + (at - quietAt), m[2]] : [m[0], m[1] + (at - quietAt)]));
        if (moves.length) data.moves = moves;
    }
    // Two records, two locks, and no way to make the pair atomic — which is why
    // the failure below names the state it can leave behind rather than
    // pretending it cannot happen. Each side is atomic on its own, which is the
    // part that was missing.
    if (!registry.replace(root, id, data)) fail('Could not write this session\'s entry.');

    // The source's badge goes too. Reaching into another session's state is
    // already what adopt is, and a badge still reading `build` for a task this
    // session took over is the statusline telling that window a lie it has no
    // way to notice.
    hideBadge(opts, from, root, false);
    if (!registry.update(root, from, (d) => { d.active = false; })) {
        fail('Adopted, but could not stand the source down. Two sessions now claim these files — stand ' + from + ' down by hand.');
    }
    packQuietly(root, from);

    const adoptClash = collisions(root, id, data);
    showBadge(opts, id, badge.badgeWord(data.stage, adoptClash.length > 0), Object.assign({ others: adoptClash.length }, data), root, false);
    const stationDir = claudeDir(opts);
    if (stationDir) refreshStation(stationDir, root);

    const lines = ['fankeel — adopted: ' + (data.task || 'untitled') + ' @ ' + data.stage];
    lines.push('  ' + from + ' is now stood down.');
    if (worktreeGone) lines.push('  ' + worktreeGone);
    // Which of the claims moved since the hand-off: the new session's first reading list.
    const sinceSha = registry.handoffShaOf(source);
    if (sinceSha && claims.length) {
        let changed = null;
        try {
            changed = execFileSync('git', ['diff', '--name-only', sinceSha, 'HEAD'], { windowsHide: true, cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
                .split(/\r?\n/).filter(Boolean);
        } catch (e) { changed = null; }
        if (changed) {
            const hit = claims.filter((c) => changed.some((f) => f === c || f.startsWith(c + '/')));
            if (hit.length) {
                lines.push('  claims changed since handoff ' + sinceSha.slice(0, 8) + ':');
                for (const c of hit) lines.push('    - ' + c);
            } else {
                lines.push('  no claim changed since handoff ' + sinceSha.slice(0, 8) + '.');
            }
        }
    }
    lines.push('');
    for (const line of describe(root, id, data)) lines.push('  ' + line);
    return lines.join('\n');
}

// The second place another session's file is written, and the smaller one.
// `adopt` takes a task over; this only puts a claim down. Wanting a stale badge
// gone is not wanting somebody else's work.
//
// It never deletes. `cmdAdopt` reads a source entry without requiring it to be
// active, so a claim cleared by mistake can still be adopted back with its notes
// and its `next` intact.
function cmdClear(root, opts) {
    const id = requireSession(opts);
    const target = opts.positional[0];
    if (!target) fail('Give the session id to clear.');
    const out = clearEntry(root, target, { callerId: id, force: opts.force === true });
    if (!out.ok) {
        // Each `fail` ends the command; the strings are the ones the tests read.
        if (out.reason === 'self') fail('That is this session. Use `down`, which prints the notes that are about to die.');
        if (out.reason === 'invalid') fail('Not a session id: ' + target);
        if (out.reason === 'missing') fail('No entry for ' + target + ' under ' + root);
        if (out.reason === 'inactive') return 'fankeel — already stood down.';
        if (out.reason === 'fresh') {
            fail('That entry was last seen ' + (out.age ? out.age + ' ago' : 'recently') + ': '
                + (out.data.task || 'untitled') + ' @ ' + (out.data.stage || '?')
                + NL + 'Pass --force if you know the terminal is gone.');
        }
        fail('Could not write the entry.');
    }
    // `out.data` is the record clearEntry read before its write, which is the
    // same read the old inline body used — `data` here keeps the tail below
    // untouched rather than threading `out.` through every reference in it.
    const data = out.data;
    hideBadge(opts, target, root);

    // Prose rather than a command, because the command would not run for the
    // caller who typically types this one: `adopt` refuses a session that already
    // owns an active task, and a session tidying up other claims usually does.
    return 'fankeel — cleared: ' + (data.task || 'untitled') + ' @ ' + (data.stage || '?')
        + NL + 'That badge is down. This one is not: the clash clears on the next prompt.'
        + NL + 'The entry is still there, notes and all, and `adopt` takes the task back —'
        + NL + 'from a session owning no active task of its own, which is the only caller'
        + NL + 'it accepts.';
}

// The third place another session's file is written, and the smallest. `clear`
// puts the whole task down; this takes named paths off its `claims` and leaves
// stage, notes, `next`, every other claim and `active` as they were — a
// neighbour still at land keeps landing. All or nothing: one path it does not
// hold refuses the lot, so a typo never half-releases.
//
// No age gate, unlike `clear`: nothing is stood down, and the neighbour's next
// edit to one of these paths claims it again through `hooks/touch.js`.
function cmdRelease(root, opts) {
    const id = requireSession(opts);
    const target = opts.positional[0];
    if (!target) fail('Give the session id, then the paths to release.');
    if (target === id) fail('That is this session. Its claims come from its own edits; `task` clears them.');
    if (!registry.sessionPath(root, target)) fail('Not a session id: ' + target);
    const paths = splitScope(opts.positional.slice(1).join(','));
    if (!paths.length) fail('Give the paths to release after the session id.');

    let data = null;
    let missing = [];
    const wrote = registry.update(root, target, (d) => {
        data = d;
        if (d.active !== true) return false;
        const held = registry.claimsOf(d);
        missing = paths.filter((p) => !held.includes(p));
        if (missing.length) return false;
        d.claims = held.filter((p) => !paths.includes(p));
        return true;
    });
    if (!data) {
        // The update never ran: no file, or `withLock` gave up on a held lock.
        if (registry.readSession(root, target)) fail('Could not write the entry for ' + target + ' (its lock is held).');
        fail('No entry for ' + target + ' under ' + root);
    }
    if (data.active !== true) return 'fankeel — already stood down: its claims block nobody.';
    if (missing.length) fail('Not held by ' + target + ': ' + missing.join(', ') + NL + 'Nothing released.');
    if (!wrote) fail('Could not write the entry.');
    return 'fankeel — released from ' + (data.task || 'untitled') + ' @ ' + (data.stage || '?') + ': ' + paths.join(', ')
        + NL + 'Its stage, notes, next and other claims are as they were.'
        + NL + 'Its next edit to one of these paths claims it again.';
}

// Re-routing is a separate command from `stage` on purpose. Moving along a route
// is routine; changing what the route *is* is a decision about the shape of the
// task, and the two should not be one keystroke apart.
function cmdRoute(root, opts) {
    const id = requireSession(opts);
    // Read once for the two refusals below, which have to print before anything
    // is written, then re-read under the lock for the write itself. `data` is
    // reassigned there so the badge and the return line describe what landed.
    let data = registry.readSession(root, id);
    if (!data || data.active !== true) fail('No active entry for this session under ' + root);

    const given = normaliseRoute(splitScope(opts.positional[0] || opts.route));
    if (!given) {
        fail('A route is stages from: ' + STAGE_NAMES.join(', ')
            + NL + 'No repeats, and land last if it is there at all.');
    }
    // The stage this task is actually in has to survive the change, or the badge
    // would show a stage the route does not contain and no progress could be
    // read from either.
    if (!given.includes(data.stage)) {
        fail('This task is at `' + data.stage + '`, which that route does not contain.'
            + NL + 'Move to a stage on the new route first, or include it.');
    }
    // A class said at `start` is the floor. 2026-09-23: a survey stage agent ran
    // this command and took an architectural task down to bounded, dropping plan
    // and audit, with nothing to stop it.
    const floorRoute = routeForClass(data.floor);
    const dropped = floorRoute ? floorRoute.filter((s) => !given.includes(s)) : [];
    if (dropped.length) {
        fail('This task was started as `' + data.floor + '`, and that is its floor: a route may add stages, never drop them.'
            + NL + 'Dropped: ' + dropped.join(', ') + '. Going lighter is a new task, and the user decides that.');
    }

    const before = normaliseRoute(data.route) || FULL_ROUTE;
    const wrote = registry.update(root, id, (d) => {
        d.route = given;
        // The class is the route said out loud, and it is injected on every
        // prompt. Left behind, it describes stages the new route does not
        // contain.
        const cls = classForRoute(given);
        if (cls) d.class = cls;
        else delete d.class;
        // §1: the tier follows the new route. A preset route set `class` just
        // above, so it reads as said (`tierFrom: 'class'`); the other keys of
        // measure (planTasks, files) are kept.
        d.measure = Object.assign({}, plainMap(d.measure), tierFor({ cls, todo: registry.todosOf(d), route: given }));
        data = d;
    });
    if (!wrote) fail('Could not write the entry.');
    const clash = collisions(root, id, data);
    showBadge(opts, id, badge.badgeWord(data.stage, clash.length > 0), Object.assign({ others: clash.length }, data), root);

    const at = positionIn(given, data.stage);
    const skippedStages = FULL_ROUTE.filter((s) => !given.includes(s));
    const hint = modelHint(given);
    const shown = 'fankeel — route: ' + before.join(' → ') + NL + '           now: ' + given.join(' → ')
        + (skippedStages.length ? NL + '           skipping: ' + skippedStages.join(', ') + ' — say which and why' : '')
        + (hint ? NL + hint : '');
    if (!at) return shown;
    return shown + NL + '           at ' + data.stage + ', ' + at.step + ' of ' + at.steps;
}

// The branch `dir` is checked out on when that branch is the one work lands
// on, else null: a named branch, never one of fankeel's own `fk/` branches,
// and the one origin/HEAD points at — `main` or `master` where the checkout
// has no such ref (lib/branchgap.js baseOf).
function onBase(dir) {
    let branch = null;
    try { branch = execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { windowsHide: true, cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return null; }
    if (!branch || branch.startsWith('fk/')) return null;
    return branch === branchgap.baseOf(dir) ? branch : null;
}

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §3: how many
// files the merge changed, from the land log's merge record (scripts/land.js
// writes `done merge { base, sha }`). Null when there is no such record or git
// cannot answer; cmdLand then counts the claims, which are capped at
// registry.MAX_CLAIMS and blind to Bash writes — a floor, not a count.
function mergedFiles(root, data, projectRoot) {
    const landlog = require('../lib/landlog.js');
    let merge = null;
    try { merge = landlog.state(landlog.fileFor(root, data)).merge; } catch (e) { return null; }
    const ends = merge && merge.phase === 'done' ? merge.data : null;
    if (!ends || !ends.base || !ends.sha) return null;
    try {
        const out = execFileSync('git', ['diff', '--name-only', String(ends.base), String(ends.sha)],
            { windowsHide: true, cwd: projectRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
        return { files: out.split(/\r?\n/).filter((l) => l.trim()).length, filesFrom: 'merge' };
    } catch (e) { return null; }
}

// 使用者在 land 選單實際答的（或 profile 已經答的），寫一次進 entry。不動 stage、
// 不動 badge——land 這個時間點通常已經在往 down 走，不是 collision 相關的欄位。
// `profile.suggest` 讀回這裡的紀錄，是 `keep` 唯一能被建議出來的路徑：
// git 的 merge 歷史看得到 `merge`，以及 subject 為 `Merge pull request` 的 `pr`。
function cmdLand(root, opts) {
    const id = requireSession(opts);
    const verb = String(opts.positional[0] || '').toLowerCase();
    if (!LAND_VERBS.includes(verb)) fail('land is one of: ' + LAND_VERBS.join(', '));

    const current = registry.readSession(root, id);
    if (!current || current.active !== true) fail('No active entry for this session under ' + root);
    const projectRoot = docs.projectRootsFor(root, current.project ? [current.project] : [], docs.warnOnce)[0] || root;
    const why = suite.blocker(root, current, projectRoot);
    if (why) fail(why);
    // A run that was red before the green one land accepts is said here, by name.
    const rec = suite.readRecord(root, current);
    const last = rec && Array.isArray(rec.runs) ? rec.runs.length : 0;
    const reds = suite.redBefore(rec).map((r) => NL + 'suite: green on run ' + last + '; red on run ' + r.run + ' — '
        + (r.failed && r.failed.length ? r.failed.join(', ') : 'no names recorded')).join('');
    // land-14: a red record blocker let through, because every test it failed
    // was red at the base suite.js --baseline ran, is said here by name.
    const cmp = rec && rec.ok !== true ? suite.againstBase(rec, projectRoot) : null;
    const asBase = cmp ? NL + 'suite: red at ' + String(rec.sha).slice(0, 8) + ' as at base ' + cmp.base.slice(0, 8) + ' — ' + cmp.inherited.join('; ') : '';
    // One gap(), measured here, is what the distance line prints and what
    // d.land.gap holds (branch-gap design §3).
    const g = branchgap.gap(projectRoot);
    if (opts.from !== undefined && verb !== 'merge') fail('--from goes with merge only: task.js land merge --from <branch>');
    if (opts.from !== undefined && !String(opts.from).trim()) fail('--from needs a branch name: task.js land merge --from <branch>');
    const from = opts.from !== undefined ? String(opts.from).trim() : null;
    // A `merge` typed where nothing was merged: no worktree on the entry, none
    // named by the suite record, no --from naming the branch land.js merged.
    // On the base branch that is recorded as `direct`; anywhere else it is
    // refused, naming both ways out. No git repo or no base: as before.
    const ownTree = (rec || {}).tree;
    const untreed = verb === 'merge' && !from && !worktreeOf(current) && !ownTree;
    const landedOn = untreed ? onBase(projectRoot) : null;
    if (untreed && !landedOn && g && g.base) {
        const b = g.branch || '(detached)';
        fail(['land: ' + b + ' is not ' + g.base + ' — nothing was merged',
            branchgap.line(g),
            'land: run land.js merge --branch ' + b + ' then task.js land merge --from ' + b + ', or task.js land stay'].join(NL));
    }
    const kind = landedOn ? 'direct' : verb;

    // §3: read outside the lock — git runs here, and the update below only
    // copies the answer in.
    const merged = mergedFiles(root, current, projectRoot);
    // docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: the idle count
    // against worktree.limit, read the way orient reads it — dryRun, nothing
    // deleted here; land.js clean is what sweeps. Said, never blocking.
    let wt = null;
    if (g) {
        try {
            const residue = require('./residue.js');
            const result = residue.sweep(projectRoot, { dryRun: true, confirm: false });
            const limit = profile.worktreeLimit(valuesOfRecord(root, current, opts));
            const line = residue.worktreeLine(result, limit);
            if (line) wt = { line, limit, idle: result.idle, kept: result.idle > limit ? result.kept : [] };
        } catch (e) {
            wt = { error: String((e && e.message) || e).trim().split(/\r?\n/)[0] || 'no message' };
        }
    }
    let data = null;
    const wrote = registry.update(root, id, (d) => {
        if (d.active !== true) return false;
        const land = { integration: kind, at: now() };
        if (from) land.from = from;
        if (kind === 'stay') land.branch = g ? g.branch : null;
        if (opts.push !== undefined) land.push = opts.push;
        if (g) land.gap = { ahead: g.ahead, behind: g.behind, days: g.days, unpushed: g.unpushed };
        if (wt && wt.line && wt.idle > wt.limit) land.worktrees = { idle: wt.idle, limit: wt.limit, line: wt.line };
        d.land = land;
        d.measure = Object.assign({}, plainMap(d.measure),
            merged || { files: registry.claimsOf(d).length, filesFrom: 'claims' });
        data = d;
        return true;
    });
    if (!data) fail('No active entry for this session under ' + root);
    if (!wrote) fail('Could not write the entry.');

    // Judgement 76, step C: the land is recorded, so the task's scratch/
    // (lib/handoff.js scratchDir) goes now; its reports beside it stay.
    let swept = '';
    try {
        const gone = require('../lib/scratch.js').removeScratch(root, data);
        if (gone) swept = NL + 'scratch: removed ' + gone.dir + ' (' + gone.files + ' files)';
    } catch (e) { swept = NL + 'scratch: could not remove — ' + e.message; }

    // docs/99-archive/2026-11-12-todo-batch-design.md §4: land's report, its answer, context.md and the
    // card it composes go into the task's records directory now. Said, never blocking.
    let closing = '';
    try {
        closing = require('./record.js').fileClosing({ root, projectRoot, sessionId: id, data }).map((l) => NL + l).join('');
    } catch (e) { closing = NL + 'record: card not written — ' + e.message; }

    // land-21: a task with no worktree never runs land.js clean, so its
    // processes go here (land.js reapLines). Said, never blocking.
    let reaped = '';
    if (!worktreeOf(data)) {
        try {
            const { reapLines } = require('./land.js');
            reaped = reapLines(root, data, id).map((l) => NL + l).join('');
        } catch (e) { reaped = NL + 'processes: not closed — ' + e.message; }
    }

    // neighbour-waiter: land is where a holder's fix reaches main, so who
    // waits on it is said here too. Said, never blocking.
    let waiting = '';
    try {
        const waiters = registry.waitersOn(root, id, live.readLive(live.liveConfigDir(), id));
        if (waiters.length) {
            waiting = NL + registry.waitersLine(waiters)
                + registry.notifyLines(waiters, { sessionId: id, task: current.task }, 'land').map((l) => NL + l).join('');
        }
    } catch (e) { waiting = NL + 'waiters: not read — ' + e.message; }

    // The distance line, and the push question where the branch has been away
    // too long and holds commits no remote has. Same g as d.land.gap above.
    let distance = '';
    if (g) {
        distance = NL + branchgap.line(g);
        const values = valuesOfRecord(root, current, opts);
        const limit = profile.parseBranchLimit(String(values['branch.limit'] || '')) || { days: 3, commits: 100 };
        const themes = profile.parseBranchTheme(values['branch.theme'] == null ? null : String(values['branch.theme'])) || [];
        const past = branchgap.over(g, limit, themes);
        // land-stay-1: a push line always, so a land report always has one
        // to copy and hooks/gate.js can ask for it.
        const decides = values['land.push'] === undefined || values['land.push'] === null ? 'unset' : String(values['land.push']);
        distance += NL + (past && g.unpushed > 0 ? 'push: ask — ' + past + '，沒推 ' + g.unpushed : 'push: land.push — ' + decides);
    }
    // The line a land report copies; past the limit each kept worktree and why,
    // and hooks/gate.js landGap asks for the line (as branch.limit's push: ask).
    let worktrees = '';
    if (wt && wt.error) worktrees = NL + 'worktrees: not read — ' + wt.error;
    else if (wt) worktrees = NL + wt.line + wt.kept.map((k) => NL + '  kept ' + k.name + ' — ' + k.why).join('');
    const said = kind === 'stay' ? 'stay on ' + ((g && g.branch) || '(detached)')
        : landedOn ? 'direct (already on ' + landedOn + ', nothing to merge)'
        : from ? 'merge from ' + from
        : verb;
    return 'fankeel — land: ' + said + (opts.push === true ? ', push' : opts.push === false ? ', no push' : '') + reds + asBase + swept + closing + reaped + waiting + distance + worktrees;
}

// docs/03-decisions/2026-11-03-preanswered-gate.md: the stages whose gates
// this task answers itself while the user is away. A bare stage word takes
// that gate's `(Recommended)` option (hooks/gate.js reads it off the
// stage's `json gate` block; none marked, and the user is asked);
// `<stage>=暫停` takes the pause option instead. Written on this record
// only; lib/guard.js stops PREANSWER_STOPS while it is set, and `task` and
// `down` clear it.
function stageAnswers(words, route, verb) {
    const { PREANSWER_RECOMMENDED } = require('../lib/stages.js');
    const { PAUSE } = require('../lib/handoff.js');
    const answers = {};
    for (const word of words) {
        const at = word.indexOf('=');
        const stage = (at > 0 ? word.slice(0, at) : word).trim().toLowerCase();
        const label = at > 0 ? word.slice(at + 1).trim() : PREANSWER_RECOMMENDED;
        if (!stage || !label) fail(verb + ' takes <stage> or <stage>=暫停, one per stage: ' + word);
        if (!route.includes(stage)) fail('`' + stage + '` is not on this task\'s route (' + route.join(',') + ').');
        if (label !== PREANSWER_RECOMMENDED && !PAUSE.test(label)) {
            fail('`' + word + '`: a pre-answered gate takes its (Recommended) option — give the bare stage (' + stage + ') — or a pause option (' + stage + '=暫停).');
        }
        answers[stage] = label;
    }
    return answers;
}

// task-2: the survey gate can split a patrol entry into a task of its own; this
// task then no longer closes it, and `record.js write` stops listing its
// `todo.js done` line. An explicit command, because nothing records the split.
function cmdTodo(root, opts) {
    const id = requireSession(opts);
    if (!opts.drop) fail('todo needs --drop <entry id>: the entry this task no longer closes.');
    const drop = String(opts.drop).trim();
    let held = false;
    const wrote = registry.update(root, id, (d) => {
        if (d.active !== true) return false;
        const list = registry.todosOf(d);
        if (!list.includes(drop)) return false;
        held = true;
        const rest = list.filter((t) => t !== drop);
        if (rest.length) d.todo = rest;
        else delete d.todo;
        return true;
    });
    if (!wrote) fail('Could not write the entry.');
    if (!held) fail('This task does not close ' + drop + '.');
    const left = registry.todosOf(registry.readSession(root, id));
    return 'fankeel — todo: dropped ' + drop + (left.length ? NL + '  still closes: ' + left.join(', ') : '');
}

// guard-15: the rules frozen with a pre-answer (lib/registry.js preanswerRules).
function rulesNow(root, current) {
    try { return require('../lib/profile.js').profileFor(root, current).values['preanswer.rules'] || []; }
    catch (e) { return []; }
}

function cmdPreanswer(root, opts) {
    const id = requireSession(opts);
    const current = registry.readSession(root, id);
    if (!current || current.active !== true) fail('No active entry for this session under ' + root);
    const route = normaliseRoute(current.route) || FULL_ROUTE;
    const answers = stageAnswers(opts.positional, route, 'preanswer');
    if (!Object.keys(answers).length) fail('Give one stage per pre-answered gate, e.g. verify audit land');
    if (!registry.setPreanswer(root, id, answers, rulesNow(root, current))) fail('Could not write the entry.');
    return 'fankeel — preanswer: ' + Object.entries(answers).map(([s, l]) => s + '=' + l).join(' ')
        + NL + 'hard stops while set: ' + registry.PREANSWER_STOPS.join(', ');
}

// docs/03-decisions/2026-11-05-away-entrance.md: the one entrance for a user
// who is leaving. No stage word: every stage on the route takes its
// (Recommended) option; stage words take `preanswer`'s syntax. One write
// (lib/registry.js leave): leavingAt and the pre-answers together.
// foreign-model-7: then routeLines, after the servers.
function cmdAway(root, opts) {
    const id = requireSession(opts);
    const current = registry.readSession(root, id);
    if (!current || current.active !== true) fail('No active entry for this session under ' + root);
    const route = normaliseRoute(current.route) || FULL_ROUTE;
    const answers = opts.positional.length
        ? stageAnswers(opts.positional, route, 'away')
        : registry.awayAnswers(route, current.stage);
    const servers = awayPreflight(path.join(root, registry.projectOf(current)));
    const routed = routeLines(root, current);
    if (!registry.leave(root, id, answers, rulesNow(root, current))) fail('Could not write the entry.');
    return ['fankeel — away: ' + Object.entries(answers).map(([s, l]) => s + '=' + l).join(' '),
        'hard stops while set: ' + registry.PREANSWER_STOPS.join(', ')].concat(servers).concat(routed).join(NL);
}

// render-7: the servers `.fankeel/render.json` declares, checked the moment
// the user leaves (`render.js preflight`, which starts nothing). One that is
// down, or whose start no allow rule lets through, is the last question
// before leaving — asked now, not queued to the 收工清單.
function awayPreflight(dir) {
    const file = path.join(dir, '.fankeel', 'render.json');
    if (!fs.existsSync(file)) return [];
    const r = require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, 'render.js'), 'preflight', file],
        { encoding: 'utf8', windowsHide: true, timeout: 60000 });
    const out = String(r.stdout || '').trim();
    if (!out) return ['preflight: render.js printed nothing (' + (r.error ? r.error.message : 'exit ' + r.status) + ')' + (String(r.stderr || '').trim() ? ' — ' + String(r.stderr || '').trim() : '')];
    const lines = out.split(/\r?\n/);
    const ask = lines.find((l) => l.startsWith('ask: '));
    if (ask && ask !== 'ask: none') {
        lines.push('ask before leaving: ' + ask.slice('ask: '.length) + ' — down, or its start has no allow rule; ask now, as the last question before the user leaves, not on the 收工清單');
    }
    return lines;
}

// foreign-model-7 (docs/90-agent/judgements/2026-11-25-model-relay-adopt-risk.md:166-169,
// 2026-11-25-other-model-experiment.md:163): security's egress inventory — a
// session whose traffic is rerouted reads quota, spend and model pins that may
// not be Anthropic's. A trip wire for the foreign-model experiment, so it is
// silent while foreign.mode is off. Names and where they are set, never values.
// Not inside awayPreflight: that returns early with no render.json.
const ROUTE_VARS = ['ANTHROPIC_BASE_URL', 'HTTPS_PROXY', 'NODE_EXTRA_CA_CERTS'];

function routeLines(root, current, env) {
    const e = env || process.env;
    let mode = 'off';
    try { mode = profile.profileFor(root, current).values['foreign.mode'] || 'off'; } catch (err) { return []; }
    if (mode === 'off') return [];
    const project = path.join(root, registry.projectOf(current));
    const configDir = current.configDir || profile.configDirOf(e);
    const files = [configDir ? path.join(configDir, 'settings.json') : null,
        path.join(project, '.claude', 'settings.json'), path.join(project, '.claude', 'settings.local.json')].filter(Boolean);
    const found = [];
    for (const name of ROUTE_VARS) {
        if (e[name]) { found.push(name + ' (process env)'); continue; }
        const at = files.find((f) => {
            const j = readObject(f);
            return Boolean(j && j.env && typeof j.env === 'object' && j.env[name]);
        });
        if (at) found.push(name + ' (' + at + ')');
    }
    if (!found.length) return [];
    return ['route: ' + found.join(', ') + ' set while foreign.mode is ' + mode
        + ' — quota, spend and model pins may no longer describe Anthropic; check where this session\'s traffic goes before leaving'];
}

// docs/99-archive/2026-11-16-away-stuck-design.md §5: the loud stop. A
// task with nothing left it can do records where it is stuck and the line the
// user has to type (lib/registry.js addStuck, by: 'model'), then ends the turn;
// hooks/stop.js lets a turn with an unseen one end, and the user's next prompt
// shows it first. Not `park`: lib/handoff.js already calls a stage agent's
// wait `parked`.
const STUCK_USAGE = 'Say where it is stuck: stuck "<why>" [--run "<the command>"] --session <id>';

function cmdStuck(root, opts) {
    const why = opts.positional.join(' ').trim();
    if (!why) fail(STUCK_USAGE);
    const id = requireSession(opts);
    const current = registry.readSession(root, id);
    if (!current || current.active !== true) fail('No active entry for this session under ' + root);
    if (!registry.addStuck(root, id, { why, run: opts.run, by: 'model' })) fail('Could not write the entry.');
    return '已記下，結束這個回合';
}

// The files this task means to edit, set as `intends` and compared with every
// live neighbour's effective claims and intends. A plan is read through its
// Files blocks (Modify and Test); a `-design.md` through its file table. A
// neighbour at build or later is a `warn` — it is already writing; any
// earlier stage is a `note`. It prints and blocks nothing.
const WRITING_STAGES = ['build', 'verify', 'audit', 'land'];

function cmdIntends(root, opts) {
    const id = requireSession(opts);
    const given = opts.positional;
    if (!given.length) fail('Give the plan or design file: intends <file>... --session <id>');
    const listed = [];
    // §3: each plan's task count, keyed by its path from the root, so the
    // same plan read twice replaces its count rather than adding to it. A
    // design has no tasks and is not counted.
    const counts = {};
    for (const file of given) {
        let text = null;
        try {
            text = fs.readFileSync(path.resolve(file), 'utf8');
        } catch (e) { /* named below */ }
        if (text === null) fail('Cannot read ' + file);
        const isDesign = /-design\.md$/.test(file);
        const tasks = isDesign ? null : plantasks.parsePlan(text).tasks;
        if (tasks) counts[posix(path.relative(root, path.resolve(file)))] = tasks.length;
        const paths = isDesign
            ? plantasks.filedPaths(text)
            : tasks.flatMap((t) => t.modify.concat(t.delete, t.test));
        for (const p of paths) if (!listed.includes(p)) listed.push(p);
    }
    const mine = registry.readSession(root, id);
    if (!mine || mine.active !== true) fail('No active entry for this session under ' + root);

    const sub = registry.projectOf(mine).replace(/\\/g, '/').replace(/\/+$/, '');
    if (!registry.setIntends(root, id, listed.map((p) => (sub ? sub + '/' + p : p)))) fail('Could not write the entry.');
    if (Object.keys(counts).length && !registry.update(root, id, (d) => {
        const m = plainMap(d.measure);
        d.measure = Object.assign({}, m, { planTasks: Object.assign({}, plainMap(m.planTasks), counts) });
    })) fail('Could not write the entry.');
    const data = registry.readSession(root, id) || mine;

    const liveState = live.readLive(live.liveConfigDir(), id);
    const alive = registry.readActive(root).filter((o) => o.sessionId !== id
        && live.isLive(liveState, o.sessionId, o.data && o.data.configDir)
        && !live.presumedGone(liveState, o.sessionId, o.data && o.data.configDir, o.data, Date.now()));
    const pool = [{ data }].concat(alive);
    const held = registry.intendsOf(data);
    const lines = ['fankeel — intends: ' + held.length + ' path' + (held.length === 1 ? '' : 's') + ' from ' + given.join(', ')];
    for (const other of alive) {
        const theirs = effectiveClaims(other.data, pool).concat(registry.intendsOf(other.data));
        const shared = overlapPaths(held, theirs);
        if (!shared.length) continue;
        const stage = String(other.data.stage || '?');
        const level = WRITING_STAGES.includes(stage) ? 'warn' : 'note';
        lines.push(level + ': ' + (other.data.task || 'untitled') + ' @ ' + stage + ' — ' + shared.join(', '));
    }
    if (lines.length === 1) lines.push('none');
    return lines.join(NL);
}

const COMMANDS = {
    show: cmdShow,
    route: cmdRoute,
    start: cmdStart,
    stage: cmdStage,
    task: cmdTask,
    note: cmdNote,
    next: cmdNext,
    guard: cmdGuard,
    profile: cmdProfile,
    down: cmdDown,
    adopt: cmdAdopt,
    take: cmdTake,
    clear: cmdClear,
    release: cmdRelease,
    land: cmdLand,
    preanswer: cmdPreanswer,
    away: cmdAway,
    stuck: cmdStuck,
    intends: cmdIntends,
    todo: cmdTodo,
};

const USAGE = [
    'fankeel task — the registry entry for this session.',
    '',
    '  show [--all]                      what this session owns, and who else is live;',
    '                                    --all adds every entry the registry holds,',
    '                                    stood down included, newest first',
    '  start --task "..." [--project <dir>] [--route "survey,build,verify"]',
    '                                    begin, at the first stage of the route',
    '                                    --todo <id> (repeatable) is refused while another live',
    '                                    session holds that id; --force starts anyway',
    '  task "..."                        a new task here: clears claims, notes and next',
    '  stage <name> [--render <file>]    move along the route; leaving build with no plan,',
    '                                    a page change needs the render reviewer\'s return',
    '  route "a,b,c"                     re-route a task that changed shape',
    '  note "..."                        a dead end or a decision, capped at five',
    '  next "..."                        one line; empty clears it',
    '  guard <ask|deny|off>              only when the user asked for it',
    '  profile show|set <key> <value>|unset <key>|suggest|preset <manual|balanced|lean>',
    '                                    the project\'s standing answers; --default writes the',
    '                                    machine file, --project <dir> picks a project under the root; --confirm lets station.remote true through',
    '  land <merge|pr|keep|direct|stay> [--from <branch>] [--push|--no-push]',
    '                                    record the integration this task actually took;',
    '                                    merge off base with no worktree needs --from, else stay',
    '  preanswer <stage>[=暫停]...       these later gates take their (Recommended) option, or pause;',
    '                                    none marked is asked; push, deletions and launching programs',
    '                                    still ask; land\'s merge follows profile land.integration',
    '  away [<stage>[=暫停]...]          leaving: every gate on the route takes its',
    '                                    (Recommended) option, or the stages given; hard stops are queued,',
    '                                    except land\'s merge under land.integration merge and the task\'s',
    '                                    own land.js clean once it proves the merge',
    '  stuck "<why>" [--run "<cmd>"]     nothing left this task can do: record where, and the',
    '                                    line the user has to type; then end the turn',
    '  intends <plan-or-design>...       the files they name become this task\'s intends;',
    '                                    warn/note per live neighbour already in them',
    '  todo --drop <entry-id>            this task no longer closes that TODO entry',
    '  down [--force]                    stand the task down; never deletes; refuses while a live waiter exists',
    '  adopt <session-id>                take another entry over, standing it down',
    '  take <session-id> "<part>"        record that this session took that part of its work;',
    '                                    it shows on the also-in-progress line of that session',
    '  clear <session-id> [--force]      put down a claim nobody is behind; never deletes',
    '  release <session-id> <path>...    take named paths off another entry\'s claims;',
    '                                    its stage, notes and other claims stay',
    '',
    'Every command takes --session <id>, and --root <dir> to override where the',
    'registry is. Without --root it is found the way the hooks find it: the nearest',
    '.fankeel above the working directory, or the working directory itself.',
    '',
    'start, task, stage, adopt and down set the badge for this session, so it is',
    'there on this turn rather than on the next prompt. The hook keeps it current',
    'from then on.',
    '',
    'clear is the exception. It takes the badge down on the session being cleared',
    'and never touches this one, so a clash it resolves goes on showing until the',
    'next prompt. release touches no badge at all.',
].join('\n');

// The commands, as the split reads them. `COMMANDS` is already the list, so
// taking the keys is what keeps a second copy from existing — the same reason
// `scripts/ledger.js` keeps one set for its four verbs.
const VERBS = new Set(Object.keys(COMMANDS));

function main(argv) {
    // Flags at either end, the user's words in between. `task.js` puts its flags
    // *after* the verb, so `--session` is never the note and a note beginning
    // `--root=` is never the registry: the parser is handed the flags alone and
    // the words are never offered to it.
    const { head, verb: name, text } = splitAroundVerb(argv, STRING_FLAGS, VERBS);
    const opts = parseArgs(head, argv);
    opts.positional = text;
    if (!name || name === 'help') return USAGE;

    const command = COMMANDS[name];
    if (!command) fail('No such command: ' + name + '\n\n' + USAGE);

    return command(rootOf(opts), opts);
}

if (require.main === module) {
    process.stdout.write(main(process.argv.slice(2)) + '\n');
}

module.exports = { openingLines };
