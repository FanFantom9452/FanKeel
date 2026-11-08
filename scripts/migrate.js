#!/usr/bin/env node
'use strict';
// node scripts/migrate.js plan --root <r> [--config-dir <c>]
//
// What moving this project to another machine would carry, read-only: the
// registry entries (their configDir is rewritten on arrival), each entry's
// build directory, each session's transcript and subagents wherever under
// <configDir>/projects/ they sit, and the project's memory directory.
// station/, tmp/ and worktrees/ are never listed: the new machine regenerates
// them (docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三).
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const { filesOf } = require('../lib/bundle.js');
const { liveConfigDir } = require('../lib/live.js');
const { projectSlug } = require('../lib/slug.js');

const USAGE = 'usage: migrate.js plan --root <r> [--config-dir <c>]';

function fail(msg) {
    console.error(msg);
    return 2;
}

function sizeOf(at) {
    let st;
    try {
        st = fs.statSync(at);
    } catch (e) {
        if (e.code === 'ENOENT') return { files: 0, bytes: 0 };
        throw e;
    }
    if (!st.isDirectory()) return { files: 1, bytes: st.size };
    let files = 0;
    let bytes = 0;
    for (const name of fs.readdirSync(at)) {
        const sub = sizeOf(path.join(at, name));
        files += sub.files;
        bytes += sub.bytes;
    }
    return { files, bytes };
}

function rel(base, file) {
    return path.relative(base, file).replace(/\\/g, '/');
}

function plan(root, configDir) {
    const lines = ['plan: slug ' + projectSlug(root)];
    let files = 0;
    let bytes = 0;
    const add = (s) => { files += s.files; bytes += s.bytes; };
    for (const { sessionId, data } of registry.readAll(root).entries) {
        lines.push('session ' + sessionId + ' configDir: rewrite');
        const dir = dirFor(root, data);
        if (dir && fs.existsSync(dir)) {
            const s = sizeOf(dir);
            lines.push('build ' + path.basename(dir) + ' ' + s.files + ' files ' + s.bytes + ' bytes');
            add(s);
        }
        const ids = Array.isArray(data.sessions) && data.sessions.length ? data.sessions : [sessionId];
        for (const id of ids) {
            for (const f of filesOf(configDir, id)) {
                lines.push('transcript ' + id + ' ' + rel(configDir, f.file));
                add(sizeOf(f.file));
            }
        }
    }
    const memory = path.join(configDir, 'projects', projectSlug(root), 'memory');
    const m = sizeOf(memory);
    if (m.files) {
        lines.push('memory ' + rel(configDir, memory) + ' ' + m.files + ' files');
        add(m);
    }
    const bad = registry.readAll(root).unreadable;
    if (bad > 0) lines.push('unreadable ' + bad);
    lines.push('total ' + files + ' files ' + bytes + ' bytes');
    return lines;
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, options: { root: { type: 'string' }, 'config-dir': { type: 'string' } } });
    } catch (err) {
        return fail(err.message);
    }
    const { values, positionals } = parsed;
    if (positionals[0] !== 'plan' || !values.root) return fail(USAGE);
    const configDir = values['config-dir'] ? path.resolve(values['config-dir']) : liveConfigDir();
    console.log(plan(path.resolve(values.root), configDir).join('\n'));
    return 0;
}

process.exitCode = main(process.argv.slice(2));
