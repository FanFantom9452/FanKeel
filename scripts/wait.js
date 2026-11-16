#!/usr/bin/env node
'use strict';

// Waits on a neighbour and prints one line when it has stopped being in the
// way. guard's refusal (lib/guard.js reasonFor) prints the `--path` form, and
// the land skill's red stop runs the `--for` form: a controller runs it with
// Bash run_in_background and ends its turn, so the exit is the
// task-notification that wakes it — before this, a session told to "wait for
// that task" ended its turn and nothing ever woke it
// (docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md). A stage
// agent runs it in the foreground; --max stays under the 10-minute cap on a
// foreground Bash call, and exit 3 says to run it again.
//
// `--path <rel>`: what blocks is decided by the same `blockers()` the guard
// uses, re-read every --poll ms: the holder's entry going inactive, its
// process going away, or its claim no longer covering the path each ends the
// wait. Writes nothing.
//
// `--for <session-id>` (docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md):
// waits on the session a red test belongs to. Exit 0 when its entry stands
// down (`down`), its process is gone (`gone`), or --branch's head moves
// (`moved`) — a neighbour's fix reaches main only as a commit, so a moved
// head is the moment to rerun the suite. A move counts only when one of its
// commits carries the neighbour's `Fankeel-Session` trailer or none at all
// (wait-2); a move made only of this session's commits, or a third's, prints
// `still waiting` and the wait goes on from the new head; 3 still waiting at --max; 4 when
// live.presumedGone says nobody can tell it is there, which is not a release;
// 1 when either session is not in the registry. It writes one thing,
// `waitingFor` on this session's own entry, so the holder sees who waits
// (registry.waitersOn), and removes it on every exit it gets to run.

const path = require('node:path');
const util = require('node:util');
const { spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { blockers } = require('../lib/guard.js');

const TASK_SCRIPT = path.join(__dirname, 'task.js').replace(/\\/g, '/');
const USAGE = 'wait.js: usage: wait.js --path <rel> --session <id> [--root <dir>] [--max <seconds>] [--poll <ms>]\n'
    + '       wait.js --for <session-id> --session <id> [--why <text>] [--branch <name>] [--root <dir>] [--max <seconds>] [--poll <ms>]';

function parse(argv) {
    let values;
    try {
        ({ values } = util.parseArgs({
            args: argv,
            strict: true,
            options: {
                path: { type: 'string' },
                for: { type: 'string' },
                why: { type: 'string' },
                branch: { type: 'string' },
                session: { type: 'string' },
                root: { type: 'string' },
                max: { type: 'string' },
                poll: { type: 'string' },
            },
        }));
    } catch {
        return null;
    }
    const max = values.max === undefined ? 540 : Number(values.max);
    const poll = values.poll === undefined ? 3000 : Number(values.poll);
    if (!values.session || !(max > 0) || !(poll > 0)) return null;
    if (Boolean(values.path) === Boolean(values.for)) return null;
    return {
        rel: values.path ? values.path.replace(/\\/g, '/') : null,
        for: values.for || null,
        why: values.why || 'red on main',
        branch: values.branch || 'main',
        session: values.session,
        root: values.root,
        max,
        poll,
    };
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const taskOf = (data) => (data && typeof data.task === 'string' && data.task.trim()) || 'untitled';
const stageOf = (data) => (data && typeof data.stage === 'string' && data.stage.trim()) || '?';
const say = (line) => process.stdout.write(line + '\n');

function holdersNow(root, opts) {
    const mine = registry.readSession(root, opts.session);
    if (!mine) return null;
    const others = registry.readActive(root).filter((e) => e.sessionId !== opts.session);
    return blockers(mine, others, opts.rel, live.readLive(live.liveConfigDir(), opts.session));
}

// Why the last holder stopped blocking: its entry stood down, or it is still
// active and its process is gone, or it is live and its claim moved off.
function howLetGo(root, holder, mySession) {
    const now = registry.readSession(root, holder.sessionId);
    if (!now || now.active !== true) return 'down';
    const liveState = live.readLive(live.liveConfigDir(), mySession);
    return live.isLive(liveState, holder.sessionId, now.configDir) ? 'released' : 'gone';
}

function waitPath(root, opts) {
    const start = Date.now();
    let last = [];
    for (;;) {
        const held = holdersNow(root, opts);
        if (held === null) {
            say('wait: no session ' + opts.session + ' under ' + root);
            return 1;
        }
        if (!held.length) {
            const why = last.map((h) => taskOf(h.data) + ' is ' + howLetGo(root, h, opts.session)).join(', ');
            say('wait: ' + opts.rel + ' is free' + (why ? ' — ' + why : ''));
            return 0;
        }
        last = held;
        const spent = Date.now() - start;
        if (spent >= opts.max * 1000) {
            const h = held[0];
            say('wait: ' + opts.rel + ' still held by ' + taskOf(h.data) + ' @ ' + stageOf(h.data)
                + ' after ' + Math.round(spent / 1000) + ' s — run the same command again; if that session is gone: node '
                + TASK_SCRIPT + ' clear ' + h.sessionId + ' --force --session ' + opts.session);
            return 3;
        }
        sleep(Math.min(opts.poll, opts.max * 1000 - spent));
    }
}

// The red stop's `owned by <id8>` line names the neighbour by its first eight
// characters, so a unique prefix of eight or more is taken as the whole id.
function resolveFor(root, given) {
    if (registry.readSession(root, given)) return given;
    if (given.length < 8) return null;
    const hits = registry.readAll(root).entries.filter((e) => e.sessionId.startsWith(given));
    return hits.length === 1 ? hits[0].sessionId : null;
}

function headOf(root, branch) {
    const r = spawnSync('git', ['-C', root, 'rev-parse', '--verify', '--quiet', branch + '^{commit}'], { encoding: 'utf8', windowsHide: true });
    return r.status === 0 ? r.stdout.trim() : null;
}

// wait-2: the sessions each commit in from..to names in its `Fankeel-Session`
// trailer (scripts/commit.js taskTrailers), one array per commit, [] for a
// commit with none; null when git cannot list the range.
function sessionsIn(root, from, to) {
    const r = spawnSync('git', ['-C', root, 'log', '--format=%(trailers:key=Fankeel-Session,valueonly,separator=%x2C)%x1e', from + '..' + to],
        { encoding: 'utf8', windowsHide: true });
    if (r.status !== 0) return null;
    return r.stdout.split('\x1e').slice(0, -1).map((rec) => rec.split(/[,\n]/).map((s) => s.trim()).filter(Boolean));
}

// A move wakes the wait when one of its commits is the waited-on session's, or
// carries no trailer (made outside commit.js, so nobody can say whose it is).
// Commits only by this session, or by a third one, are not the neighbour
// moving. No commits to read (a reset backwards) or no git answer wakes it, as
// a move always did before.
function wakes(commits, theirs) {
    if (!commits || !commits.length) return true;
    return commits.some((names) => !names.length || names.includes(theirs));
}

function watch(root, opts, theirs, head) {
    const start = Date.now();
    const id8 = theirs.slice(0, 8);
    for (;;) {
        const data = registry.readSession(root, theirs);
        const name = taskOf(data) + ' (' + id8 + ')';
        if (!data || data.active !== true) {
            say('wait: ' + name + ' is down — rerun the suite');
            return 0;
        }
        const liveState = live.readLive(live.liveConfigDir(), opts.session);
        if (!live.isLive(liveState, theirs, data.configDir)) {
            say('wait: ' + name + ' is gone — rerun the suite');
            return 0;
        }
        if (live.presumedGone(liveState, theirs, data.configDir, data, Date.now())) {
            say('wait: ' + name + ' presumed gone — its liveness cannot be read and it was last seen '
                + registry.ageText(data, Date.now()) + ' ago; ask the user, then: node '
                + TASK_SCRIPT + ' clear ' + theirs + ' --force --session ' + opts.session);
            return 4;
        }
        const moved = head ? headOf(root, opts.branch) : null;
        if (moved && moved !== head) {
            const span = head.slice(0, 8) + '..' + moved.slice(0, 8);
            if (wakes(sessionsIn(root, head, moved), theirs)) {
                say('wait: ' + opts.branch + ' moved ' + span + ' — rerun the suite');
                return 0;
            }
            say('wait: ' + opts.branch + ' moved ' + span + ' with no commit from ' + name + ' — still waiting');
            head = moved;
        }
        const spent = Date.now() - start;
        if (spent >= opts.max * 1000) {
            say('wait: still waiting on ' + name + ' @ ' + stageOf(data) + ' after ' + Math.round(spent / 1000)
                + ' s — run the same command again');
            return 3;
        }
        sleep(Math.min(opts.poll, opts.max * 1000 - spent));
    }
}

function waitFor(root, opts) {
    if (!registry.readSession(root, opts.session)) {
        say('wait: no session ' + opts.session + ' under ' + root);
        return 1;
    }
    const theirs = resolveFor(root, opts.for);
    if (!theirs || theirs === opts.session) {
        say('wait: no session ' + opts.for + ' under ' + root);
        return 1;
    }
    const head = headOf(root, opts.branch);
    if (!head) say('wait: ' + opts.branch + ' not readable — will not wake on a move');
    const marked = registry.update(root, opts.session, (d) => {
        d.waitingFor = { session: theirs, why: opts.why, since: new Date().toISOString(), pid: process.pid };
    });
    if (!marked) say('wait: could not record that you are waiting — the holder will not see it');
    try {
        return watch(root, opts, theirs, head);
    } finally {
        registry.update(root, opts.session, (d) => {
            if (!d.waitingFor || d.waitingFor.pid !== process.pid) return false;
            delete d.waitingFor;
            // The pause this wait served: hooks/stop.js refuses a `next` naming a neighbour once, so the
            // `next` this wait was run for goes with it, or every later turn end is refused again.
            if (registry.nextOf(d) === opts.why) delete d.next;
        });
    }
}

function main(argv) {
    const opts = parse(argv);
    if (!opts) {
        process.stderr.write(USAGE + '\n');
        return 2;
    }
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    return opts.for ? waitFor(root, opts) : waitPath(root, opts);
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
