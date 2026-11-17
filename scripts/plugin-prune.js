#!/usr/bin/env node
'use strict';

// plugin-1 (docs/90-agent/todo/plugin-1.md): Claude Code keeps every fankeel
// version it ever installed under <config>/plugins/cache/fankeel/fankeel/<x.y.z>,
// and 172 of them were read by every recursive grep and every Defender scan
// (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md). This removes
// every version folder but the installed one and the ones a live session still
// runs from: a session loads its hooks from the version it started under, and
// its .fankeel/sessions entry records that version as `version`.
//
//   node plugin-prune.js [--config-dir <dir>] [--root <registry root>]... [--keep <x.y.z>] [--dry-run]
//
// Run by the release flow right after `claude plugin update fankeel@fankeel`.
// Without --root it reads every registry root <config>/fankeel/roots.json
// remembers, and the one above the working directory.
// Exit 0 when it pruned or had nothing to prune, 1 when it refused (no
// installed version known and no --keep), 2 on a usage error.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

const registry = require('../lib/registry.js');
const { runningIds } = require('../lib/live.js');
const { readObject } = require('../lib/json.js');

const PLUGIN_KEY = 'fankeel@fankeel';
const VERSION = /^\d+\.\d+\.\d+$/;
const SELF = path.resolve(__dirname, '..');
const USAGE = 'usage: plugin-prune.js [--config-dir <dir>] [--root <registry root>]... [--keep <x.y.z>] [--dry-run]';

function cacheDir(configDir) {
    return path.join(configDir, 'plugins', 'cache', 'fankeel', 'fankeel');
}

function byVersion(a, b) {
    const x = a.split('.').map(Number);
    const y = b.split('.').map(Number);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

// The versions Claude Code says are installed, from its own record.
function installedVersions(configDir) {
    const file = readObject(path.join(configDir, 'plugins', 'installed_plugins.json'));
    const rows = file && file.plugins && Array.isArray(file.plugins[PLUGIN_KEY]) ? file.plugins[PLUGIN_KEY] : [];
    return rows.map((r) => (r && typeof r.version === 'string' ? r.version : '')).filter((v) => VERSION.test(v));
}

// A session is live when its id is in the running scan of the config dir it
// runs under. Where that scan cannot be read at all, an entry that is not
// stale counts as live: the doubt keeps the folder, the way lib/live.js
// isLive keeps a claim.
function liveVersions(roots, configDir, now) {
    const scans = new Map();
    const scan = (dir) => {
        if (!scans.has(dir)) scans.set(dir, runningIds(dir));
        return scans.get(dir);
    };
    const live = new Map();
    const seen = new Set();
    for (const root of roots) {
        const dir = path.join(root, '.fankeel', 'sessions');
        let names;
        try {
            names = fs.readdirSync(dir);
        } catch (e) {
            continue;
        }
        for (const name of names) {
            if (!name.endsWith('.json')) continue;
            const data = readObject(path.join(dir, name));
            if (!data || typeof data.version !== 'string' || !VERSION.test(data.version)) continue;
            const id = name.slice(0, -'.json'.length);
            seen.add(id);
            const theirs = typeof data.configDir === 'string' && data.configDir ? data.configDir : configDir;
            const ids = scan(theirs);
            const alive = ids ? ids.has(id) : !registry.isStale(data, now);
            if (!alive) continue;
            if (!live.has(data.version)) live.set(data.version, []);
            live.get(data.version).push(id.slice(0, 8));
        }
    }
    return { live, seen };
}

function prune(opts) {
    const configDir = opts.configDir;
    const now = opts.now === undefined ? Date.now() : opts.now;
    const installed = opts.keep ? [opts.keep] : installedVersions(configDir);
    if (!installed.length) {
        return {
            ok: false, kept: [], removed: [], busy: [],
            text: 'plugin-prune: no installed fankeel version in ' + path.join(configDir, 'plugins', 'installed_plugins.json')
                + ' and no --keep — nothing removed',
        };
    }
    const dir = cacheDir(configDir);
    let names;
    try {
        names = fs.readdirSync(dir, { withFileTypes: true })
            .filter((d) => d.isDirectory() && VERSION.test(d.name)).map((d) => d.name).sort(byVersion);
    } catch (e) {
        return { ok: true, kept: [], removed: [], busy: [], text: 'plugin-prune: no cache at ' + dir + ' — nothing to remove' };
    }
    const { live, seen } = liveVersions(opts.roots, configDir, now);
    const kept = [];
    const why = [];
    const removed = [];
    const busy = [];
    for (const v of names) {
        const full = path.join(dir, v);
        let reason = null;
        if (installed.includes(v)) reason = 'installed';
        else if (live.has(v)) reason = 'live: ' + live.get(v).join(', ');
        else if (path.resolve(full) === SELF) reason = 'running this script';
        if (reason) {
            kept.push(v);
            why.push(v + ' (' + reason + ')');
            continue;
        }
        if (opts.dryRun) {
            removed.push(v);
            continue;
        }
        try {
            fs.rmSync(full, { recursive: true, force: true });
            removed.push(v);
        } catch (e) {
            busy.push(v + ' (' + ((e && e.code) || 'error') + ')');
        }
    }
    const lines = [
        'plugin-prune: kept ' + (why.join(', ') || 'none'),
        'plugin-prune: ' + (opts.dryRun ? 'would remove ' : 'removed ') + removed.length + (removed.length ? ' — ' + removed.join(', ') : ''),
    ];
    if (busy.length) lines.push('plugin-prune: could not remove ' + busy.join(', '));
    const running = runningIds(configDir);
    const unknown = running ? [...running].filter((id) => !seen.has(id)).length : 0;
    if (unknown) {
        lines.push('plugin-prune: ' + unknown + ' running session(s) have no fankeel entry; the version each runs is unknown, so run --dry-run first if one may be on a removed version');
    }
    return { ok: true, kept, removed, busy, text: lines.join('\n') };
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({
            args: argv,
            options: {
                'config-dir': { type: 'string' },
                root: { type: 'string', multiple: true },
                keep: { type: 'string' },
                'dry-run': { type: 'boolean' },
            },
            strict: true,
            allowPositionals: false,
        });
    } catch (e) {
        return { code: 2, text: USAGE };
    }
    const v = parsed.values;
    if (v.keep !== undefined && !VERSION.test(v.keep)) return { code: 2, text: USAGE };
    const configDir = v['config-dir'] || registry.configDirOf();
    if (!configDir) return { code: 2, text: 'plugin-prune: no config directory — pass --config-dir' };
    let roots = (v.root || []).map((r) => path.resolve(r));
    if (!roots.length) {
        const here = registry.findStateRoot(process.cwd());
        roots = [...new Set(Object.keys(registry.readRoots(configDir)).concat(here ? [here] : []))];
    }
    const out = prune({ configDir, roots, keep: v.keep, dryRun: Boolean(v['dry-run']) });
    return { code: out.ok ? 0 : 1, text: out.text };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    (r.code === 0 ? process.stdout : process.stderr).write(r.text + '\n');
    process.exitCode = r.code;
}

module.exports = { prune, installedVersions, liveVersions };
