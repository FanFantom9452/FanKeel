#!/usr/bin/env node
'use strict';
// Lists, and with --kill ends, the browsers scripts/render.js left behind and
// the temp profiles nobody holds. Only the fankeel-render- marker is ever
// touched; the age floor keeps a render still running out of reach.
const fs = require('node:fs');
const os = require('node:os');
const { parseArgs } = require('node:util');
const reap = require('../lib/reap.js');

function main(argv) {
    const { values } = parseArgs({ args: argv, options: { kill: { type: 'boolean' }, min: { type: 'string' } }, strict: true });
    const min = values.min === undefined ? 15 : Number(values.min);
    if (!Number.isFinite(min) || min < 0) {
        process.stderr.write('reap: --min takes minutes, 0 or more\n');
        return 2;
    }
    const now = Date.now();
    const procs = reap.processes();
    const old = reap.select(procs, { minAgeMs: min * 60000, now });
    if (!values.kill) {
        const dirs = reap.staleDirs(os.tmpdir(), procs, min * 60000, now);
        process.stdout.write('reap — ' + old.length + ' browser' + (old.length === 1 ? '' : 's') + ' carry fankeel-render- and started over ' + min + ' min ago; '
            + dirs.length + ' stale profile dir' + (dirs.length === 1 ? '' : 's') + '; nothing killed — add --kill\n');
        return 0;
    }
    const killed = reap.kill(old);
    // The killed browsers release their profiles; list again before removing.
    const dirs = reap.staleDirs(os.tmpdir(), reap.processes(), min * 60000, Date.now());
    let removed = 0;
    for (const d of dirs) {
        try {
            fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
            removed++;
        } catch (e) { /* still held; the next run gets it */ }
    }
    process.stdout.write('reap — killed ' + killed + ' of ' + old.length + ' browsers; removed ' + removed + ' of ' + dirs.length + ' stale profile dirs\n');
    return 0;
}

process.exitCode = main(process.argv.slice(2));
