#!/usr/bin/env node
'use strict';

// Waits for a neighbour to let go of one file, and prints one line when it
// has. guard's refusal (lib/guard.js reasonFor) prints this command: a
// controller runs it with Bash run_in_background and ends its turn, so the
// exit is the task-notification that wakes it — before this, a session told to
// "wait for that task" ended its turn and nothing ever woke it
// (docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md). A stage
// agent runs it in the foreground; --max stays under the 10-minute cap on a
// foreground Bash call, and `still held` says to run it again.
//
// What blocks is decided by the same `blockers()` the guard uses, re-read
// every --poll ms: the holder's entry going inactive, its process going away,
// or its claim no longer covering the path each ends the wait. Writes nothing.

const path = require('node:path');
const util = require('node:util');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const { blockers } = require('../lib/guard.js');

const TASK_SCRIPT = path.join(__dirname, 'task.js').replace(/\\/g, '/');
const USAGE = 'wait.js: usage: wait.js --path <rel> --session <id> [--root <dir>] [--max <seconds>] [--poll <ms>]';

function parse(argv) {
    let values;
    try {
        ({ values } = util.parseArgs({
            args: argv,
            strict: true,
            options: { path: { type: 'string' }, session: { type: 'string' }, root: { type: 'string' }, max: { type: 'string' }, poll: { type: 'string' } },
        }));
    } catch {
        return null;
    }
    const max = values.max === undefined ? 540 : Number(values.max);
    const poll = values.poll === undefined ? 3000 : Number(values.poll);
    if (!values.path || !values.session || !(max > 0) || !(poll > 0)) return null;
    return { rel: values.path.replace(/\\/g, '/'), session: values.session, root: values.root, max, poll };
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const taskOf = (data) => (data && typeof data.task === 'string' && data.task.trim()) || 'untitled';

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

function main(argv) {
    const opts = parse(argv);
    if (!opts) {
        process.stderr.write(USAGE + '\n');
        return 2;
    }
    const root = opts.root ? registry.resolveRoot(opts.root) : registry.rootFor({ cwd: process.cwd() });
    const start = Date.now();
    let last = [];
    for (;;) {
        const held = holdersNow(root, opts);
        if (held === null) {
            process.stdout.write('wait: no session ' + opts.session + ' under ' + root + '\n');
            return 1;
        }
        if (!held.length) {
            const why = last.map((h) => taskOf(h.data) + ' is ' + howLetGo(root, h, opts.session)).join(', ');
            process.stdout.write('wait: ' + opts.rel + ' is free' + (why ? ' — ' + why : '') + '\n');
            return 0;
        }
        last = held;
        const spent = Date.now() - start;
        if (spent >= opts.max * 1000) {
            const h = held[0];
            const stage = (h.data && typeof h.data.stage === 'string' && h.data.stage.trim()) || '?';
            process.stdout.write('wait: ' + opts.rel + ' still held by ' + taskOf(h.data) + ' @ ' + stage
                + ' after ' + Math.round(spent / 1000) + ' s — run the same command again; if that session is gone: node '
                + TASK_SCRIPT + ' clear ' + h.sessionId + ' --force --session ' + opts.session + '\n');
            return 3;
        }
        sleep(Math.min(opts.poll, opts.max * 1000 - spent));
    }
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { parse, main };
