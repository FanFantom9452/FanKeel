#!/usr/bin/env node
'use strict';
// node scripts/migrate.js plan --root <r> [--config-dir <c>]
// node scripts/migrate.js pack --root <r> [--config-dir <c>] [--to <dir>]
// node scripts/migrate.js unpack --root <r> [--config-dir <c>] --from <zip|dir>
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
const os = require('node:os');
const mp = require('../lib/migrate-pack.js');

const USAGE = 'usage: migrate.js plan --root <r> [--config-dir <c>] | pack [--to <dir>] | unpack --from <zip|dir>';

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

// The warning the Synology revision asks `plan` for: a synced folder whose
// blacklist does not name `.fankeel` is uploading it file by file.
function syncWarning(root) {
    if (!mp.synologyRoot(root)) return null;
    const note = 'note: could not read the Synology blacklist, check that ".fankeel" is on it';
    const local = process.env.LOCALAPPDATA;
    if (!local) return note;
    const sessions = path.join(local, 'SynologyDrive', 'data', 'session');
    let names = [];
    try { names = fs.readdirSync(sessions); } catch (e) { return note; }
    const filters = names.map((n) => path.join(sessions, n, 'conf', 'blacklist.filter')).filter((f) => fs.existsSync(f));
    let unreadable = !filters.length;
    const blocks = [];
    for (const f of filters) {
        let text;
        try { text = fs.readFileSync(f, 'utf8'); } catch (e) { unreadable = true; continue; }
        const m = /\[Directory\][^[]*?black_name\s*=\s*"([^"]*)"/.exec(text);
        blocks.push(m ? m[1].split(',').map((s) => s.trim()) : []);
    }
    if (blocks.some((b) => !b.includes('.fankeel'))) return 'warn: .fankeel is being synced live by Synology Drive: add ".fankeel" to [Directory] black_name';
    return unreadable ? note : null;
}

const stamp = (d) => d.toISOString().replace(/[-:]/g, '').slice(0, 15);

function doPack(root, configDir, to) {
    let dir = to ? path.resolve(to) : null;
    if (!dir) {
        const syn = mp.synologyRoot(root);
        if (!syn) return fail('pack needs --to <dir>: no .SynologyWorkingDirectory above ' + root);
        dir = path.join(syn, '_fankeel-migrate', path.basename(root));
    }
    const now = new Date();
    const buf = mp.pack(root, configDir, now);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'migrate-' + path.basename(root) + '-' + stamp(now) + '-' + os.hostname() + '.zip');
    fs.writeFileSync(file + '.tmp', buf);
    fs.renameSync(file + '.tmp', file);
    console.log('packed: ' + file);
    console.log('files ' + require('../lib/zip.js').read(buf).length + ' bytes ' + buf.length);
    return 0;
}

function doUnpack(root, configDir, from) {
    if (!from) return fail('unpack needs --from <zip|dir>');
    let file = path.resolve(from);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        const prefix = 'migrate-' + path.basename(root) + '-';
        const zips = fs.readdirSync(file).filter((n) => n.startsWith(prefix) && n.endsWith('.zip')).sort();
        if (!zips.length) return fail('no ' + prefix + '*.zip in ' + file);
        file = path.join(file, zips[zips.length - 1]);
    }
    let r;
    try {
        r = mp.unpack(fs.readFileSync(file), root, configDir, new Date());
    } catch (err) {
        console.error(err.message);
        return 1;
    }
    console.log('unpacked: ' + r.sessions + ' sessions ' + r.files + ' files ' + r.skipped + ' skipped');
    return 0;
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, options: { root: { type: 'string' }, 'config-dir': { type: 'string' }, to: { type: 'string' }, from: { type: 'string' } } });
    } catch (err) {
        return fail(err.message);
    }
    const { values, positionals } = parsed;
    const verb = positionals[0];
    if (!['plan', 'pack', 'unpack'].includes(verb) || !values.root) return fail(USAGE);
    const root = path.resolve(values.root);
    const configDir = values['config-dir'] ? path.resolve(values['config-dir']) : liveConfigDir();
    if (verb === 'pack') return doPack(root, configDir, values.to);
    if (verb === 'unpack') return doUnpack(root, configDir, values.from);
    const lines = plan(root, configDir);
    const warning = syncWarning(root);
    if (warning) lines.splice(lines.length - 1, 0, warning);
    console.log(lines.join('\n'));
    return 0;
}

process.exitCode = main(process.argv.slice(2));
